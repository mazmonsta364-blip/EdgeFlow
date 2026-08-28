import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { getOrCreateMentalEdgeProfile, getProfileBundle } from "@/lib/mental-edge/profile";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await getOrCreateMentalEdgeProfile(userId);
  return NextResponse.json(await getProfileBundle(userId));
}

export async function PATCH(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const updated = await prisma.mentalEdgeProfile.update({
    where: { id: profile.id },
    data: {
      tradingStyle: body.tradingStyle,
      onboardingCompleted: body.onboardingCompleted,
      mentalEdgeTier: body.mentalEdgeTier,
    },
  });
  return NextResponse.json({ profile: updated });
}
