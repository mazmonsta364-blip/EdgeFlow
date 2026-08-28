import { describe, expect, it } from "vitest";
import { summarizeSpendingPeriod, type MoneyRepository } from "../../src/lib/money/summarize";
import type { SummaryTransaction } from "../../src/lib/money/types";

function tx(overrides: Partial<SummaryTransaction> & { id: string; amountCents: number }): SummaryTransaction {
  return {
    accountId: "checking",
    postedOn: "2026-03-04",
    normalizedName: "misc",
    merchantId: null,
    merchantDisplayName: null,
    categoryId: "cat_misc",
    categorySlug: "shopping",
    categoryName: "Shopping",
    isDiscretionary: true,
    isSpendingCategory: true,
    isTransfer: false,
    excludedFromSpending: false,
    ...overrides,
  };
}

function repoOf(transactions: SummaryTransaction[], accountCount = 2): MoneyRepository {
  return {
    async getTransactionsInRange() {
      return transactions;
    },
    async getActiveAccountCount() {
      return accountCount;
    },
  };
}

const RANGE = { start: "2026-03-01", end: "2026-03-31" };

describe("summarizeSpendingPeriod", () => {
  it("returns dollars as numbers, never Decimal", async () => {
    const summary = await summarizeSpendingPeriod("u1", RANGE, repoOf([
      tx({ id: "a", amountCents: -12345 }),
      tx({ id: "b", amountCents: 320000, categorySlug: "paycheck", categoryName: "Paycheck", isDiscretionary: false }),
    ]));

    expect(typeof summary.totals.outflow).toBe("number");
    expect(summary.totals.outflow).toBe(123.45);
    expect(summary.totals.inflow).toBe(3200);
    expect(summary.totals.net).toBe(3076.55);
    expect(summary.period.days).toBe(31);
  });

  it("excludes transfers, user exclusions and bookkeeping categories", async () => {
    const summary = await summarizeSpendingPeriod("u1", RANGE, repoOf([
      tx({ id: "spend", amountCents: -10000 }),
      tx({ id: "transfer", amountCents: -200000, isTransfer: true }),
      tx({ id: "manual", amountCents: -50000, excludedFromSpending: true }),
      tx({ id: "invest", amountCents: -100000, isSpendingCategory: false }),
    ]));

    expect(summary.totals.outflow).toBe(100);
    expect(summary.totals.transactionCount).toBe(1);
    expect(summary.meta.excludedTransfers).toBe(1);
    expect(summary.meta.excludedByUser).toBe(1);
    expect(summary.meta.excludedNonSpendingCategory).toBe(1);
  });

  it("splits discretionary from essential and leaves uncategorized out of both", async () => {
    const summary = await summarizeSpendingPeriod("u1", RANGE, repoOf([
      tx({ id: "coffee", amountCents: -2000, categoryId: "cat_coffee", categorySlug: "coffee", categoryName: "Coffee", isDiscretionary: true }),
      tx({ id: "rent", amountCents: -6000, categoryId: "cat_rent", categorySlug: "rent", categoryName: "Rent", isDiscretionary: false }),
      tx({ id: "mystery", amountCents: -2000, categoryId: null, categorySlug: null, categoryName: null, isDiscretionary: null }),
    ]));

    expect(summary.totals.outflow).toBe(100);
    expect(summary.discretionary.outflow).toBe(20);
    expect(summary.discretionary.share).toBe(0.2);
    expect(summary.essential.outflow).toBe(60);
    expect(summary.uncategorized.outflow).toBe(20);
    expect(summary.discretionary.outflow + summary.essential.outflow + summary.uncategorized.outflow).toBe(summary.totals.outflow);
  });

  it("returns null savings rate when there is no income", async () => {
    const summary = await summarizeSpendingPeriod("u1", RANGE, repoOf([tx({ id: "a", amountCents: -5000 })]));
    expect(summary.totals.savingsRate).toBeNull();
    expect(Number.isFinite(summary.totals.outflow)).toBe(true);
  });

  it("computes a savings rate when income is present", async () => {
    const summary = await summarizeSpendingPeriod("u1", RANGE, repoOf([
      tx({ id: "in", amountCents: 400000, categorySlug: "paycheck", isDiscretionary: false }),
      tx({ id: "out", amountCents: -300000 }),
    ]));
    expect(summary.totals.savingsRate).toBe(0.25);
  });

  it("ranks categories and merchants by outflow", async () => {
    const summary = await summarizeSpendingPeriod("u1", RANGE, repoOf([
      tx({ id: "a", amountCents: -1000, categoryId: "c1", categoryName: "Coffee", merchantId: "m1", merchantDisplayName: "Blue Bottle" }),
      tx({ id: "b", amountCents: -1500, categoryId: "c1", categoryName: "Coffee", merchantId: "m1", merchantDisplayName: "Blue Bottle" }),
      tx({ id: "c", amountCents: -9000, categoryId: "c2", categoryName: "Groceries", merchantId: "m2", merchantDisplayName: "Costco" }),
    ]));

    expect(summary.byCategory[0].name).toBe("Groceries");
    expect(summary.byCategory[1].name).toBe("Coffee");
    expect(summary.byCategory[1].transactionCount).toBe(2);
    expect(summary.topMerchants[0].displayName).toBe("Costco");
    expect(summary.topMerchants[1].outflow).toBe(25);
    expect(summary.byCategory.reduce((total, category) => total + category.share, 0)).toBeCloseTo(1, 4);
  });

  it("flags a thin window instead of pretending numbers are meaningful", async () => {
    const thin = await summarizeSpendingPeriod("u1", RANGE, repoOf([tx({ id: "a", amountCents: -500 })]));
    expect(thin.coverage.isThin).toBe(true);
    const many = Array.from({ length: 25 }, (_, i) => tx({ id: `t${i}`, amountCents: -500 }));
    const full = await summarizeSpendingPeriod("u1", RANGE, repoOf(many));
    expect(full.coverage.isThin).toBe(false);
  });

  it("reads the tax reserve from the ledger when available", async () => {
    const repo: MoneyRepository = {
      ...repoOf([tx({ id: "a", amountCents: -1000 })]),
      async getTaxReserveContributed() {
        return 125000;
      },
    };
    const summary = await summarizeSpendingPeriod("u1", RANGE, repo);
    expect(summary.taxReserve).toEqual({ contributed: 1250 });
  });

  it("returns a valid empty summary rather than throwing", async () => {
    const summary = await summarizeSpendingPeriod("u1", RANGE, repoOf([], 0));
    expect(summary.totals.outflow).toBe(0);
    expect(summary.totals.savingsRate).toBeNull();
    expect(summary.byCategory).toEqual([]);
    expect(summary.coverage.earliestTransaction).toBeNull();
    expect(summary.coverage.isThin).toBe(true);
  });
});
