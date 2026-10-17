import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { captureMarketSnapshot, fetchMarketData } from "@/lib/snapshot/capture";

const db = prisma as any;

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const data = await fetchMarketData();
  if (!data) return NextResponse.json({ error: "Market data unavailable" }, { status: 503 });

  const snapshot = await captureMarketSnapshot(data);
  return NextResponse.json({ snapshot });
}

export async function GET() {
  const snapshot = await db.marketSnapshot.findFirst({
    orderBy: [{ capturedAt: "desc" }, { createdAt: "desc" }],
  });
  if (!snapshot) return NextResponse.json({ error: "No snapshot found" }, { status: 404 });
  return NextResponse.json({ snapshot });
}
