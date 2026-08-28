import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { getOrCreateMentalEdgeProfile } from "@/lib/mental-edge/profile";

function weekStart(date = new Date()) {
  const next = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = next.getUTCDay() || 7;
  next.setUTCDate(next.getUTCDate() - day + 1);
  return next;
}

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const reviews = await prisma.weeklyReview.findMany({ where: { profileId: profile.id }, orderBy: { weekStart: "desc" }, take: 12 });
  return NextResponse.json({ reviews });
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const start = weekStart();
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 6);
  const [trades, scores, alerts] = await Promise.all([
    prisma.mentalEdgeTrade.findMany({ where: { profileId: profile.id, openedAt: { gte: start, lte: end } } }),
    prisma.mentalEdgeScoreSnapshot.findMany({ where: { profileId: profile.id, computedAt: { gte: start, lte: end } } }),
    prisma.behavioralAlert.count({ where: { profileId: profile.id, detectedAt: { gte: start, lte: end } } }),
  ]);
  const avg = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  const review = await prisma.weeklyReview.upsert({
    where: { profileId_weekStart: { profileId: profile.id, weekStart: start } },
    create: {
      profileId: profile.id,
      weekStart: start,
      weekEnd: end,
      tradesTaken: trades.length,
      totalPnl: trades.reduce((sum, trade) => sum + (trade.pnl ?? 0), 0),
      avgDisciplineScore: avg(scores.map(score => score.disciplineScore)),
      avgProcessScore: avg(scores.map(score => score.processScore)),
      avgDecisionQuality: avg(scores.map(score => score.decisionQualityScore)),
      alertsFired: alerts,
      focusArea: "Protect process quality before adding trade frequency.",
      coachSummary: "This review is generated from the current Mental Edge foundation data.",
    },
    update: {
      tradesTaken: trades.length,
      totalPnl: trades.reduce((sum, trade) => sum + (trade.pnl ?? 0), 0),
      avgDisciplineScore: avg(scores.map(score => score.disciplineScore)),
      avgProcessScore: avg(scores.map(score => score.processScore)),
      avgDecisionQuality: avg(scores.map(score => score.decisionQualityScore)),
      alertsFired: alerts,
      generatedAt: new Date(),
    },
  });
  return NextResponse.json({ review });
}
