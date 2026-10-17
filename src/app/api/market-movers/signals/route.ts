import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { checkEntitlement } from "@/lib/market-movers/billing/entitlement";
import { rateLimiter } from "@/lib/market-movers/rate-limiter";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const limited = await rateLimiter(userId, "mm:signals", 60, 3600);
  if (limited) {
    return NextResponse.json({ error: "Rate limit exceeded", retryAfter: limited }, { status: 429 });
  }

  const entitled = await checkEntitlement(userId, "market-movers");
  if (!entitled) return NextResponse.json({ error: "Market Movers subscription required" }, { status: 403 });

  const p = req.nextUrl.searchParams;
  const limit = Math.min(50, Math.max(1, Number(p.get("limit") ?? 20)));
  const minScore = Math.max(0, Math.min(100, Number(p.get("minScore") ?? 0)));
  const direction = p.get("direction");

  const signals = await prisma.marketMoverSignal.findMany({
    where: {
      overallScore: { gte: minScore },
      expiresAt: { gt: new Date() },
      ...(direction ? { direction } : {}),
    },
    orderBy: { overallScore: "desc" },
    take: limit,
    select: {
      id: true,
      ticker: true,
      direction: true,
      overallScore: true,
      sourceBreakdown: true,
      signalType: true,
      confidence: true,
      dataWindowDays: true,
      createdAt: true,
      expiresAt: true,
      metadata: true,
    },
  });

  return NextResponse.json({ signals, count: signals.length });
}
