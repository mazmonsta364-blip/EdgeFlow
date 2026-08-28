import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import {
  DEFAULT_ASSUMPTIONS,
  validateAssumptions,
  type Assumptions,
} from "@/lib/money/opportunity";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function rowToAssumptions(row: {
  savingsApy: number;
  etfAnnualReturn: number;
  debtApr: number;
  inflationRate: number;
  horizonsYears: number[];
}): Assumptions {
  return {
    savingsApy: row.savingsApy,
    etfAnnualReturn: row.etfAnnualReturn,
    debtApr: row.debtApr,
    inflationRate: row.inflationRate,
    horizonsYears: row.horizonsYears,
  };
}

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { prisma } = await import("@/lib/db/client");
  const row = await prisma.moneyAssumptions.findUnique({ where: { userId } });

  return NextResponse.json({
    assumptions: row ? rowToAssumptions(row) : DEFAULT_ASSUMPTIONS,
    isDefault: !row,
  });
}

export async function PUT(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Send an assumptions object." }, { status: 400 });
  }

  const errors = validateAssumptions(body);
  if (errors.length > 0) {
    return NextResponse.json({ errors }, { status: 400 });
  }

  const merged: Assumptions = { ...DEFAULT_ASSUMPTIONS, ...body };
  const { prisma } = await import("@/lib/db/client");
  const row = await prisma.moneyAssumptions.upsert({
    where: { userId },
    update: merged,
    create: { userId, ...merged },
  });

  return NextResponse.json({
    assumptions: rowToAssumptions(row),
    isDefault: false,
  });
}
