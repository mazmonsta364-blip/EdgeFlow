import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { getTaxWalletComputation } from "@/lib/tax/snapshot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const taxYear = parseTaxYear(req.nextUrl.searchParams.get("year"));
  if (!taxYear) return NextResponse.json({ error: "Invalid tax year" }, { status: 400 });

  try {
    const { prisma } = await import("@/lib/db/client");
    const { profile, reservedBalance, summary, liability } = await getTaxWalletComputation(userId, taxYear);
    const payments = await prisma.quarterlyPayment.findMany({
      where: { userId, taxYearProfileId: profile.id },
      orderBy: { quarter: "asc" },
      select: {
        quarter: true,
        dueDate: true,
        projectedAmount: true,
        paidAmount: true,
        paidAt: true,
        status: true,
      },
    });
    const quarterlySchedule = liability.quarterlyEstimates.map(quarter => {
      const actual = payments.find(payment => payment.quarter === quarter.quarter);
      return {
        ...quarter,
        status: actual?.status ?? "PROJECTED",
        paidAmount: actual?.paidAmount ? Number(actual.paidAmount) : null,
        paidAt: actual?.paidAt ?? null,
      };
    });
    const snapshotSeries = await prisma.taxLiabilitySnapshot.findMany({
      where: {
        userId,
        taxYear,
        createdAt: { gte: new Date(Date.now() - 90 * 86_400_000) },
      },
      orderBy: { createdAt: "asc" },
      select: {
        estTotalTax: true,
        reservedBalance: true,
        healthScore: true,
        createdAt: true,
      },
    });

    const dashboardSummary = {
      ...summary,
      section1256Net: summary.section1256NetGain,
    };

    return NextResponse.json({
      taxYear,
      summary: dashboardSummary,
      liability,
      reservedBalance,
      quarterlySchedule,
      snapshotSeries: snapshotSeries.map(point => ({
        date: point.createdAt.toISOString().slice(0, 10),
        totalTax: Number(point.estTotalTax),
        reserved: Number(point.reservedBalance),
        healthScore: point.healthScore,
      })),
      profile: {
        filingStatus: profile.filingStatus,
        stateCode: profile.stateCode,
        estimatedOtherIncome: Number(profile.estimatedOtherIncome),
        predictionMarketTreatment: profile.predictionMarketTreatment,
        hasPriorYearData: profile.priorYearTotalTax != null,
      },
      meta: {
        estimateDisclaimer:
          "All figures are planning estimates, not tax advice. Consult a CPA for your actual tax liability.",
        dataCompleteness: summary.estimatedDataCompleteness,
        unresolvedCount: summary.unresolvedTradeCount,
      },
    });
  } catch (error) {
    console.error("tax_summary_error", { userId, taxYear, error: String(error) });
    return NextResponse.json({ error: "Failed to compute tax summary" }, { status: 500 });
  }
}

function parseTaxYear(raw: string | null) {
  const taxYear = raw ? Number.parseInt(raw, 10) : new Date().getFullYear();
  return Number.isFinite(taxYear) && taxYear >= 2020 && taxYear <= 2030 ? taxYear : null;
}
