import { NextRequest, NextResponse } from "next/server";

function verifyJobAuth(req: NextRequest): boolean {
  return req.headers.get("authorization") === `Bearer ${process.env.EDGEFLOW_CRON_SECRET}`;
}

export async function GET(req: NextRequest) {
  if (!verifyJobAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { pollPendingBrokerOrders } = await import("@/lib/jobs/broker-order-poller");
  const result = await pollPendingBrokerOrders();
  return NextResponse.json(result);
}

