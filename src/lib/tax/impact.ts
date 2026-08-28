import type { TaxYearSummary } from "./aggregation";
import { computeLiability, computeReservePrompt, type TaxYearProfileInput } from "./liability";
import type { NormalizedInstrumentType, TaxExecutionInput } from "./classification";

export interface OpenPositionInput {
  ticker: string;
  underlyingSymbol?: string;
  instrumentType: NormalizedInstrumentType;
  openedAt: Date;
  quantity: number;
  costBasis: number;
  hypotheticalExitPrice: number;
  hypotheticalExitFees?: number;
  contractMultiplier?: number;
}

export interface ImpactAlternative {
  label: string;
  description: string;
  waitDays: number;
  estimatedTreatment: string;
  estimatedTaxOnTrade: number;
  taxSavingVsNow: number;
}

export interface CloseImpactEstimate {
  ticker: string;
  grossProceeds: number;
  costBasis: number;
  fees: number;
  grossGain: number;
  treatment: string;
  assetClass: string;
  holdingDays: number;
  isSection1256: boolean;
  marginalFederalRate: number;
  effectiveStateRate: number;
  combinedRate: number;
  estimatedTaxOnTrade: number;
  afterTaxGain: number;
  liabilityBefore: { totalTax: number; marginalFederalRate: number; bracketHeadroom: number | null };
  liabilityAfter: { totalTax: number; marginalFederalRate: number; bracketHeadroom: number | null };
  liabilityDelta: number;
  bracketWarning: {
    triggered: boolean;
    message: string | null;
    gainsUntilNextBracket: number | null;
  };
  reservePrompt: { suggestedReserve: number; rateUsed: number } | null;
  alternatives: ImpactAlternative[];
  meta: { estimateDisclaimer: string };
}

export async function estimateCloseImpact(params: {
  position: OpenPositionInput;
  currentSummary: TaxYearSummary;
  profile: TaxYearProfileInput;
  reservedBalance: number;
  userId?: string;
}): Promise<CloseImpactEstimate> {
  const { position, currentSummary, profile, reservedBalance } = params;
  const now = new Date();
  const multiplier = position.contractMultiplier ?? 1;
  const grossProceeds = r2(position.hypotheticalExitPrice * position.quantity * multiplier);
  const fees = r2(position.hypotheticalExitFees ?? 0);
  const grossGain = r2(grossProceeds - position.costBasis - fees);

  const { resolveClassification, holdingDays } = await import("./classification");
  const input: TaxExecutionInput = {
    executionId: "__estimate__",
    userId: params.userId ?? "__estimate__",
    symbol: position.ticker,
    underlyingSymbol: position.underlyingSymbol,
    instrumentType: position.instrumentType,
    openedAt: position.openedAt,
    closedAt: now,
    quantity: position.quantity,
    costBasis: position.costBasis,
    proceeds: grossProceeds,
    fees,
    contractMetadata: { multiplier },
  };
  const resolved = await resolveClassification(input, profile.predictionMarketTreatment as any);
  const days = holdingDays(position.openedAt, now);
  const is1256 = resolved.treatment === "SIXTY_FORTY";

  const liabilityBefore = computeLiability(currentSummary, profile, reservedBalance);
  const afterSummary = applyHypotheticalLot(currentSummary, {
    grossGain,
    treatment: resolved.treatment,
    is1256,
  });
  const liabilityAfter = computeLiability(afterSummary, profile, reservedBalance);
  const liabilityDelta = r2(liabilityAfter.totalTax - liabilityBefore.totalTax);
  const estimatedTaxOnTrade = r2(Math.max(0, liabilityDelta));
  const afterTaxGain = r2(grossGain - estimatedTaxOnTrade);
  const marginalFed = liabilityAfter.marginalFederalRate;
  const stateRate = getStateEffectiveRate(
    profile.stateCode,
    liabilityAfter.stateTax,
    liabilityAfter.adjustedGrossIncome,
  );
  const combinedRate = r4(Math.min(marginalFed + stateRate, 0.55));
  const reservePrompt = grossGain > 0
    ? computeReservePrompt({
      tradeGain: grossGain,
      marginalFederalRate: marginalFed,
      stateCode: profile.stateCode,
      taxableOrdinaryIncome: liabilityAfter.taxableOrdinaryIncome,
    })
    : null;

  const alternatives: ImpactAlternative[] = [];
  if (resolved.treatment === "SHORT_TERM" && grossGain > 0) {
    const daysToLongTerm = Math.max(0, 366 - days);
    if (daysToLongTerm > 0 && daysToLongTerm <= 365) {
      const longTermSummary = applyHypotheticalLot(currentSummary, {
        grossGain,
        treatment: "LONG_TERM",
        is1256: false,
      });
      const longTermLiability = computeLiability(longTermSummary, profile, reservedBalance);
      const longTermTaxOnTrade = r2(Math.max(0, longTermLiability.totalTax - liabilityBefore.totalTax));
      const longTermDate = new Date(position.openedAt);
      longTermDate.setFullYear(longTermDate.getFullYear() + 1);
      longTermDate.setDate(longTermDate.getDate() + 1);
      alternatives.push({
        label: "Hold to long-term",
        description: `Wait ${daysToLongTerm} more day${daysToLongTerm === 1 ? "" : "s"} to qualify for long-term capital gains rates.`,
        waitDays: daysToLongTerm,
        estimatedTreatment: "LONG_TERM",
        estimatedTaxOnTrade: longTermTaxOnTrade,
        taxSavingVsNow: r2(estimatedTaxOnTrade - longTermTaxOnTrade),
      });
    }
  }

  if (grossGain < 0 && ["EQUITY", "EQUITY_OPTION"].includes(resolved.assetClass)) {
    alternatives.push({
      label: "Wash-sale window note",
      description: `Buying the same or substantially identical security within 30 days may defer this ${usd(Math.abs(grossGain))} loss.`,
      waitDays: 31,
      estimatedTreatment: resolved.treatment,
      estimatedTaxOnTrade: 0,
      taxSavingVsNow: 0,
    });
  }

  return {
    ticker: position.underlyingSymbol ?? position.ticker,
    grossProceeds,
    costBasis: position.costBasis,
    fees,
    grossGain,
    treatment: resolved.treatment,
    assetClass: resolved.assetClass,
    holdingDays: days,
    isSection1256: is1256,
    marginalFederalRate: marginalFed,
    effectiveStateRate: stateRate,
    combinedRate,
    estimatedTaxOnTrade,
    afterTaxGain,
    liabilityBefore: {
      totalTax: liabilityBefore.totalTax,
      marginalFederalRate: liabilityBefore.marginalFederalRate,
      bracketHeadroom: liabilityBefore.bracketHeadroom,
    },
    liabilityAfter: {
      totalTax: liabilityAfter.totalTax,
      marginalFederalRate: liabilityAfter.marginalFederalRate,
      bracketHeadroom: liabilityAfter.bracketHeadroom,
    },
    liabilityDelta,
    bracketWarning: buildBracketWarning(
      liabilityBefore.bracketHeadroom,
      grossGain,
      resolved.treatment,
    ),
    reservePrompt,
    alternatives,
    meta: {
      estimateDisclaimer:
        "Planning estimate only. Actual tax depends on full-year income, deductions, and filing details.",
    },
  };
}

