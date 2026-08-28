import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { getOrCreateMentalEdgeProfile, todayUtc } from "@/lib/mental-edge/profile";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const risk = await prisma.predictiveRisk.findFirst({ where: { profileId: profile.id }, orderBy: { computedAt: "desc" } });
  return NextResponse.json({ risk });
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const checkin = await prisma.dailyCheckin.findFirst({ where: { profileId: profile.id }, orderBy: { completedAt: "desc" } });
  const score = checkin?.readinessScore ?? 70;
  const riskLevel = score >= 80 ? "GREEN" : score >= 65 ? "YELLOW" : score >= 45 ? "ORANGE" : "RED";
  const risk = await prisma.predictiveRisk.upsert({
    where: { profileId_date: { profileId: profile.id, date: todayUtc() } },
    create: { profileId: profile.id, date: todayUtc(), score, riskLevel, drivers: { readinessScore: score } as any, recommendation: "Follow checklist before every trade." },
    update: { score, riskLevel, drivers: { readinessScore: score } as any, recommendation: "Follow checklist before every trade.", computedAt: new Date() },
  });
  return NextResponse.json({ risk });
}
