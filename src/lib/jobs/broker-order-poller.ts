// ============================================================
// EdgeFlow Phase 9 — Broker Order Status Poller
// lib/jobs/broker-order-poller.ts
// ============================================================
// Fix 3: orders submitted via BROKER_API don't fill instantly —
// they land as Received/Routed/Live and fill asynchronously.
// This job polls Tastytrade for status updates on every
// non-terminal BrokerOrder and propagates the result down the
// chain:
//
//   BrokerOrder (status synced from Tastytrade)
//     → TradeExecution (entryPrice/entryTime set on fill)
//       → SignalEvent (TRADE_EXECUTED audit entry written)
//
// Without this, a BROKER_API order would sit at "Received"
// forever in EdgeFlow's database even after it actually filled
// at the broker, and the trader's position monitor would never
// show it as open.
//
// Run cadence: every 10 seconds while any BrokerOrder is in a
// non-terminal state. Vercel cron minimum is 60s, so for true
// 10s polling this should run as a long-lived worker (Railway,
// a Node process, or a Vercel Edge Function with a setInterval
// inside a keep-alive request) rather than a serverless cron.
// A 60s cron fallback is provided below for platforms where
// faster polling isn't available — most retail option fills on
// liquid underlyings happen well within 60s of submission, so
// this is an acceptable degradation, not a correctness issue.
// ============================================================

import { getOrderStatus } from "@/lib/brokers/tastytrade";
import { prisma } from "@/lib/db/client";

// ─────────────────────────────────────────────────────────────
// STATUS MAPPING — same verified table as broker-execution.ts.
// Duplicated here intentionally (not imported) because this is
// a separate deployable (a background job, possibly a different
// runtime/process than the API routes) and should not have a
// hard import dependency on route-adjacent code.
// ─────────────────────────────────────────────────────────────

const TASTY_STATUS_MAP: Record<string, string> = {
  "Received":          "RECEIVED",
  "Routed":            "ROUTED",
  "In Flight":         "IN_FLIGHT",
  "Contingent":        "CONTINGENT",
  "Live":              "LIVE",
  "Filled":            "FILLED",
  "Cancelled":         "CANCELLED",
  "Cancel Requested":  "CANCEL_REQUESTED",
  "Replace Requested": "REPLACE_REQUESTED",
  "Rejected":          "REJECTED",
  "Expired":           "EXPIRED",
  "Removed":           "REMOVED",
  "Partially Removed": "PARTIALLY_REMOVED",
};

function mapTastyStatus(s: string): string {
  return TASTY_STATUS_MAP[s] ?? "RECEIVED";
}

const TERMINAL_STATUSES = new Set([
  "FILLED", "CANCELLED", "REJECTED", "EXPIRED", "REMOVED",
]);

// ─────────────────────────────────────────────────────────────
// MAIN — pollPendingBrokerOrders()
// ─────────────────────────────────────────────────────────────

export async function pollPendingBrokerOrders(): Promise<{
  checked: number;
  filled:  number;
  failed:  number;
}> {
  const startedAt = Date.now();

  // Find every BrokerOrder not yet in a terminal state
  const pendingOrders = await prisma.brokerOrder.findMany({
    where: {
      status: { notIn: Array.from(TERMINAL_STATUSES) as any },
    },
    include: {
      brokerAccount: { select: { id: true, brokerAccountNumber: true, status: true } },
    },
  });

  let checked = 0, filled = 0, failed = 0;

  for (const order of pendingOrders) {
    checked++;

    // Skip orders on disconnected accounts — nothing to poll
    if (order.brokerAccount.status !== "CONNECTED") continue;

    try {
      const liveStatus = await getOrderStatus(
        order.brokerAccount.id,
        order.brokerAccount.brokerAccountNumber,
        order.brokerOrderId
      );

      const mappedStatus  = mapTastyStatus(liveStatus.status);
      const wasTerminal   = TERMINAL_STATUSES.has(order.status);
      const isNowTerminal = TERMINAL_STATUSES.has(mappedStatus);
      const statusChanged = mappedStatus !== order.status;

      if (!statusChanged) continue; // nothing to do

      // ── Update BrokerOrder ────────────────────────────────
      await prisma.brokerOrder.update({
        where: { id: order.id },
        data: {
          status:       mappedStatus as any,
          filledAt:     mappedStatus === "FILLED" ? new Date() : order.filledAt,
          filledPrice:  liveStatus.filledPrice ?? order.filledPrice,
          filledQty:    liveStatus.filledQty   ?? order.filledQty,
          remainingQty: mappedStatus === "FILLED" ? 0 : order.remainingQty,
        },
      });

      // ── Propagate fill to TradeExecution + SignalEvent ────
      if (mappedStatus === "FILLED" && order.executionId && liveStatus.filledPrice) {
        await propagateFillToExecution(
          order.executionId,
          order.signalId,
          liveStatus.filledPrice,
          liveStatus.filledQty ?? order.filledQty ?? 1,
          order.brokerOrderId
        );
        filled++;
      }

      // ── Propagate rejection/cancellation ───────────────────
      if ((mappedStatus === "REJECTED" || mappedStatus === "CANCELLED") && order.signalId) {
        await propagateRejection(order.signalId, mappedStatus, order.brokerOrderId);
      }

      console.info(
        `[BrokerPoller] Order ${order.brokerOrderId}: ${order.status} → ${mappedStatus}` +
        (mappedStatus === "FILLED" ? ` @ $${liveStatus.filledPrice}` : "")
      );

    } catch (err: any) {
      failed++;
      console.error(`[BrokerPoller] Failed to poll order ${order.brokerOrderId}:`, err.message);

      // Mark the account as errored if this looks like an auth
      // failure rather than a transient network issue
      if (err.message?.toLowerCase().includes("session") ||
          err.message?.toLowerCase().includes("auth")) {
        await prisma.brokerAccount.update({
          where: { id: order.brokerAccount.id },
          data: { status: "TOKEN_EXPIRED", lastErrorAt: new Date(), lastErrorMsg: err.message },
        }).catch(() => {});
      }
    }
  }

  console.info(
    `[BrokerPoller] Complete in ${Date.now() - startedAt}ms — ` +
    `checked:${checked} filled:${filled} failed:${failed}`
  );

  return { checked, filled, failed };
}

