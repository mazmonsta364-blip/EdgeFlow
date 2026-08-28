import type { TaxLot } from "@prisma/client";
import { computeLiability, computeReservePrompt, type FilingStatus, type TaxYearProfileInput } from "./liability";

export interface TaxCoachContext {
  systemPromptBlock: string;
  reservePrompt: { suggestedReserve: number; rateUsed: number } | null;
  bracketCrossed: boolean;
  isSection1256: boolean;
  afterTaxGain: number;
  tradeGain: number;
  estimatedTaxOnTrade: number;
  effectiveTotalRate: number;
}

export async function buildTaxCoachContext(params: {
  userId: string;
  closedLot: Pick<
    TaxLot,
    | "ticker"
    | "realizedGain"
    | "treatment"
    | "assetClass"
    | "holdingDays"
    | "washSaleStatus"
    | "potentialDisallowedLoss"
    | "gainLongPortion"
    | "gainShortPortion"
  >;
  taxYear?: number;
}): Promise<TaxCoachContext | null> {
  const taxYear = params.taxYear ?? new Date().getFullYear();

  try {
    const [{ prisma }, { summarizeTaxYear }] = await Promise.all([
      import("@/lib/db/client"),
      import("./aggregation"),
    ]);
    const [profile, ledgerAgg, summary] = await Promise.all([
      prisma.taxYearProfile.findUnique({ where: { userId_taxYear: { userId: params.userId, taxYear } } }),
      prisma.taxWalletLedger.aggregate({
        where: { userId: params.userId, taxYear },
        _sum: { amount: true },
      }),
      summarizeTaxYear(params.userId, taxYear),
    ]);
    if (!profile) return null;

    const profileInput: TaxYearProfileInput = {
      taxYear: profile.taxYear,
      filingStatus: profile.filingStatus as FilingStatus,
      stateCode: profile.stateCode,
      estimatedOtherIncome: Number(profile.estimatedOtherIncome),
      priorYearTotalTax: profile.priorYearTotalTax ? Number(profile.priorYearTotalTax) : null,
      priorYearAGI: profile.priorYearAGI ? Number(profile.priorYearAGI) : null,
      withholdingYTD: Number(profile.withholdingYTD),
      predictionMarketTreatment: profile.predictionMarketTreatment,
    };
    const reservedBalance = Number(ledgerAgg._sum.amount ?? 0);
    const liability = computeLiability(summary, profileInput, reservedBalance);
    const tradeGain = Number(params.closedLot.realizedGain);
    const estimatedTaxOnTrade = tradeGain > 0 ? r2(tradeGain * liability.effectiveTotalRate) : 0;
    const afterTaxGain = r2(tradeGain - estimatedTaxOnTrade);
    const reservePrompt = tradeGain > 0
      ? computeReservePrompt({
        tradeGain,
        marginalFederalRate: liability.marginalFederalRate,
        stateCode: profile.stateCode,
        taxableOrdinaryIncome: liability.taxableOrdinaryIncome,
      })
      : null;
    const bracketCrossed =
      liability.bracketHeadroom !== null &&
      params.closedLot.treatment === "SHORT_TERM" &&
      tradeGain > liability.bracketHeadroom;
    const isSection1256 = params.closedLot.treatment === "SIXTY_FORTY";
    const isWashSale = params.closedLot.washSaleStatus === "FLAGGED";

    const systemPromptBlock = `
<tax_context>
  <instruction>
    Add one short tax-awareness paragraph at the end of the existing coach brief.
    Keep it practical and calm. Do not present tax advice. End with the required disclaimer.
  </instruction>
  <trade_tax_facts>
    <ticker>${params.closedLot.ticker}</ticker>
    <realized_gain>${fmt(tradeGain)}</realized_gain>
    <treatment>${treatmentLabel(params.closedLot.treatment)}</treatment>
    <holding_days>${params.closedLot.holdingDays ?? "unknown"}</holding_days>
    <after_tax_gain_estimate>${fmt(afterTaxGain)}</after_tax_gain_estimate>
    <estimated_tax_on_trade>${fmt(estimatedTaxOnTrade)}</estimated_tax_on_trade>
    ${isSection1256 ? "<section_1256_note>This is Section 1256 treatment, so the gain is split 60% long-term and 40% short-term.</section_1256_note>" : ""}
    ${isWashSale ? "<wash_sale_warning>This lot is flagged as a potential wash sale and should be reviewed with a CPA.</wash_sale_warning>" : ""}
  </trade_tax_facts>
  <ytd_liability>
    <total_estimated_tax>${fmt(liability.totalTax)}</total_estimated_tax>
    <effective_total_rate>${pct(liability.effectiveTotalRate)}</effective_total_rate>
    <already_reserved>${fmt(reservedBalance)}</already_reserved>
    <funding_gap>${fmt(liability.fundingGap)}</funding_gap>
    <on_track>${liability.onTrack}</on_track>
    ${liability.bracketHeadroom != null ? `<bracket_headroom>${fmt(liability.bracketHeadroom)} until next federal bracket</bracket_headroom>` : ""}
  </ytd_liability>
  ${reservePrompt ? `<reserve_suggestion><amount>${fmt(reservePrompt.suggestedReserve)}</amount><rate_used>${pct(reservePrompt.rateUsed)}</rate_used></reserve_suggestion>` : ""}
  <required_disclaimer>These are planning estimates; actual taxes depend on your full-year income and filing situation.</required_disclaimer>
</tax_context>`.trim();

    return {
      systemPromptBlock,
      reservePrompt,
      bracketCrossed,
      isSection1256,
      afterTaxGain,
      tradeGain,
      estimatedTaxOnTrade,
      effectiveTotalRate: liability.effectiveTotalRate,
    };
  } catch (error) {
    console.error("tax_coach_context_error", { userId: params.userId, taxYear, error: String(error) });
    return null;
  }
}

function treatmentLabel(treatment: string): string {
  const labels: Record<string, string> = {
    SHORT_TERM: "short-term gain at ordinary income rates",
    LONG_TERM: "long-term capital gain",
    SIXTY_FORTY: "Section 1256 60/40 gain",
    ORDINARY_INCOME: "ordinary income",
  };
  return labels[treatment] ?? treatment;
}

function fmt(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

function pct(n: number): string {
  return `${(n * 100).toFixed(1)}%`;
}

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}
