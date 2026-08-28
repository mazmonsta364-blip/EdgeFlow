import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserId } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

const TERMINAL_STATUSES = new Set(["FILLED", "CANCELLED", "REJECTED", "EXPIRED", "REMOVED"]);
const ReplaceSchema = z.object({
  newLimitPrice: z.coerce.number().positive().finite(),
  timeInForce: z.enum(["Day", "GTC", "IOC"]).default("Day"),
});

export async function POST(req: NextRequest, { params }: Params) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = ReplaceSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 400 }
    );
  }

  const { id: brokerOrderId } = await params;
  if (!brokerOrderId) {
    return NextResponse.json({ error: "brokerOrderId is required" }, { status: 400 });
  }

  const { prisma } = await import("@/lib/db/client");
  const brokerOrder = await prisma.brokerOrder.findFirst({
    where: { brokerOrderId },
    include: { brokerAccount: true },
  });

  if (!brokerOrder || brokerOrder.brokerAccount.traderId !== userId) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (TERMINAL_STATUSES.has(brokerOrder.status)) {
    return NextResponse.json(
      { error: "Cannot replace a terminal order", status: brokerOrder.status },
      { status: 409 }
    );
  }

  const execution = brokerOrder.executionId
    ? await prisma.tradeExecution.findUnique({ where: { id: brokerOrder.executionId } })
    : null;

  if (!execution) {
    return NextResponse.json({
      error: "Cannot replace; no linked TradeExecution found",
      message: "Resubmit manually from the Options Terminal.",
    }, { status: 422 });
  }

  const { getProvider } = await import("@/lib/brokers/types");
  const { auditedCall } = await import("@/lib/brokers/audit");
  const { buildOCCSymbol } = await import("@/lib/brokers/tastytrade");
  const provider = getProvider(brokerOrder.brokerAccount.broker);

  try {
    await auditedCall(
      {
        broker: brokerOrder.brokerAccount.broker,
        endpoint: `/accounts/${brokerOrder.brokerAccount.brokerAccountNumber}/orders/${brokerOrderId}`,
        method: "DELETE",
        brokerAccountId: brokerOrder.brokerAccount.id,
        signalId: brokerOrder.signalId ?? undefined,
        requestBody: { brokerOrderId, action: "cancel_for_replace" },
      },
      () => provider.cancelOrder(
        brokerOrder.brokerAccount.id,
        brokerOrder.brokerAccount.brokerAccountNumber,
        brokerOrderId
      )
    );
  } catch (error: any) {
    return NextResponse.json(
      { error: "Cancel step failed", message: error.message },
      { status: 502 }
    );
  }

  await prisma.brokerOrder.update({
    where: { id: brokerOrder.id },
    data: { status: "CANCELLED" },
  });

  const body = parsed.data;
  const occSymbol = buildOCCSymbol({
    ticker: execution.ticker,
    expiration: execution.expiration,
    optionType: execution.signalType === "CALL" ? "C" : "P",
    strike: execution.strike,
  });

  let newOrderResult;
  try {
    const { result } = await auditedCall(
      {
        broker: brokerOrder.brokerAccount.broker,
        endpoint: `/accounts/${brokerOrder.brokerAccount.brokerAccountNumber}/orders`,
        method: "POST",
        brokerAccountId: brokerOrder.brokerAccount.id,
        signalId: brokerOrder.signalId ?? undefined,
        requestBody: { symbol: occSymbol, price: body.newLimitPrice, action: "replace" },
      },
      () => provider.placeOrder(
        brokerOrder.brokerAccount.id,
        brokerOrder.brokerAccount.brokerAccountNumber,
        {
          orderType: "Limit",
          timeInForce: body.timeInForce,
          limitPrice: body.newLimitPrice,
          legs: [{
            symbol: occSymbol,
            action: "Buy to Open",
            quantity: execution.contracts,
          }],
        }
      )
    );
    newOrderResult = result;
  } catch (error: any) {
    return NextResponse.json({
      cancelConfirmed: true,
      error: "Resubmit failed",
      message: error.message,
      hint: "Old order cancelled. Resubmit manually from the Options Terminal.",
    }, { status: 502 });
  }

  const newBrokerOrder = await prisma.brokerOrder.create({
    data: {
      brokerAccountId: brokerOrder.brokerAccountId,
      signalId: brokerOrder.signalId,
      executionId: brokerOrder.executionId,
      brokerOrderId: newOrderResult.brokerOrderId,
      brokerLegIds: [],
      ticker: execution.ticker,
      orderType: "LIMIT",
      timeInForce: body.timeInForce.toUpperCase() as any,
      status: newOrderResult.status as any,
      submittedAt: newOrderResult.submittedAt ?? new Date(),
      remainingQty: execution.contracts,
      brokerResponsePayload: newOrderResult.rawResponse as any,
    },
  });

  await prisma.tradeExecution.update({
    where: { id: execution.id },
    data: { entryPrice: body.newLimitPrice, status: "PENDING_FILL" },
  });

  if (brokerOrder.signalId) {
    await prisma.signalEvent.create({
      data: {
        signalId: brokerOrder.signalId,
        eventType: "STATUS_CHANGED",
        notes: `Order replaced. Old order ${brokerOrderId}; new order ${newOrderResult.brokerOrderId}.`,
        metadata: {
          source: "replace_route",
          cancelledOrderId: brokerOrderId,
          newOrderId: newOrderResult.brokerOrderId,
          newLimitPrice: body.newLimitPrice,
        } as any,
      },
    });
  }

  return NextResponse.json({
    replaced: true,
    cancelledOrderId: brokerOrderId,
    newOrderId: newOrderResult.brokerOrderId,
    newBrokerOrderId: newBrokerOrder.id,
    newLimitPrice: body.newLimitPrice,
    status: newOrderResult.status,
    message: `Order replaced. New limit: $${body.newLimitPrice}. New broker order ID: ${newOrderResult.brokerOrderId}`,
  });
}
