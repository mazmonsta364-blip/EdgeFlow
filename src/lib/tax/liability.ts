import type { TaxYearSummary } from "./aggregation";

export type FilingStatus = "SINGLE" | "MARRIED_JOINT" | "MARRIED_SEPARATE" | "HEAD_OF_HOUSEHOLD";

export interface TaxYearProfileInput {
  taxYear: number;
  filingStatus: FilingStatus;
  stateCode: string | null;
  estimatedOtherIncome: number;
  priorYearTotalTax: number | null;
  priorYearAGI: number | null;
  withholdingYTD: number;
  predictionMarketTreatment: string;
}

export interface QuarterlyEstimate {
  quarter: 1 | 2 | 3 | 4;
  dueDate: string;
  projectedAmount: number;
  cumulativeTarget: number;
}

export interface LiabilityEstimate {
  ordinaryIncome: number;
  adjustedGrossIncome: number;
  capitalLossOffset: number;
  taxableOrdinaryIncome: number;
  netShortTermGain: number;
  netLongTermGain: number;
  section1256Net: number;
  ordinaryTradingIncome: number;
  federalOrdinaryTax: number;
  federalLtcgTax: number;
  federal1256Tax: number;
  totalFederalTax: number;
  stateTax: number;
  totalTax: number;
  effectiveFederalRate: number;
  marginalFederalRate: number;
  effectiveTotalRate: number;
  bracketHeadroom: number | null;
  safeHarborTarget: number | null;
  safeHarborVariant: "100" | "110" | null;
  paidAndReservedToDate: number;
  fundingGap: number;
  onTrack: boolean;
  healthScore: number;
  quarterlyEstimates: QuarterlyEstimate[];
  nextPaymentDue: QuarterlyEstimate | null;
}

interface Bracket {
  rate: number;
  upTo: number;
}

const FEDERAL_ORDINARY_BRACKETS_2026: Record<FilingStatus, Bracket[]> = {
  SINGLE: [
    { rate: 0.10, upTo: 11_925 },
    { rate: 0.12, upTo: 48_475 },
    { rate: 0.22, upTo: 103_350 },
    { rate: 0.24, upTo: 197_300 },
    { rate: 0.32, upTo: 250_525 },
    { rate: 0.35, upTo: 626_350 },
    { rate: 0.37, upTo: Infinity },
  ],
  MARRIED_JOINT: [
    { rate: 0.10, upTo: 23_850 },
    { rate: 0.12, upTo: 96_950 },
    { rate: 0.22, upTo: 206_700 },
    { rate: 0.24, upTo: 394_600 },
    { rate: 0.32, upTo: 501_050 },
    { rate: 0.35, upTo: 751_600 },
    { rate: 0.37, upTo: Infinity },
  ],
  MARRIED_SEPARATE: [
    { rate: 0.10, upTo: 11_925 },
    { rate: 0.12, upTo: 48_475 },
    { rate: 0.22, upTo: 103_350 },
    { rate: 0.24, upTo: 197_300 },
    { rate: 0.32, upTo: 250_525 },
    { rate: 0.35, upTo: 375_800 },
    { rate: 0.37, upTo: Infinity },
  ],
  HEAD_OF_HOUSEHOLD: [
    { rate: 0.10, upTo: 17_000 },
    { rate: 0.12, upTo: 64_850 },
    { rate: 0.22, upTo: 103_350 },
    { rate: 0.24, upTo: 197_300 },
    { rate: 0.32, upTo: 250_500 },
    { rate: 0.35, upTo: 626_350 },
    { rate: 0.37, upTo: Infinity },
  ],
};

const LTCG_BRACKETS_2026: Record<FilingStatus, Bracket[]> = {
  SINGLE: [{ rate: 0, upTo: 48_350 }, { rate: 0.15, upTo: 533_400 }, { rate: 0.20, upTo: Infinity }],
  MARRIED_JOINT: [{ rate: 0, upTo: 96_700 }, { rate: 0.15, upTo: 600_050 }, { rate: 0.20, upTo: Infinity }],
  MARRIED_SEPARATE: [{ rate: 0, upTo: 48_350 }, { rate: 0.15, upTo: 300_000 }, { rate: 0.20, upTo: Infinity }],
  HEAD_OF_HOUSEHOLD: [{ rate: 0, upTo: 64_750 }, { rate: 0.15, upTo: 566_700 }, { rate: 0.20, upTo: Infinity }],
};

const CA_BRACKETS: Bracket[] = [
  { rate: 0.010, upTo: 10_412 },
  { rate: 0.020, upTo: 24_684 },
  { rate: 0.040, upTo: 38_959 },
  { rate: 0.060, upTo: 54_081 },
  { rate: 0.080, upTo: 68_350 },
  { rate: 0.093, upTo: 349_137 },
  { rate: 0.103, upTo: 418_961 },
  { rate: 0.113, upTo: 698_274 },
  { rate: 0.123, upTo: Infinity },
];

