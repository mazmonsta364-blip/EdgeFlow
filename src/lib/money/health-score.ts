import type { SpendingPeriodSummary } from "./types";

export type HealthBand = "CRITICAL" | "AT_RISK" | "BUILDING" | "HEALTHY" | "OPTIMIZED";

export interface SubScore {
  key: string;
  label: string;
  score: number;
  band: HealthBand;
  primaryAction: string;
  rationale: string;
  weight: number;
}

export interface SuppressedSubScore {
  key: string;
  label: string;
  reason: string;
}

export interface HealthScore {
  composite: number;
  band: HealthBand;
  subScores: SubScore[];
  suppressed: SuppressedSubScore[];
  isInsufficient: boolean;
  insufficientReason: string | null;
  computedAt: string;
}

export interface HealthScoreInput {
  summary: SpendingPeriodSummary;
  prior?: SpendingPeriodSummary | null;
  totalMonthlyRecurring?: number;
  taxReserveContributed?: number | null;
  estimatedTaxLiability?: number | null;
}

export interface HealthScoreOptions {
  minSubScores?: number;
  healthyDiscretionaryShare?: number;
  healthySavingsRate?: number;
  healthyRecurringLoad?: number;
}

const DEFAULTS: Required<HealthScoreOptions> = {
  minSubScores: 2,
  healthyDiscretionaryShare: 0.5,
  healthySavingsRate: 0.2,
  healthyRecurringLoad: 0.3,
};

export const BAND_LABEL: Record<HealthBand, string> = {
  CRITICAL: "Critical",
  AT_RISK: "At Risk",
  BUILDING: "Building",
  HEALTHY: "Healthy",
  OPTIMIZED: "Optimized",
};

export function toBand(score: number): HealthBand {
  if (score >= 85) return "OPTIMIZED";
  if (score >= 70) return "HEALTHY";
  if (score >= 55) return "BUILDING";
  if (score >= 40) return "AT_RISK";
  return "CRITICAL";
}

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function pct(n: number): string {
  return `${Math.round(n * 100)}%`;
}

function isSuppressed(score: SubScore | SuppressedSubScore): score is SuppressedSubScore {
  return !("score" in score);
}

function computeSpendingControl(
  summary: SpendingPeriodSummary,
  opts: Required<HealthScoreOptions>,
): SubScore | SuppressedSubScore {
  const { discretionary, totals, coverage, uncategorized } = summary;

  if (coverage.isThin) {
    return {
      key: "spending_control",
      label: "Spending Control",
      reason: "Not enough transactions to measure spending patterns.",
    };
  }

  if (uncategorized.share > 0.3) {
    return {
      key: "spending_control",
      label: "Spending Control",
      reason: `${pct(uncategorized.share)} of spending is uncategorized. Categorize those first.`,
    };
  }

  if (totals.outflow <= 0) {
    return {
      key: "spending_control",
      label: "Spending Control",
      reason: "No spending recorded this period.",
    };
  }

  const share = discretionary.share;
  const benchmark = opts.healthyDiscretionaryShare;
  const raw =
    share <= benchmark
      ? 75 + ((benchmark - share) / benchmark) * 25
      : 75 * (1 - (share - benchmark) / (1 - benchmark));
  const score = clamp(raw);

  return {
    key: "spending_control",
    label: "Spending Control",
    score,
    band: toBand(score),
    rationale: `${pct(share)} of spending is discretionary.`,
    primaryAction:
      share > benchmark
        ? "Review your top discretionary categories and identify one to reduce."
        : "Spending mix looks healthy.",
    weight: 2,
  };
}

function computeSavingsRate(
  summary: SpendingPeriodSummary,
  opts: Required<HealthScoreOptions>,
): SubScore | SuppressedSubScore {
  if (!summary.totals.inflow) {
    return {
      key: "savings_rate",
      label: "Savings Rate",
      reason: "No income recorded this period. Connect your primary bank account.",
    };
  }

  const rate = summary.totals.savingsRate;
  if (rate === null) {
    return {
      key: "savings_rate",
      label: "Savings Rate",
      reason: "Savings rate could not be computed.",
    };
  }

  const benchmark = opts.healthySavingsRate;
  let raw: number;
  if (rate >= benchmark) raw = 85 + Math.min(15, (rate - benchmark) * 100);
  else if (rate >= 0) raw = 50 + (rate / benchmark) * 35;
  else raw = Math.max(0, 50 + rate * 100);
  const score = clamp(raw);

  return {
    key: "savings_rate",
    label: "Savings Rate",
    score,
    band: toBand(score),
    rationale: `You kept ${pct(rate)} of what came in.`,
    primaryAction:
      rate < 0
        ? "Spending exceeds income. Identify the largest discretionary categories to cut."
        : rate < benchmark
          ? `Increase your savings rate toward ${pct(benchmark)}.`
          : "Savings rate is healthy.",
    weight: 3,
  };
}

