import { getOrCreateMentalEdgeProfile } from "@/lib/mental-edge/profile";
import { computeCompositeScore, computeConsistencyScore, computeDecisionQualityScore, computeProcessScore } from "@/lib/mental-edge/scoring/scoring-engine";
import { DISCIPLINE_WEIGHTS, ME_SCORING_VERSION, clampMentalEdgeScore } from "@/lib/mental-edge/types";

function scorePlanAdherence(checkIn: { followedPlan: boolean | null; executionRating: number | null } | null) {
  if (!checkIn) return 70;
  if (checkIn.followedPlan === false) return 20;
  if (checkIn.followedPlan === null) return 60;
  return clampMentalEdgeScore(85 + ((checkIn.executionRating ?? 3) - 3) * 5);
}

function scorePositionSizing(actualRiskAmount: number, accountBalance: number, maxRiskPct = 2) {
  if (!accountBalance || accountBalance <= 0 || actualRiskAmount <= 0) return 70;
  const actualRiskPct = (actualRiskAmount / accountBalance) * 100;
  const ratio = actualRiskPct / maxRiskPct;
  if (ratio <= 1) return 100;
  if (ratio <= 1.2) return 80;
  if (ratio <= 1.5) return 55;
  if (ratio <= 2) return 30;
  return 10;
}

function scoreEntryDiscipline(actualEntry: number | null, plannedEntry: number | null) {
  if (!actualEntry || !plannedEntry) return 70;
  const deviation = Math.abs(actualEntry - plannedEntry) / plannedEntry;
  if (deviation <= 0.001) return 100;
  if (deviation <= 0.005) return 85;
  if (deviation <= 0.01) return 70;
  if (deviation <= 0.02) return 50;
  return 25;
}

function scoreExitDiscipline(actualExit: number | null, plannedTarget: number | null, plannedStop: number | null) {
  if (!actualExit) return 70;
  if (!plannedTarget && !plannedStop) return 70;
  const targetDev = plannedTarget ? Math.abs(actualExit - plannedTarget) / plannedTarget : Infinity;
  const stopDev = plannedStop ? Math.abs(actualExit - plannedStop) / plannedStop : Infinity;
  const closestPlanDev = Math.min(targetDev, stopDev);
  if (closestPlanDev <= 0.01) return 100;
  if (closestPlanDev <= 0.03) return 80;
  if (closestPlanDev <= 0.07) return 60;
  if (closestPlanDev <= 0.15) return 40;
  return 20;
}

async function calculateComponents(userId: string, tradeExecutionId?: string) {
  const { prisma } = await import("@/lib/db/client");
  const execution = tradeExecutionId
    ? await prisma.tradeExecution.findUnique({
      where: { id: tradeExecutionId },
      include: {
        signal: { select: { entry: true, stopLoss: true, tp1: true } },
        trader: { select: { accountSize: true, defaultRiskPct: true } },
      },
    })
    : null;

  const checkIn = tradeExecutionId
    ? await prisma.behavioralCheckIn.findFirst({
      where: { tradeExecutionId, type: "POST_TRADE" },
      select: { followedPlan: true, executionRating: true },
      orderBy: { createdAt: "desc" },
    })
    : null;

  const profile = await getOrCreateMentalEdgeProfile(userId);
  const mentalEdgeTrade = execution?.id
    ? await prisma.mentalEdgeTrade.findUnique({ where: { executionId: execution.id } })
    : null;

  const actualRiskAmount = mentalEdgeTrade?.riskAmount
    ?? Math.abs(((execution?.entryPrice ?? 0) - (execution?.signal.stopLoss ?? execution?.entryPrice ?? 0)) * (execution?.contracts ?? 0) * 100);
  const accountBalance = mentalEdgeTrade?.accountBalanceAtEntry ?? execution?.trader.accountSize ?? 25000;
  const maxRiskPct = execution?.trader.defaultRiskPct ?? 2;

  const planAdherence = scorePlanAdherence(checkIn);
  const positionSizing = scorePositionSizing(actualRiskAmount, accountBalance, maxRiskPct);
  const entryDiscipline = scoreEntryDiscipline(execution?.entryPrice ?? null, execution?.plannedEntry ?? execution?.signal.entry ?? null);
  const exitDiscipline = scoreExitDiscipline(execution?.exitPrice ?? null, execution?.signal.tp1 ?? null, execution?.signal.stopLoss ?? null);
  const disciplineScore = clampMentalEdgeScore(
    planAdherence * DISCIPLINE_WEIGHTS.planAdherence +
    positionSizing * DISCIPLINE_WEIGHTS.positionSizing +
    entryDiscipline * DISCIPLINE_WEIGHTS.entryDiscipline +
    exitDiscipline * DISCIPLINE_WEIGHTS.exitDiscipline
  );

  return {
    profile,
    disciplineScore,
    details: {
      scoringVersion: ME_SCORING_VERSION,
      components: { planAdherence, positionSizing, entryDiscipline, exitDiscipline },
      tradeExecutionId: execution?.id ?? tradeExecutionId ?? null,
    },
  };
}

export async function calculateDisciplineScore(userId: string, tradeExecutionId?: string) {
  const { prisma } = await import("@/lib/db/client");
  const { profile, disciplineScore, details } = await calculateComponents(userId, tradeExecutionId);
  const [trades, checkin] = await Promise.all([
    prisma.mentalEdgeTrade.findMany({ where: { profileId: profile.id }, orderBy: { openedAt: "desc" }, take: 20 }),
    prisma.dailyCheckin.findFirst({ where: { profileId: profile.id }, orderBy: { completedAt: "desc" } }),
  ]);

  const process = computeProcessScore(trades);
  const decision = computeDecisionQualityScore(trades);
  const consistency = computeConsistencyScore(trades);
  const composite = computeCompositeScore({
    disciplineScore,
    processScore: process.score,
    decisionQualityScore: decision.score,
    consistencyScore: consistency.score,
    readinessScore: checkin?.readinessScore,
  });

  return prisma.mentalEdgeScoreSnapshot.create({
    data: {
      profileId: profile.id,
      tradeId: tradeExecutionId,
      windowSize: trades.length,
      disciplineScore,
      processScore: process.score,
      patienceScore: 75,
      consistencyScore: consistency.score,
      behavioralHealthScore: 80,
      decisionQualityScore: decision.score,
      readinessScore: checkin?.readinessScore,
      mentalEdgeScore: composite,
      scoreWeights: DISCIPLINE_WEIGHTS,
      details: {
        discipline: details,
        process: process.details,
        decision: decision.details,
        consistency: consistency.details,
      },
    },
  });
}

export async function recalculateDisciplineScoreForUser(userId: string) {
  const score = await calculateDisciplineScore(userId);
  return Math.round(score.disciplineScore);
}
