import { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { reconcileWhopMemberships } from "@/lib/whop-discord/reconcile";

function isAuthorized(req: NextRequest) {
  const configured = env.CRON_SECRET ?? env.EDGEFLOW_CRON_SECRET;
  if (!configured) return false;
  const bearer = req.headers.get("authorization");
  return bearer === `Bearer ${configured}` || req.nextUrl.searchParams.get("secret") === configured;
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const summary = await reconcileWhopMemberships();
  return NextResponse.json({ ok: true, ...summary });
}
