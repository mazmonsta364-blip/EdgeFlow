import { describe, expect, it } from "vitest";

import { computeHealthScore, toBand } from "../../src/lib/money/health-score";
import type { SpendingPeriodSummary } from "../../src/lib/money/types";

function summary(options: {
  inflow?: number;
  outflow?: number;
  discretionaryOutflow?: number;
  savingsRate?: number | null;
  uncatShare?: number;
  uncatOutflow?: number;
  isThin?: boolean;
  byCategory?: SpendingPeriodSummary["byCategory"];
} = {}): SpendingPeriodSummary {
  const outflow = options.outflow ?? 1000;
  const inflow = options.inflow ?? 0;
  const discretionaryOutflow = options.discretionaryOutflow ?? outflow * 0.4;

  return {
    period: { start: "2026-06-01", end: "2026-06-30", days: 30 },
    totals: {
      inflow,
      outflow,
      net: inflow - outflow,
      savingsRate:
        options.savingsRate !== undefined
          ? options.savingsRate
          : inflow > 0
            ? (inflow - outflow) / inflow
            : null,
      transactionCount: 80,
    },
    discretionary: { outflow: discretionaryOutflow, share: discretionaryOutflow / outflow },
    essential: { outflow: outflow * 0.6, share: 0.6 },
    uncategorized: {
      outflow: options.uncatOutflow ?? 0,
      share: options.uncatShare ?? 0,
      transactionCount: 0,
    },
    byCategory: options.byCategory ?? [],
    topMerchants: [],
    taxReserve: null,
    coverage: {
      accountCount: 2,
      earliestTransaction: "2026-06-01",
      latestTransaction: "2026-06-30",
      isThin: options.isThin ?? false,
    },
    meta: {
      generatedAt: "",
      excludedTransfers: 0,
      excludedByUser: 0,
      excludedNonSpendingCategory: 0,
    },
  };
}

describe("band thresholds", () => {
  it("covers the full 0-100 range", () => {
    expect(toBand(100)).toBe("OPTIMIZED");
    expect(toBand(85)).toBe("OPTIMIZED");
    expect(toBand(84)).toBe("HEALTHY");
    expect(toBand(70)).toBe("HEALTHY");
    expect(toBand(69)).toBe("BUILDING");
    expect(toBand(55)).toBe("BUILDING");
    expect(toBand(54)).toBe("AT_RISK");
    expect(toBand(40)).toBe("AT_RISK");
    expect(toBand(39)).toBe("CRITICAL");
    expect(toBand(0)).toBe("CRITICAL");
  });
});

describe("insufficient state", () => {
  it("signals insufficient when thin data and no income", () => {
    const health = computeHealthScore({ summary: summary({ isThin: true, inflow: 0 }) });
    expect(health.isInsufficient).toBe(true);
    expect(health.insufficientReason).toBeTruthy();
  });

  it("does not signal insufficient when enough sub-scores are computable", () => {
    const health = computeHealthScore({
      summary: summary({ inflow: 5000, outflow: 3000, discretionaryOutflow: 1000 }),
      totalMonthlyRecurring: 600,
    });
    expect(health.isInsufficient).toBe(false);
  });
});

describe("suppression", () => {
  it("suppresses savings_rate and recurring_load without income", () => {
    const health = computeHealthScore({
      summary: summary({ inflow: 0, outflow: 3000 }),
      totalMonthlyRecurring: 500,
    });
    expect(health.suppressed.some((score) => score.key === "savings_rate")).toBe(true);
    expect(health.suppressed.some((score) => score.key === "recurring_load")).toBe(true);
  });

  it("suppresses tax_readiness without Tax Wallet", () => {
    const health = computeHealthScore({
      summary: summary({ inflow: 5000, outflow: 3000 }),
      taxReserveContributed: null,
    });
    expect(health.suppressed.some((score) => score.key === "tax_readiness")).toBe(true);
  });

  it("suppresses spending_control on thin data", () => {
    const health = computeHealthScore({ summary: summary({ isThin: true, inflow: 5000, outflow: 1000 }) });
    expect(health.suppressed.some((score) => score.key === "spending_control")).toBe(true);
  });

  it("suppresses spending_control when too much is uncategorized", () => {
    const health = computeHealthScore({
      summary: summary({ inflow: 5000, outflow: 3000, uncatShare: 0.35, uncatOutflow: 1050 }),
    });
    const spendingControl = health.suppressed.find((score) => score.key === "spending_control");
    expect(spendingControl).toBeDefined();
    expect(spendingControl?.reason).toContain("35%");
  });
});

describe("tax readiness scoring", () => {
  it("scores 100 when reserve covers full liability", () => {
    const health = computeHealthScore({
      summary: summary({ inflow: 5000, outflow: 3000 }),
      taxReserveContributed: 2000,
      estimatedTaxLiability: 2000,
    });
    expect(health.subScores.find((score) => score.key === "tax_readiness")?.score).toBe(100);
  });

  it("scores below 50 when reserve covers under half", () => {
    const health = computeHealthScore({
      summary: summary({ inflow: 5000, outflow: 3000 }),
      taxReserveContributed: 400,
      estimatedTaxLiability: 2000,
    });
    expect(health.subScores.find((score) => score.key === "tax_readiness")?.score).toBeLessThan(50);
  });
});

describe("composite behavior", () => {
  it("a well-configured user scores Healthy or Optimized", () => {
    const health = computeHealthScore({
      summary: summary({ inflow: 5000, outflow: 3000, discretionaryOutflow: 1000 }),
      totalMonthlyRecurring: 600,
      taxReserveContributed: 800,
      estimatedTaxLiability: 1000,
    });
    expect(health.composite).toBeGreaterThanOrEqual(70);
    expect(["HEALTHY", "OPTIMIZED"]).toContain(health.band);
  });

  it("overspending drives savings rate to critical or at-risk", () => {
    const health = computeHealthScore({
      summary: summary({ inflow: 2000, outflow: 3000, discretionaryOutflow: 2000 }),
      totalMonthlyRecurring: 800,
    });
    const savingsRate = health.subScores.find((score) => score.key === "savings_rate");
    expect(savingsRate?.score).toBeLessThan(55);
    expect(["CRITICAL", "AT_RISK"]).toContain(savingsRate?.band);
  });

  it("sub-scores are ordered worst-first", () => {
    const health = computeHealthScore({
      summary: summary({ inflow: 5000, outflow: 4800, discretionaryOutflow: 3000 }),
      totalMonthlyRecurring: 2000,
    });
    const scores = health.subScores.map((score) => score.score);
    for (let i = 1; i < scores.length; i++) {
      expect(scores[i]).toBeGreaterThanOrEqual(scores[i - 1]);
    }
  });
});
