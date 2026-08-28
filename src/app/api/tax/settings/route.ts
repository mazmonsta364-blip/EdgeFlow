import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserId } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SettingsSchema = z.object({
  year: z.number().int().min(2020).max(2030).optional(),
  filingStatus: z.enum(["SINGLE", "MARRIED_JOINT", "MARRIED_SEPARATE", "HEAD_OF_HOUSEHOLD"]).optional(),
  stateCode: z.string().length(2).toUpperCase().nullable().optional(),
  estimatedOtherIncome: z.number().min(0).optional(),
  priorYearTotalTax: z.number().min(0).nullable().optional(),
  priorYearAGI: z.number().min(0).nullable().optional(),
  withholdingYTD: z.number().min(0).optional(),
  predictionMarketTreatment: z.enum(["ORDINARY_INCOME", "CAPITAL_GAIN", "CPA_MANAGED"]).optional(),
  isTraderTaxStatus: z.boolean().optional(),
});

const LIABILITY_FIELDS = new Set([
  "filingStatus",
  "stateCode",
  "estimatedOtherIncome",
  "priorYearTotalTax",
  "priorYearAGI",
  "withholdingYTD",
]);

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const taxYear = parseTaxYear(req.nextUrl.searchParams.get("year"));
  if (!taxYear) return NextResponse.json({ error: "Invalid tax year" }, { status: 400 });

  try {
    const { prisma } = await import("@/lib/db/client");
    const [profile, ledgerAgg] = await Promise.all([
      prisma.taxYearProfile.upsert({
        where: { userId_taxYear: { userId, taxYear } },
        create: { userId, taxYear },
        update: {},
      }),
      prisma.taxWalletLedger.aggregate({
        where: { userId, taxYear },
        _sum: { amount: true },
      }),
    ]);

    return NextResponse.json({
      taxYear: profile.taxYear,
      filingStatus: profile.filingStatus,
      stateCode: profile.stateCode,
      estimatedOtherIncome: Number(profile.estimatedOtherIncome),
      priorYearTotalTax: profile.priorYearTotalTax ? Number(profile.priorYearTotalTax) : null,
      priorYearAGI: profile.priorYearAGI ? Number(profile.priorYearAGI) : null,
      withholdingYTD: Number(profile.withholdingYTD),
      predictionMarketTreatment: profile.predictionMarketTreatment,
      isTraderTaxStatus: profile.isTraderTaxStatus,
      reservedBalance: Number(ledgerAgg._sum.amount ?? 0),
      safeHarborVariant: profile.priorYearAGI && Number(profile.priorYearAGI) > 150_000 ? "110" : "100",
      hasPriorYearData: profile.priorYearTotalTax != null,
    });
  } catch (error) {
    console.error("tax_settings_get_error", { userId, taxYear, error: String(error) });
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = SettingsSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", fields: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const body = parsed.data;
  const taxYear = body.year ?? new Date().getFullYear();
  const needsSnapshot = Object.keys(body).some(key => LIABILITY_FIELDS.has(key));

  try {
    const { prisma } = await import("@/lib/db/client");
    await prisma.taxYearProfile.upsert({
      where: { userId_taxYear: { userId, taxYear } },
      create: { userId, taxYear },
      update: {},
    });

    await prisma.taxYearProfile.update({
      where: { userId_taxYear: { userId, taxYear } },
      data: {
        ...(body.filingStatus !== undefined ? { filingStatus: body.filingStatus } : {}),
        ...(body.stateCode !== undefined ? { stateCode: body.stateCode } : {}),
        ...(body.estimatedOtherIncome !== undefined ? { estimatedOtherIncome: body.estimatedOtherIncome } : {}),
        ...(body.priorYearTotalTax !== undefined ? { priorYearTotalTax: body.priorYearTotalTax } : {}),
        ...(body.priorYearAGI !== undefined ? { priorYearAGI: body.priorYearAGI } : {}),
        ...(body.withholdingYTD !== undefined ? { withholdingYTD: body.withholdingYTD } : {}),
        ...(body.predictionMarketTreatment !== undefined ? { predictionMarketTreatment: body.predictionMarketTreatment } : {}),
        ...(body.isTraderTaxStatus !== undefined ? { isTraderTaxStatus: body.isTraderTaxStatus } : {}),
      },
    });

    if (needsSnapshot) {
      import("@/lib/tax/snapshot")
        .then(({ writeTaxLiabilitySnapshot }) => writeTaxLiabilitySnapshot({
          userId,
          taxYear,
          triggerType: "PROFILE_CHANGE",
        }))
        .catch(error => console.error("tax_settings_snapshot_error", { userId, taxYear, error: String(error) }));
    }

    return NextResponse.json({ ok: true, taxYear, snapshotQueued: needsSnapshot });
  } catch (error) {
    console.error("tax_settings_post_error", { userId, taxYear, error: String(error) });
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}

function parseTaxYear(raw: string | null) {
  const taxYear = raw ? Number.parseInt(raw, 10) : new Date().getFullYear();
  return Number.isFinite(taxYear) && taxYear >= 2020 && taxYear <= 2030 ? taxYear : null;
}
