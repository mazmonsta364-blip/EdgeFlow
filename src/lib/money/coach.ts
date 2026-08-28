import type { OverlapGroup, RecurringSeries } from "./recurring";
import type { SpendingPeriodSummary } from "./types";

export type InsightKind =
  | "CATEGORY_TREND"
  | "SUBSCRIPTION_OVERLAP"
  | "PRICE_INCREASE"
  | "LAPSED_RECURRING"
  | "RECURRING_LOAD"
  | "SAVINGS_RATE"
  | "TOP_MERCHANT"
  | "DATA_QUALITY";

export type Dependency = "categories" | "income" | "recurring" | "history" | "none";
export type Severity = "INFO" | "NOTABLE" | "ATTENTION";

export interface Insight {
  kind: InsightKind;
  dependency: Dependency;
  severity: Severity;
  headline: string;
  facts: Record<string, string | number>;
  weight: number;
}

export interface SuppressedInsight {
  kind: InsightKind;
  dependency: Dependency;
  reason: string;
}

export interface CoachBrief {
  insights: Insight[];
  suppressed: SuppressedInsight[];
  dataQuality: {
    uncategorizedShare: number;
    hasIncome: boolean;
    hasPriorPeriod: boolean;
    hasRecurring: boolean;
    isThin: boolean;
    categoryClaimsAllowed: boolean;
  };
}

export interface CoachInput {
  current: SpendingPeriodSummary;
  prior?: SpendingPeriodSummary | null;
  recurring?: RecurringSeries[];
  overlaps?: OverlapGroup[];
}

export interface CoachOptions {
  maxUncategorizedShare?: number;
  minTrendDollars?: number;
  minTrendShare?: number;
  maxInsights?: number;
}

const DEFAULTS = {
  maxUncategorizedShare: 0.2,
  minTrendDollars: 50,
  minTrendShare: 0.15,
  maxInsights: 6,
};

