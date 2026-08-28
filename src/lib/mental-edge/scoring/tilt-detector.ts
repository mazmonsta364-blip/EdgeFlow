import { getOrCreateMentalEdgeProfile, todayUtc } from "@/lib/mental-edge/profile";
import {
  RISK_LEVEL_THRESHOLDS,
  TILT_THRESHOLDS,
  type RiskLevel,
  type TiltSeverity,
  type TiltType,
} from "@/lib/mental-edge/types";

type TiltEvidence = {
  type: TiltType;
  severity: TiltSeverity;
  evidenceTradeIds: string[];
  description: string;
  scoreImpact: number;
};

function determineSeverity(type: TiltType, ratio: number): TiltSeverity {
  if (type === "SIZE_CREEP" || type === "REVENGE") {
    if (ratio >= 2) return "SEVERE";
    if (ratio >= 1.5) return "MODERATE";
    return "MILD";
  }
  if (ratio >= 2) return "MODERATE";
  return "MILD";
}

function determinePredictiveRisk(
  activeTilts: Array<{ severity: TiltSeverity }>,
  disciplineScore: number | null,
  healthScore: number | null
): RiskLevel {
  const hasSevere = activeTilts.some(tilt => tilt.severity === "SEVERE");
  const hasModerate = activeTilts.some(tilt => tilt.severity === "MODERATE");

  if (hasSevere || (disciplineScore !== null && disciplineScore < RISK_LEVEL_THRESHOLDS.DISCIPLINE_RED)) {
    return "RED";
  }

  if (
    hasModerate ||
    (disciplineScore !== null && disciplineScore < RISK_LEVEL_THRESHOLDS.DISCIPLINE_YELLOW) ||
    (healthScore !== null && healthScore < RISK_LEVEL_THRESHOLDS.HEALTH_YELLOW)
  ) {
    return "YELLOW";
  }

  return "GREEN";
}

function isLossStatus(status?: string | null, pnl?: number | null) {
  return status === "LOSS" || status === "CLOSED_LOSS" || status === "STOP_HIT" || (typeof pnl === "number" && pnl < 0);
}

function estimateTradeSize(trade: { positionValue?: number | null; entryPrice?: number | null; positionSize?: number | null; contracts?: number | null }) {
  if (typeof trade.positionValue === "number" && trade.positionValue > 0) return trade.positionValue;
  const multiplier = typeof trade.contracts === "number" ? 100 : 1;
  return Math.max(0, Number(trade.entryPrice ?? 0) * Number(trade.positionSize ?? trade.contracts ?? 1) * multiplier);
}

async function createTiltEvent(userId: string, evidence: TiltEvidence) {
  const { prisma } = await import("@/lib/db/client");
  const duplicate = await prisma.tiltEvent.findFirst({
    where: {
      userId,
      type: evidence.type,
      resolvedAt: null,
      createdAt: { gte: new Date(Date.now() - 6 * 60 * 60 * 1000) },
    },
    select: { id: true },
  });

  if (duplicate) return null;

  return prisma.tiltEvent.create({
    data: {
      userId,
      type: evidence.type,
      severity: evidence.severity,
      evidenceTradeIds: evidence.evidenceTradeIds,
      description: evidence.description,
    },
  });
}

