// ============================================================
// EdgeFlow Phase 9.5 — Tastytrade Provider
// lib/brokers/tastytrade/index.ts   (replaces lib/brokers/tastytrade.ts)
// ============================================================
// Implements BrokerProvider by delegating to the existing
// tastytrade.ts client functions. The interface layer means
// broker-execution.ts and the poller never import from this
// file directly — they always go through getProvider().
//
// This file also defines TASTYTRADE_STATUS_MAP, which was
// previously duplicated between broker-execution.ts and
// broker-order-poller.ts. Single source of truth here.
// ============================================================

import {
  establishSession   as tastyEstablishSession,
  refreshSession     as tastyRefreshSession,
  destroySession     as tastyDestroySession,
  getAccountBalances as tastyGetBalances,
  getLivePositions   as tastyGetPositions,
  placeOrder         as tastyPlaceOrder,
  getOrderStatus     as tastyGetOrderStatus,
  cancelOrder        as tastyCancelOrder,
  getValidSessionToken,
  type TastyOrderRequest,
} from "../tastytrade";
import {
  type BrokerProvider,
  type ProviderBalance,
  type ProviderPosition,
  type ProviderOrderRequest,
  type ProviderOrderResult,
  type ProviderOrderStatus,
  type ProviderSession,
} from "../types";
import { PrismaClient } from "@prisma/client";
import { encrypt }      from "@/lib/crypto";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// ─────────────────────────────────────────────────────────────
// CANONICAL STATUS MAP — single source of truth
// Previously duplicated in broker-execution.ts and
// broker-order-poller.ts. Both should now import from here.
// ─────────────────────────────────────────────────────────────

export const TASTYTRADE_STATUS_MAP: Record<string, string> = {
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

export function mapTastyStatus(raw: string): string {
  const mapped = TASTYTRADE_STATUS_MAP[raw];
  if (!mapped) {
    console.error(
      `[TastytradeProvider] Unrecognized status: "${raw}". ` +
      `Defaulting to RECEIVED — check if Tastytrade API changed.`
    );
    return "RECEIVED";
  }
  return mapped;
}

// ─────────────────────────────────────────────────────────────
// TASTYTRADE PROVIDER
// ─────────────────────────────────────────────────────────────

export class TastytradeProvider implements BrokerProvider {
  readonly brokerName = "TASTYTRADE";

  // ── Auth ──────────────────────────────────────────────────

  async connect(credentials: { username: string; password: string }): Promise<ProviderSession> {
    const session = await tastyEstablishSession(credentials.username, credentials.password);
    return {
      sessionToken:      session.sessionToken,
      sessionExpiresAt:  session.sessionExpiresAt,
      refreshToken:      session.rememberToken,
      refreshExpiresAt:  session.rememberExpiresAt,
    };
  }

  async refreshSession(brokerAccountId: string): Promise<ProviderSession> {
    // getValidSessionToken handles auto-refresh and DB persistence
    const token = await getValidSessionToken(brokerAccountId);
    const cred  = await prisma.brokerCredential.findUnique({ where: { brokerAccountId } });
    return {
      sessionToken:     token,
      sessionExpiresAt: cred?.sessionTokenExpiresAt ?? new Date(Date.now() + 8 * 3600 * 1000),
      refreshToken:     undefined,
      refreshExpiresAt: cred?.rememberTokenExpiresAt ?? undefined,
    };
  }

  async disconnect(brokerAccountId: string): Promise<void> {
    const cred = await prisma.brokerCredential.findUnique({ where: { brokerAccountId } });
    if (cred?.encryptedSessionToken) {
      const { safeDecrypt } = await import("@/lib/crypto");
      const token = safeDecrypt(cred.encryptedSessionToken);
      if (token) await tastyDestroySession(token).catch(() => {});
    }
  }

  // ── Account data ──────────────────────────────────────────

  async getBalances(brokerAccountId: string, accountNumber: string): Promise<ProviderBalance> {
    const b = await tastyGetBalances(brokerAccountId, accountNumber);
    return {
      accountNumber:         b.accountNumber,
      netLiquidatingValue:   b.netLiquidatingValue,
      cashBalance:           b.cashBalance,
      derivativeBuyingPower: b.derivativeBuyingPower,
      cashBuyingPower:       b.cashBuyingPower,
      dayTradingBuyingPower: b.dayTradingBuyingPower,
      maintenanceExcess:     b.maintenanceExcess,
      realizedDayGain:       b.realizedDayGain,
      unrealizedDayGain:     b.unrealizedDayGain,
      netDelta:              b.netDelta,
    };
  }

  async getPositions(brokerAccountId: string, accountNumber: string): Promise<ProviderPosition[]> {
    const positions = await tastyGetPositions(brokerAccountId, accountNumber);
    return positions.map(p => ({
      symbol:            p.symbol,
      underlyingSymbol:  p.underlyingSymbol,
      optionType:        (p.optionType === "C" || p.optionType === "P") ? p.optionType : null,
      strikePrice:       p.strikePrice ?? null,
      expiresAt:         p.expiresAt ?? null,
      quantity:          p.quantityDirection === "Short" ? -Math.abs(p.quantity) : p.quantity,
      averageOpenPrice:  p.averageOpenPrice,
      markPrice:         p.closePrice,
      unrealizedDayGain: p.unrealizedDayGainValue,
      delta:             p.delta,
      gamma:             p.gamma,
      theta:             p.theta,
      vega:              p.vega,
    }));
  }

  // ── Order management ──────────────────────────────────────

  async placeOrder(
    brokerAccountId: string,
    accountNumber:   string,
    order:           ProviderOrderRequest
  ): Promise<ProviderOrderResult> {
    const tastyOrder: TastyOrderRequest = {
      orderType:   order.orderType,
      timeInForce: order.timeInForce,
      price:       order.limitPrice,
      legs: order.legs.map(leg => ({
        instrumentType: "Equity Option" as const,
        symbol:         leg.symbol,
        action:         leg.action,
        quantity:       leg.quantity,
      })),
    };

    const result = await tastyPlaceOrder(brokerAccountId, accountNumber, tastyOrder);

    return {
      brokerOrderId: result.orderId,
      status:        mapTastyStatus(result.status),
      filledPrice:   result.filledPrice,
      submittedAt:   new Date(),
      rawResponse:   result.brokerOrder,
    };
  }

  async getOrder(
    brokerAccountId: string,
    accountNumber:   string,
    brokerOrderId:   string
  ): Promise<ProviderOrderStatus> {
    const result = await tastyGetOrderStatus(brokerAccountId, accountNumber, brokerOrderId);
    return {
      brokerOrderId,
      status:       mapTastyStatus(result.status),
      filledPrice:  result.filledPrice,
      filledQty:    result.filledQty,
    };
  }

  async cancelOrder(
    brokerAccountId: string,
    accountNumber:   string,
    brokerOrderId:   string
  ): Promise<{ cancelled: boolean }> {
    return tastyCancelOrder(brokerAccountId, accountNumber, brokerOrderId);
  }
}