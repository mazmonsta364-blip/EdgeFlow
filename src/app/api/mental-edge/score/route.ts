import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { getOrCreateMentalEdgeProfile } from "@/lib/mental-edge/profile";
import { calculateDisciplineScore } from "@/lib/mental-edge/scoring/discipline-scorer";
import { calculateBehavioralHealthScore } from "@/lib/mental-edge/scoring/behavioral-health-scorer";
import { ME_FLAGS } from "@/lib/mental-edge/types";

export async function GET(req: NextRequest) {
  if (!ME_FLAGS.dashboard) return NextResponse.json({ error: "Feature unavailable." }, { status: 503 });
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  let latestScore = await prisma.mentalEdgeScoreSnapshot.findFirst({
    where: { profileId: profile.id },
    orderBy: { computedAt: "desc" },
  });

  if (!latestScore) {
    latestScore = await calculateDisciplineScore(userId);
  }

  const latestRisk = await prisma.predictiveRisk.findFirst({
    where: { profileId: profile.id },
    orderBy: { computedAt: "desc" },
  });
  const details = latestScore.details && typeof latestScore.details === "object"
    ? latestScore.details as Record<string, any>
    : {};
  const behavioralHealthBreakdown = details.behavioralHealth?.components ?? null;

  const payload = {
    disciplineScore: Math.round(latestScore.disciplineScore),
    behavioralHealthScore: Math.round(latestScore.behavioralHealthScore),
    behavioralHealthBreakdown,
    confidenceCalibration: latestScore.confidenceCalibrationScore ?? null,
    mentalEdgeScore: Math.round(latestScore.mentalEdgeScore),
    predictiveRiskLevel: latestRisk?.riskLevel ?? "GREEN",
    riskLevel: latestRisk?.riskLevel ?? null,
    tradeCount: profile.totalScoredTrades,
    updatedAt: latestScore.computedAt,
  };

  return NextResponse.json({ ...payload, data: payload });
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [score, health] = await Promise.all([
    calculateDisciplineScore(userId),
    calculateBehavioralHealthScore(userId),
  ]);

  return NextResponse.json({
    disciplineScore: Math.round(score.disciplineScore),
    behavioralHealthScore: health.behavioralHealthScore,
    mentalEdgeScore: Math.round(score.mentalEdgeScore),
    riskLevel: health.riskLevel,
    refreshed: true,
    updatedAt: score.computedAt,
  });
}
