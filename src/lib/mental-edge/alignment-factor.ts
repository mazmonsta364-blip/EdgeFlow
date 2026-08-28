import { getOrCreateMentalEdgeProfile } from "@/lib/mental-edge/profile";

export async function getBehavioralAlignmentFactor(userId: string): Promise<number | null> {
  const { prisma } = await import("@/lib/db/client");
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const latestScore = await prisma.mentalEdgeScoreSnapshot.findFirst({
    where: { profileId: profile.id },
    orderBy: { computedAt: "desc" },
    select: {
      disciplineScore: true,
      behavioralHealthScore: true,
      mentalEdgeScore: true,
    },
  });

  if (!latestScore) return null;
  const latestRisk = await prisma.predictiveRisk.findFirst({
    where: { profileId: profile.id },
    orderBy: { computedAt: "desc" },
    select: { riskLevel: true },
  });
  const discipline = latestScore.disciplineScore ?? latestScore.mentalEdgeScore ?? 70;
  const health = latestScore.behavioralHealthScore ?? 70;
  const base = discipline * 0.6 + health * 0.4;
  const riskMultiplier = latestRisk?.riskLevel === "RED" ? 0.5 : latestRisk?.riskLevel === "YELLOW" || latestRisk?.riskLevel === "ORANGE" ? 0.8 : 1.0;

  return Math.round(Math.max(0, Math.min(100, base * riskMultiplier)));
}
