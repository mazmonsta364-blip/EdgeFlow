import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { getOrCreateMentalEdgeProfile, todayUtc } from "@/lib/mental-edge/profile";
import { checkViolations } from "@/lib/mental-edge/rules/violation-checker";

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const session = await prisma.meTradingSession.upsert({
    where: { profileId_date: { profileId: profile.id, date: todayUtc() } },
    create: { profileId: profile.id, date: todayUtc(), tradesTaken: 1 },
    update: { tradesTaken: { increment: 1 } },
  });
  const trade = await prisma.mentalEdgeTrade.create({
    data: {
      profileId: profile.id,
      sessionId: session.id,
      executionId: body.executionId,
      signalId: body.signalId,
      instrument: body.instrument ?? body.ticker ?? "UNKNOWN",
      direction: body.direction ?? "LONG",
      entryPrice: Number(body.entryPrice ?? 0),
      positionSize: Number(body.positionSize ?? body.contracts ?? 1),
      positionValue: Number(body.positionValue ?? 0),
      riskAmount: Number(body.riskAmount ?? 0),
      riskPercent: Number(body.riskPercent ?? 0),
      accountBalanceAtEntry: Number(body.accountBalanceAtEntry ?? 25000),
      stopLossPrice: body.stopLossPrice === undefined ? null : Number(body.stopLossPrice),
      takeProfitPrice: body.takeProfitPrice === undefined ? null : Number(body.takeProfitPrice),
      plannedRiskReward: body.plannedRiskReward === undefined ? null : Number(body.plannedRiskReward),
      checklistCompleted: Boolean(body.checklistCompleted),
      checklistItemsChecked: Number(body.checklistItemsChecked ?? 0),
      checklistItemsTotal: Number(body.checklistItemsTotal ?? 0),
      tradePlanDocumented: Boolean(body.tradePlanDocumented),
      tradePlanText: body.tradePlanText,
      confidenceRating: body.confidenceRating,
      setupGrade: body.setupGrade,
      marketContextGrade: body.marketContextGrade,
      riskRewardGrade: body.riskRewardGrade,
      confluenceCount: body.confluenceCount,
      confluences: body.confluences,
      emotionalStateAtEntry: body.emotionalStateAtEntry,
    },
  });
  const violations = await checkViolations({
    id: trade.id,
    profileId: profile.id,
    openedAt: trade.openedAt,
    riskPercent: trade.riskPercent,
    stopLossPrice: trade.stopLossPrice,
    plannedRiskReward: trade.plannedRiskReward,
    checklistCompleted: trade.checklistCompleted,
    journalCompleted: trade.journalCompleted,
    outcome: trade.outcome,
  });
  const updated = await prisma.mentalEdgeTrade.update({
    where: { id: trade.id },
    data: {
      ruleViolations: violations as any,
      violationCountCritical: violations.filter(item => item.severity === "CRITICAL").length,
      violationCountMajor: violations.filter(item => item.severity === "MAJOR").length,
      violationCountMinor: violations.filter(item => item.severity === "MINOR").length,
    },
  });
  return NextResponse.json({ trade: updated, violations }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const { prisma } = await import("@/lib/db/client");
  const trade = await prisma.mentalEdgeTrade.updateMany({
    where: { id: body.id, profileId: profile.id },
    data: {
      closedAt: body.closedAt ? new Date(body.closedAt) : undefined,
      exitPrice: body.exitPrice,
      pnl: body.pnl,
      pnlPercent: body.pnlPercent,
      outcome: body.outcome,
      journalCompleted: body.journalCompleted,
      journalCompletedAt: body.journalCompleted ? new Date() : undefined,
      journalText: body.journalText,
      postTradeReflection: body.postTradeReflection,
    },
  });
  return NextResponse.json({ trade });
}
