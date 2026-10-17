import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { checkEntitlement } from "@/lib/market-movers/billing/entitlement";
import { FEATURED_HEDGE_FUNDS } from "@/data/hedge-funds-featured";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUserId(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!await checkEntitlement(user, "market-movers")) return NextResponse.json({ error: "Subscription required" }, { status: 403 });
  const fund = FEATURED_HEDGE_FUNDS.find((entry) => entry.id === req.nextUrl.searchParams.get("id"));
  if (!fund) return NextResponse.json({ error: "Unknown fund" }, { status: 400 });
  const latest = await prisma.institutionalHolding.findFirst({ where: { institutionName: { equals: fund.name, mode: "insensitive" } }, orderBy: { quarterEndDate: "desc" } });
  if (!latest) return NextResponse.json({ positions: [], quarter: null });
  const rows = await prisma.institutionalHolding.findMany({ where: { institutionName: latest.institutionName, quarterEndDate: latest.quarterEndDate, filingDate: latest.filingDate }, orderBy: { marketValue: "desc" } });
  const total = rows.reduce((sum, row) => sum + Math.max(0, row.marketValue ?? 0), 0);
  return NextResponse.json({ quarter: latest.quarterEndDate, filed: latest.filingDate, basis: "Share of stored 13F market value; coverage may be incomplete.", positions: rows.filter((row) => (row.marketValue ?? 0) > 0).slice(0, 5).map((row) => ({ ticker: row.ticker, percent: total ? (row.marketValue ?? 0) / total * 100 : null, sourceUrl: row.sourceUrl })) });
}
