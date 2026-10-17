import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { checkDataSources } from "@/lib/market-movers/adapters";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const health = await checkDataSources();
  const allOk = Object.values(health).every((value) => value === "ok");

  return NextResponse.json(
    { ...health, status: allOk ? "ok" : "degraded", timestamp: new Date().toISOString() },
    { status: allOk ? 200 : 503 },
  );
}
