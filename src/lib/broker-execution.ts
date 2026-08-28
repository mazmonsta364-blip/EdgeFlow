// ============================================================
// EdgeFlow Phase 9.5 — Broker Execution Service (updated)
// lib/broker-execution.ts
// ============================================================
// Phase 9.5 changes:
//   • BROKER_API now routes through getProvider() interface
//     rather than calling tastytrade.ts directly. Adding a new
//     broker = add a provider, zero changes here.
//   • runRiskChecks() is called before every BROKER_API order —
//     buying power, daily loss, duplicate, and position limits.
//   • Status mapping removed from this file — canonical source
//     is now lib/brokers/tastytrade/index.ts (TASTYTRADE_STATUS_MAP).
//   • Kill switch check preserved here as first gate, with
//     identical check also inside runRiskChecks() for defense
//     in depth.
// ============================================================

import { createHash }   from "crypto";
import { PrismaClient } from "@prisma/client";
import { getProvider }  from "@/lib/brokers/types";
import { buildOCCSymbol } from "@/lib/brokers/tastytrade";
import { runRiskChecks } from "@/lib/risk-engine";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// ─────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────

export type ExecutionMode = "PAPER" | "MANUAL" | "BROKER_API";
export type BrokerName    = "TASTYTRADE" | "TRADIER" | "IBKR" | "MANUAL" | "PAPER";

export interface OrderRequest {
  mode:         ExecutionMode;
  broker:       BrokerName;
  ticker:       string;
  signalType:   "CALL" | "PUT";
  strike:       number;
  expiration:   string;       // YYYY-MM-DD
  contracts:    number;
  limitPrice:   number;       // option premium per share
  accountId?:   string;       // BrokerAccount.id — required for BROKER_API
  traderId?:    string;       // required for BROKER_API (risk checks)
  signalId?:    string;       // for audit linkage
  executionId?: string;       // populated after TradeExecution is created
}

export interface OrderResult {
  orderId:      string;
  // Status values correspond to BrokerOrderStatus enum values.
  // PAPER/MANUAL always return "FILLED" (synchronous).
  // BROKER_API can return any broker order status.
  status:       "FILLED" | "RECEIVED" | "ROUTED" | "IN_FLIGHT" | "CONTINGENT" | "LIVE" | "REJECTED";
  fillPrice:    number;
  fillTime:     Date;
  mode:         ExecutionMode;
  simulated:    boolean;
  message:      string;
  brokerOrderId?: string;
  brokerPayload?: Record<string, unknown>;
}

// ─────────────────────────────────────────────────────────────
// PAPER
// ─────────────────────────────────────────────────────────────

async function executePaper(req: OrderRequest): Promise<OrderResult> {
  const orderId = `PAPER-${Date.now()}-${Math.random().toString(36).slice(2,8).toUpperCase()}`;
  return {
    orderId, status:"FILLED", fillPrice:req.limitPrice,
    fillTime:new Date(), mode:"PAPER", simulated:true,
    message:`Paper fill: ${req.contracts}ct @ $${req.limitPrice}. No real money.`,
  };
}

// ─────────────────────────────────────────────────────────────
// MANUAL
// ─────────────────────────────────────────────────────────────

async function executeManual(req: OrderRequest): Promise<OrderResult> {
  const orderId = `MANUAL-${Date.now()}-${Math.random().toString(36).slice(2,8).toUpperCase()}`;
  return {
    orderId, status:"FILLED", fillPrice:req.limitPrice,
    fillTime:new Date(), mode:"MANUAL", simulated:false,
    message:`Manual execution recorded at $${req.limitPrice}. Confirm actual fill in your broker.`,
  };
}

// ─────────────────────────────────────────────────────────────
// BROKER API — via provider interface
// ─────────────────────────────────────────────────────────────

