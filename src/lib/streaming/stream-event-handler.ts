// ============================================================
// EdgeFlow Phase 9.7 — Stream Event Handler
// lib/streaming/stream-event-handler.ts
// ============================================================
// Receives normalised RawAccountEvent objects from the
// AccountStreamer and propagates them to the EdgeFlow DB.
//
// Four event types handled:
//
//   order-filled    → update BrokerOrder + TradeExecution
//                     + write TRADE_EXECUTED SignalEvent
//                     (same logic as broker-order-poller,
//                     but triggered in real-time instead of
//                     on a polling interval)
//
//   order           → update BrokerOrder.status only
//                     (order status change that isn't a fill)
//
//   position        → no DB write; route to liveQuoteStore
//                     so the UI position monitor stays current
//
//   balance         → trigger a lightweight snapshot update
//                     for the health dashboard buying power display
//
// The poller (broker-order-poller.ts) still runs as a fallback —
// if the account streamer is disconnected, the poller catches
// any fills that happened during the outage.
// ============================================================

import { type RawAccountEvent } from "./account-streamer";
import { liveQuoteStore }  from "./live-quote-store";
import { prisma } from "@/lib/db/client";

const TASTYTRADE_STATUS_MAP: Record<string, string> = {
  "Received": "RECEIVED",
  "Routed": "ROUTED",
  "In Flight": "IN_FLIGHT",
  "Contingent": "CONTINGENT",
  "Live": "LIVE",
  "Filled": "FILLED",
  "Cancelled": "CANCELLED",
  "Cancel Requested": "CANCEL_REQUESTED",
  "Replace Requested": "REPLACE_REQUESTED",
  "Rejected": "REJECTED",
  "Expired": "EXPIRED",
  "Removed": "REMOVED",
  "Partially Removed": "PARTIALLY_REMOVED",
};

// ─────────────────────────────────────────────────────────────
// MAIN HANDLER
// ─────────────────────────────────────────────────────────────

export async function handleStreamEvent(
  event:           RawAccountEvent,
  brokerAccountId: string
): Promise<void> {
  switch (event.type) {
    case "order-filled":
      await handleOrderFilled(event.rawMessage, brokerAccountId);
      break;
    case "order":
      await handleOrderUpdate(event.rawMessage, brokerAccountId);
      break;
    case "position":
      handlePositionUpdate(event.rawMessage);
      break;
    case "balance":
      await handleBalanceUpdate(event.rawMessage, brokerAccountId);
      break;
    case "heartbeat":
      // Nothing to persist — AccountStreamer already tracks lastHeartbeatAt
      break;
    default:
      // Unknown type — log for visibility, don't throw
      console.warn(`[StreamHandler] Unknown event type: ${event.type}`, event.rawMessage);
  }
}

// ─────────────────────────────────────────────────────────────
// ORDER FILLED
// ─────────────────────────────────────────────────────────────

async function handleOrderFilled(
  msg:             Record<string, unknown>,
  brokerAccountId: string
): Promise<void> {
  // Tastytrade account streamer fill event shape:
  // { type: "order-filled", order: { id, status, legs: [{ fillPrice, fillQuantity }] } }
  const order     = (msg.order ?? msg) as Record<string, unknown>;
  const brokerOrderId = String(order.id ?? order["order-id"] ?? "");
  const fillPrice     = parseFloat(String(
    (order.legs as any)?.[0]?.["fill-price"] ?? order["fill-price"] ?? "0"
  ));
  const filledQty     = parseInt(String(
    (order.legs as any)?.[0]?.["filled-quantity"] ?? order["filled-quantity"] ?? "0"
  ), 10);

  if (!brokerOrderId) {
    console.warn("[StreamHandler] order-filled event missing order ID", msg);
    return;
  }

  // Find the BrokerOrder in EdgeFlow
  const brokerOrder = await prisma.brokerOrder.findFirst({
    where: { brokerOrderId, brokerAccountId },
  });
  if (!brokerOrder) {
    // May arrive before the order-poller has written the BrokerOrder row
    // (e.g. very fast fill on a marketable limit). Log and let the poller
    // handle it on the next cycle.
    console.warn(`[StreamHandler] BrokerOrder ${brokerOrderId} not found — will be handled by poller`);
    return;
  }

  // Idempotency — skip if already marked FILLED
  if (brokerOrder.status === "FILLED") return;

  await prisma.$transaction(async (tx) => {
    // Update BrokerOrder
    await tx.brokerOrder.update({
      where: { id: brokerOrder.id },
      data: {
        status:      "FILLED" as any,
        filledAt:    new Date(),
        filledPrice: fillPrice,
        filledQty:   filledQty,
        remainingQty: 0,
      },
    });

    // Update TradeExecution if linked
    if (brokerOrder.executionId) {
      await tx.tradeExecution.update({
        where: { id: brokerOrder.executionId },
        data: {
          entryPrice: fillPrice,
          entryTime:  new Date(),
          status:     "OPEN" as any,
        },
      });
    }

    // Update Signal status + write SignalEvent if linked
    if (brokerOrder.signalId) {
      await tx.signal.update({
        where: { id: brokerOrder.signalId },
        data: { status: "EXECUTED" as any, statusUpdatedAt: new Date() },
      });

      await tx.signalEvent.create({
        data: {
          signalId:  brokerOrder.signalId,
          eventType: "TRADE_EXECUTED" as any,
          toStatus:  "EXECUTED" as any,
          price:     fillPrice,
          notes:     `Stream fill: ${filledQty}ct @ $${fillPrice} (order ${brokerOrderId})`,
          metadata: {
            source:        "account_streamer",
            brokerOrderId,
            fillPrice,
            filledQty,
            broker:        "TASTYTRADE",
          },
        },
      });
    }
  });

  console.info(
    `[StreamHandler] Fill confirmed via stream: order ${brokerOrderId} ` +
    `— ${filledQty}ct @ $${fillPrice}`
  );
}

