import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db/client";

import { callAnthropic, createMerchantClassifier } from "./ai-categorize";
import { categorizeTransactions, type MerchantProfileLite } from "./categorize";
import { importCsv, type ColumnMapping } from "./csv-import";
import { centsToDecimalString, decimalToCents } from "./money";
import { toDisplayName } from "./normalize";
import { getImportDedupeContext } from "./repository";
import { detectTransfers } from "./transfers";
import type { IsoDate, ParsedTransaction } from "./types";

export interface IngestOptions {
  userId: string;
  accountId: string;
  csvText: string;
  mapping: ColumnMapping;
  filename?: string;
  dryRun?: boolean;
  disableAi?: boolean;
}

export interface IngestResult {
  batchId: string | null;
  rowCount: number;
  imported: number;
  skippedDuplicates: number;
  errors: Array<{ rowNumber: number; field: string; message: string }>;
  dateRange: { start: IsoDate; end: IsoDate } | null;
  transfersDetected: number;
  categorized: Record<string, number>;
  needsReview: number;
  preview: ParsedTransaction[];
}

function toUtcDate(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

export async function ingestCsv(options: IngestOptions): Promise<IngestResult> {
  const { userId, accountId, csvText, mapping, dryRun = false } = options;
  const account = await prisma.financialAccount.findFirst({ where: { id: accountId, userId } });
  if (!account) throw new Error("Account not found");

  const effectiveMapping: ColumnMapping = {
    ...mapping,
    invertAmountSign: mapping.invertAmountSign ?? account.invertAmountSign,
  };

  const probe = importCsv(csvText, { accountId, mapping: effectiveMapping });
  if (!probe.dateRange) {
    return {
      batchId: null,
      rowCount: probe.rowCount,
      imported: 0,
      skippedDuplicates: 0,
      errors: probe.errors,
      dateRange: null,
      transfersDetected: 0,
      categorized: {},
      needsReview: 0,
      preview: [],
    };
  }

  const { existingHashes } = await getImportDedupeContext(accountId, probe.dateRange);
  const parsed = importCsv(csvText, { accountId, mapping: effectiveMapping, existingHashes });

  if (dryRun) {
    return {
      batchId: null,
      rowCount: parsed.rowCount,
      imported: parsed.transactions.length,
      skippedDuplicates: parsed.skippedDuplicates,
      errors: parsed.errors,
      dateRange: parsed.dateRange,
      transfersDetected: 0,
      categorized: {},
      needsReview: 0,
      preview: parsed.transactions.slice(0, 25),
    };
  }

  const batch = await prisma.importBatch.create({
    data: {
      userId,
      accountId,
      source: "CSV",
      status: "PENDING",
      filename: options.filename,
      rowCount: parsed.rowCount,
      columnMapping: effectiveMapping as unknown as Prisma.InputJsonValue,
      errors: parsed.errors as unknown as Prisma.InputJsonValue,
      errorCount: parsed.errors.length,
      skippedCount: parsed.skippedDuplicates,
    },
  });

  const merchantIds = await ensureMerchants(parsed.transactions.map((transaction) => transaction.normalizedName));

  await prisma.financialTransaction.createMany({
    data: parsed.transactions.map((transaction) => ({
      userId,
      accountId,
      postedAt: toUtcDate(transaction.postedOn),
      amount: centsToDecimalString(transaction.amountCents),
      rawDescription: transaction.rawDescription,
      normalizedName: transaction.normalizedName,
      merchantId: merchantIds.get(transaction.normalizedName) ?? null,
      source: "CSV",
      importBatchId: batch.id,
      dedupeHash: transaction.dedupeHash,
    })),
    skipDuplicates: true,
  });

  const windowStart = new Date(toUtcDate(parsed.dateRange!.start));
  windowStart.setUTCDate(windowStart.getUTCDate() - 7);
  const windowEnd = new Date(toUtcDate(parsed.dateRange!.end));
  windowEnd.setUTCDate(windowEnd.getUTCDate() + 7);

  const windowRows = await prisma.financialTransaction.findMany({
    where: { userId, postedAt: { gte: windowStart, lte: windowEnd } },
    select: {
      id: true,
      accountId: true,
      postedAt: true,
      amount: true,
      normalizedName: true,
      isTransfer: true,
    },
  });

  const transferResult = detectTransfers(
    windowRows.map((row) => ({
      id: row.id,
      accountId: row.accountId,
      postedOn: row.postedAt.toISOString().slice(0, 10),
      amountCents: decimalToCents(row.amount),
      normalizedName: row.normalizedName,
    })),
  );

  if (transferResult.pairs.length > 0) {
    await prisma.$transaction(
      transferResult.pairs.flatMap((pair) => [
        prisma.financialTransaction.update({
          where: { id: pair.outflowId },
          data: { isTransfer: true, transferPairId: pair.inflowId },
        }),
        prisma.financialTransaction.update({
          where: { id: pair.inflowId },
          data: { isTransfer: true, transferPairId: pair.outflowId },
        }),
      ]),
    );
  }

  const uncategorized = await prisma.financialTransaction.findMany({
    where: { userId, categoryId: null, importBatchId: batch.id },
    select: { id: true, normalizedName: true, merchantId: true, isTransfer: true },
  });

  const deps = await buildCategorizationDeps(userId);
  const categorization = await categorizeTransactions(
    uncategorized.map((transaction) => ({
      id: transaction.id,
      normalizedName: transaction.normalizedName,
      merchantId: transaction.merchantId,
      isTransfer: transferResult.transferIds.has(transaction.id) || transaction.isTransfer,
    })),
    deps,
    { disableAi: options.disableAi },
  );

  if (categorization.transactions.length > 0) {
    await prisma.$transaction(
      categorization.transactions.map((transaction) =>
        prisma.financialTransaction.update({
          where: { id: transaction.id },
          data: {
            categoryId: transaction.categoryId,
            categorySource: transaction.categorySource,
            confidence: transaction.confidence,
          },
        }),
      ),
    );
  }

  for (const learned of categorization.learnedMerchants) {
    await prisma.merchantProfile.updateMany({
      where: { normalizedName: learned.normalizedName, defaultCategoryId: null },
      data: { defaultCategoryId: learned.categoryId },
    });
  }

  await prisma.importBatch.update({
    where: { id: batch.id },
    data: {
      status: "COMMITTED",
      importedCount: parsed.transactions.length,
      committedAt: new Date(),
    },
  });

  return {
    batchId: batch.id,
    rowCount: parsed.rowCount,
    imported: parsed.transactions.length,
    skippedDuplicates: parsed.skippedDuplicates,
    errors: parsed.errors,
    dateRange: parsed.dateRange,
    transfersDetected: transferResult.pairs.length,
    categorized: categorization.stats as Record<string, number>,
    needsReview: categorization.transactions.filter((transaction) => transaction.needsReview).length,
    preview: parsed.transactions.slice(0, 25),
  };
}

async function ensureMerchants(names: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(names.filter(Boolean))];
  if (!unique.length) return new Map();

  await prisma.merchantProfile.createMany({
    data: unique.map((name) => ({ normalizedName: name, displayName: toDisplayName(name) })),
    skipDuplicates: true,
  });

  const rows = await prisma.merchantProfile.findMany({
    where: { normalizedName: { in: unique } },
    select: { id: true, normalizedName: true },
  });

  return new Map(rows.map((row) => [row.normalizedName, row.id]));
}

