import { NextRequest, NextResponse } from "next/server";

function verifyJobAuth(req: NextRequest): boolean {
  return req.headers.get("authorization") === `Bearer ${process.env.EDGEFLOW_CRON_SECRET}`;
}

export const maxDuration = 300;

export async function GET(req: NextRequest) {
  if (!verifyJobAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { runNightlyIntelligenceJob } = await import("@/lib/jobs/market-intelligence-jobs");
  const result = await runNightlyIntelligenceJob();
  return NextResponse.json({ job: "nightly-intelligence", ...result });
}
