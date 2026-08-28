import { NextRequest, NextResponse } from "next/server";

function verifyJobAuth(req: NextRequest): boolean {
  return req.headers.get("authorization") === `Bearer ${process.env.EDGEFLOW_CRON_SECRET}`;
}

export async function GET(req: NextRequest) {
  if (!verifyJobAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const brokerAccountId = req.nextUrl.searchParams.get("brokerAccountId") ?? undefined;
  const { runReconciliation } = await import("@/lib/jobs/broker-reconciler");
  const result = await runReconciliation(brokerAccountId);
  return NextResponse.json(result);
}

