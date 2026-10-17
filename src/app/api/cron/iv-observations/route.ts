import { NextResponse } from "next/server";
import { runIVObservationJob } from "@/lib/iv-observation-job";

export const maxDuration = 300;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const result = await runIVObservationJob();
    return NextResponse.json({ ok: result.failed.length === 0, ...result }, { status: result.failed.length && !result.collected ? 503 : 200 });
  } catch (error) {
    console.error("[iv-observations] Collection failed", error);
    return NextResponse.json({ error: "IV collection unavailable" }, { status: 503 });
  }
}
