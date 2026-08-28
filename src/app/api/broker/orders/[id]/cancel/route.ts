import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

const TERMINAL_STATUSES = new Set(["FILLED", "CANCELLED", "REJECTED", "EXPIRED", "REMOVED"]);

export async function POST(req: NextRequest, { params }: Params) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
    return NextResponse.json({
      alreadyTerminal: true,
      status: brokerOrder.status,
      message: `Order is already ${brokerOrder.status}; cannot cancel`,
    }, { status: 409 });
  }

  const { getProvider } = await import("@/lib/brokers/types");
  const { auditedCall } = await import("@/lib/brokers/audit");
  const provider = getProvider(brokerOrder.brokerAccount.broker);

  let cancelled = false;
  try {
    const { result } = await auditedCall(
      {
        broker: brokerOrder.brokerAccount.broker,
        endpoint: `/accounts/${brokerOrder.brokerAccount.brokerAccountNumber}/orders/${brokerOrderId}`,
        method: "DELETE",
        brokerAccountId: brokerOrder.brokerAccount.id,
        signalId: brokerOrder.signalId ?? undefined,
        requestBody: { brokerOrderId },
      },
      () => provider.cancelOrder(
        brokerOrder.brokerAccount.id,
        brokerOrder.brokerAccount.brokerAccountNumber,
        brokerOrderId
      )
    );
    cancelled = result.cancelled;
  } catch (error: any) {
    return NextResponse.json(
      { error: "Cancel failed", message: error.message },
      { status: 502 }
    );
  }

  if (!cancelled) {
    return NextResponse.json({ error: "Broker did not confirm cancellation" }, { status: 502 });
  }

  await prisma.$transaction(async tx => {
    await tx.brokerOrder.update({
      where: { id: brokerOrder.id },
      data: { status: "CANCELLED" },
    });

    if (brokerOrder.executionId) {
      await tx.tradeExecution.update({
        where: { id: brokerOrder.executionId },
        data: { status: "CANCELLED" },
      });
    }

    if (brokerOrder.signalId) {
      await tx.signal.update({
        where: { id: brokerOrder.signalId },
        data: { status: "OPEN", statusUpdatedAt: new Date() },
      });

      await tx.signalEvent.create({
        data: {
          signalId: brokerOrder.signalId,
          eventType: "STATUS_CHANGED",
          toStatus: "OPEN",
          notes: `Order cancelled (${brokerOrderId}). Signal returned to OPEN for retry.`,
          metadata: { source: "cancel_route", brokerOrderId } as any,
        },
      });
    }
  });

  return NextResponse.json({
    cancelled: true,
    brokerOrderId,
    signalId: brokerOrder.signalId,
    message: "Order cancelled. Signal returned to OPEN; you may resubmit.",
  });
}
