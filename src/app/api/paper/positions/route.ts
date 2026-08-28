import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";

const PAPER_MONITOR_MODES = new Set(["PAPER", "MANUAL"]);

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const modeFilter = req.nextUrl.searchParams.get("mode")?.toUpperCase();
  if (modeFilter && !PAPER_MONITOR_MODES.has(modeFilter)) {
    return NextResponse.json(
      { error: "mode must be PAPER or MANUAL" },
      { status: 400 }
    );
  }

  const { prisma } = await import("@/lib/db/client");
  const executions = await prisma.tradeExecution.findMany({
    where: {
      traderId: userId,
      status: "OPEN",
      executionMode: modeFilter
        ? { equals: modeFilter as any }
        : { in: ["PAPER", "MANUAL"] as any },
    },
    include: {
      signal: {
        select: {
          id: true,
          ticker: true,
          signalType: true,
          score: true,
          grade: true,
          quality: true,
          regime: true,
          pattern: true,
          mtfScore: true,
          entry: true,
          stopLoss: true,
          tp1: true,
          tp2: true,
          tp3: true,
          status: true,
          createdAt: true,
          alignmentScore: true,
          alignmentGrade: true,
          alignmentPayload: true,
          cycleStage: true,
          bubbleProbability: true,
        },
      },
    },
    orderBy: { entryTime: "desc" },
  });

  const now = Date.now();
  const positions = executions.map(execution => {
    const signal = execution.signal;
    const payload = signal.alignmentPayload as Record<string, any> | null;
    const entryPrice = execution.entryPrice;
    const tp1Distance = signal.signalType === "CALL"
      ? signal.tp1 - entryPrice
      : entryPrice - signal.tp1;
    const tp2Distance = signal.signalType === "CALL"
      ? signal.tp2 - entryPrice
      : entryPrice - signal.tp2;
    const slDistance = signal.signalType === "CALL"
      ? entryPrice - signal.stopLoss
      : signal.stopLoss - entryPrice;

    return {
      executionId: execution.id,
      signalId: execution.signalId,
      executionMode: execution.executionMode,
      broker: execution.broker,
      brokerOrderId: execution.brokerOrderId,

      ticker: execution.ticker,
      signalType: execution.signalType,
      strike: execution.strike,
      expiration: execution.expiration,
      contracts: execution.contracts,
      entryPrice,
      entryTime: execution.entryTime,
      slippage: execution.slippage,

      signalEntry: signal.entry,
      stopLoss: signal.stopLoss,
      tp1: signal.tp1,
      tp2: signal.tp2,
      tp3: signal.tp3,

      tp1Distance: Number(tp1Distance.toFixed(4)),
      tp2Distance: Number(tp2Distance.toFixed(4)),
      slDistance: Number(slDistance.toFixed(4)),

      signalScore: signal.score,
      signalGrade: signal.grade,
      signalQuality: signal.quality,
      regime: signal.regime,
      pattern: signal.pattern,
      mtfScore: signal.mtfScore,
      signalStatus: signal.status,
      alignmentScore: signal.alignmentScore,
      alignmentGrade: signal.alignmentGrade,
      coachHeadline: payload?.headline ?? null,
      permission: payload?.permission ?? null,
      cycleStage: signal.cycleStage,
      bubbleProbability: signal.bubbleProbability,

      signalAgeMs: now - signal.createdAt.getTime(),
      isToday: execution.entryTime.toDateString() === new Date().toDateString(),
    };
  });

  return NextResponse.json({
    positions,
    count: positions.length,
    asOf: new Date().toISOString(),
  });
}
