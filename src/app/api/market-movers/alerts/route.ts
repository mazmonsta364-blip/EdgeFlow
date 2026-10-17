import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { checkEntitlement } from "@/lib/market-movers/billing/entitlement";

const VALID_CONDITIONS = ["score_above", "score_below", "new_signal", "direction_change"];

function alertsEnabled() {
  return process.env.FF_MM_ALERTS === "true";
}

export async function GET(req: NextRequest) {
  if (!alertsEnabled()) return NextResponse.json({ error: "Feature not enabled" }, { status: 503 });
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!await checkEntitlement(userId, "market-movers")) {
    return NextResponse.json({ error: "Subscription required" }, { status: 403 });
  }

  const rules = await prisma.marketMoverAlertRule.findMany({
    where: { userId, isActive: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(rules);
}

export async function POST(req: NextRequest) {
  if (!alertsEnabled()) return NextResponse.json({ error: "Feature not enabled" }, { status: 503 });
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!await checkEntitlement(userId, "market-movers")) {
    return NextResponse.json({ error: "Subscription required" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const ticker = typeof body.ticker === "string" ? body.ticker.trim().toUpperCase() : "";
  const condition = String(body.condition ?? "");
  const threshold = body.threshold == null ? null : Number(body.threshold);

  if (!/^[A-Z0-9.]{1,10}$/.test(ticker)) return NextResponse.json({ error: "Invalid ticker", field: "ticker" }, { status: 400 });
  if (!VALID_CONDITIONS.includes(condition)) return NextResponse.json({ error: "Invalid condition", valid: VALID_CONDITIONS }, { status: 400 });
  if (["score_above", "score_below"].includes(condition) && (threshold == null || threshold < 0 || threshold > 100)) {
    return NextResponse.json({ error: "threshold must be 0-100 for score conditions" }, { status: 400 });
  }

  const rule = await prisma.marketMoverAlertRule.create({
    data: {
      userId,
      ticker,
      condition,
      threshold,
      cooldownMin: Number(body.cooldownMin ?? 240),
    },
  });

  return NextResponse.json(rule, { status: 201 });
}
