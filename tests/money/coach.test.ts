import { describe, expect, it } from "vitest";
import { generateCoachBrief } from "../../src/lib/money/coach";
import {
  containsUnknownFigures,
  narrateBrief,
} from "../../src/lib/money/coach-narrate";
import type { OverlapGroup, RecurringSeries } from "../../src/lib/money/recurring";
import type { SpendingPeriodSummary } from "../../src/lib/money/types";

interface SummaryOverrides {
  byCategory?: SpendingPeriodSummary["byCategory"];
  topMerchants?: SpendingPeriodSummary["topMerchants"];
  inflow?: number;
  outflow?: number;
  savingsRate?: number | null;
  transactionCount?: number;
  uncatShare?: number;
  uncatOutflow?: number;
  uncatCount?: number;
  isThin?: boolean;
}

function summary(overrides: SummaryOverrides = {}): SpendingPeriodSummary {
  const byCategory = overrides.byCategory ?? [];
  const outflow = overrides.outflow ?? byCategory.reduce((sum, category) => sum + category.outflow, 0);
  const inflow = overrides.inflow ?? 5000;

  return {
    period: { start: "2026-06-01", end: "2026-06-30", days: 30 },
    totals: {
      inflow,
      outflow,
      net: inflow - outflow,
      savingsRate: overrides.savingsRate !== undefined ? overrides.savingsRate : 0.3,
      transactionCount: overrides.transactionCount ?? 80,
    },
    discretionary: { outflow: 0, share: 0 },
    essential: { outflow: 0, share: 0 },
    uncategorized: {
      outflow: overrides.uncatOutflow ?? 0,
      share: overrides.uncatShare ?? 0,
      transactionCount: overrides.uncatCount ?? 0,
    },
    byCategory,
    topMerchants: overrides.topMerchants ?? [],
    taxReserve: null,
    coverage: {
      accountCount: 2,
      earliestTransaction: "2026-06-01",
      latestTransaction: "2026-06-30",
      isThin: overrides.isThin ?? false,
    },
    meta: {
      generatedAt: "",
      excludedTransfers: 0,
      excludedByUser: 0,
      excludedNonSpendingCategory: 0,
    },
  };
}

function category(categoryId: string, name: string, outflow: number) {
  return {
    categoryId,
    slug: name.toLowerCase(),
    name,
    isDiscretionary: true,
    outflow,
    share: 0,
    transactionCount: 5,
  };
}

function series(options: {
  name: string;
  monthly: number;
  slug?: string | null;
  isActive?: boolean;
  priceChange?: RecurringSeries["priceChange"];
}): RecurringSeries {
  return {
    merchantKey: options.name,
    merchantId: null,
    displayName: options.name,
    categoryId: null,
    categorySlug: options.slug ?? null,
    cadence: "MONTHLY",
    medianIntervalDays: 30,
    occurrences: 4,
    transactionIds: [],
    averageAmount: options.monthly,
    lastAmount: options.monthly,
    monthlyEquivalent: options.monthly,
    amountStability: "FIXED",
    firstSeen: "2026-03-01",
    lastSeen: "2026-06-01",
    nextExpected: "2026-07-01",
    isActive: options.isActive ?? true,
    confidence: 0.9,
    priceChange: options.priceChange ?? null,
  };
}

describe("category trends", () => {
  it("reports a trend when categorization is clean", () => {
    const brief = generateCoachBrief({
      current: summary({ byCategory: [category("c1", "Dining", 700)] }),
      prior: summary({ byCategory: [category("c1", "Dining", 500)] }),
    });

    const trend = brief.insights.find((insight) => insight.kind === "CATEGORY_TREND");
    expect(trend).toBeDefined();
    expect(trend!.headline).toContain("Dining");
    expect(trend!.headline).toContain("$200");
    expect(brief.dataQuality.categoryClaimsAllowed).toBe(true);
  });

  it("ignores changes below the materiality floor", () => {
    const brief = generateCoachBrief({
      current: summary({ byCategory: [category("c1", "Dining", 520)] }),
      prior: summary({ byCategory: [category("c1", "Dining", 500)] }),
    });
    expect(brief.insights.filter((insight) => insight.kind === "CATEGORY_TREND")).toHaveLength(0);
  });
});