function applyHypotheticalLot(
  base: TaxYearSummary,
  lot: { grossGain: number; treatment: string; is1256: boolean },
): TaxYearSummary {
  const next = { ...base };
  const gain = lot.grossGain;

  if (lot.is1256) {
    const longPortion = r2(gain * 0.6);
    const shortPortion = r2(gain * 0.4);
    next.section1256NetGain = r2(next.section1256NetGain + gain);
    next.section1256LongTermPortion = r2(next.section1256LongTermPortion + longPortion);
    next.section1256ShortTermPortion = r2(next.section1256ShortTermPortion + shortPortion);
    next.longTermNetGain = r2(next.longTermNetGain + longPortion);
    next.shortTermNetGain = r2(next.shortTermNetGain + shortPortion);
  } else if (lot.treatment === "LONG_TERM") {
    next.longTermNetGain = r2(next.longTermNetGain + gain);
  } else if (lot.treatment === "ORDINARY_INCOME") {
    next.ordinaryTradingIncome = r2(next.ordinaryTradingIncome + gain);
  } else {
    next.shortTermNetGain = r2(next.shortTermNetGain + gain);
  }

  const netCapital = r2(next.shortTermNetGain + next.longTermNetGain);
  next.deductibleLosses = netCapital < 0 ? Math.abs(netCapital) : 0;
  return next;
}

function buildBracketWarning(
  headroomBefore: number | null,
  gain: number,
  treatment: string,
): CloseImpactEstimate["bracketWarning"] {
  if (treatment === "LONG_TERM" || treatment === "SIXTY_FORTY" || gain <= 0) {
    return { triggered: false, message: null, gainsUntilNextBracket: null };
  }
  if (headroomBefore === null) {
    return {
      triggered: true,
      message: "You are already in the top federal bracket. Additional ordinary income is taxed at the top rate.",
      gainsUntilNextBracket: null,
    };
  }
  if (gain > headroomBefore) {
    return {
      triggered: true,
      message: `This close pushes part of the gain into the next federal bracket.`,
      gainsUntilNextBracket: headroomBefore,
    };
  }
  if (gain > headroomBefore * 0.8) {
    return {
      triggered: true,
      message: `This close gets close to the next federal bracket.`,
      gainsUntilNextBracket: headroomBefore,
    };
  }
  return { triggered: false, message: null, gainsUntilNextBracket: headroomBefore };
}

function getStateEffectiveRate(stateCode: string | null, stateTax: number, adjustedGrossIncome: number): number {
  if (!stateCode || adjustedGrossIncome <= 0) return 0;
  return r4(stateTax / adjustedGrossIncome);
}

function usd(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}

function r4(n: number): number {
  return Math.round(n * 10_000) / 10_000;
}
