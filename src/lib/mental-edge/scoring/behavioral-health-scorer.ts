import { getOrCreateMentalEdgeProfile, todayUtc } from "@/lib/mental-edge/profile";
import {
  BEHAVIORAL_HEALTH_WEIGHTS,
  EMOTIONAL_STATE_SCORES,
  ME_SCORING_VERSION,
  RISK_LEVEL_THRESHOLDS,
  clampMentalEdgeScore,
  normalizeRiskLevel,
  type EmotionalState,
  type RiskLevel,
} from "@/lib/mental-edge/types";

const LOOKBACK_DAYS = 14;
const MIN_CHECKINS = 3;

export interface BehavioralHealthScoreResult {
  behavioralHealthScore: number;
  riskLevel: RiskLevel;
  averageReadiness: number;
  samples: number;
  components: {
    emotionalBaseline: number;
    sessionConsistency: number;
    recoveryRate: number;
  };
}

function avgEmotionalScore(states: EmotionalState[]) {
  if (!states.length) return 70;
  return states.reduce((sum, state) => sum + (EMOTIONAL_STATE_SCORES[state] ?? 50), 0) / states.length;
}

function scoreConsistency(scores: number[]) {
  if (scores.length < 3) return 70;
  const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  const variance = scores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / scores.length;
  const stdDev = Math.sqrt(variance);

  if (stdDev < 5) return 95;
  if (stdDev < 10) return 80;
  if (stdDev < 20) return 60;
  if (stdDev < 30) return 40;
  return 20;
}

function scoreRecovery(sessions: Array<{ start: EmotionalState; end: EmotionalState }>) {
  if (!sessions.length) return 70;
  const recoveries: number[] = sessions.map(session => {
    const startScore = EMOTIONAL_STATE_SCORES[session.start] ?? 50;
    const endScore = EMOTIONAL_STATE_SCORES[session.end] ?? 50;
    if (endScore >= startScore) return 1;
    return endScore > 40 ? 0.5 : 0;
  });

  return Math.round((recoveries.reduce((sum, recovery) => sum + recovery, 0) / recoveries.length) * 100);
}

function behavioralRiskLevel(score: number): RiskLevel {
  if (score < RISK_LEVEL_THRESHOLDS.HEALTH_RED) return "RED";
  if (score < RISK_LEVEL_THRESHOLDS.HEALTH_YELLOW) return "YELLOW";
  return "GREEN";
}

function calculateCompositeScore(input: {
  latestDisciplineScore: number;
  behavioralHealthScore: number;
  latestDecisionQualityScore: number;
  latestConsistencyScore: number;
}) {
  return clampMentalEdgeScore(
    input.latestDisciplineScore * 0.35 +
      input.behavioralHealthScore * 0.3 +
      input.latestDecisionQualityScore * 0.2 +
      input.latestConsistencyScore * 0.15,
  );
}

