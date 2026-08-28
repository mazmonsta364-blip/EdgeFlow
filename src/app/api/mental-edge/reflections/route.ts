import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { getOrCreateMentalEdgeProfile, todayUtc } from "@/lib/mental-edge/profile";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const reflections = await prisma.eveningReflection.findMany({ where: { profileId: profile.id }, orderBy: { completedAt: "desc" }, take: 20 });
  return NextResponse.json({ reflections });
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const reflection = await prisma.eveningReflection.create({
    data: {
      profileId: profile.id,
      sessionId: body.sessionId,
      date: todayUtc(),
      followedProcess: Boolean(body.followedProcess),
      emotionalTriggers: body.emotionalTriggers,
      improvementFocus: body.improvementFocus,
      bestDecision: body.bestDecision,
      worstDecision: body.worstDecision,
      overallGrade: body.overallGrade,
      notes: body.notes,
    },
  });
  return NextResponse.json({ reflection }, { status: 201 });
}
