import { computeLiability, type FilingStatus, type TaxYearProfileInput } from "./liability";

export interface LotReportRow {
  closedAt: string;
  ticker: string;
  underlyingSymbol: string | null;
  assetClass: string;
  treatment: string;
  status: string;
  openedAt: string | null;
  holdingDays: number | null;
  quantity: number;
  proceeds: number;
  costBasis: number;
  fees: number;
  realizedGain: number;
  gainLongPortion: number | null;
  gainShortPortion: number | null;
  washSaleStatus: string;
  potentialDisallowedLoss: number | null;
  broker: string | null;
  source: string;
}

export interface WashSaleRow {
  closedAt: string;
  ticker: string;
  realizedGain: number;
  potentialDisallowedLoss: number;
  washSaleNote: string | null;
  replacementTradeId: string | null;
}

export interface AnnualReport {
  generatedAt: string;
  taxYear: number;
  filingStatus: string;
  stateCode: string | null;
  estimateDisclaimer: string;
  dataCompleteness: number;
  unresolvedTradeCount: number;
  summary: {
    shortTermNetGain: number;
    longTermNetGain: number;
    section1256Net: number;
    section1256ShortTermPortion: number;
    section1256LongTermPortion: number;
    ordinaryTradingIncome: number;
    dividends: number;
    interestIncome: number;
    deferredWashSaleLosses: number;
    deductibleLosses: number;
    feesAndExpenses: number;
    totalRealizedGain: number;
  };
  liability: {
    ordinaryIncome: number;
    capitalLossOffset: number;
    taxableOrdinaryIncome: number;
    federalOrdinaryTax: number;
    federalLtcgTax: number;
    totalFederalTax: number;
    stateTax: number;
    totalTax: number;
    effectiveFederalRate: number;
    marginalFederalRate: number;
    effectiveTotalRate: number;
    safeHarborTarget: number | null;
    safeHarborVariant: string | null;
    paidAndReservedToDate: number;
    fundingGap: number;
  };
  quarterlyPayments: {
    quarter: number;
    dueDate: string;
    projectedAmount: number;
    paidAmount: number | null;
    status: string;
  }[];
  shortTermLots: LotReportRow[];
  longTermLots: LotReportRow[];
  section1256Lots: LotReportRow[];
  ordinaryIncomeLots: LotReportRow[];
  washSales: WashSaleRow[];
  brokerSummary: {
    broker: string;
    lotCount: number;
    totalProceeds: number;
    totalCostBasis: number;
    totalRealizedGain: number;
  }[];
}