export async function calculateBehavioralHealthScore(userId: string): Promise<BehavioralHealthScoreResult> {
  const { prisma } = await import("@/lib/db/client");
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const since = new Date(Date.now() - LOOKBACK_DAYS * 86_400_000);

  const checkIns = await prisma.behavioralCheckIn.findMany({
    where: { userId, createdAt: { gte: since } },
    orderBy: { createdAt: "asc" },
    select: {
      type: true,
      emotionalState: true,
      createdAt: true,
    },
  });

  let components = {
    emotionalBaseline: 70,
    sessionConsistency: 70,
    recoveryRate: 70,
  };

  let score = 70;

  if (checkIns.length >= MIN_CHECKINS) {
    const states = checkIns.map(checkIn => checkIn.emotionalState as EmotionalState);
    const sessionStarts = checkIns
      .filter(checkIn => checkIn.type === "SESSION_START")
      .map(checkIn => checkIn.emotionalState as EmotionalState);
    const sessionEnds = checkIns
      .filter(checkIn => checkIn.type === "SESSION_END")
      .map(checkIn => checkIn.emotionalState as EmotionalState);
    const sessions = sessionStarts.map((start, index) => ({ start, end: sessionEnds[index] ?? start }));

    components = {
      emotionalBaseline: avgEmotionalScore(states),
      sessionConsistency: scoreConsistency(states.map(state => EMOTIONAL_STATE_SCORES[state] ?? 50)),
      recoveryRate: scoreRecovery(sessions),
    };

    score = clampMentalEdgeScore(
      components.emotionalBaseline * BEHAVIORAL_HEALTH_WEIGHTS.emotionalBaseline +
        components.sessionConsistency * BEHAVIORAL_HEALTH_WEIGHTS.sessionConsistency +
        components.recoveryRate * BEHAVIORAL_HEALTH_WEIGHTS.recoveryRate,
    );
  } else {
    const dailyCheckins = await prisma.dailyCheckin.findMany({
      where: { profileId: profile.id, completedAt: { gte: since } },
      orderBy: { completedAt: "desc" },
      take: LOOKBACK_DAYS,
      select: { readinessScore: true, stressRating: true },
    });

    if (dailyCheckins.length) {
      const averageReadiness =
        dailyCheckins.reduce((sum, checkin) => sum + checkin.readinessScore, 0) / dailyCheckins.length;
      const averageStress =
        dailyCheckins.reduce((sum, checkin) => sum + checkin.stressRating, 0) / dailyCheckins.length;
      score = clampMentalEdgeScore(averageReadiness - Math.max(0, averageStress - 5) * 3);
      components = {
        emotionalBaseline: score,
        sessionConsistency: scoreConsistency(dailyCheckins.map(checkin => checkin.readinessScore)),
        recoveryRate: 70,
      };
    }
  }

  const riskLevel = behavioralRiskLevel(score);
  const latestScore = await prisma.mentalEdgeScoreSnapshot.findFirst({
    where: { profileId: profile.id },
    orderBy: { computedAt: "desc" },
  });

  await prisma.mentalEdgeScoreSnapshot.create({
    data: {
      profileId: profile.id,
      windowSize: checkIns.length,
      disciplineScore: latestScore?.disciplineScore ?? 75,
      processScore: latestScore?.processScore ?? 75,
      patienceScore: latestScore?.patienceScore ?? 75,
      consistencyScore: latestScore?.consistencyScore ?? 75,
      behavioralHealthScore: score,
      decisionQualityScore: latestScore?.decisionQualityScore ?? 75,
      confidenceCalibrationScore: latestScore?.confidenceCalibrationScore,
      readinessScore: latestScore?.readinessScore,
      mentalEdgeScore: calculateCompositeScore({
        latestDisciplineScore: latestScore?.disciplineScore ?? 75,
        behavioralHealthScore: score,
        latestDecisionQualityScore: latestScore?.decisionQualityScore ?? 75,
        latestConsistencyScore: latestScore?.consistencyScore ?? 75,
      }),
      details: {
        ...(latestScore?.details && typeof latestScore.details === "object" ? latestScore.details : {}),
        behavioralHealth: {
          source: checkIns.length >= MIN_CHECKINS ? "behavioral_checkins" : "daily_checkins_fallback",
          lookbackDays: LOOKBACK_DAYS,
          minimumCheckins: MIN_CHECKINS,
          samples: checkIns.length,
          components,
          scoringVersion: ME_SCORING_VERSION,
        },
      },
      scoreWeights: {
        discipline: 0.35,
        behavioralHealth: 0.3,
        decisionQuality: 0.2,
        consistency: 0.15,
      },
    },
  });

  await prisma.predictiveRisk.upsert({
    where: { profileId_date: { profileId: profile.id, date: todayUtc() } },
    create: {
      profileId: profile.id,
      date: todayUtc(),
      score,
      riskLevel: normalizeRiskLevel(score),
      drivers: { behavioralHealth: components, source: "behavioral_health" },
      recommendation:
        riskLevel === "RED"
          ? "Reduce size and complete a reset before taking another trade."
          : "Keep following the checklist and maintain normal risk discipline.",
    },
    update: {
      score,
      riskLevel: normalizeRiskLevel(score),
      drivers: { behavioralHealth: components, source: "behavioral_health" },
      recommendation:
        riskLevel === "RED"
          ? "Reduce size and complete a reset before taking another trade."
          : "Keep following the checklist and maintain normal risk discipline.",
      computedAt: new Date(),
    },
  });

  return {
    behavioralHealthScore: score,
    riskLevel,
    averageReadiness: score,
    samples: checkIns.length,
    components,
  };
}
