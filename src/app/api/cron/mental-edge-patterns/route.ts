import { NextRequest, NextResponse } from "next/server";
import { runPatternAnalyzer } from "@/lib/mental-edge/jobs/pattern-analyzer";

function authorized(req: NextRequest) {
  const secret = process.env.EDGEFLOW_CRON_SECRET || process.env.CRON_SECRET;
  if (!secret) return true;
  return req.headers.get("authorization") === `Bearer ${secret}` || req.nextUrl.searchParams.get("secret") === secret;
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const result = await runPatternAnalyzer();
    console.info("[cron] mental-edge-patterns complete", result);
    return NextResponse.json({ ok: true, job: "mental-edge-patterns", ...result });
  } catch (error) {
    console.error("[cron] mental-edge-patterns failed", String(error));
    return NextResponse.json({ ok: false, error: String(error) }, { status: 500 });
  }
}
