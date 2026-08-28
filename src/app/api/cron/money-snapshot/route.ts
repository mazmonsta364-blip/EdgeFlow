import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";

export const maxDuration = 300;
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function verifyCron(req: NextRequest) {
  const secret = process.env.EDGEFLOW_CRON_SECRET || process.env.CRON_SECRET;
  return !!secret && (req.headers.get("authorization") === `Bearer ${secret}` || req.nextUrl.searchParams.get("secret") === secret);
}

export async function GET(req: NextRequest) {
  if (!verifyCron(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
  const range = { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
  const [{ prisma }, { prismaMoneyRepository }, { summarizeSpendingPeriod }] = await Promise.all([
    import("@/lib/db/client"),
    import("@/lib/money/repository"),
    import("@/lib/money/summarize"),
  ]);
  const users = await prisma.financialAccount.findMany({
    where: { isActive: true },
    select: { userId: true },
    distinct: ["userId"],
  });

  let written = 0;
  const failed: string[] = [];
  for (const { userId } of users) {
    try {
      const summary = await summarizeSpendingPeriod(userId, range, prismaMoneyRepository);
      await prisma.spendingSnapshot.upsert({
        where: { userId_periodStart_periodEnd: { userId, periodStart: start, periodEnd: end } },
        update: {
          inflow: summary.totals.inflow.toFixed(2),
          outflow: summary.totals.outflow.toFixed(2),
          net: summary.totals.net.toFixed(2),
          savingsRate: summary.totals.savingsRate,
          discretionaryOutflow: summary.discretionary.outflow.toFixed(2),
          essentialOutflow: summary.essential.outflow.toFixed(2),
          transactionCount: summary.totals.transactionCount,
          byCategory: summary.byCategory as unknown as Prisma.InputJsonValue,
          generatedAt: new Date(),
        },
        create: {
          userId,
          periodStart: start,
          periodEnd: end,
          inflow: summary.totals.inflow.toFixed(2),
          outflow: summary.totals.outflow.toFixed(2),
          net: summary.totals.net.toFixed(2),
          savingsRate: summary.totals.savingsRate,
          discretionaryOutflow: summary.discretionary.outflow.toFixed(2),
          essentialOutflow: summary.essential.outflow.toFixed(2),
          transactionCount: summary.totals.transactionCount,
          byCategory: summary.byCategory as unknown as Prisma.InputJsonValue,
        },
      });
      written++;
    } catch {
      failed.push(userId);
    }
  }

  return NextResponse.json({ ok: true, users: users.length, written, failed: failed.length });
}
