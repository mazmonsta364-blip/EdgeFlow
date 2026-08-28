import { createHash } from "crypto";
import {
  ME_COACH_PROMPT_VERSION,
  ME_SCORING_VERSION,
  type CoachMode,
  type MentalEdgeCoachContext,
} from "@/lib/mental-edge/types";

export async function buildCoachContext(
  userId: string,
  mode: CoachMode,
  opts: {
    signalId?: string;
    tradeExecutionId?: string;
    currentCheckIn?: MentalEdgeCoachContext["currentCheckIn"];
  } = {},
): Promise<MentalEdgeCoachContext> {
  const { prisma } = await import("@/lib/db/client");
  const profile = await prisma.mentalEdgeProfile.findUnique({ where: { userId } });

  const [latestScore, latestRisk, executions, activeTiltEvents, biometric] = await Promise.all([
    profile
      ? prisma.mentalEdgeScoreSnapshot.findFirst({
          where: { profileId: profile.id },
          orderBy: { computedAt: "desc" },
        })
      : null,
    profile
      ? prisma.predictiveRisk.findFirst({
          where: { profileId: profile.id },
          orderBy: { computedAt: "desc" },
        })
      : null,
    prisma.tradeExecution.findMany({
      where: { traderId: userId },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, ticker: true, status: true, pnl: true, createdAt: true },
    }),
    prisma.tiltEvent.findMany({
      where: { userId, resolvedAt: null },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: { type: true, severity: true, description: true },
    }),
    prisma.biometricReading.findFirst({
      where: { userId },
      orderBy: { readingDate: "desc" },
      select: { hrv: true, sleepScore: true, recoveryScore: true, riskAdjustment: true },
    }),
  ]);

  const executionIds = executions.map(execution => execution.id);
  const recentCheckIns = executionIds.length
    ? await prisma.behavioralCheckIn.findMany({
        where: { userId, tradeExecutionId: { in: executionIds }, type: "POST_TRADE" },
        select: { tradeExecutionId: true, followedPlan: true, confidenceRating: true },
      })
    : [];
  const checkInByExecution = new Map(recentCheckIns.map(checkIn => [checkIn.tradeExecutionId, checkIn]));

  let currentCheckIn = opts.currentCheckIn;
  if (!currentCheckIn) {
    const latest = await prisma.behavioralCheckIn.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        type: true,
        emotionalState: true,
        confidenceRating: true,
        energyLevel: true,
        focusLevel: true,
        notes: true,
      },
    });

    if (latest) {
      currentCheckIn = {
        type: latest.type,
        emotionalState: latest.emotionalState,
        confidenceRating: latest.confidenceRating,
        energyLevel: latest.energyLevel,
        focusLevel: latest.focusLevel,
        notes: latest.notes ?? undefined,
      };
    }
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayTrades = await prisma.tradeExecution.findMany({
    where: { traderId: userId, createdAt: { gte: todayStart } },
    select: { status: true, pnl: true, createdAt: true },
  });

  const wins = todayTrades.filter(trade => trade.status?.includes("WIN")).length;
  const losses = todayTrades.filter(trade => trade.status?.includes("LOSS")).length;
  const totalPnl = todayTrades.reduce((sum, trade) => sum + Number(trade.pnl ?? 0), 0);

  return {
    userId,
    mode,
    scoringVersion: ME_SCORING_VERSION,
    disciplineScore: latestScore?.disciplineScore ?? null,
    behavioralHealth: latestScore?.behavioralHealthScore ?? null,
    tiltScore: latestRisk?.score ?? null,
    confidenceCalibration: latestScore?.confidenceCalibrationScore ?? null,
    predictiveRiskLevel: (latestRisk?.riskLevel ?? "GREEN") as MentalEdgeCoachContext["predictiveRiskLevel"],
    recentTrades: executions.map(execution => {
      const checkIn = checkInByExecution.get(execution.id);
      return {
        ticker: execution.ticker,
        result: execution.status ?? "UNKNOWN",
        pnl: Number(execution.pnl ?? 0),
        followedPlan: checkIn?.followedPlan ?? null,
        confidenceRating: checkIn?.confidenceRating ?? null,
      };
    }),
    currentCheckIn,
    activeTiltEvents: activeTiltEvents as MentalEdgeCoachContext["activeTiltEvents"],
    biometricContext: biometric
      ? {
          recoveryScore: biometric.recoveryScore,
          hrv: biometric.hrv === null ? null : Number(biometric.hrv),
          sleepScore: biometric.sleepScore,
          riskAdjustment: biometric.riskAdjustment ?? 0,
        }
      : undefined,
    sessionStats: todayTrades.length
      ? {
          tradesTotal: todayTrades.length,
          wins,
          losses,
          totalPnl,
          startTime: todayStart.toISOString(),
        }
      : undefined,
  };
}

export function buildCoachFingerprint(ctx: MentalEdgeCoachContext) {
  return createHash("sha256")
    .update([
      ctx.userId,
      ctx.mode,
      ctx.disciplineScore ?? "null",
      ctx.behavioralHealth ?? "null",
      ctx.confidenceCalibration ?? "null",
      ctx.predictiveRiskLevel,
      ctx.activeTiltEvents.map(event => event.type).sort().join(","),
      ctx.currentCheckIn?.emotionalState ?? "none",
      ME_COACH_PROMPT_VERSION,
    ].join(":"))
    .digest("hex");
}
