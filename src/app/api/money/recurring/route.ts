import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { decimalToCents } from "@/lib/money/money";
import {
  detectLapsedSeries,
  detectOverlappingServices,
  detectRecurring,
  totalMonthlyRecurring,
} from "@/lib/money/recurring";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const since = new Date();
  since.setUTCMonth(since.getUTCMonth() - 13);
  const { prisma } = await import("@/lib/db/client");

  const rows = await prisma.financialTransaction.findMany({
    where: { userId, postedAt: { gte: since }, isTransfer: false },
    select: {
      id: true,
      postedAt: true,
      amount: true,
      merchantId: true,
      normalizedName: true,
      categoryId: true,
      isTransfer: true,
      merchant: { select: { displayName: true } },
      category: { select: { slug: true } },
    },
  });

  const series = detectRecurring(
    rows.map((row) => ({
      id: row.id,
      postedOn: row.postedAt.toISOString().slice(0, 10),
      amountCents: decimalToCents(row.amount),
      merchantId: row.merchantId,
      normalizedName: row.normalizedName,
      displayName: row.merchant?.displayName ?? row.normalizedName,
      categoryId: row.categoryId,
      categorySlug: row.category?.slug ?? null,
      isTransfer: row.isTransfer,
    })),
    new Date().toISOString().slice(0, 10),
  );

  const active = series.filter((item) => item.isActive);
  return NextResponse.json({
    active,
    lapsed: detectLapsedSeries(series),
    totalMonthly: totalMonthlyRecurring(series),
    overlaps: detectOverlappingServices(series),
    priceIncreases: active.filter((item) => item.priceChange && item.priceChange.percent > 0),
  });
}
