const ROLLING_WINDOW = 20;

function pearsonCorrelation(x: number[], y: number[]) {
  const n = x.length;
  if (n < 5) return 0;
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = y.reduce((a, b) => a + b, 0) / n;
  const num = x.reduce((sum, xi, index) => sum + (xi - mx) * (y[index] - my), 0);
  const den = Math.sqrt(
    x.reduce((sum, xi) => sum + Math.pow(xi - mx, 2), 0) *
    y.reduce((sum, yi) => sum + Math.pow(yi - my, 2), 0)
  );
  return den === 0 ? 0 : num / den;
}

function getOutcome(execution: { status?: string | null; pnl?: number | null }) {
  const status = execution.status ?? "";
  if (status.includes("WIN") || Number(execution.pnl ?? 0) > 0) return "WIN";
  if (status.includes("LOSS") || Number(execution.pnl ?? 0) < 0) return "LOSS";
  return "BREAKEVEN";
}

function getReturnPct(execution: { entryPrice: number; exitPrice?: number | null; pnlPct?: number | null; signalType?: string | null }) {
  if (typeof execution.pnlPct === "number") return execution.pnlPct;
  if (!execution.entryPrice || !execution.exitPrice) return 0;
  const raw = ((execution.exitPrice - execution.entryPrice) / execution.entryPrice) * 100;
  return execution.signalType === "PUT" ? -raw : raw;
}

export async function updateConfidenceCalibration(userId: string, tradeExecutionId: string): Promise<number | null> {
  const { prisma } = await import("@/lib/db/client");
  const preCheckIn = await prisma.behavioralCheckIn.findFirst({
    where: { userId, tradeExecutionId, type: "PRE_TRADE" },
    select: { confidenceRating: true },
  });
  if (!preCheckIn?.confidenceRating) return null;

  const execution = await prisma.tradeExecution.findUnique({
    where: { id: tradeExecutionId },
    select: {
      id: true,
      traderId: true,
      ticker: true,
      status: true,
      entryPrice: true,
      exitPrice: true,
      pnl: true,
      pnlPct: true,
      signalType: true,
      exitTime: true,
      createdAt: true,
    },
  });
  if (!execution || execution.traderId !== userId) return null;

  const outcome = getOutcome(execution);
  const returnPct = getReturnPct(execution);
  const pnl = Number(execution.pnl ?? 0);
  const confidenceOffset = preCheckIn.confidenceRating - 3;
  const calibrationDelta = outcome === "WIN"
    ? confidenceOffset
    : outcome === "LOSS"
      ? -confidenceOffset
      : 0;

  await prisma.confidenceCalibrationPoint.upsert({
    where: { tradeExecutionId },
    create: {
      userId,
      tradeExecutionId,
      ticker: execution.ticker,
      statedConfidence: preCheckIn.confidenceRating,
      actualOutcome: outcome,
      pnl,
      returnPct,
      calibrationDelta,
      tradeDate: execution.exitTime ?? execution.createdAt,
    },
    update: {
      statedConfidence: preCheckIn.confidenceRating,
      actualOutcome: outcome,
      pnl,
      returnPct,
      calibrationDelta,
      tradeDate: execution.exitTime ?? execution.createdAt,
    },
  });

  const points = await prisma.confidenceCalibrationPoint.findMany({
    where: { userId },
    orderBy: { tradeDate: "desc" },
    take: ROLLING_WINDOW,
    select: { statedConfidence: true, returnPct: true },
  });

  if (points.length < 5) return null;

  const confidences = points.map(point => point.statedConfidence);
  const returns = points.map(point => Number(point.returnPct));
  const correlation = Math.round(pearsonCorrelation(confidences, returns) * 100) / 100;

  const profile = await prisma.mentalEdgeProfile.findUnique({ where: { userId } });
  if (profile) {
    const latest = await prisma.mentalEdgeScoreSnapshot.findFirst({
      where: { profileId: profile.id },
      orderBy: { computedAt: "desc" },
    });
    await prisma.mentalEdgeScoreSnapshot.create({
      data: {
        profileId: profile.id,
        tradeId: tradeExecutionId,
        windowSize: points.length,
        disciplineScore: latest?.disciplineScore ?? 75,
        processScore: latest?.processScore ?? 75,
        patienceScore: latest?.patienceScore ?? 75,
        consistencyScore: latest?.consistencyScore ?? 75,
        behavioralHealthScore: latest?.behavioralHealthScore ?? 75,
        decisionQualityScore: latest?.decisionQualityScore ?? 75,
        confidenceCalibrationScore: correlation,
        readinessScore: latest?.readinessScore,
        mentalEdgeScore: latest?.mentalEdgeScore ?? 75,
        details: {
          ...(latest?.details as Record<string, unknown> | null ?? {}),
          confidenceCalibration: { correlation, samples: points.length },
        },
      },
    });
  }

  return correlation;
}