export async function buildAnnualReport(userId: string, taxYear: number): Promise<AnnualReport> {
  const [{ prisma }, { summarizeTaxYear }] = await Promise.all([
    import("@/lib/db/client"),
    import("./aggregation"),
  ]);
  const profile = await prisma.taxYearProfile.upsert({
    where: { userId_taxYear: { userId, taxYear } },
    create: { userId, taxYear },
    update: {},
  });

  const [ledgerAgg, payments, lots, summary] = await Promise.all([
    prisma.taxWalletLedger.aggregate({
      where: { userId, taxYear },
      _sum: { amount: true },
    }),
    prisma.quarterlyPayment.findMany({
      where: { userId, taxYearProfileId: profile.id },
      orderBy: { quarter: "asc" },
    }),
    prisma.taxLot.findMany({
      where: { userId, taxYear, voidedAt: null },
      orderBy: { closedAt: "asc" },
      select: {
        closedAt: true,
        ticker: true,
        underlyingSymbol: true,
        assetClass: true,
        treatment: true,
        status: true,
        openedAt: true,
        holdingDays: true,
        quantity: true,
        proceeds: true,
        costBasis: true,
        fees: true,
        realizedGain: true,
        gainLongPortion: true,
        gainShortPortion: true,
        washSaleStatus: true,
        potentialDisallowedLoss: true,
        washSaleNote: true,
        replacementTradeId: true,
        broker: true,
        source: true,
      },
    }),
    summarizeTaxYear(userId, taxYear),
  ]);

  const reservedBalance = Number(ledgerAgg._sum.amount ?? 0);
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
  const liability = computeLiability(summary, profileInput, reservedBalance);
  const classified = lots.filter(lot => lot.status === "CLASSIFIED");

  const shortTermLots = classified.filter(lot => lot.treatment === "SHORT_TERM").map(serializeLot);
  const longTermLots = classified.filter(lot => lot.treatment === "LONG_TERM").map(serializeLot);
  const section1256Lots = classified.filter(lot => lot.treatment === "SIXTY_FORTY").map(serializeLot);
  const ordinaryIncomeLots = classified.filter(lot => lot.treatment === "ORDINARY_INCOME").map(serializeLot);
  const washSales = lots
    .filter(lot => lot.washSaleStatus === "FLAGGED" || lot.washSaleStatus === "CONFIRMED")
    .map(lot => ({
      closedAt: lot.closedAt.toISOString().slice(0, 10),
      ticker: lot.ticker,
      realizedGain: Number(lot.realizedGain),
      potentialDisallowedLoss: Number(lot.potentialDisallowedLoss ?? 0),
      washSaleNote: lot.washSaleNote,
      replacementTradeId: lot.replacementTradeId,
    }));

  const brokerSummary = [...classified.reduce((map, lot) => {
    const broker = lot.broker ?? "Unknown";
    const current = map.get(broker) ?? { lotCount: 0, totalProceeds: 0, totalCostBasis: 0, totalRealizedGain: 0 };
    map.set(broker, {
      lotCount: current.lotCount + 1,
      totalProceeds: r2(current.totalProceeds + Number(lot.proceeds)),
      totalCostBasis: r2(current.totalCostBasis + Number(lot.costBasis)),
      totalRealizedGain: r2(current.totalRealizedGain + Number(lot.realizedGain)),
    });
    return map;
  }, new Map<string, { lotCount: number; totalProceeds: number; totalCostBasis: number; totalRealizedGain: number }>()).entries()]
    .map(([broker, values]) => ({ broker, ...values }));

  const quarterlyPayments = liability.quarterlyEstimates.map(estimate => {
    const actual = payments.find(payment => payment.quarter === estimate.quarter);
    return {
      quarter: estimate.quarter,
      dueDate: estimate.dueDate,
      projectedAmount: estimate.projectedAmount,
      paidAmount: actual?.paidAmount ? Number(actual.paidAmount) : null,
      status: actual?.status ?? "PROJECTED",
    };
  });

  const totalRealizedGain = r2(
    summary.shortTermNetGain +
    summary.longTermNetGain +
    summary.ordinaryTradingIncome +
    summary.section1256NetGain,
  );

  return {
    generatedAt: new Date().toISOString(),
    taxYear,
    filingStatus: profile.filingStatus,
    stateCode: profile.stateCode,
    estimateDisclaimer:
      "All figures are planning estimates for informational purposes only and do not constitute tax advice. Review with a qualified CPA or tax professional before filing.",
    dataCompleteness: summary.estimatedDataCompleteness,
    unresolvedTradeCount: summary.unresolvedTradeCount,
    summary: {
      shortTermNetGain: summary.shortTermNetGain,
      longTermNetGain: summary.longTermNetGain,
      section1256Net: summary.section1256NetGain,
      section1256ShortTermPortion: summary.section1256ShortTermPortion,
      section1256LongTermPortion: summary.section1256LongTermPortion,
      ordinaryTradingIncome: summary.ordinaryTradingIncome,
      dividends: summary.dividends,
      interestIncome: summary.interestIncome,
      deferredWashSaleLosses: summary.deferredWashSaleLosses,
      deductibleLosses: summary.deductibleLosses,
      feesAndExpenses: summary.feesAndExpenses,
      totalRealizedGain,
    },
    liability: {
      ordinaryIncome: liability.ordinaryIncome,
      capitalLossOffset: liability.capitalLossOffset,
      taxableOrdinaryIncome: liability.taxableOrdinaryIncome,
      federalOrdinaryTax: liability.federalOrdinaryTax,
      federalLtcgTax: liability.federalLtcgTax,
      totalFederalTax: liability.totalFederalTax,
      stateTax: liability.stateTax,
      totalTax: liability.totalTax,
      effectiveFederalRate: liability.effectiveFederalRate,
      marginalFederalRate: liability.marginalFederalRate,
      effectiveTotalRate: liability.effectiveTotalRate,
      safeHarborTarget: liability.safeHarborTarget,
      safeHarborVariant: liability.safeHarborVariant,
      paidAndReservedToDate: liability.paidAndReservedToDate,
      fundingGap: liability.fundingGap,
    },
    quarterlyPayments,
    shortTermLots,
    longTermLots,
    section1256Lots,
    ordinaryIncomeLots,
    washSales,
    brokerSummary,
  };
}

function serializeLot(lot: any): LotReportRow {
  return {
    closedAt: lot.closedAt.toISOString().slice(0, 10),
    ticker: lot.ticker,
    underlyingSymbol: lot.underlyingSymbol,
    assetClass: lot.assetClass,
    treatment: lot.treatment,
    status: lot.status,
    openedAt: lot.openedAt?.toISOString().slice(0, 10) ?? null,
    holdingDays: lot.holdingDays,
    quantity: Number(lot.quantity),
    proceeds: Number(lot.proceeds),
    costBasis: Number(lot.costBasis),
    fees: Number(lot.fees),
    realizedGain: Number(lot.realizedGain),
    gainLongPortion: lot.gainLongPortion ? Number(lot.gainLongPortion) : null,
    gainShortPortion: lot.gainShortPortion ? Number(lot.gainShortPortion) : null,
    washSaleStatus: lot.washSaleStatus,
    potentialDisallowedLoss: lot.potentialDisallowedLoss ? Number(lot.potentialDisallowedLoss) : null,
    broker: lot.broker,
    source: lot.source,
  };
}

function r2(n: number): number {
  return Math.round(n * 100) / 100;
}
