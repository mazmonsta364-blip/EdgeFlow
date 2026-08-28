import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserId } from "@/lib/auth";
import type { FilingStatus, TaxYearProfileInput } from "@/lib/tax/liability";
import type { NormalizedInstrumentType } from "@/lib/tax/classification";
import { estimateCloseImpact } from "@/lib/tax/impact";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BodySchema = z.object({
  ticker: z.string().min(1).max(32),
  underlyingSymbol: z.string().max(32).optional(),
  instrumentType: z.enum([
    "EQUITY",
    "EQUITY_OPTION",
    "INDEX_OPTION",
    "FUTURE",
    "FUTURE_OPTION",
    "CRYPTO",
    "PREDICTION_MARKET",
    "UNKNOWN",
  ]),
  openedAt: z.string().datetime(),
  quantity: z.number().positive(),
  costBasis: z.number(),
  hypotheticalExitPrice: z.number(),
  hypotheticalExitFees: z.number().optional(),
  contractMultiplier: z.number().positive().optional(),
  year: z.number().int().min(2020).max(2030).optional(),
});

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = BodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", fields: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const body = parsed.data;
  const taxYear = body.year ?? new Date().getFullYear();

  try {
    const [{ prisma }, { summarizeTaxYear }] = await Promise.all([
      import("@/lib/db/client"),
      import("@/lib/tax/aggregation"),
    ]);
    const [profile, ledgerAgg, summary] = await Promise.all([
      prisma.taxYearProfile.upsert({
        where: { userId_taxYear: { userId, taxYear } },
        create: { userId, taxYear },
        update: {},
      }),
      prisma.taxWalletLedger.aggregate({
        where: { userId, taxYear },
        _sum: { amount: true },
      }),
      summarizeTaxYear(userId, taxYear),
    ]);

    const profileInput: TaxYearProfileInput = {
      taxYear: profile.taxYear,
      filingStatus: profile.filingStatus as FilingStatus,
      stateCode: profile.stateCode,
      estimatedOtherIncome: Number(profile.estimatedOtherIncome),
      priorYearTotalTax: profile.priorYearTotalTax ? Number(profile.priorYearTotalTax) : null,
      priorYearAGI: profile.priorYearAGI ? Number(profile.priorYearAGI) : null,
      withholdingYTD: Number(profile.withholdingYTD),
      predictionMarketTreatment: profile.predictionMarketTreatment,
    };

    const impact = await estimateCloseImpact({
      position: {
        ticker: body.ticker,
        underlyingSymbol: body.underlyingSymbol,
        instrumentType: body.instrumentType as NormalizedInstrumentType,
        openedAt: new Date(body.openedAt),
        quantity: body.quantity,
        costBasis: body.costBasis,
        hypotheticalExitPrice: body.hypotheticalExitPrice,
        hypotheticalExitFees: body.hypotheticalExitFees,
        contractMultiplier: body.contractMultiplier,
      },
      currentSummary: summary,
      profile: profileInput,
      reservedBalance: Number(ledgerAgg._sum.amount ?? 0),
      userId,
    });

    return NextResponse.json(impact);
  } catch (error) {
    console.error("tax_estimate_close_error", { userId, taxYear, error: String(error) });
    return NextResponse.json({ error: "Failed to compute impact estimate" }, { status: 500 });
  }
}
