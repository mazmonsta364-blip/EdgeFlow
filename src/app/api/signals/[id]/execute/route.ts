import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { SIGNAL_ID_PATTERN } from "@/lib/api/signal-id";

type Params = { params: Promise<{ id: string }> };

const MODES = new Set(["PAPER", "MANUAL", "BROKER_API"]);
const BROKERS = new Set(["TASTYTRADE", "TRADIER", "IBKR", "MANUAL", "PAPER"]);

export async function POST(req: NextRequest, { params }: Params) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: signalId } = await params;
  if (!SIGNAL_ID_PATTERN.test(signalId)) {
    return NextResponse.json({ error: "Invalid signal ID format" }, { status: 400 });
  }

  const body = await req.json().catch(() => null) as {
    contractRecommendationId?: string;
    mode?: string;
    broker?: string;
    contracts?: number;
    limitPrice?: number;
    accountId?: string;
  } | null;

  const mode = body?.mode?.toUpperCase() ?? "MANUAL";
  const broker = body?.broker?.toUpperCase() ?? (mode === "PAPER" ? "PAPER" : "MANUAL");
  const contracts = Math.max(1, Math.trunc(Number(body?.contracts ?? 1)));
  const limitPrice = Number(body?.limitPrice);

  if (!MODES.has(mode) || !BROKERS.has(broker)) {
    return NextResponse.json({ error: "Invalid execution mode or broker" }, { status: 400 });
  }
  if (!Number.isFinite(limitPrice) || limitPrice <= 0) {
    return NextResponse.json({ error: "limitPrice must be positive" }, { status: 400 });
  }
  if (mode === "BROKER_API" && !body?.accountId) {
    return NextResponse.json({ error: "accountId is required for BROKER_API execution" }, { status: 400 });
  }

  const { prisma } = await import("@/lib/db/client");
  const signal = await prisma.signal.findUnique({
    where: { id: signalId },
    include: {
      contractRecommendations: true,
      execution: true,
    },
  });

  if (!signal || signal.traderId !== userId) {
    return NextResponse.json({ error: "Signal not found" }, { status: 404 });
  }
  if (signal.execution) {
    return NextResponse.json({ error: "Signal already has an execution", executionId: signal.execution.id }, { status: 409 });
  }

  const recommendation = body?.contractRecommendationId
    ? signal.contractRecommendations.find(contract => contract.id === body.contractRecommendationId)
    : signal.contractRecommendations[0];

  if (!recommendation) {
    return NextResponse.json({ error: "No contract recommendation found for signal" }, { status: 400 });
  }

  const { executeOrder, buildExecutionIdempotencyKey } = await import("@/lib/broker-execution");
  const executionKey = buildExecutionIdempotencyKey({
    signalId,
    strike: recommendation.strike,
    expiration: recommendation.expiration,
    broker,
    contracts,
    mode: mode as any,
  });

  const result = await executeOrder({
    mode: mode as any,
    broker: broker as any,
    ticker: signal.ticker,
    signalType: signal.signalType,
    strike: recommendation.strike,
    expiration: recommendation.expiration,
    contracts,
    limitPrice,
    accountId: body?.accountId,
    traderId: userId,
    signalId,
  });

  const filled = result.status === "FILLED";
  const execution = await prisma.$transaction(async tx => {
    const created = await tx.tradeExecution.create({
      data: {
        signalId,
        contractRecommendationId: recommendation.id,
        traderId: userId,
        executionMode: mode as any,
        broker: broker === "PAPER" ? "MANUAL" : broker as any,
        brokerOrderId: result.brokerOrderId ?? result.orderId,
        ticker: signal.ticker,
        strike: recommendation.strike,
        expiration: recommendation.expiration,
        signalType: signal.signalType,
        contracts,
        entryPrice: result.fillPrice,
        entryTime: result.fillTime,
        status: filled ? "OPEN" : "PENDING_FILL",
        plannedEntry: signal.entry,
        slippage: result.fillPrice - signal.entry,
      },
    });

    await tx.signal.update({
      where: { id: signalId },
      data: { status: filled ? "EXECUTED" : "PENDING", statusUpdatedAt: new Date() },
    });

    await tx.signalEvent.create({
      data: {
        signalId,
        eventType: filled ? "TRADE_EXECUTED" : "STATUS_CHANGED",
        fromStatus: signal.status,
        toStatus: filled ? "EXECUTED" : "PENDING",
        price: result.fillPrice,
        notes: result.message,
        metadata: { executionId: created.id, orderId: result.orderId, executionKey, brokerPayload: result.brokerPayload } as any,
      },
    });

    return created;
  });

  try {
    const [{ getOrCreateMentalEdgeProfile }, { onTradeExecutionCreated }] = await Promise.all([
      import("@/lib/mental-edge/profile"),
      import("@/lib/mental-edge/integration/trade-execution-hook"),
    ]);
    const profile = await getOrCreateMentalEdgeProfile(userId);
    await prisma.mentalEdgeTrade.upsert({
      where: { executionId: execution.id },
      create: {
        profileId: profile.id,
        executionId: execution.id,
        signalId,
        instrument: signal.ticker,
        direction: signal.signalType === "PUT" ? "SHORT" : "LONG",
        entryPrice: execution.entryPrice,
        positionSize: contracts,
        positionValue: execution.entryPrice * contracts * 100,
        riskAmount: Math.max(0, (execution.entryPrice - signal.stopLoss) * contracts * 100),
        riskPercent: 0,
        accountBalanceAtEntry: 25000,
        stopLossPrice: signal.stopLoss,
        takeProfitPrice: signal.tp1,
        checklistCompleted: false,
        tradePlanDocumented: false,
      },
      update: {
        entryPrice: execution.entryPrice,
        positionSize: contracts,
        positionValue: execution.entryPrice * contracts * 100,
      },
    });
    void onTradeExecutionCreated(userId, execution.id);
  } catch (error) {
    console.warn("[MentalEdge] Post-execution scoring skipped:", error);
  }

  return NextResponse.json({
    signalId,
    execution,
    order: result,
    status: filled ? "EXECUTED" : "PENDING_FILL",
  }, { status: 201 });
}