const STATE_FLAT_RATES: Record<string, number> = {
  AL: 0.05, AR: 0.059, AZ: 0.025, CO: 0.044, CT: 0.06, DC: 0.085, DE: 0.066,
  GA: 0.055, HI: 0.11, ID: 0.058, IL: 0.0495, IN: 0.0305, IA: 0.06, KS: 0.057,
  KY: 0.045, LA: 0.0425, MA: 0.05, MD: 0.0575, ME: 0.075, MI: 0.0425, MN: 0.098,
  MO: 0.053, MS: 0.05, MT: 0.069, NC: 0.0475, ND: 0.025, NE: 0.068, NJ: 0.1075,
  NM: 0.059, NY: 0.109, OH: 0.04, OK: 0.0475, OR: 0.099, PA: 0.0307, RI: 0.0599,
  SC: 0.07, UT: 0.0485, VA: 0.0575, VT: 0.086, WI: 0.0765, WV: 0.065,
  AK: 0, FL: 0, NV: 0, NH: 0, SD: 0, TN: 0, TX: 0, WA: 0, WY: 0,
};

const QUARTERLY_DUE_DATES_2026: Record<1 | 2 | 3 | 4, string> = {
  1: "2026-04-15",
  2: "2026-06-16",
  3: "2026-09-15",
  4: "2027-01-15",
};

const QUARTER_WEIGHTS: Record<1 | 2 | 3 | 4, number> = { 1: 0.25, 2: 0.25, 3: 0.25, 4: 0.25 };

export function computeLiability(
  summary: TaxYearSummary,
  profile: TaxYearProfileInput,
  reservedBalance: number,
): LiabilityEstimate {
  const ordinaryBrackets = FEDERAL_ORDINARY_BRACKETS_2026[profile.filingStatus];
  const ltcgBrackets = LTCG_BRACKETS_2026[profile.filingStatus];
  const netCapital = r2(summary.shortTermNetGain + summary.longTermNetGain);
  const capitalLossOffset = netCapital < 0 ? Math.min(Math.abs(netCapital), 3_000) : 0;
  const ordinaryIncome = r2(
    profile.estimatedOtherIncome +
    Math.max(0, summary.shortTermNetGain) +
    summary.section1256ShortTermPortion +
    summary.ordinaryTradingIncome +
    summary.dividends +
    summary.interestIncome,
  );
  const taxableOrdinaryIncome = Math.max(0, r2(ordinaryIncome - capitalLossOffset));
  const netLongTermGain = r2(Math.max(0, summary.longTermNetGain) + summary.section1256LongTermPortion);
  const agi = r2(taxableOrdinaryIncome + netLongTermGain);
  const federalOrdinaryTax = bracketTax(taxableOrdinaryIncome, ordinaryBrackets);
  const federalLtcgTax = computeStackedLtcgTax(taxableOrdinaryIncome, netLongTermGain, ltcgBrackets);
  const totalFederalTax = r2(federalOrdinaryTax + federalLtcgTax);
  const stateTax = computeStateTax(agi, profile.stateCode);
  const totalTax = r2(totalFederalTax + stateTax);
  const marginalFed = marginalRate(taxableOrdinaryIncome, ordinaryBrackets);
  const federal1256Tax = summary.section1256NetGain !== 0
    ? r2(
      summary.section1256ShortTermPortion * marginalFed +
      summary.section1256LongTermPortion * marginalRate(taxableOrdinaryIncome + netLongTermGain, ltcgBrackets),
    )
    : 0;

  let safeHarborTarget: number | null = null;
  let safeHarborVariant: "100" | "110" | null = null;
  if (profile.priorYearTotalTax != null) {
    const multiplier = (profile.priorYearAGI ?? 0) > 150_000 ? 1.10 : 1.00;
    safeHarborVariant = multiplier === 1.10 ? "110" : "100";
    safeHarborTarget = r2(profile.priorYearTotalTax * multiplier);
  }

  const now = new Date();
  const dayOfYear = Math.ceil((now.getTime() - new Date(profile.taxYear, 0, 1).getTime()) / 86_400_000);
  const daysInYear = profile.taxYear % 4 === 0 ? 366 : 365;
  const requiredToDate = r2((safeHarborTarget ?? totalTax) * Math.min(dayOfYear / daysInYear, 1));
  const paidAndReserved = r2(profile.withholdingYTD + reservedBalance);
  const fundingGap = Math.max(0, r2(requiredToDate - paidAndReserved));
  const onTrack = fundingGap === 0;
  const healthScore = computeHealthScore({
    fundingRatio: requiredToDate > 0 ? paidAndReserved / requiredToDate : 1,
    dataCompleteness: summary.estimatedDataCompleteness,
    onTrack,
  });
  const quarterlyEstimates = buildQuarterlySchedule(safeHarborTarget ?? totalTax, totalTax);
  const today = now.toISOString().slice(0, 10);

  return {
    ordinaryIncome,
    adjustedGrossIncome: agi,
    capitalLossOffset,
    taxableOrdinaryIncome,
    netShortTermGain: summary.shortTermNetGain,
    netLongTermGain,
    section1256Net: summary.section1256NetGain,
    ordinaryTradingIncome: summary.ordinaryTradingIncome,
    federalOrdinaryTax,
    federalLtcgTax,
    federal1256Tax,
    totalFederalTax,
    stateTax,
    totalTax,
    effectiveFederalRate: agi > 0 ? round4(totalFederalTax / agi) : 0,
    marginalFederalRate: marginalFed,
    effectiveTotalRate: agi > 0 ? round4(totalTax / agi) : 0,
    bracketHeadroom: bracketHeadroom(taxableOrdinaryIncome, ordinaryBrackets),
    safeHarborTarget,
    safeHarborVariant,
    paidAndReservedToDate: paidAndReserved,
    fundingGap,
    onTrack,
    healthScore,
    quarterlyEstimates,
    nextPaymentDue: quarterlyEstimates.find(q => q.dueDate >= today) ?? null,
  };
}