async function executeBrokerAPI(req: OrderRequest): Promise<OrderResult> {
  // ── Kill switch — first gate, before any DB or network call ─
  if (process.env.BROKER_API_EXECUTION_ENABLED !== "true") {
    throw new Error(
      "Live broker execution is disabled (BROKER_API_EXECUTION_ENABLED is not 'true'). " +
      "No order was submitted. Use executionMode: 'PAPER' or 'MANUAL'."
    );
  }

  if (!req.accountId) {
    throw new Error("accountId is required for BROKER_API execution.");
  }
  if (!req.traderId) {
    throw new Error("traderId is required for BROKER_API execution (needed for risk checks).");
  }

  // ── Fetch account ──────────────────────────────────────────
  const brokerAccount = await prisma.brokerAccount.findUnique({
    where: { id: req.accountId },
  });
  if (!brokerAccount || brokerAccount.status !== "CONNECTED") {
    throw new Error(
      `Broker account ${req.accountId} is ` +
      `${brokerAccount?.status ?? "not found"}. Re-authenticate first.`
    );
  }

  // ── Get provider via interface ─────────────────────────────
  const provider = getProvider(brokerAccount.broker);

  // ── Risk checks ────────────────────────────────────────────
  const balance = await provider.getBalances(req.accountId, brokerAccount.brokerAccountNumber);
  const riskResult = await runRiskChecks({
    traderId:        req.traderId,
    brokerAccountId: req.accountId,
    signalId:        req.signalId ?? "",
    ticker:          req.ticker,
    signalType:      req.signalType,
    strike:          req.strike,
    expiration:      req.expiration,
    contracts:       req.contracts,
    estimatedCost:   req.limitPrice * req.contracts * 100,
    balance,
  });

  if (!riskResult.approved) {
    throw new Error(
      `Risk check failed [${riskResult.failedCheck}]: ${riskResult.reason}`
    );
  }

  // ── Build OCC symbol + submit order via provider ───────────
  const occSymbol = buildOCCSymbol({
    ticker:     req.ticker,
    expiration: req.expiration,
    optionType: req.signalType === "CALL" ? "C" : "P",
    strike:     req.strike,
  });

  let providerResult;
  try {
    providerResult = await provider.placeOrder(
      req.accountId,
      brokerAccount.brokerAccountNumber,
      {
        orderType:   "Limit",
        timeInForce: "Day",
        limitPrice:  req.limitPrice,
        legs: [{
          symbol:   occSymbol,
          action:   "Buy to Open",
          quantity: req.contracts,
        }],
      }
    );
  } catch (err: any) {
    await prisma.brokerAccount.update({
      where: { id: req.accountId },
      data:  { lastErrorAt: new Date(), lastErrorMsg: err.message },
    }).catch(() => {});
    throw new Error(`${brokerAccount.broker} order rejected: ${err.message}`);
  }

  // ── Write BrokerOrder audit record ─────────────────────────
  await prisma.brokerOrder.create({
    data: {
      brokerAccountId:      req.accountId,
      signalId:             req.signalId    ?? null,
      executionId:          req.executionId ?? null, // updated post-transaction in execute route
      brokerOrderId:        providerResult.brokerOrderId,
      brokerLegIds:         [],
      ticker:               req.ticker,
      orderType:            "LIMIT",
      timeInForce:          "DAY",
      status:               providerResult.status as any,
      submittedAt:          providerResult.submittedAt,
      filledAt:             providerResult.status === "FILLED" ? new Date() : null,
      filledPrice:          providerResult.status === "FILLED" ? providerResult.filledPrice ?? null : null,
      filledQty:            providerResult.status === "FILLED" ? req.contracts : null,
      remainingQty:         providerResult.status === "FILLED" ? 0 : req.contracts,
      brokerResponsePayload: providerResult.rawResponse as any,
    },
  }).catch(err => console.error("[BrokerExecution] BrokerOrder write failed:", err));

  const isFilled = providerResult.status === "FILLED";

  return {
    orderId:       providerResult.brokerOrderId,
    brokerOrderId: providerResult.brokerOrderId,
    status:        isFilled ? "FILLED" : providerResult.status as OrderResult["status"],
    fillPrice:     providerResult.filledPrice ?? req.limitPrice,
    fillTime:      providerResult.submittedAt,
    mode:          "BROKER_API",
    simulated:     false,
    brokerPayload: providerResult.rawResponse,
    message: isFilled
      ? `${brokerAccount.broker} fill: ${req.contracts}ct ${occSymbol} @ $${providerResult.filledPrice}`
      : `${brokerAccount.broker} order ${providerResult.status.toLowerCase()} ` +
        `(ID: ${providerResult.brokerOrderId}). Awaiting fill — status syncs automatically.`,
  };
}

// ─────────────────────────────────────────────────────────────
// PUBLIC
// ─────────────────────────────────────────────────────────────

export async function executeOrder(req: OrderRequest): Promise<OrderResult> {
  switch (req.mode) {
    case "PAPER":      return executePaper(req);
    case "MANUAL":     return executeManual(req);
    case "BROKER_API": return executeBrokerAPI(req);
    default:           throw new Error(`Unknown execution mode: ${(req as any).mode}`);
  }
}

export function buildExecutionIdempotencyKey(opts: {
  signalId:   string;
  strike:     number;
  expiration: string;
  broker:     string;
  contracts:  number;
  mode:       ExecutionMode;
}): string {
  const raw = [
    opts.signalId, opts.strike.toFixed(2),
    opts.expiration, opts.broker,
    opts.contracts, opts.mode,
  ].join("|");
  return createHash("sha256").update(raw).digest("hex").slice(0, 32);
}