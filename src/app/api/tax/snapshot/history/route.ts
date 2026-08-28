import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { getTaxWalletComputation, writeTaxLiabilitySnapshot } from "@/lib/tax/snapshot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const taxYear = Number.parseInt(req.nextUrl.searchParams.get("year") ?? String(new Date().getFullYear()), 10);
  const days = Math.min(365, Math.max(7, Number.parseInt(req.nextUrl.searchParams.get("days") ?? "90", 10)));
  try {
    const { prisma } = await import("@/lib/db/client");
    const { reservedBalance, liability } = await getTaxWalletComputation(userId, taxYear);
    await writeTaxLiabilitySnapshot({ userId, taxYear, triggerType: "DAILY_CRON" });
    const series = await prisma.taxLiabilitySnapshot.findMany({
      where: {
        userId,
        taxYear,
        createdAt: { gte: new Date(Date.now() - days * 86_400_000) },
      },
      orderBy: { createdAt: "asc" },
      select: {
        createdAt: true,
        estFederalTax: true,
        estStateTax: true,
        estTotalTax: true,
        reservedBalance: true,
        fundingGap: true,
        healthScore: true,
        onTrack: true,
        dataCompleteness: true,
      },
    });
    return NextResponse.json({
      taxYear,
      days,
      current: {
        totalTax: liability.totalTax,
        federalTax: liability.totalFederalTax,
        stateTax: liability.stateTax,
        reserved: reservedBalance,
        fundingGap: liability.fundingGap,
        healthScore: liability.healthScore,
        onTrack: liability.onTrack,
      },
      series: series.map(point => ({
        date: point.createdAt.toISOString().slice(0, 10),
        totalTax: Number(point.estTotalTax),
        federalTax: Number(point.estFederalTax),
        stateTax: Number(point.estStateTax),
        reserved: Number(point.reservedBalance),
        fundingGap: Number(point.fundingGap),
        healthScore: point.healthScore,
        onTrack: point.onTrack,
        dataCompleteness: Number(point.dataCompleteness),
      })),
    });
  } catch (error) {
    console.error("tax_snapshot_error", { userId, taxYear, error: String(error) });
    return NextResponse.json({ error: "Failed to load snapshot history" }, { status: 500 });
  }
}
