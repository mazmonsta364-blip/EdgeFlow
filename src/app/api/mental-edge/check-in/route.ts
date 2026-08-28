import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserId } from "@/lib/auth";
import { calculateBehavioralHealthScore } from "@/lib/mental-edge/scoring/behavioral-health-scorer";
import { detectTilt } from "@/lib/mental-edge/scoring/tilt-detector";

const Schema = z.object({
  type: z.enum(["PRE_TRADE", "POST_TRADE", "SESSION_START", "SESSION_END"]),
  emotionalState: z.enum(["SHARP", "CALM", "NERVOUS", "EXCITED", "FRUSTRATED", "FATIGUED", "OVERCONFIDENT"]),
  confidenceRating: z.number().int().min(1).max(5),
  energyLevel: z.number().int().min(1).max(5),
  focusLevel: z.number().int().min(1).max(5),
  signalId: z.string().optional(),
  tradeExecutionId: z.string().optional(),
  followedPlan: z.boolean().optional(),
  executionRating: z.number().int().min(1).max(5).optional(),
  notes: z.string().max(500).optional(),
});

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const body = Schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: "Invalid check-in data." }, { status: 400 });

  const { prisma } = await import("@/lib/db/client");
  const checkIn = await prisma.behavioralCheckIn.create({
    data: { userId, ...body.data },
  });

  if (body.data.type === "POST_TRADE") {
    const [behavioralHealth, tilt] = await Promise.all([
      calculateBehavioralHealthScore(userId),
      detectTilt(userId),
    ]);
    return NextResponse.json({ data: checkIn, checkIn, behavioralHealth, predictiveRisk: tilt.risk }, { status: 201 });
  }

  return NextResponse.json({ data: checkIn, checkIn }, { status: 201 });
}
