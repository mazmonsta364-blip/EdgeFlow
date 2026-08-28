export interface BehavioralPattern {
  id: string;
  label: string;
  description: string;
  strength: "STRONG" | "MODERATE" | "WEAK";
  tradeCount: number;
  lastSeen: string;
}

export interface PatternAnalysisResult {
  patterns: BehavioralPattern[];
  analyzedFrom: string;
  analyzedTo: string;
  tradesAnalyzed: number;
  checkInsAnalyzed: number;
  generatedAt: string;
}

export interface PatternAnalyzerJobResult {
  usersProcessed: number;
  patternsFound: number;
  errors: string[];
  durationMs: number;
}

async function detectDayOfWeekBias(userId: string, since: Date): Promise<BehavioralPattern[]> {
  const { prisma } = await import("@/lib/db/client");
  const calibrations = await prisma.confidenceCalibrationPoint.findMany({
    where: { userId, tradeDate: { gte: since } },
    select: { tradeDate: true, actualOutcome: true, returnPct: true },
  });

  if (calibrations.length < 10) return [];

  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const byDay: Record<number, { wins: number; losses: number; returns: number[] }> = {};

  for (const point of calibrations) {
    const day = point.tradeDate.getDay();
    byDay[day] ??= { wins: 0, losses: 0, returns: [] };
    if (point.actualOutcome === "WIN") byDay[day].wins++;
    if (point.actualOutcome === "LOSS") byDay[day].losses++;
    byDay[day].returns.push(Number(point.returnPct));
  }

  const patterns: BehavioralPattern[] = [];
  const now = new Date().toISOString();

  for (const [dayIndex, data] of Object.entries(byDay)) {
    const dayName = days[Number(dayIndex)];
    const total = data.wins + data.losses;
    if (total < 3) continue;

    const winRate = data.wins / total;
    if (winRate < 0.35 && total >= 5) {
      patterns.push({
        id: `${dayName.toLowerCase()}-underperformance`,
        label: `${dayName} Underperformance`,
        description: `Win rate on ${dayName}s is ${(winRate * 100).toFixed(0)}% across ${total} trades. Consider reducing size or taking fewer trades on ${dayName}s until the pattern improves.`,
        strength: total >= 8 ? "STRONG" : "MODERATE",
        tradeCount: total,
        lastSeen: now,
      });
    }

    if (winRate > 0.65 && total >= 5) {
      patterns.push({
        id: `${dayName.toLowerCase()}-strength`,
        label: `${dayName} Strength`,
        description: `${dayName} shows a ${(winRate * 100).toFixed(0)}% win rate across ${total} trades. Protect preparation quality on this day instead of adding unnecessary risk.`,
        strength: total >= 8 ? "STRONG" : "MODERATE",
        tradeCount: total,
        lastSeen: now,
      });
    }
  }

  return patterns;
}

async function detectSizeCreepPattern(userId: string, since: Date): Promise<BehavioralPattern[]> {
  const { prisma } = await import("@/lib/db/client");
  const executions = await prisma.tradeExecution.findMany({
    where: { traderId: userId, createdAt: { gte: since } },
    orderBy: { createdAt: "asc" },
    select: { status: true, entryPrice: true, contracts: true, createdAt: true },
  });

  if (executions.length < 5) return [];

  let creepInstances = 0;
  for (let index = 1; index < executions.length; index++) {
    const previous = executions[index - 1];
    const current = executions[index];
    const previousSize = previous.entryPrice * previous.contracts;
    const currentSize = current.entryPrice * current.contracts;
    const sizeRatio = currentSize / Math.max(1, previousSize);
    if (previous.status?.includes("LOSS") && sizeRatio >= 1.25) creepInstances++;
  }

  if (creepInstances < 2) return [];

  return [{
    id: "post-loss-size-creep",
    label: "Post-Loss Size Creep",
    description: `Detected ${creepInstances} instances of position size increasing at least 25% after a loss. Add a mandatory check-in before increasing size after any losing trade.`,
    strength: creepInstances >= 5 ? "STRONG" : creepInstances >= 3 ? "MODERATE" : "WEAK",
    tradeCount: creepInstances,
    lastSeen: new Date().toISOString(),
  }];
}

