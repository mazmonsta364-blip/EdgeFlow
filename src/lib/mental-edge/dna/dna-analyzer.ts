import { DNA_TRADE_GATE } from "@/lib/mental-edge/types";

type TraderDNAResult = {
  locked: boolean;
  tradeCount: number;
  tradesNeeded?: number;
  tradesRemaining?: number;
  gate: number;
  dominantTiltType?: string | null;
  tiltCounts?: Record<string, number>;
};

function emptyBreakdowns() {
  return {
    winRateByRegime: {},
    avgPnlByRegime: {},
    winRateByQuality: {},
    avgPnlByQuality: {},
    topTickers: {},
  };
}

export async function generateTraderDNA(userId: string): Promise<TraderDNAResult> {
  const { prisma } = await import("@/lib/db/client");
  const tradeCount = await prisma.tradeExecution.count({ where: { traderId: userId } });

  if (tradeCount < DNA_TRADE_GATE) {
    return {
      locked: true,
      tradeCount,
      tradesNeeded: DNA_TRADE_GATE - tradeCount,
      tradesRemaining: DNA_TRADE_GATE - tradeCount,
      gate: DNA_TRADE_GATE,
    };
  }

  const tiltHistory = await prisma.tiltEvent.findMany({
    where: { userId },
    select: { type: true },
  });
  const tiltCounts = tiltHistory.reduce<Record<string, number>>((acc, tilt) => {
    acc[tilt.type] = (acc[tilt.type] ?? 0) + 1;
    return acc;
  }, {});
  const dominantTiltType = Object.entries(tiltCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  const recentScores = await prisma.mentalEdgeScore.findMany({
    where: { traderId: userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const average = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
  const patterns = [
    dominantTiltType ? `Dominant tilt: ${dominantTiltType}` : "No dominant tilt detected",
    ...Object.entries(tiltCounts).map(([type, count]) => `${type}: ${count}`),
  ];

  const base = emptyBreakdowns();
  await prisma.traderDNA.upsert({
    where: { traderId: userId },
    create: {
      traderId: userId,
      tradeCount,
      ...base,
      avgDisciplineScore: Math.round(average(recentScores.map(score => score.disciplineScore))),
      avgExecutionScore: Math.round(average(recentScores.map(score => score.executionScore))),
      avgRiskScore: Math.round(average(recentScores.map(score => score.riskScore))),
      avgConsistencyScore: Math.round(average(recentScores.map(score => score.consistencyScore))),
      behavioralPatterns: patterns,
      dominantTiltType: dominantTiltType as any,
      tradeCountAtGeneration: tradeCount,
      generatedAt: new Date(),
      patternSummary: { dominantTiltType, tiltCounts },
    },
    update: {
      tradeCount,
      avgDisciplineScore: Math.round(average(recentScores.map(score => score.disciplineScore))),
      avgExecutionScore: Math.round(average(recentScores.map(score => score.executionScore))),
      avgRiskScore: Math.round(average(recentScores.map(score => score.riskScore))),
      avgConsistencyScore: Math.round(average(recentScores.map(score => score.consistencyScore))),
      behavioralPatterns: patterns,
      dominantTiltType: dominantTiltType as any,
      tradeCountAtGeneration: tradeCount,
      generatedAt: new Date(),
      patternSummary: { dominantTiltType, tiltCounts },
    },
  });

  return {
    locked: false,
    tradeCount,
    gate: DNA_TRADE_GATE,
    dominantTiltType,
    tiltCounts,
  };
}

export async function analyzeTraderDNA(userId: string) {
  const { prisma } = await import("@/lib/db/client");
  const generated = await generateTraderDNA(userId);
  if (generated.locked) {
    return {
      locked: true,
      tradeCount: generated.tradeCount,
      tradesRemaining: generated.tradesRemaining,
      gate: generated.gate,
    };
  }

  const dna = await prisma.traderDNA.findUnique({ where: { traderId: userId } });
  return {
    locked: false,
    tradeCount: generated.tradeCount,
    avgDisciplineScore: dna?.avgDisciplineScore ?? 0,
    avgExecutionScore: dna?.avgExecutionScore ?? 0,
    avgRiskScore: dna?.avgRiskScore ?? 0,
    avgConsistencyScore: dna?.avgConsistencyScore ?? 0,
    primaryPattern: generated.dominantTiltType ?? "PROCESS_STABLE",
    dominantTiltType: generated.dominantTiltType,
    tiltCounts: generated.tiltCounts,
    strengths: (dna?.behavioralPatterns ?? []).slice(0, 2),
    watchouts: generated.dominantTiltType ? [`Watch for ${generated.dominantTiltType.toLowerCase().replace("_", " ")} behavior.`] : [],
    updatedAt: dna?.generatedAt?.toISOString() ?? new Date().toISOString(),
  };
}
