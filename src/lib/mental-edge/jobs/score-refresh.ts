import { calculateDisciplineScore } from "@/lib/mental-edge/scoring/discipline-scorer";
import { calculateBehavioralHealthScore } from "@/lib/mental-edge/scoring/behavioral-health-scorer";
import { detectTilt } from "@/lib/mental-edge/scoring/tilt-detector";

export interface ScoreRefreshResult {
  usersProcessed: number;
  errors: string[];
  durationMs: number;
}

export async function refreshAllMentalEdgeScores(): Promise<ScoreRefreshResult> {
  const startedAt = Date.now();
  const errors: string[] = [];
  const { prisma } = await import("@/lib/db/client");
  const [profileUsers, scoredUsers] = await Promise.all([
    prisma.mentalEdgeProfile.findMany({ select: { userId: true }, take: 250 }),
    prisma.mentalEdgeScore.findMany({ select: { traderId: true }, take: 250 }),
  ]);
  const userIds = [...new Set([...profileUsers.map(user => user.userId), ...scoredUsers.map(user => user.traderId)])];

  for (const userId of userIds) {
    try {
      await calculateDisciplineScore(userId);
      await calculateBehavioralHealthScore(userId);
      await detectTilt(userId, { lookbackDays: Number.parseInt(process.env.ME_TILT_LOOKBACK_DAYS ?? "30", 10) });
    } catch (error) {
      errors.push(`${userId}: ${String(error).slice(0, 200)}`);
    }
  }

  return { usersProcessed: userIds.length, errors, durationMs: Date.now() - startedAt };
}

export async function refreshMentalEdgeScores(userId?: string) {
  if (!userId) {
    const result = await refreshAllMentalEdgeScores();
    return { refreshed: result.usersProcessed, results: [], ...result };
  }

  const { prisma } = await import("@/lib/db/client");
  const profiles = userId
    ? await prisma.mentalEdgeProfile.findMany({ where: { userId } })
    : await prisma.mentalEdgeProfile.findMany({ take: 250 });

  const results = [];
  for (const profile of profiles) {
    const [discipline, health, tilt] = await Promise.all([
      calculateDisciplineScore(profile.userId),
      calculateBehavioralHealthScore(profile.userId),
      detectTilt(profile.userId),
    ]);
    results.push({ userId: profile.userId, disciplineScore: discipline.mentalEdgeScore, health, riskLevel: tilt.risk.riskLevel });
  }

  return { refreshed: results.length, results };
}