async function detectOverconfidencePattern(userId: string, since: Date): Promise<BehavioralPattern[]> {
  const { prisma } = await import("@/lib/db/client");
  const points = await prisma.confidenceCalibrationPoint.findMany({
    where: { userId, tradeDate: { gte: since } },
    select: { statedConfidence: true, actualOutcome: true },
  });

  if (points.length < 8) return [];

  const highConfidenceLosses = points.filter(point => point.statedConfidence >= 4 && point.actualOutcome === "LOSS");
  const rate = highConfidenceLosses.length / points.length;
  if (rate < 0.2) return [];

  return [{
    id: "high-confidence-underperformance",
    label: "High-Confidence Underperformance",
    description: `${(rate * 100).toFixed(0)}% of trades rated 4-5/5 confidence resulted in losses. Treat confidence as a hypothesis until calibration improves.`,
    strength: rate >= 0.35 ? "STRONG" : "MODERATE",
    tradeCount: highConfidenceLosses.length,
    lastSeen: new Date().toISOString(),
  }];
}

async function detectStartStatePattern(userId: string, since: Date): Promise<BehavioralPattern[]> {
  const { prisma } = await import("@/lib/db/client");
  const sessions = await prisma.behavioralCheckIn.findMany({
    where: { userId, type: "SESSION_START", createdAt: { gte: since } },
    orderBy: { createdAt: "asc" },
    select: { emotionalState: true, createdAt: true },
  });

  if (sessions.length < 5) return [];

  const dangerousStarts = sessions.filter(session =>
    ["FRUSTRATED", "OVERCONFIDENT", "FATIGUED"].includes(session.emotionalState),
  );
  const rate = dangerousStarts.length / sessions.length;
  if (rate < 0.25) return [];

  return [{
    id: "dangerous-start-states",
    label: "High-Risk Session Start States",
    description: `${dangerousStarts.length} of the last ${sessions.length} sessions started in frustrated, overconfident, or fatigued states. Add a short reset routine before trading on those days.`,
    strength: rate >= 0.4 ? "STRONG" : "MODERATE",
    tradeCount: dangerousStarts.length,
    lastSeen: new Date().toISOString(),
  }];
}

export async function runPatternAnalyzer(userId?: string): Promise<PatternAnalyzerJobResult> {
  const { prisma } = await import("@/lib/db/client");
  const startedAt = Date.now();
  const errors: string[] = [];
  let totalPatterns = 0;

  const profiles = userId
    ? await prisma.mentalEdgeProfile.findMany({ where: { userId } })
    : await prisma.mentalEdgeProfile.findMany({ take: 250 });

  for (const profile of profiles) {
    try {
      const since = new Date(Date.now() - 90 * 86_400_000);
      const analyzedTo = new Date();
      const [dayBias, sizeCreep, overconfidence, startState] = await Promise.all([
        detectDayOfWeekBias(profile.userId, since),
        detectSizeCreepPattern(profile.userId, since),
        detectOverconfidencePattern(profile.userId, since),
        detectStartStatePattern(profile.userId, since),
      ]);

      const patterns = [...dayBias, ...sizeCreep, ...overconfidence, ...startState].sort((a, b) => {
        const order = { STRONG: 0, MODERATE: 1, WEAK: 2 };
        return order[a.strength] - order[b.strength];
      });
      totalPatterns += patterns.length;

      const analysis: PatternAnalysisResult = {
        patterns,
        analyzedFrom: since.toISOString(),
        analyzedTo: analyzedTo.toISOString(),
        tradesAnalyzed: await prisma.tradeExecution.count({
          where: { traderId: profile.userId, createdAt: { gte: since } },
        }),
        checkInsAnalyzed: await prisma.behavioralCheckIn.count({
          where: { userId: profile.userId, createdAt: { gte: since } },
        }),
        generatedAt: new Date().toISOString(),
      };

      await prisma.traderDNA.upsert({
        where: { traderId: profile.userId },
        create: {
          traderId: profile.userId,
          tradeCount: analysis.tradesAnalyzed,
          winRateByRegime: {},
          avgPnlByRegime: {},
          winRateByQuality: {},
          avgPnlByQuality: {},
          topTickers: {},
          behavioralPatterns: patterns.map(pattern => pattern.id),
          patternSummary: analysis as any,
        },
        update: {
          tradeCount: analysis.tradesAnalyzed,
          behavioralPatterns: patterns.map(pattern => pattern.id),
          patternSummary: analysis as any,
        },
      });
    } catch (err) {
      errors.push(`${profile.userId}: ${String(err).slice(0, 200)}`);
    }
  }

  return {
    usersProcessed: profiles.length,
    patternsFound: totalPatterns,
    errors,
    durationMs: Date.now() - startedAt,
  };
}

export async function analyzeMentalEdgePatterns(userId?: string) {
  const result = await runPatternAnalyzer(userId);
  return { analyzed: result.usersProcessed, ...result };
}