// ─────────────────────────────────────────────────────────────
// PROPAGATE FILL — TradeExecution + SignalEvent
// ─────────────────────────────────────────────────────────────

async function propagateFillToExecution(
  executionId:    string,
  signalId:       string | null,
  filledPrice:    number,
  filledQty:      number,
  brokerOrderId:  string
): Promise<void> {
  const execution = await prisma.tradeExecution.findUnique({
    where: { id: executionId },
  });
  if (!execution) {
    console.warn(`[BrokerPoller] TradeExecution ${executionId} not found — cannot propagate fill`);
    return;
  }

  // Idempotent — if the execution already shows this fill, skip
  if (execution.entryPrice === filledPrice && execution.status !== "PENDING_FILL") {
    return;
  }

  await prisma.$transaction(async (tx) => {
    await tx.tradeExecution.update({
      where: { id: executionId },
      data: {
        entryPrice: filledPrice,
        entryTime:  new Date(),
        status:     "OPEN",
      },
    });

    if (signalId) {
      await tx.signal.update({
        where: { id: signalId },
        data:  { status: "EXECUTED", statusUpdatedAt: new Date() },
      });

      await tx.signalEvent.create({
        data: {
          signalId,
          eventType: "TRADE_EXECUTED",
          toStatus:  "EXECUTED",
          price:     filledPrice,
          notes:     `Tastytrade fill confirmed via order poller: ${filledQty}ct @ $${filledPrice} (order ${brokerOrderId})`,
          metadata: {
            broker:        "TASTYTRADE",
            brokerOrderId,
            filledPrice,
            filledQty,
            source:        "order_poller",
          },
        },
      });
    }
  });

  const { onTradeExecutionClosed } = await import("@/lib/mental-edge/integration/trade-execution-hook");
  await onTradeExecutionClosed(execution.traderId, executionId).catch(error => {
    console.warn(`[BrokerPoller] Mental Edge score refresh skipped for ${executionId}:`, error);
  });
}

// ─────────────────────────────────────────────────────────────
// PROPAGATE REJECTION/CANCELLATION
// ─────────────────────────────────────────────────────────────

async function propagateRejection(
  signalId:      string,
  status:        string,
  brokerOrderId: string
): Promise<void> {
  await prisma.signalEvent.create({
    data: {
      signalId,
      eventType: "EXECUTION_FAILED",
      notes:     `Tastytrade order ${status.toLowerCase()} (order ${brokerOrderId}). Signal returned to OPEN — trader may retry.`,
      metadata:  { broker: "TASTYTRADE", brokerOrderId, status },
    },
  });

  // Return the signal to OPEN so the trader can retry execution
  // rather than leaving it stuck in a phantom EXECUTED state
  await prisma.signal.update({
    where: { id: signalId },
    data:  { status: "OPEN", statusUpdatedAt: new Date() },
  }).catch(() => {
    // Signal may already have moved on (e.g. expired) — non-fatal
  });
}

// ─────────────────────────────────────────────────────────────
// VERCEL CRON FALLBACK (60s minimum interval)
// app/api/jobs/broker-order-poll/route.ts
// ─────────────────────────────────────────────────────────────
//
// export async function GET(req: NextRequest) {
//   const authHeader = req.headers.get("authorization");
//   if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
//     return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
//   }
//   const result = await pollPendingBrokerOrders();
//   return NextResponse.json(result);
// }
//
// vercel.json:
//   { "path": "/api/jobs/broker-order-poll", "schedule": "* * * * *" }
//
// For sub-minute polling, run this as a long-lived process
// instead (e.g. a Railway worker with setInterval(pollPendingBrokerOrders, 10_000)).
// ─────────────────────────────────────────────────────────────
