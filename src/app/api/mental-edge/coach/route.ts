import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { buildCoachContext, buildCoachFingerprint, generateCoachResponse } from "@/lib/mental-edge/coach/coach-engine";
import { ME_FLAGS, type CoachMode } from "@/lib/mental-edge/types";

const COACH_MODES = new Set(["PRE_TRADE", "POST_TRADE", "SESSION_REVIEW"]);

export async function POST(req: NextRequest) {
  if (!ME_FLAGS.coach) return NextResponse.json({ error: "Coach unavailable." }, { status: 503 });
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const requestedMode = String(body.mode ?? "PRE_TRADE").toUpperCase();
  const mode = (COACH_MODES.has(requestedMode) ? requestedMode : "PRE_TRADE") as CoachMode;
  const context = await buildCoachContext(userId, mode, {
    signalId: body.signalId,
    tradeExecutionId: body.tradeExecutionId,
    currentCheckIn: body.currentCheckIn,
  });
  const fingerprint = buildCoachFingerprint(context);
  const coach = await generateCoachResponse(context, fingerprint);
  return NextResponse.json({
    data: coach.response,
    meta: { isDeterministicFallback: coach.isDeterministicFallback, mode },
    coach: {
      ...coach.response,
      message: coach.response.assessment,
      isDeterministicFallback: coach.isDeterministicFallback,
      fingerprint,
    },
  });
}
