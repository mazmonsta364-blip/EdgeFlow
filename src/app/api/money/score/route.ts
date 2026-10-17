import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { computeHealthScore } from "@/lib/money/health-score";
import { centsToNumber, decimalToCents } from "@/lib/money/money";
import { detectRecurring, totalMonthlyRecurring } from "@/lib/money/recurring";
import { prismaMoneyRepository } from "@/lib/money/repository";
import { summarizeSpendingPeriod } from "@/lib/money/summarize";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function currentMonth() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

function toUtcStart(iso: string) {
  return new Date(`${iso}T00:00:00.000Z`);
}

function toUtcEnd(iso: string) {
  return new Date(`${iso}T23:59:59.999Z`);
}

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const fallback = currentMonth();
  const start = req.nextUrl.searchParams.get("start") ?? fallback.start;
  const end = req.nextUrl.searchParams.get("end") ?? fallback.end;

  if (!ISO_DATE.test(start) || !ISO_DATE.test(end) || start > end) {
    return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
  }

  const since = new Date();
  since.setUTCMonth(since.getUTCMonth() - 13);

  const [summary, recurringRows, taxReserve] = await Promise.all([
    summarizeSpendingPeriod(userId, { start, end }, prismaMoneyRepository),
    prisma.financialTransaction.findMany({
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
    }),
    prisma.taxWalletLedger
      .findMany({
        where: {
          userId,
          entryType: "RESERVE",
          createdAt: { gte: toUtcStart(start), lte: toUtcEnd(end) },
        },
        select: { amount: true },
      })
      .then((rows) => rows.reduce((sum, row) => sum + centsToNumber(decimalToCents(row.amount)), 0))
      .catch(() => null),
  ]);

  const recurring = detectRecurring(
    recurringRows.map((row) => ({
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

  return NextResponse.json(
    computeHealthScore({
      summary,
      totalMonthlyRecurring: totalMonthlyRecurring(recurring),
      taxReserveContributed: taxReserve,
      estimatedTaxLiability: null,
    }),
  );
}
