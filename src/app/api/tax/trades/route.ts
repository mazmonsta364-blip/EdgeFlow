import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = new Set(["CLASSIFIED", "UNRESOLVED", "CPA_PENDING", "VOIDED", "ALL"]);
const MAX_LIMIT = 100;

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const params = req.nextUrl.searchParams;
  const taxYear = Number.parseInt(params.get("year") ?? String(new Date().getFullYear()), 10);
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10));
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number.parseInt(params.get("limit") ?? "50", 10)));
  const statusFilter = params.get("status") ?? "ALL";
  if (!ALLOWED_STATUSES.has(statusFilter)) {
    return NextResponse.json({ error: "Invalid status filter" }, { status: 400 });
  }

  try {
    const { prisma } = await import("@/lib/db/client");
    const where = {
      userId,
      taxYear,
      ...(statusFilter === "VOIDED" ? { voidedAt: { not: null } } : { voidedAt: null }),
      ...(statusFilter !== "ALL" && statusFilter !== "VOIDED" ? { status: statusFilter as any } : {}),
    };
    const [total, lots, allClassifiedGains] = await Promise.all([
      prisma.taxLot.count({ where }),
      prisma.taxLot.findMany({
        where,
        orderBy: { closedAt: "asc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          ticker: true,
          underlyingSymbol: true,
          assetClass: true,
          treatment: true,
          status: true,
          reviewReason: true,
          openedAt: true,
          closedAt: true,
          holdingDays: true,
          quantity: true,
          proceeds: true,
          costBasis: true,
          fees: true,
          realizedGain: true,
          gainLongPortion: true,
          gainShortPortion: true,
          washSaleStatus: true,
          washSaleNote: true,
          potentialDisallowedLoss: true,
          broker: true,
          side: true,
          source: true,
        },
      }),
      prisma.taxLot.findMany({
        where: { userId, taxYear, status: "CLASSIFIED", voidedAt: null },
        orderBy: { closedAt: "asc" },
        select: { id: true, realizedGain: true, washSaleStatus: true, potentialDisallowedLoss: true },
      }),
    ]);
    let runningTotal = 0;
    const runningTotalsById: Record<string, number> = {};
    for (const lot of allClassifiedGains) {
      const disallowed = lot.washSaleStatus === "FLAGGED" ? Number(lot.potentialDisallowedLoss ?? 0) : 0;
      runningTotal = Math.round((runningTotal + Number(lot.realizedGain) + disallowed) * 100) / 100;
      runningTotalsById[lot.id] = runningTotal;
    }

    return NextResponse.json({
      taxYear,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      lots: lots.map(lot => ({
        id: lot.id,
        ticker: lot.ticker,
        underlyingSymbol: lot.underlyingSymbol,
        assetClass: lot.assetClass,
        treatment: lot.treatment,
        status: lot.status,
        reviewReason: lot.reviewReason,
        openedAt: lot.openedAt?.toISOString() ?? null,
        closedAt: lot.closedAt.toISOString(),
        holdingDays: lot.holdingDays,
        quantity: Number(lot.quantity),
        proceeds: Number(lot.proceeds),
        costBasis: Number(lot.costBasis),
        fees: Number(lot.fees),
        realizedGain: Number(lot.realizedGain),
        gainLongPortion: lot.gainLongPortion ? Number(lot.gainLongPortion) : null,
        gainShortPortion: lot.gainShortPortion ? Number(lot.gainShortPortion) : null,
        washSaleStatus: lot.washSaleStatus,
        washSaleNote: lot.washSaleNote,
        potentialDisallowedLoss: lot.potentialDisallowedLoss ? Number(lot.potentialDisallowedLoss) : null,
        broker: lot.broker,
        side: lot.side,
        source: lot.source,
        ytdRunningGain: runningTotalsById[lot.id] ?? null,
      })),
      meta: { estimateDisclaimer: "All figures are planning estimates, not tax advice." },
    });
  } catch (error) {
    console.error("tax_trades_error", { userId, taxYear, error: String(error) });
    return NextResponse.json({ error: "Failed to load tax trades" }, { status: 500 });
  }
}
