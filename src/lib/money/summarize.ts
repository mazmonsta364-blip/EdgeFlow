import { centsToNumber, safeShare } from "./money";
import type {
  CategoryBreakdown,
  Cents,
  DateRange,
  MerchantBreakdown,
  SpendingPeriodSummary,
  SummaryTransaction,
} from "./types";

export interface MoneyRepository {
  getTransactionsInRange(userId: string, range: DateRange): Promise<SummaryTransaction[]>;
  getActiveAccountCount(userId: string): Promise<number>;
  getTaxReserveContributed?(userId: string, range: DateRange): Promise<Cents>;
}

export interface SummarizeOptions {
  topMerchantLimit?: number;
  thinDataThreshold?: number;
}

function daysInRange(range: DateRange): number {
  const ms = Date.parse(`${range.end}T00:00:00Z`) - Date.parse(`${range.start}T00:00:00Z`);
  return Math.max(1, Math.round(ms / 86_400_000) + 1);
}

export async function summarizeSpendingPeriod(
  userId: string,
  range: DateRange,
  repo: MoneyRepository,
  options: SummarizeOptions = {},
): Promise<SpendingPeriodSummary> {
  const all = await repo.getTransactionsInRange(userId, range);
  const accountCount = await repo.getActiveAccountCount(userId);
  const topMerchantLimit = options.topMerchantLimit ?? 10;
  const thinDataThreshold = options.thinDataThreshold ?? 20;

  let excludedTransfers = 0;
  let excludedByUser = 0;
  let excludedNonSpendingCategory = 0;
  const included: SummaryTransaction[] = [];
  for (const transaction of all) {
    if (transaction.isTransfer) {
      excludedTransfers++;
      continue;
    }
    if (transaction.excludedFromSpending) {
      excludedByUser++;
      continue;
    }
    if (!transaction.isSpendingCategory) {
      excludedNonSpendingCategory++;
      continue;
    }
    included.push(transaction);
  }

  let inflow = 0;
  let outflow = 0;
  let discretionaryOutflow = 0;
  let essentialOutflow = 0;
  let uncategorizedOutflow = 0;
  let uncategorizedCount = 0;

  const byCategory = new Map<string, {
    categoryId: string | null;
    slug: string | null;
    name: string;
    isDiscretionary: boolean;
    outflow: Cents;
    count: number;
  }>();
  const byMerchant = new Map<string, {
    merchantId: string | null;
    displayName: string;
    outflow: Cents;
    count: number;
  }>();

  for (const transaction of included) {
    if (transaction.amountCents > 0) {
      inflow += transaction.amountCents;
      continue;
    }
    const spend = -transaction.amountCents;
    outflow += spend;
    const isDiscretionary = transaction.isDiscretionary ?? true;
    const categoryKey = transaction.categoryId ?? "__uncategorized__";
    const category = byCategory.get(categoryKey);
    if (category) {
      category.outflow += spend;
      category.count += 1;
    } else {
      byCategory.set(categoryKey, {
        categoryId: transaction.categoryId,
        slug: transaction.categorySlug,
        name: transaction.categoryName ?? "Uncategorized",
        isDiscretionary,
        outflow: spend,
        count: 1,
      });
    }

    if (!transaction.categoryId) {
      uncategorizedOutflow += spend;
      uncategorizedCount++;
    } else if (isDiscretionary) {
      discretionaryOutflow += spend;
    } else {
      essentialOutflow += spend;
    }

    const merchantKey = transaction.merchantId ?? `raw:${transaction.normalizedName}`;
    const merchant = byMerchant.get(merchantKey);
    if (merchant) {
      merchant.outflow += spend;
      merchant.count += 1;
    } else {
      byMerchant.set(merchantKey, {
        merchantId: transaction.merchantId,
        displayName: transaction.merchantDisplayName ?? transaction.normalizedName ?? "Unknown",
        outflow: spend,
        count: 1,
      });
    }
  }

  const byCategoryRows: CategoryBreakdown[] = [...byCategory.values()]
    .sort((a, b) => b.outflow - a.outflow)
    .map(category => ({
      categoryId: category.categoryId,
      slug: category.slug,
      name: category.name,
      isDiscretionary: category.isDiscretionary,
      outflow: centsToNumber(category.outflow),
      share: safeShare(category.outflow, outflow),
      transactionCount: category.count,
    }));

  const topMerchants: MerchantBreakdown[] = [...byMerchant.values()]
    .sort((a, b) => b.outflow - a.outflow)
    .slice(0, topMerchantLimit)
    .map(merchant => ({
      merchantId: merchant.merchantId,
      displayName: merchant.displayName,
      outflow: centsToNumber(merchant.outflow),
      transactionCount: merchant.count,
    }));

  const dates = all.map(transaction => transaction.postedOn).sort();
  const taxReserve = repo.getTaxReserveContributed
    ? { contributed: centsToNumber(await repo.getTaxReserveContributed(userId, range)) }
    : null;

  return {
    period: { start: range.start, end: range.end, days: daysInRange(range) },
    totals: {
      inflow: centsToNumber(inflow),
      outflow: centsToNumber(outflow),
      net: centsToNumber(inflow - outflow),
      savingsRate: inflow > 0 ? Math.round(((inflow - outflow) / inflow) * 10000) / 10000 : null,
      transactionCount: included.length,
    },
    discretionary: { outflow: centsToNumber(discretionaryOutflow), share: safeShare(discretionaryOutflow, outflow) },
    essential: { outflow: centsToNumber(essentialOutflow), share: safeShare(essentialOutflow, outflow) },
    uncategorized: {
      outflow: centsToNumber(uncategorizedOutflow),
      share: safeShare(uncategorizedOutflow, outflow),
      transactionCount: uncategorizedCount,
    },
    byCategory: byCategoryRows,
    topMerchants,
    taxReserve,
    coverage: {
      accountCount,
      earliestTransaction: dates[0] ?? null,
      latestTransaction: dates[dates.length - 1] ?? null,
      isThin: included.length < thinDataThreshold,
    },
    meta: {
      generatedAt: new Date().toISOString(),
      excludedTransfers,
      excludedByUser,
      excludedNonSpendingCategory,
    },
  };
}
