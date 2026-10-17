import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function POST(req: NextRequest) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (process.env.FF_MM_ALERTS !== "true") {
    return NextResponse.json({ ok: true, skipped: true, alertsEvaluated: 0 });
  }

  const now = new Date();
  const rules = await prisma.marketMoverAlertRule.findMany({ where: { isActive: true } });
  let alertsEvaluated = 0;

  for (const rule of rules) {
    if (rule.lastFiredAt && now.getTime() - rule.lastFiredAt.getTime() < rule.cooldownMin * 60_000) continue;

    const signal = await prisma.marketMoverSignal.findFirst({
      where: { ticker: rule.ticker, expiresAt: { gt: now } },
      orderBy: { createdAt: "desc" },
    });
    if (!signal) continue;

    const triggered =
      (rule.condition === "score_above" && rule.threshold !== null && signal.overallScore >= rule.threshold) ||
      (rule.condition === "score_below" && rule.threshold !== null && signal.overallScore <= rule.threshold) ||
      (rule.condition === "new_signal" && signal.createdAt.getTime() > (rule.lastFiredAt?.getTime() ?? 0));

    if (!triggered) continue;

    await prisma.$transaction([
      prisma.marketMoverAlertEvent.create({
        data: {
          ruleId: rule.id,
          userId: rule.userId,
          ticker: rule.ticker,
          signalScore: signal.overallScore,
          direction: signal.direction,
          delivered: false,
        },
      }),
      prisma.marketMoverAlertRule.update({ where: { id: rule.id }, data: { lastFiredAt: now } }),
      prisma.notification.create({
        data: {
          traderId: rule.userId,
          channel: "IN_APP",
          status: "QUEUED",
          title: `${rule.ticker} alert triggered`,
          body: `Score ${signal.overallScore} - ${signal.direction}`,
          data: { ticker: rule.ticker, signalId: signal.id, score: signal.overallScore },
          isRead: false,
        },
      }),
    ]);

    alertsEvaluated++;
  }

  return NextResponse.json({ ok: true, alertsEvaluated });
}

export { POST as GET };