export async function buildCategorizationDeps(userId: string) {
  const [categories, overrides, merchants] = await Promise.all([
    prisma.spendingCategory.findMany({ where: { isActive: true }, select: { id: true, slug: true } }),
    prisma.merchantCategoryOverride.findMany({
      where: { userId },
      select: { categoryId: true, merchant: { select: { normalizedName: true } } },
    }),
    prisma.merchantProfile.findMany({
      select: { id: true, normalizedName: true, defaultCategoryId: true, isVerified: true },
    }),
  ]);

  const classifier = process.env.FF_MI_AI_CATEGORIZE === "true"
    ? createMerchantClassifier(callAnthropic, {
        allowedSlugs: categories.map((category) => category.slug),
      })
    : undefined;

  return {
    categoryIdBySlug: new Map(categories.map((category) => [category.slug, category.id])),
    userOverrides: new Map(overrides.map((override) => [override.merchant.normalizedName, override.categoryId])),
    merchants: new Map<string, MerchantProfileLite>(merchants.map((merchant) => [merchant.normalizedName, merchant])),
    classifyUnknown: classifier,
  };
}

export const PROMOTION_THRESHOLD = 5;

export async function applyCategoryOverride(
  userId: string,
  transactionId: string,
  categoryId: string,
): Promise<{ updated: number; promoted: boolean }> {
  const transaction = await prisma.financialTransaction.findFirst({
    where: { id: transactionId, userId },
    select: { merchantId: true, normalizedName: true },
  });
  if (!transaction) throw new Error("Transaction not found");

  let promoted = false;
  if (transaction.merchantId) {
    await prisma.merchantCategoryOverride.upsert({
      where: { userId_merchantId: { userId, merchantId: transaction.merchantId } },
      update: { categoryId },
      create: { userId, merchantId: transaction.merchantId, categoryId },
    });

    const agreeing = await prisma.merchantCategoryOverride.count({
      where: { merchantId: transaction.merchantId, categoryId },
    });
    if (agreeing >= PROMOTION_THRESHOLD) {
      await prisma.merchantProfile.update({
        where: { id: transaction.merchantId },
        data: { defaultCategoryId: categoryId, confirmations: agreeing, isVerified: true },
      });
      promoted = true;
    }
  }

  const { count } = await prisma.financialTransaction.updateMany({
    where: {
      userId,
      normalizedName: transaction.normalizedName,
      categorySource: { not: "USER_OVERRIDE" },
    },
    data: { categoryId, categorySource: "USER_OVERRIDE", confidence: 1 },
  });

  await prisma.financialTransaction.update({
    where: { id: transactionId },
    data: { categoryId, categorySource: "USER_OVERRIDE", confidence: 1 },
  });

  return { updated: count, promoted };
}
