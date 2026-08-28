import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { getOrCreateMentalEdgeProfile } from "@/lib/mental-edge/profile";
import { computeCompositeScore, computeConsistencyScore, computeDecisionQualityScore, computeDisciplineScore, computeProcessScore } from "@/lib/mental-edge/scoring/scoring-engine";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const scores = await prisma.mentalEdgeScoreSnapshot.findMany({ where: { profileId: profile.id }, orderBy: { computedAt: "desc" }, take: 30 });
  return NextResponse.json({ scores });
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const [trades, checkin] = await Promise.all([
    prisma.mentalEdgeTrade.findMany({ where: { profileId: profile.id }, orderBy: { openedAt: "desc" }, take: 20 }),
    prisma.dailyCheckin.findFirst({ where: { profileId: profile.id }, orderBy: { completedAt: "desc" } }),
  ]);
  const discipline = computeDisciplineScore(trades);
  const process = computeProcessScore(trades);
  const decision = computeDecisionQualityScore(trades);
  const consistency = computeConsistencyScore(trades);
  const composite = computeCompositeScore({
    disciplineScore: discipline.score,
    processScore: process.score,
    decisionQualityScore: decision.score,
    consistencyScore: consistency.score,
    readinessScore: checkin?.readinessScore,
  });
  const score = await prisma.mentalEdgeScoreSnapshot.create({
    data: {
      profileId: profile.id,
      windowSize: trades.length,
      disciplineScore: discipline.score,
      processScore: process.score,
      patienceScore: 75,
      consistencyScore: consistency.score,
      behavioralHealthScore: 80,
      decisionQualityScore: decision.score,
      readinessScore: checkin?.readinessScore,
      mentalEdgeScore: composite,
      details: { discipline: discipline.details, process: process.details, decision: decision.details, consistency: consistency.details } as any,
    },
  });
  return NextResponse.json({ score });
}
