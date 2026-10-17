import { NextRequest, NextResponse } from "next/server";

import { captureMarketSnapshot, fetchMarketData } from "@/lib/snapshot/capture";
import { publishSignalEvent } from "@/lib/signals/feed-publisher";

export const maxDuration = 300;

export async function GET(req: NextRequest) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await fetchMarketData();
  if (!data) return NextResponse.json({ error: "Market data fetch failed" }, { status: 503 });

  const snapshot = await captureMarketSnapshot(data);
  await publishSignalEvent("snapshot:market", {
    snapshotId: snapshot.id,
    regime: snapshot.marketRegime,
    breadthScore: snapshot.breadthScore,
    vixLevel: snapshot.vixLevel,
    capturedAt: snapshot.capturedAt.toISOString(),
  });

  return NextResponse.json({ ok: true, snapshotId: snapshot.id });
}
