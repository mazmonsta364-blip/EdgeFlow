import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { buildReplayPackages } from "@/lib/mental-edge/replay/replay-engine";
import { ME_FLAGS } from "@/lib/mental-edge/types";

export async function GET(req: NextRequest) {
  if (!ME_FLAGS.replay) return NextResponse.json({ error: "Replay unavailable." }, { status: 503 });
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const dateStr = req.nextUrl.searchParams.get("date");
  if (dateStr) {
    const sessionDate = new Date(dateStr);
    sessionDate.setUTCHours(0, 0, 0, 0);
    const { prisma } = await import("@/lib/db/client");
    const replay = await prisma.mentalEdgeReplay.findUnique({ where: { userId_sessionDate: { userId, sessionDate } } });
    if (!replay) return NextResponse.json({ error: "No replay data for this date." }, { status: 404 });
    return NextResponse.json({ data: replay, ...replay });
  }

  const daysBack = Number(req.nextUrl.searchParams.get("daysBack") ?? 7);
  const replay = await buildReplayPackages(userId, { daysBack });
  return NextResponse.json(replay);
}