describe("self-gating", () => {
  it("refuses to claim a trend when too much spending is uncategorized", () => {
    const brief = generateCoachBrief({
      current: summary({
        byCategory: [category("c1", "Dining", 700)],
        uncatShare: 0.35,
        uncatOutflow: 400,
        uncatCount: 30,
      }),
      prior: summary({ byCategory: [category("c1", "Dining", 500)] }),
    });

    expect(brief.insights.filter((insight) => insight.kind === "CATEGORY_TREND")).toHaveLength(0);
    expect(brief.dataQuality.categoryClaimsAllowed).toBe(false);

    const suppressed = brief.suppressed.find((item) => item.kind === "CATEGORY_TREND");
    expect(suppressed).toBeDefined();
    expect(suppressed!.reason).toContain("35%");
    expect(brief.insights.find((insight) => insight.kind === "DATA_QUALITY")).toBeDefined();
  });

  it("suppresses trends when there is no prior period", () => {
    const brief = generateCoachBrief({
      current: summary({ byCategory: [category("c1", "Dining", 700)] }),
    });
    expect(brief.insights.filter((insight) => insight.kind === "CATEGORY_TREND")).toHaveLength(0);
    expect(brief.suppressed.some((item) => item.dependency === "history")).toBe(true);
  });

  it("suppresses trends on thin data and names the transaction count", () => {
    const brief = generateCoachBrief({
      current: summary({
        byCategory: [category("c1", "Dining", 700)],
        isThin: true,
        transactionCount: 6,
      }),
      prior: summary({ byCategory: [category("c1", "Dining", 500)] }),
    });

    expect(brief.dataQuality.categoryClaimsAllowed).toBe(false);
    expect(brief.insights.find((insight) => insight.kind === "DATA_QUALITY")!.headline).toContain("6");
  });

  it("suppresses income-dependent insights when no income is recorded", () => {
    const brief = generateCoachBrief({
      current: summary({
        inflow: 0,
        savingsRate: null,
        byCategory: [category("c1", "Dining", 700)],
      }),
      recurring: [series({ name: "Netflix", monthly: 15.49 })],
    });

    expect(brief.insights.filter((insight) => insight.kind === "SAVINGS_RATE")).toHaveLength(0);
    expect(brief.insights.filter((insight) => insight.kind === "RECURRING_LOAD")).toHaveLength(0);
    expect(brief.suppressed.filter((item) => item.dependency === "income")).toHaveLength(2);
  });

  it("still delivers recurring insights when categorization is poor", () => {
    const overlap: OverlapGroup = {
      categorySlug: "streaming",
      combinedMonthly: 43.47,
      services: [
        series({ name: "Netflix", monthly: 15.49 }),
        series({ name: "Hulu", monthly: 17.99 }),
        series({ name: "Disney+", monthly: 9.99 }),
      ],
    };

    const brief = generateCoachBrief({
      current: summary({ uncatShare: 0.5, uncatOutflow: 900, byCategory: [] }),
      prior: summary({ byCategory: [] }),
      recurring: [
        series({
          name: "Netflix",
          monthly: 15.49,
          priceChange: { from: 15.49, to: 17.99, percent: 0.16 },
        }),
      ],
      overlaps: [overlap],
    });

    expect(brief.insights.find((insight) => insight.kind === "PRICE_INCREASE")).toBeDefined();
    expect(brief.insights.find((insight) => insight.kind === "SUBSCRIPTION_OVERLAP")).toBeDefined();
    expect(brief.insights.filter((insight) => insight.kind === "CATEGORY_TREND")).toHaveLength(0);
  });
});

describe("tone", () => {
  it("never editorializes, even on an alarming period", () => {
    const brief = generateCoachBrief({
      current: summary({
        byCategory: [category("c1", "Dining", 1500)],
        inflow: 1000,
        savingsRate: -0.5,
      }),
      prior: summary({ byCategory: [category("c1", "Dining", 500)] }),
      recurring: [series({ name: "Netflix", monthly: 15.49 })],
    });

    const banned = [
      "overspent",
      "too much",
      "you should",
      "bad",
      "wasteful",
      "unfortunately",
      "great job",
      "well done",
      "concerning",
    ];

    for (const insight of brief.insights) {
      for (const word of banned) {
        expect(insight.headline.toLowerCase()).not.toContain(word);
      }
    }
  });

  it("surfaces the most urgent insight first", () => {
    const brief = generateCoachBrief({
      current: summary({
        inflow: 1000,
        outflow: 1500,
        savingsRate: -0.5,
        byCategory: [category("c1", "Dining", 1500)],
      }),
      prior: summary({ byCategory: [category("c1", "Dining", 1400)] }),
    });

    const real = brief.insights.filter((insight) => insight.kind !== "DATA_QUALITY");
    expect(real[0].severity).toBe("ATTENTION");
  });
});

describe("narration guard", () => {
  it("accepts only figures that were supplied", () => {
    const allowed = new Set(["200", "700", "500"]);
    expect(containsUnknownFigures("Dining rose by 200, from 500 to 700.", allowed)).toBe(false);
    expect(containsUnknownFigures("Dining rose 200, about 40% of your budget.", allowed)).toBe(true);
  });

  it("discards a narration containing an invented number", async () => {
    const brief = generateCoachBrief({
      current: summary({ byCategory: [category("c1", "Dining", 700)] }),
      prior: summary({ byCategory: [category("c1", "Dining", 500)] }),
    });

    const result = await narrateBrief(
      brief,
      async () => "Dining is up $200, putting you 47% above the national average of $1,842.",
    );

    expect(result.source).toBe("fallback");
    expect(result.rejectedReason).toBe("invented_figures");
    expect(result.text).toContain("Dining");
  });

  it("keeps a narration that only uses supplied figures", async () => {
    const brief = generateCoachBrief({
      current: summary({ byCategory: [category("c1", "Dining", 700)] }),
      prior: summary({ byCategory: [category("c1", "Dining", 500)] }),
    });

    const result = await narrateBrief(
      brief,
      async () => "Dining went from $500 to $700 this period, a change of $200.",
    );

    expect(result.source).toBe("model");
  });

  it("falls back silently when the model errors", async () => {
    const brief = generateCoachBrief({
      current: summary({ byCategory: [category("c1", "Dining", 700)] }),
      prior: summary({ byCategory: [category("c1", "Dining", 500)] }),
    });

    const result = await narrateBrief(brief, async () => {
      throw new Error("model down");
    });

    expect(result.source).toBe("fallback");
    expect(result.rejectedReason).toBe("model_error");
    expect(result.text.length).toBeGreaterThan(0);
  });

  it("produces nothing when there is nothing to say", async () => {
    const brief = generateCoachBrief({
      current: summary({ byCategory: [], topMerchants: [], inflow: 0, savingsRate: null }),
    });
    const result = await narrateBrief(brief, async () => "should not be reached");
    expect(result.text).toBe("");
  });
});