export function computeReservePrompt(params: {
  tradeGain: number;
  marginalFederalRate: number;
  stateCode: string | null;
  taxableOrdinaryIncome: number;
}): { suggestedReserve: number; rateUsed: number } | null {
  if (params.tradeGain <= 0) return null;
  const stateRate = params.stateCode ? (STATE_FLAT_RATES[params.stateCode.toUpperCase()] ?? 0) : 0;
  const combinedRate = Math.min(params.marginalFederalRate + stateRate, 0.55);
  return { suggestedReserve: r2(params.tradeGain * combinedRate), rateUsed: round4(combinedRate) };
}

function bracketTax(income: number, brackets: Bracket[]): number {
  if (income <= 0) return 0;
  let tax = 0;
  let previous = 0;
  for (const bracket of brackets) {
    if (income <= previous) break;
    const taxable = Math.min(income, bracket.upTo) - previous;
    tax += taxable * bracket.rate;
    previous = bracket.upTo;
  }
  return r2(tax);
}

function computeStackedLtcgTax(baseIncome: number, longTermGain: number, brackets: Bracket[]): number {
  if (longTermGain <= 0) return 0;
  let remaining = longTermGain;
  let cursor = baseIncome;
  let tax = 0;
  for (const bracket of brackets) {
    if (remaining <= 0) break;
    if (cursor >= bracket.upTo) continue;
    const room = bracket.upTo - cursor;
    const taxable = Math.min(remaining, room);
    tax += taxable * bracket.rate;
    remaining -= taxable;
    cursor += taxable;
  }
  return r2(tax);
}

function computeStateTax(income: number, stateCode: string | null): number {
  if (!stateCode) return 0;
  const code = stateCode.toUpperCase();
  if (code === "CA") {
    const tax = bracketTax(income, CA_BRACKETS);
    return income > 1_000_000 ? r2(tax + (income - 1_000_000) * 0.01) : tax;
  }
  return r2(income * (STATE_FLAT_RATES[code] ?? 0));
}

function buildQuarterlySchedule(safeHarborTarget: number, totalEstimated: number): QuarterlyEstimate[] {
  const annualTarget = Math.max(safeHarborTarget, totalEstimated);
  let cumulative = 0;
  return ([1, 2, 3, 4] as const).map(quarter => {
    const projectedAmount = r2(annualTarget * QUARTER_WEIGHTS[quarter]);
    cumulative = r2(cumulative + projectedAmount);
    return {
      quarter,
      dueDate: QUARTERLY_DUE_DATES_2026[quarter],
      projectedAmount,
      cumulativeTarget: cumulative,
    };
  });
}

function computeHealthScore(params: { fundingRatio: number; dataCompleteness: number; onTrack: boolean }) {
  return Math.round(
    Math.min(params.fundingRatio, 1) * 50 +
    params.dataCompleteness * 30 +
    (params.onTrack ? 20 : 0),
  );
}

function marginalRate(income: number, brackets: Bracket[]): number {
  return brackets.find(bracket => income <= bracket.upTo)?.rate ?? brackets[brackets.length - 1].rate;
}

function bracketHeadroom(income: number, brackets: Bracket[]): number | null {
  const bracket = brackets.find(item => income <= item.upTo && item.upTo !== Infinity);
  return bracket ? r2(bracket.upTo - income) : null;
}

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round4(n: number): number {
  return Math.round(n * 10_000) / 10_000;
}
