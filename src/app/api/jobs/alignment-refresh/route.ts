import { NextRequest, NextResponse } from "next/server";

function verifyJobAuth(req: NextRequest): boolean {
  return req.headers.get("authorization") === `Bearer ${process.env.EDGEFLOW_CRON_SECRET}`;
}

export async function GET(req: NextRequest) {
  if (!verifyJobAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { runNightlyAlignmentRefresh } = await import("@/lib/jobs/alignment-job");
  const result = await runNightlyAlignmentRefresh();
  return NextResponse.json(result);
}