// ─────────────────────────────────────────────────────────────
// ORDER STATUS UPDATE (non-fill)
// ─────────────────────────────────────────────────────────────

async function handleOrderUpdate(
  msg:             Record<string, unknown>,
  brokerAccountId: string
): Promise<void> {
  const order = (msg.order ?? msg) as Record<string, unknown>;
  const brokerOrderId = String(order.id ?? order["order-id"] ?? "");
  const rawStatus     = String(order.status ?? "");
  const mappedStatus  = TASTYTRADE_STATUS_MAP[rawStatus] ?? null;

  if (!brokerOrderId || !mappedStatus) return;

  const brokerOrder = await prisma.brokerOrder.findFirst({
    where: { brokerOrderId, brokerAccountId },
    select: { id: true, status: true, signalId: true },
  });
  if (!brokerOrder || brokerOrder.status === mappedStatus) return;

  await prisma.brokerOrder.update({
    where: { id: brokerOrder.id },
    data:  { status: mappedStatus as any },
  });

  // If rejected/cancelled, return signal to OPEN for retry
  if (mappedStatus === "REJECTED" || mappedStatus === "CANCELLED") {
    if (brokerOrder.signalId) {
      await prisma.signalEvent.create({
        data: {
          signalId:  brokerOrder.signalId,
          eventType: "EXECUTION_FAILED" as any,
          notes:     `Order ${mappedStatus.toLowerCase()} via stream (order ${brokerOrderId})`,
          metadata:  { source: "account_streamer", brokerOrderId, status: mappedStatus },
        },
      });
      await prisma.signal.update({
        where: { id: brokerOrder.signalId },
        data:  { status: "OPEN" as any, statusUpdatedAt: new Date() },
      }).catch(() => {});
    }
  }
}

// ─────────────────────────────────────────────────────────────
// POSITION UPDATE
// Route to LiveQuoteStore so PaperPositionMonitor and the
// Options Terminal position tab stay current without polling.
// ─────────────────────────────────────────────────────────────

function handlePositionUpdate(msg: Record<string, unknown>): void {
  const symbol = String(msg.symbol ?? msg["underlying-symbol"] ?? "");
  if (!symbol) return;

  const price = parseFloat(String(msg["close-price"] ?? msg.price ?? "0"));
  if (price > 0) {
    liveQuoteStore.updatePrice(symbol, price);
  }
}

// ─────────────────────────────────────────────────────────────
// BALANCE UPDATE
// Write a lightweight snapshot to show fresh buying power
// on the health dashboard without a full REST fetch.
// ─────────────────────────────────────────────────────────────

async function handleBalanceUpdate(
  msg:             Record<string, unknown>,
  brokerAccountId: string
): Promise<void> {
  const balance = (msg.balance ?? msg) as Record<string, unknown>;
  const dbp = parseFloat(String(balance["derivative-buying-power"] ?? "0"));
  const nlv = parseFloat(String(balance["net-liquidating-value"]   ?? "0"));

  if (dbp <= 0 && nlv <= 0) return;

  const account = await prisma.brokerAccount.findUnique({
    where: { id: brokerAccountId }, select: { traderId: true },
  });
  if (!account) return;

  await prisma.brokerAccountSnapshot.create({
    data: {
      brokerAccountId,
      traderId:              account.traderId,
      netLiquidatingValue:   nlv || null,
      derivativeBuyingPower: dbp || null,
      // Other fields not available from balance stream — left null
    },
  }).catch(() => {});
}
