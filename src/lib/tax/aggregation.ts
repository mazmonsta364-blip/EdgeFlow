import { prisma } from "@/lib/db/client";

export interface TaxYearSummary {
  taxYear: number;
  shortTermNetGain: number;
  longTermNetGain: number;
  section1256NetGain: number;
  section1256ShortTermPortion: number;
  section1256LongTermPortion: number;
  ordinaryTradingIncome: number;
  deductibleLosses: number;
  deferredWashSaleLosses: number;
  dividends: number;
  interestIncome: number;
  feesAndExpenses: number;
  unresolvedTradeCount: number;
  estimatedDataCompleteness: number;
  lotCount: number;
  todayRealized: number;
}

export async function summarizeTaxYear(userId: string, taxYear: number): Promise<TaxYearSummary> {
  const lots = await prisma.taxLot.findMany({
    where: { userId, taxYear, voidedAt: null },
    select: {
      treatment: true,
      assetClass: true,
      status: true,
      realizedGain: true,
      gainLongPortion: true,
      gainShortPortion: true,
      washSaleStatus: true,
      potentialDisallowedLoss: true,
      fees: true,
      closedAt: true,
    },
  });
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const summary: TaxYearSummary = {
    taxYear,
    shortTermNetGain: 0,
    longTermNetGain: 0,
    section1256NetGain: 0,
    section1256ShortTermPortion: 0,
    section1256LongTermPortion: 0,
    ordinaryTradingIncome: 0,
    deductibleLosses: 0,
    deferredWashSaleLosses: 0,
    dividends: 0,
    interestIncome: 0,
    feesAndExpenses: 0,
    unresolvedTradeCount: 0,
    estimatedDataCompleteness: 1,
    lotCount: lots.length,
    todayRealized: 0,
  };
  let includedCount = 0;

  for (const lot of lots) {
    const rawGain = num(lot.realizedGain);
    summary.feesAndExpenses += num(lot.fees);
    if (lot.closedAt >= startOfToday) summary.todayRealized += rawGain;
    if (lot.status === "UNRESOLVED" || lot.status === "CPA_PENDING") {
      summary.unresolvedTradeCount += 1;
      continue;
    }
    includedCount += 1;

    const disallowed = lot.washSaleStatus === "FLAGGED"
      ? num(lot.potentialDisallowedLoss)
      : 0;
    const gain = rawGain + disallowed;
    if (disallowed > 0) summary.deferredWashSaleLosses += disallowed;

    switch (lot.treatment) {
      case "SIXTY_FORTY":
        summary.section1256NetGain += gain;
        summary.section1256LongTermPortion += num(lot.gainLongPortion);
        summary.section1256ShortTermPortion += num(lot.gainShortPortion);
        summary.longTermNetGain += num(lot.gainLongPortion);
        summary.shortTermNetGain += num(lot.gainShortPortion);
        break;
      case "LONG_TERM":
        summary.longTermNetGain += gain;
        break;
      case "QUALIFIED_DIVIDEND":
        summary.dividends += gain;
        break;
      case "ORDINARY_INCOME":
        if (lot.assetClass === "DIVIDEND") summary.dividends += gain;
        else if (lot.assetClass === "INTEREST") summary.interestIncome += gain;
        else summary.ordinaryTradingIncome += gain;
        break;
      case "SHORT_TERM":
      default:
        summary.shortTermNetGain += gain;
        break;
    }
  }

  const netCapital = summary.shortTermNetGain + summary.longTermNetGain;
  summary.deductibleLosses = netCapital < 0 ? Math.abs(netCapital) : 0;
  summary.estimatedDataCompleteness =
    lots.length === 0 ? 1 : round4(includedCount / lots.length);

  for (const key of [
    "shortTermNetGain",
    "longTermNetGain",
    "section1256NetGain",
    "section1256ShortTermPortion",
    "section1256LongTermPortion",
    "ordinaryTradingIncome",
    "deductibleLosses",
    "deferredWashSaleLosses",
    "dividends",
    "interestIncome",
    "feesAndExpenses",
    "todayRealized",
  ] as const) {
    summary[key] = round2(summary[key]);
  }

  return summary;
}

function num(value: unknown): number {
  return value == null ? 0 : Number(value);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round4(n: number): number {
  return Math.round(n * 10_000) / 10_000;
}