function money(value: number): string {
  return `$${Math.abs(value).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

function pct(value: number): string {
  return `${Math.round(Math.abs(value) * 100)}%`;
}

export function generateCoachBrief(
  input: CoachInput,
  options: CoachOptions = {},
): CoachBrief {
  const opts = { ...DEFAULTS, ...options };
  const { current, prior, recurring = [], overlaps = [] } = input;
  const activeRecurring = recurring.filter((item) => item.isActive);

  const dataQuality = {
    uncategorizedShare: current.uncategorized.share,
    hasIncome: current.totals.inflow > 0,
    hasPriorPeriod: Boolean(prior && prior.totals.transactionCount > 0),
    hasRecurring: activeRecurring.length > 0,
    isThin: current.coverage.isThin,
    categoryClaimsAllowed:
      !current.coverage.isThin && current.uncategorized.share <= opts.maxUncategorizedShare,
  };

  const insights: Insight[] = [];
  const suppressed: SuppressedInsight[] = [];

  if (current.coverage.isThin) {
    insights.push({
      kind: "DATA_QUALITY",
      dependency: "none",
      severity: "INFO",
      headline: `Only ${current.totals.transactionCount} transactions so far. Import more history for a fuller picture.`,
      facts: { transactionCount: current.totals.transactionCount },
      weight: Number.MAX_SAFE_INTEGER,
    });
  } else if (current.uncategorized.share > opts.maxUncategorizedShare) {
    insights.push({
      kind: "DATA_QUALITY",
      dependency: "none",
      severity: "NOTABLE",
      headline: `${pct(current.uncategorized.share)} of your spending isn't categorized yet (${money(current.uncategorized.outflow)}). Sorting those unlocks the rest of these insights.`,
      facts: {
        uncategorizedShare: current.uncategorized.share,
        uncategorizedOutflow: current.uncategorized.outflow,
        transactionCount: current.uncategorized.transactionCount,
      },
      weight: Number.MAX_SAFE_INTEGER - 1,
    });
  }

  if (!dataQuality.categoryClaimsAllowed) {
    suppressed.push({
      kind: "CATEGORY_TREND",
      dependency: "categories",
      reason: current.coverage.isThin
        ? "Not enough transactions yet to compare categories."
        : `Too much spending is uncategorized (${pct(current.uncategorized.share)}) to trust a category comparison.`,
    });
  } else if (!dataQuality.hasPriorPeriod) {
    suppressed.push({
      kind: "CATEGORY_TREND",
      dependency: "history",
      reason: "No previous period to compare against yet.",
    });
  } else {
    const priorByCategory = new Map(
      prior!.byCategory.map((category) => [category.categoryId ?? "__uncategorized__", category]),
    );

    for (const category of current.byCategory) {
      if (!category.categoryId) continue;
      const before = priorByCategory.get(category.categoryId);
      if (!before) continue;

      const delta = category.outflow - before.outflow;
      const relative = before.outflow > 0 ? delta / before.outflow : 0;

      if (Math.abs(delta) < opts.minTrendDollars) continue;
      if (Math.abs(relative) < opts.minTrendShare) continue;

      insights.push({
        kind: "CATEGORY_TREND",
        dependency: "categories",
        severity: delta > 0 ? "NOTABLE" : "INFO",
        headline:
          delta > 0
            ? `${category.name} is up ${money(delta)} from last period (${money(before.outflow)} to ${money(category.outflow)}).`
            : `${category.name} is down ${money(delta)} from last period (${money(before.outflow)} to ${money(category.outflow)}).`,
        facts: {
          category: category.name,
          previous: before.outflow,
          current: category.outflow,
          change: Math.round(delta * 100) / 100,
          changeShare: Math.round(relative * 1000) / 1000,
        },
        weight: Math.abs(delta),
      });
    }
  }

  for (const group of overlaps) {
    insights.push({
      kind: "SUBSCRIPTION_OVERLAP",
      dependency: "recurring",
      severity: "NOTABLE",
      headline: `${group.services.length} ${group.categorySlug} services running at once, ${money(group.combinedMonthly)} a month combined.`,
      facts: {
        category: group.categorySlug,
        count: group.services.length,
        combinedMonthly: group.combinedMonthly,
        services: group.services.map((service) => service.displayName).join(", "),
      },
      weight: group.combinedMonthly * 12,
    });
  }

  for (const item of activeRecurring) {
    if (!item.priceChange || item.priceChange.percent <= 0) continue;
    insights.push({
      kind: "PRICE_INCREASE",
      dependency: "recurring",
      severity: "NOTABLE",
      headline: `${item.displayName} went from ${money(item.priceChange.from)} to ${money(item.priceChange.to)}.`,
      facts: {
        merchant: item.displayName,
        from: item.priceChange.from,
        to: item.priceChange.to,
        changeShare: item.priceChange.percent,
      },
      weight: (item.priceChange.to - item.priceChange.from) * 12,
    });
  }

  const lapsed = recurring.filter((item) => !item.isActive);
  if (lapsed.length > 0) {
    const total = lapsed.reduce((sum, item) => sum + item.monthlyEquivalent, 0);
    insights.push({
      kind: "LAPSED_RECURRING",
      dependency: "recurring",
      severity: "INFO",
      headline: `${lapsed.length} recurring ${lapsed.length === 1 ? "charge has" : "charges have"} stopped, worth ${money(total)} a month. Cancelled, or a card that expired.`,
      facts: {
        count: lapsed.length,
        monthlyTotal: Math.round(total * 100) / 100,
        merchants: lapsed.map((item) => item.displayName).join(", "),
      },
      weight: total * 6,
    });
  }

  if (dataQuality.hasRecurring) {
    const recurringMonthly = activeRecurring.reduce((sum, item) => sum + item.monthlyEquivalent, 0);
    if (dataQuality.hasIncome) {
      const share = recurringMonthly / current.totals.inflow;
      insights.push({
        kind: "RECURRING_LOAD",
        dependency: "income",
        severity: share > 0.3 ? "ATTENTION" : "INFO",
        headline: `${money(recurringMonthly)} a month is committed to recurring charges, ${pct(share)} of what came in.`,
        facts: {
          recurringMonthly: Math.round(recurringMonthly * 100) / 100,
          incomeShare: Math.round(share * 1000) / 1000,
          count: activeRecurring.length,
        },
        weight: recurringMonthly * 12,
      });
    } else {
      suppressed.push({
        kind: "RECURRING_LOAD",
        dependency: "income",
        reason: "No income recorded in this period, so there is nothing to compare recurring charges against.",
      });
    }
  }

  if (!dataQuality.hasIncome) {
    suppressed.push({
      kind: "SAVINGS_RATE",
      dependency: "income",
      reason: "No income recorded in this period.",
    });
  } else if (current.totals.savingsRate !== null) {
    const rate = current.totals.savingsRate;
    const priorRate = prior?.totals.savingsRate ?? null;
    const headline =
      priorRate !== null && Math.abs(rate - priorRate) >= 0.05
        ? rate > priorRate
          ? `You kept ${pct(rate)} of what came in, up from ${pct(priorRate)}.`
          : `You kept ${pct(rate)} of what came in, down from ${pct(priorRate)}.`
        : `You kept ${pct(rate)} of what came in this period.`;

    insights.push({
      kind: "SAVINGS_RATE",
      dependency: "income",
      severity: rate < 0 ? "ATTENTION" : "INFO",
      headline,
      facts: {
        savingsRate: rate,
        priorSavingsRate: priorRate ?? "n/a",
        inflow: current.totals.inflow,
        outflow: current.totals.outflow,
      },
      weight: Math.abs(current.totals.net),
    });
  }

  const top = current.topMerchants[0];
  if (top && current.totals.outflow > 0 && top.outflow / current.totals.outflow > 0.15) {
    insights.push({
      kind: "TOP_MERCHANT",
      dependency: "none",
      severity: "INFO",
      headline: `${top.displayName} was ${pct(top.outflow / current.totals.outflow)} of your spending, ${money(top.outflow)} across ${top.transactionCount} charges.`,
      facts: {
        merchant: top.displayName,
        outflow: top.outflow,
        transactionCount: top.transactionCount,
        share: Math.round((top.outflow / current.totals.outflow) * 1000) / 1000,
      },
      weight: top.outflow,
    });
  }

  const severityRank: Record<Severity, number> = { ATTENTION: 0, NOTABLE: 1, INFO: 2 };
  const ordered = insights
    .sort((a, b) => {
      if (a.kind === "DATA_QUALITY" || b.kind === "DATA_QUALITY") return b.weight - a.weight;
      const bySeverity = severityRank[a.severity] - severityRank[b.severity];
      return bySeverity !== 0 ? bySeverity : b.weight - a.weight;
    })
    .slice(0, opts.maxInsights);

  return { insights: ordered, suppressed, dataQuality };
}

export function allowedFigures(insights: Insight[]): Set<string> {
  const out = new Set<string>();
  for (const insight of insights) {
    for (const value of Object.values(insight.facts)) {
      if (typeof value !== "number") continue;
      const abs = Math.abs(value);
      out.add(String(Math.round(abs)));
      out.add(abs.toFixed(2));
      out.add(Math.round(abs).toLocaleString("en-US"));
      if (abs <= 1) out.add(String(Math.round(abs * 100)));
    }
  }
  return out;
}
