import { centsToNumber } from "./money";
import type { Cents } from "./types";

export interface Assumptions {
  savingsApy: number;
  etfAnnualReturn: number;
  debtApr: number;
  inflationRate: number;
  horizonsYears: number[];
}

export const DEFAULT_ASSUMPTIONS: Assumptions = {
  savingsApy: 0.04,
  etfAnnualReturn: 0.07,
  debtApr: 0.22,
  inflationRate: 0.03,
  horizonsYears: [1, 5, 10, 20],
};

export type ScenarioKind = "SAVINGS" | "ETF" | "DEBT_PAYDOWN" | "EMERGENCY_FUND";
export type ContributionMode = "ONE_TIME" | "MONTHLY";

export interface ScenarioResult {
  kind: ScenarioKind;
  label: string;
  horizonYears: number;
  rate: number;
  contributed: number;
  nominalValue: number;
  growth: number;
  realValue: number;
}

export interface OpportunityInput {
  amountCents: Cents;
  mode: ContributionMode;
  sourceLabel?: string;
  monthlyEssentialCents?: Cents;
}

export interface OpportunityResult {
  input: {
    amount: number;
    mode: ContributionMode;
    sourceLabel: string | null;
  };
  scenarios: ScenarioResult[];
  emergencyFundMonths: number | null;
  assumptions: Assumptions;
  disclaimer: string;
}

export const DISCLAIMER =
  "Projections, not predictions. They assume a constant rate of return and no " +
  "taxes or fees. Real returns vary and can be negative. Nothing here is " +
  "investment advice.";

export function monthlyRate(annualRate: number): number {
  return Math.pow(1 + annualRate, 1 / 12) - 1;
}

export function futureValueLumpSum(
  principalCents: Cents,
  annualRate: number,
  years: number,
): Cents {
  return Math.round(principalCents * Math.pow(1 + annualRate, years));
}

export function futureValueMonthlySeries(
  monthlyCents: Cents,
  annualRate: number,
  years: number,
): Cents {
  const months = Math.round(years * 12);
  if (months <= 0) return 0;

  const rate = monthlyRate(annualRate);
  if (rate === 0) return monthlyCents * months;

  return Math.round(monthlyCents * ((Math.pow(1 + rate, months) - 1) / rate));
}

export function toRealValue(
  nominalCents: Cents,
  inflationRate: number,
  years: number,
): Cents {
  return Math.round(nominalCents / Math.pow(1 + inflationRate, years));
}

const SCENARIO_LABELS: Record<ScenarioKind, string> = {
  SAVINGS: "High-yield savings",
  ETF: "Broad-market index fund",
  DEBT_PAYDOWN: "Paying down debt",
  EMERGENCY_FUND: "Emergency fund",
};

function buildScenario(
  kind: ScenarioKind,
  rate: number,
  input: OpportunityInput,
  years: number,
  assumptions: Assumptions,
): ScenarioResult {
  const contributedCents =
    input.mode === "MONTHLY"
      ? input.amountCents * Math.round(years * 12)
      : input.amountCents;

  const nominalCents =
    input.mode === "MONTHLY"
      ? futureValueMonthlySeries(input.amountCents, rate, years)
      : futureValueLumpSum(input.amountCents, rate, years);

  return {
    kind,
    label: SCENARIO_LABELS[kind],
    horizonYears: years,
    rate,
    contributed: centsToNumber(contributedCents),
    nominalValue: centsToNumber(nominalCents),
    growth: centsToNumber(nominalCents - contributedCents),
    realValue: centsToNumber(toRealValue(nominalCents, assumptions.inflationRate, years)),
  };
}

export function computeOpportunity(
  input: OpportunityInput,
  assumptions: Assumptions = DEFAULT_ASSUMPTIONS,
): OpportunityResult {
  const amountCents = Math.abs(Math.round(input.amountCents));
  const normalized: OpportunityInput = { ...input, amountCents };
  const scenarios: ScenarioResult[] = [];

  for (const years of assumptions.horizonsYears) {
    scenarios.push(buildScenario("SAVINGS", assumptions.savingsApy, normalized, years, assumptions));
    scenarios.push(buildScenario("ETF", assumptions.etfAnnualReturn, normalized, years, assumptions));
    scenarios.push(buildScenario("DEBT_PAYDOWN", assumptions.debtApr, normalized, years, assumptions));
  }

  let emergencyFundMonths: number | null = null;
  if (input.monthlyEssentialCents && input.monthlyEssentialCents > 0) {
    const oneYearCents = input.mode === "MONTHLY" ? amountCents * 12 : amountCents;
    emergencyFundMonths = Math.round((oneYearCents / input.monthlyEssentialCents) * 10) / 10;
  }

  return {
    input: {
      amount: centsToNumber(amountCents),
      mode: input.mode,
      sourceLabel: input.sourceLabel ?? null,
    },
    scenarios,
    emergencyFundMonths,
    assumptions,
    disclaimer: DISCLAIMER,
  };
}

export interface RedirectableSeries {
  displayName: string;
  monthlyEquivalent: number;
  isActive: boolean;
}

export function redirectRecurring(
  series: RedirectableSeries,
  assumptions: Assumptions = DEFAULT_ASSUMPTIONS,
  monthlyEssentialCents?: Cents,
): OpportunityResult | null {
  if (!series.isActive || series.monthlyEquivalent <= 0) return null;

  return computeOpportunity(
    {
      amountCents: Math.round(series.monthlyEquivalent * 100),
      mode: "MONTHLY",
      sourceLabel: series.displayName,
      monthlyEssentialCents,
    },
    assumptions,
  );
}

export function headlineScenario(result: OpportunityResult): ScenarioResult | null {
  if (result.scenarios.length === 0) return null;
  const maxHorizon = Math.max(...result.scenarios.map((scenario) => scenario.horizonYears));
  return (
    result.scenarios
      .filter((scenario) => scenario.horizonYears === maxHorizon)
      .sort((a, b) => b.nominalValue - a.nominalValue)[0] ?? null
  );
}

export function validateAssumptions(input: Partial<Assumptions>): string[] {
  const errors: string[] = [];
  const rateFields: Array<[keyof Assumptions, string]> = [
    ["savingsApy", "Savings rate"],
    ["etfAnnualReturn", "Investment return"],
    ["debtApr", "Debt rate"],
    ["inflationRate", "Inflation"],
  ];

  for (const [field, label] of rateFields) {
    const value = input[field];
    if (value === undefined) continue;
    if (typeof value !== "number" || !Number.isFinite(value)) {
      errors.push(`${label} must be a number.`);
    } else if (value < -0.5 || value > 1) {
      errors.push(`${label} must be between -50% and 100%.`);
    }
  }

  if (input.horizonsYears) {
    if (!Array.isArray(input.horizonsYears) || input.horizonsYears.length === 0) {
      errors.push("Choose at least one time horizon.");
    } else if (input.horizonsYears.some((years) => !Number.isFinite(years) || years <= 0 || years > 50)) {
      errors.push("Time horizons must be between 1 and 50 years.");
    }
  }

  return errors;
}
