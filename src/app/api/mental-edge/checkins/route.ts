import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { getOrCreateMentalEdgeProfile, todayUtc } from "@/lib/mental-edge/profile";
import { computeReadinessScore } from "@/lib/mental-edge/scoring/scoring-engine";
import { calculateBehavioralHealthScore } from "@/lib/mental-edge/scoring/behavioral-health-scorer";
import { detectTilt } from "@/lib/mental-edge/scoring/tilt-detector";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const checkins = await prisma.dailyCheckin.findMany({ where: { profileId: profile.id }, orderBy: { completedAt: "desc" }, take: 30 });
  return NextResponse.json({ checkins });
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const readiness = computeReadinessScore(body);
  const { prisma } = await import("@/lib/db/client");
  const checkin = await prisma.dailyCheckin.upsert({
    where: { profileId_date: { profileId: profile.id, date: todayUtc() } },
    create: {
      profileId: profile.id,
      date: todayUtc(),
      sleepRating: Number(body.sleepRating),
      energyRating: Number(body.energyRating),
      stressRating: Number(body.stressRating),
      focusRating: Number(body.focusRating),
      confidenceRating: Number(body.confidenceRating),
      emotionalState: body.emotionalState ?? "NEUTRAL",
      notes: body.notes,
      readinessScore: readiness.score,
      riskLevel: readiness.riskLevel,
    },
    update: {
      sleepRating: Number(body.sleepRating),
      energyRating: Number(body.energyRating),
      stressRating: Number(body.stressRating),
      focusRating: Number(body.focusRating),
      confidenceRating: Number(body.confidenceRating),
      emotionalState: body.emotionalState ?? "NEUTRAL",
      notes: body.notes,
      readinessScore: readiness.score,
      riskLevel: readiness.riskLevel,
      completedAt: new Date(),
    },
  });
  const [behavioralHealth, tilt] = await Promise.all([
    calculateBehavioralHealthScore(userId),
    detectTilt(userId),
  ]);
  return NextResponse.json({ checkin, behavioralHealth, predictiveRisk: tilt.risk });
}
