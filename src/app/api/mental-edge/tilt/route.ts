import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { detectTilt } from "@/lib/mental-edge/scoring/tilt-detector";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const result = await detectTilt(userId);
  return NextResponse.json({
    risk: result.risk,
    tiltSignature: result.drivers.tiltSignature,
    drivers: result.drivers,
  });
}

export async function POST(req: NextRequest) {
  return GET(req);
}
