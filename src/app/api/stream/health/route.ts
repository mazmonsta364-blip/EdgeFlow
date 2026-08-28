import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const [{ getAllStreamHealth }, { getWatchdogStates }] = await Promise.all([
    import("@/lib/streaming/broker-stream-service"),
    import("@/lib/streaming/stream-watchdog"),
  ]);

  return NextResponse.json({
    streams: getAllStreamHealth(),
    watchdog: getWatchdogStates(),
  });
}
