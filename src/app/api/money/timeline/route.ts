import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { prismaMoneyRepository } from "@/lib/money/repository";
import { summarizeSpendingPeriod } from "@/lib/money/summarize";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function monthRange(date: Date) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  const end = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
    label: start.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }),
  };
}

function monthKey(date: Date) {
  return date.toISOString().slice(0, 7);
}

function addMonths(date: Date, offset: number) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1));
}

function timelinePeriod(monthStart: Date) {
  const range = monthRange(monthStart);
  return {
    start: range.start,
    end: range.end,
    startDate: range.start,
    endDate: range.end,
    month: monthKey(monthStart),
    label: range.label,
  };
}

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const months = Math.min(24, Math.max(1, Number(req.nextUrl.searchParams.get("months") ?? 12)));
  const now = new Date();
  const currentMonthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const oldestVisible = addMonths(currentMonthStart, -(months - 1));

  const [snapshots, transactionRows] = await Promise.all([
    prisma.spendingSnapshot.findMany({
      where: { userId, periodStart: { gte: oldestVisible } },
      orderBy: { periodStart: "asc" },
      select: {
        periodStart: true,
        periodEnd: true,
        inflow: true,
        outflow: true,
        net: true,
        savingsRate: true,
        discretionaryOutflow: true,
        essentialOutflow: true,
        transactionCount: true,
        byCategory: true,
        generatedAt: true,
      },
    }),
    prisma.financialTransaction.findMany({
      where: { userId, postedAt: { gte: oldestVisible } },
      select: { postedAt: true },
    }),
  ]);

  const monthStarts = new Map<string, { date: Date; needsLive: boolean }>();
  for (let index = 0; index < months; index++) {
    const start = addMonths(oldestVisible, index);
    monthStarts.set(monthKey(start), { date: start, needsLive: false });
  }

  const snapshotByMonth = new Map(
    snapshots.map((snapshot) => [monthKey(snapshot.periodStart), snapshot]),
  );

  for (const transaction of transactionRows) {
    const start = new Date(Date.UTC(transaction.postedAt.getUTCFullYear(), transaction.postedAt.getUTCMonth(), 1));
    const key = monthKey(start);
    if (!snapshotByMonth.has(key)) {
      monthStarts.set(key, { date: start, needsLive: true });
    }
  }

  const currentKey = monthKey(currentMonthStart);
  monthStarts.set(currentKey, { date: currentMonthStart, needsLive: true });

  const sortedMonths = [...monthStarts.values()].sort((a, b) => a.date.getTime() - b.date.getTime());
  const timeline = (
    await Promise.all(
      sortedMonths.map(async ({ date: monthStart, needsLive }) => {
        const key = monthKey(monthStart);
        const isCurrent = key === currentKey;
        const snapshot = snapshotByMonth.get(key);

        if (snapshot && !needsLive && !isCurrent) {
          return {
            period: timelinePeriod(snapshot.periodStart),
            inflow: Number(snapshot.inflow),
            outflow: Number(snapshot.outflow),
            net: Number(snapshot.net),
            savingsRate: snapshot.savingsRate,
            discretionary: Number(snapshot.discretionaryOutflow),
            essential: Number(snapshot.essentialOutflow),
            transactionCount: snapshot.transactionCount,
            byCategory: snapshot.byCategory,
            generatedAt: snapshot.generatedAt.toISOString(),
            isCurrent: false,
            isLive: false,
          };
        }

        const range = monthRange(monthStart);
        const summary = await summarizeSpendingPeriod(userId, { start: range.start, end: range.end }, prismaMoneyRepository);
        if (!isCurrent && summary.totals.transactionCount === 0 && !snapshot) return null;

        return {
          period: timelinePeriod(monthStart),
          inflow: summary.totals.inflow,
          outflow: summary.totals.outflow,
          net: summary.totals.net,
          savingsRate: summary.totals.savingsRate,
          discretionary: summary.discretionary.outflow,
          essential: summary.essential.outflow,
          transactionCount: summary.totals.transactionCount,
          byCategory: summary.byCategory,
          generatedAt: new Date().toISOString(),
          isCurrent,
          isLive: isCurrent,
        };
      }),
    )
  ).filter((period) => period !== null);

  const totalInflow = timeline.reduce((sum, period) => sum + period.inflow, 0);
  const totalOutflow = timeline.reduce((sum, period) => sum + period.outflow, 0);
  const periodsWithSavingsRate = timeline.filter((period) => period.savingsRate !== null);
  const avgSavingsRate =
    periodsWithSavingsRate.length > 0
      ? periodsWithSavingsRate.reduce((sum, period) => sum + (period.savingsRate ?? 0), 0) / periodsWithSavingsRate.length
      : null;

  return NextResponse.json({
    months,
    timeline,
    summary: {
      totalInflow: Math.round(totalInflow * 100) / 100,
      totalOutflow: Math.round(totalOutflow * 100) / 100,
      totalNet: Math.round((totalInflow - totalOutflow) * 100) / 100,
      avgSavingsRate: avgSavingsRate !== null ? Math.round(avgSavingsRate * 1000) / 1000 : null,
      monthCount: timeline.length,
    },
  });
}
