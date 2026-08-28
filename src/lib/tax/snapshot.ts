import type { FilingStatus } from "./liability";
import { computeLiability } from "./liability";

export async function getTaxWalletComputation(userId: string, taxYear: number) {
  const [{ prisma }, { summarizeTaxYear }] = await Promise.all([
    import("@/lib/db/client"),
    import("./aggregation"),
  ]);
  const profile = await prisma.taxYearProfile.upsert({
    where: { userId_taxYear: { userId, taxYear } },
    create: { userId, taxYear },
    update: {},
  });
  const ledgerAgg = await prisma.taxWalletLedger.aggregate({
    where: { userId, taxYear },
    _sum: { amount: true },
  });
  const reservedBalance = Number(ledgerAgg._sum.amount ?? 0);
  const summary = await summarizeTaxYear(userId, taxYear);
  const liability = computeLiability(
    summary,
    {
      taxYear: profile.taxYear,
      filingStatus: profile.filingStatus as FilingStatus,
      stateCode: profile.stateCode,
      estimatedOtherIncome: Number(profile.estimatedOtherIncome),
      priorYearTotalTax: profile.priorYearTotalTax ? Number(profile.priorYearTotalTax) : null,
      priorYearAGI: profile.priorYearAGI ? Number(profile.priorYearAGI) : null,
      withholdingYTD: Number(profile.withholdingYTD),
      predictionMarketTreatment: profile.predictionMarketTreatment,
    },
    reservedBalance,
  );
  return { profile, reservedBalance, summary, liability };
}

export async function writeTaxLiabilitySnapshot(params: {
  userId: string;
  taxYear: number;
  triggerType: string;
}) {
  const { prisma } = await import("@/lib/db/client");
  const { profile, reservedBalance, summary, liability } = await getTaxWalletComputation(params.userId, params.taxYear);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  await prisma.taxLiabilitySnapshot.deleteMany({
    where: {
      userId: params.userId,
      taxYear: params.taxYear,
      triggerType: params.triggerType,
      createdAt: { gte: todayStart },
    },
  });
  return prisma.taxLiabilitySnapshot.create({
    data: {
      userId: params.userId,
      taxYearProfileId: profile.id,
      taxYear: params.taxYear,
      shortTermNetGain: summary.shortTermNetGain,
      longTermNetGain: summary.longTermNetGain,
      ordinaryTradingIncome: summary.ordinaryTradingIncome,
      section1256NetGain: summary.section1256NetGain,
      deferredWashSaleLosses: summary.deferredWashSaleLosses,
      unresolvedTradeCount: summary.unresolvedTradeCount,
      dataCompleteness: summary.estimatedDataCompleteness,
      estFederalTax: liability.totalFederalTax,
      estStateTax: liability.stateTax,
      estTotalTax: liability.totalTax,
      effectiveRate: liability.effectiveTotalRate,
      marginalFederalRate: liability.marginalFederalRate,
      bracketHeadroom: liability.bracketHeadroom,
      safeHarborTarget: liability.safeHarborTarget,
      reservedBalance,
      fundingGap: liability.fundingGap,
      healthScore: liability.healthScore,
      onTrack: liability.onTrack,
      triggerType: params.triggerType,
    },
  });
}
