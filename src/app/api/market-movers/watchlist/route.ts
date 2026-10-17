import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { checkEntitlement } from "@/lib/market-movers/billing/entitlement";

function validateTicker(ticker: unknown): string | null {
  if (typeof ticker !== "string") return null;
  const clean = ticker.trim().toUpperCase();
  if (clean.length < 1 || clean.length > 10) return null;
  if (!/^[A-Z0-9.]+$/.test(clean)) return null;
  return clean;
}

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!await checkEntitlement(userId, "market-movers")) {
    return NextResponse.json({ error: "Subscription required" }, { status: 403 });
  }

  const items = await prisma.marketMoverWatchlist.findMany({
    where: { userId },
    orderBy: { addedAt: "desc" },
  });
  return NextResponse.json(items);
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!await checkEntitlement(userId, "market-movers")) {
    return NextResponse.json({ error: "Subscription required" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const ticker = validateTicker(body.ticker);
  if (!ticker) return NextResponse.json({ error: "Invalid ticker", field: "ticker" }, { status: 400 });

  const item = await prisma.marketMoverWatchlist.upsert({
    where: { userId_ticker: { userId, ticker } },
    update: {},
    create: { userId, ticker },
  });
  return NextResponse.json(item, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const ticker = validateTicker(req.nextUrl.searchParams.get("ticker"));
  if (!ticker) return NextResponse.json({ error: "Invalid ticker" }, { status: 400 });

  await prisma.marketMoverWatchlist.deleteMany({ where: { userId, ticker } });
  return NextResponse.json({ ok: true });
}
