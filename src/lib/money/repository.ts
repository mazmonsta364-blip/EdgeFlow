import { prisma } from "@/lib/db/client";

import { decimalToCents } from "./money";
import type { MoneyRepository } from "./summarize";
import type { Cents, DateRange, SummaryTransaction } from "./types";

function toUtcDate(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export const prismaMoneyRepository: MoneyRepository = {
  async getTransactionsInRange(userId: string, range: DateRange): Promise<SummaryTransaction[]> {
    const rows = await prisma.financialTransaction.findMany({
      where: {
        userId,
        postedAt: {
          gte: toUtcDate(range.start),
          lte: toUtcDate(range.end),
        },
      },
      select: {
        id: true,
        accountId: true,
        postedAt: true,
        amount: true,
        normalizedName: true,
        merchantId: true,
        categoryId: true,
        isTransfer: true,
        excludedFromSpending: true,
        merchant: { select: { displayName: true } },
        category: {
          select: {
            slug: true,
            name: true,
            isDiscretionary: true,
            isSpending: true,
          },
        },
      },
      orderBy: { postedAt: "asc" },
    });

    return rows.map((row) => ({
      id: row.id,
      accountId: row.accountId,
      postedOn: toIsoDate(row.postedAt),
      amountCents: decimalToCents(row.amount),
      normalizedName: row.normalizedName,
      merchantId: row.merchantId,
      merchantDisplayName: row.merchant?.displayName ?? null,
      categoryId: row.categoryId,
      categorySlug: row.category?.slug ?? null,
      categoryName: row.category?.name ?? null,
      isDiscretionary: row.category?.isDiscretionary ?? null,
      isSpendingCategory: row.category ? row.category.isSpending : true,
      isTransfer: row.isTransfer,
      excludedFromSpending: row.excludedFromSpending,
    }));
  },

  async getActiveAccountCount(userId: string): Promise<number> {
    return prisma.financialAccount.count({ where: { userId, isActive: true } });
  },

  async getTaxReserveContributed(userId: string, range: DateRange): Promise<Cents> {
    const entries = await prisma.taxWalletLedger.findMany({
      where: {
        userId,
        entryType: "RESERVE",
        createdAt: {
          gte: toUtcDate(range.start),
          lte: toUtcDate(range.end),
        },
      },
      select: { amount: true },
    });

    return entries.reduce<Cents>((sum, entry) => sum + decimalToCents(entry.amount), 0);
  },
};

export async function getImportDedupeContext(
  accountId: string,
  range: DateRange,
): Promise<{ existingHashes: Set<string> }> {
  const rows = await prisma.financialTransaction.findMany({
    where: {
      accountId,
      postedAt: {
        gte: toUtcDate(range.start),
        lte: toUtcDate(range.end),
      },
    },
    select: { dedupeHash: true },
  });

  return { existingHashes: new Set(rows.map((row) => row.dedupeHash)) };
}