function computeRecurringLoad(
  summary: SpendingPeriodSummary,
  totalMonthlyRecurring: number,
  opts: Required<HealthScoreOptions>,
): SubScore | SuppressedSubScore {
  if (!summary.totals.inflow) {
    return {
      key: "recurring_load",
      label: "Recurring Load",
      reason: "No income recorded. Recurring load cannot be expressed as a share of income.",
    };
  }

  if (totalMonthlyRecurring <= 0) {
    return {
      key: "recurring_load",
      label: "Recurring Load",
      reason: "No recurring charges detected yet. Import 3+ months of history.",
    };
  }

  const load = totalMonthlyRecurring / summary.totals.inflow;
  const benchmark = opts.healthyRecurringLoad;
  let raw: number;
  if (load <= 0.2) raw = 100;
  else if (load <= benchmark) raw = 100 - ((load - 0.2) / (benchmark - 0.2)) * 30;
  else if (load <= 0.5) raw = 70 - ((load - benchmark) / (0.5 - benchmark)) * 70;
  else raw = 0;
  const score = clamp(raw);

  return {
    key: "recurring_load",
    label: "Recurring Load",
    score,
    band: toBand(score),
    rationale: `${pct(load)} of income is committed to recurring charges.`,
    primaryAction:
      load > benchmark
        ? "Review recurring charges. Cancel or downsize any you no longer use."
        : "Recurring load is manageable.",
    weight: 2,
  };
}

function computeDebtAwareness(summary: SpendingPeriodSummary): SubScore | SuppressedSubScore {
  if (!summary.totals.inflow) {
    return {
      key: "debt_awareness",
      label: "Debt Management",
      reason: "No income recorded. Debt load cannot be expressed as a share of income.",
    };
  }

  const debtOutflow = summary.byCategory
    .filter((category) => category.slug === "debt-payment" || category.slug === "credit-card-payment")
    .reduce((sum, category) => sum + category.outflow, 0);
  const debtShare = debtOutflow / summary.totals.inflow;

  if (debtOutflow === 0) {
    return {
      key: "debt_awareness",
      label: "Debt Management",
      score: 85,
      band: "HEALTHY",
      rationale: "No debt payments recorded this period.",
      primaryAction: "Keep tracking.",
      weight: 1,
    };
  }

  const raw =
    debtShare <= 0.15
      ? 85 + (0.15 - debtShare) * (15 / 0.15)
      : debtShare <= 0.4
        ? 85 - ((debtShare - 0.15) / 0.25) * 85
        : 0;
  const score = clamp(raw);

  return {
    key: "debt_awareness",
    label: "Debt Management",
    score,
    band: toBand(score),
    rationale: `${pct(debtShare)} of income goes to debt payments.`,
    primaryAction:
      debtShare > 0.15
        ? "Focus extra payments on the highest-interest debt first."
        : "Debt load is manageable.",
    weight: 2,
  };
}

function computeTaxReadiness(
  taxReserveContributed: number | null | undefined,
  estimatedTaxLiability: number | null | undefined,
): SubScore | SuppressedSubScore {
  if (taxReserveContributed === null || taxReserveContributed === undefined) {
    return {
      key: "tax_readiness",
      label: "Tax Readiness",
      reason: "Tax Wallet not connected. Enable Tax Wallet to track your reserve.",
    };
  }

  if (!estimatedTaxLiability || estimatedTaxLiability <= 0) {
    return {
      key: "tax_readiness",
      label: "Tax Readiness",
      score: 65,
      band: "BUILDING",
      rationale: `$${taxReserveContributed.toLocaleString("en-US", { maximumFractionDigits: 0 })} reserved. Run a tax estimate to see how it compares.`,
      primaryAction: "Run a tax estimate in Tax Wallet.",
      weight: 1,
    };
  }

  const coverage = taxReserveContributed / estimatedTaxLiability;
  const raw =
    coverage >= 1
      ? 100
      : coverage >= 0.75
        ? 75 + (coverage - 0.75) * (25 / 0.25)
        : coverage >= 0.5
          ? 50 + (coverage - 0.5) * (25 / 0.25)
          : coverage * 100;
  const score = clamp(raw);

  return {
    key: "tax_readiness",
    label: "Tax Readiness",
    score,
    band: toBand(score),
    rationale: `Reserve covers ${pct(coverage)} of estimated liability.`,
    primaryAction:
      coverage < 1
        ? "Increase your Tax Wallet reserve to cover the full estimated liability."
        : "Tax reserve is fully funded.",
    weight: 1,
  };
}

export function computeHealthScore(
  input: HealthScoreInput,
  options: HealthScoreOptions = {},
): HealthScore {
  const opts = { ...DEFAULTS, ...options };
  const candidates = [
    computeSpendingControl(input.summary, opts),
    computeSavingsRate(input.summary, opts),
    computeRecurringLoad(input.summary, input.totalMonthlyRecurring ?? 0, opts),
    computeDebtAwareness(input.summary),
    computeTaxReadiness(input.taxReserveContributed, input.estimatedTaxLiability),
  ];

  const subScores = candidates.filter((candidate): candidate is SubScore => !isSuppressed(candidate));
  const suppressed = candidates.filter(isSuppressed);

  if (subScores.length < opts.minSubScores) {
    return {
      composite: 0,
      band: "CRITICAL",
      subScores,
      suppressed,
      isInsufficient: true,
      insufficientReason:
        subScores.length === 0
          ? "Import your bank history and income to see your Financial Health Score."
          : `Only ${subScores.length} of ${opts.minSubScores} required data sources are available.`,
      computedAt: new Date().toISOString(),
    };
  }

  const totalWeight = subScores.reduce((sum, score) => sum + score.weight, 0);
  const composite = subScores.reduce((sum, score) => sum + score.score * score.weight, 0) / totalWeight;
  const rounded = clamp(composite);

  return {
    composite: rounded,
    band: toBand(rounded),
    subScores: subScores.sort((a, b) => a.score - b.score),
    suppressed,
    isInsufficient: false,
    insufficientReason: null,
    computedAt: new Date().toISOString(),
  };
}