export async function detectTilt(userId: string, opts: { lookbackDays?: number } = {}) {
  const { prisma } = await import("@/lib/db/client");
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const lookbackDays = opts.lookbackDays ?? Number(process.env.ME_TILT_LOOKBACK_DAYS ?? 30);
  const since = new Date(Date.now() - lookbackDays * 86_400_000);
  const detected: TiltEvidence[] = [];

  const [executions, mentalTrades, latestScore] = await Promise.all([
    prisma.tradeExecution.findMany({
      where: { traderId: userId, createdAt: { gte: since } },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        ticker: true,
        status: true,
        createdAt: true,
        entryPrice: true,
        exitPrice: true,
        contracts: true,
        pnl: true,
      },
    }),
    prisma.mentalEdgeTrade.findMany({
      where: { profileId: profile.id, openedAt: { gte: since } },
      orderBy: { openedAt: "asc" },
    }),
    prisma.mentalEdgeScoreSnapshot.findFirst({
      where: { profileId: profile.id },
      orderBy: { computedAt: "desc" },
    }),
  ]);

  for (let i = 1; i < executions.length; i++) {
    const prev = executions[i - 1];
    const curr = executions[i];
    const minsSincePrev = (curr.createdAt.getTime() - prev.createdAt.getTime()) / 60_000;
    const prevSize = estimateTradeSize({ entryPrice: prev.entryPrice, contracts: prev.contracts });
    const currSize = estimateTradeSize({ entryPrice: curr.entryPrice, contracts: curr.contracts });
    const sizeRatio = currSize / Math.max(1, prevSize);

    if (
      isLossStatus(prev.status, prev.pnl) &&
      minsSincePrev <= TILT_THRESHOLDS.REVENGE.reentryMinutes &&
      sizeRatio >= 1 + TILT_THRESHOLDS.REVENGE.sizeIncreaseMinPct / 100
    ) {
      detected.push({
        type: "REVENGE",
        severity: determineSeverity("REVENGE", sizeRatio),
        evidenceTradeIds: [prev.id, curr.id],
        description: `Re-entered ${minsSincePrev.toFixed(0)} minutes after a loss with ${((sizeRatio - 1) * 100).toFixed(0)}% larger position.`,
        scoreImpact: 28,
      });
      break;
    }
  }

  let consecutiveLossCount = 0;
  let lastLossSize = 0;
  for (const trade of mentalTrades) {
    if (isLossStatus(trade.outcome, trade.pnl)) {
      const currSize = estimateTradeSize(trade);
      if (consecutiveLossCount > 0 && lastLossSize > 0) {
        const sizeRatio = currSize / lastLossSize;
        if (
          sizeRatio >= 1 + TILT_THRESHOLDS.SIZE_CREEP.sizeIncreasePct / 100 &&
          consecutiveLossCount >= TILT_THRESHOLDS.SIZE_CREEP.consecutiveLosses
        ) {
          detected.push({
            type: "SIZE_CREEP",
            severity: determineSeverity("SIZE_CREEP", sizeRatio),
            evidenceTradeIds: [trade.executionId ?? trade.id],
            description: `Position size increased ${((sizeRatio - 1) * 100).toFixed(0)}% across consecutive losing trades.`,
            scoreImpact: 24,
          });
          break;
        }
      }
      consecutiveLossCount++;
      lastLossSize = currSize;
    } else {
      consecutiveLossCount = 0;
      lastLossSize = 0;
    }
  }

  const recent = mentalTrades.slice(-12);
  const noChecklist = recent.filter(trade => !trade.checklistCompleted && trade.outcome !== "OPEN");
  if (recent.length >= 4 && noChecklist.length / recent.length >= 0.5) {
    detected.push({
      type: "FOMO",
      severity: "MILD",
      evidenceTradeIds: noChecklist.map(trade => trade.executionId ?? trade.id).slice(0, 5),
      description: "Multiple recent trades were entered without a completed checklist.",
      scoreImpact: 14,
    });
  }

  const earlyExits = recent.filter(trade => trade.outcome === "WIN" && trade.actualRiskReward !== null && trade.actualRiskReward < 0.5);
  if (earlyExits.length >= 3) {
    detected.push({
      type: "EARLY_EXIT",
      severity: "MILD",
      evidenceTradeIds: earlyExits.map(trade => trade.executionId ?? trade.id).slice(0, 5),
      description: "Several winning trades were exited before reaching half of planned reward.",
      scoreImpact: 12,
    });
  }

  const lastThree = recent.slice(-3);
  if (lastThree.length === 3 && lastThree.every(trade => isLossStatus(trade.outcome, trade.pnl))) {
    detected.push({
      type: "PARALYSIS",
      severity: "MILD",
      evidenceTradeIds: lastThree.map(trade => trade.executionId ?? trade.id),
      description: "Three consecutive losses detected. Watch for hesitation or avoidance on valid setups.",
      scoreImpact: 12,
    });
  }

  const todayStart = todayUtc();
  const todayTradeCount = mentalTrades.filter(trade => trade.openedAt >= todayStart).length;
  const averageDailyCount = Math.max(1, mentalTrades.length / Math.max(1, lookbackDays));
  if (todayTradeCount >= Math.ceil(averageDailyCount * TILT_THRESHOLDS.OVERTRADING.stdDeviations) && todayTradeCount >= 5) {
    detected.push({
      type: "OVERTRADING",
      severity: determineSeverity("OVERTRADING", todayTradeCount / averageDailyCount),
      evidenceTradeIds: mentalTrades.filter(trade => trade.openedAt >= todayStart).map(trade => trade.executionId ?? trade.id).slice(0, 8),
      description: `Today's trade count is materially above the ${lookbackDays}-day baseline.`,
      scoreImpact: 18,
    });
  }

  await Promise.all(detected.map(evidence => createTiltEvent(userId, evidence)));

  const activeTilts = await prisma.tiltEvent.findMany({
    where: { userId, resolvedAt: null, createdAt: { gte: since } },
    select: { severity: true },
  });

  const riskLevel = determinePredictiveRisk(
    activeTilts as Array<{ severity: TiltSeverity }>,
    latestScore?.disciplineScore ?? null,
    latestScore?.behavioralHealthScore ?? null
  );
  const impact = detected.reduce((sum, tilt) => sum + tilt.scoreImpact, 0);
  const stabilityScore = Math.max(0, Math.min(100, 100 - impact));
  const drivers = {
    lookbackDays,
    tiltsDetected: detected.map(tilt => tilt.type),
    activeTiltCount: activeTilts.length,
    disciplineScore: latestScore?.disciplineScore ?? null,
    behavioralHealthScore: latestScore?.behavioralHealthScore ?? null,
    tiltSignature: detected[0]?.type ?? "STABLE",
  };

  const risk = await prisma.predictiveRisk.upsert({
    where: { profileId_date: { profileId: profile.id, date: todayUtc() } },
    create: {
      profileId: profile.id,
      date: todayUtc(),
      score: stabilityScore,
      riskLevel,
      drivers,
      recommendation: riskLevel === "RED" ? "Pause new entries until a reset checklist is completed." : riskLevel === "YELLOW" ? "Reduce size and require extra confirmation." : "Continue with normal checklist discipline.",
    },
    update: {
      score: stabilityScore,
      riskLevel,
      drivers,
      recommendation: riskLevel === "RED" ? "Pause new entries until a reset checklist is completed." : riskLevel === "YELLOW" ? "Reduce size and require extra confirmation." : "Continue with normal checklist discipline.",
      computedAt: new Date(),
    },
  });

  return {
    tiltsDetected: detected.map(tilt => tilt.type),
    riskLevel,
    risk,
    drivers,
  };
}
