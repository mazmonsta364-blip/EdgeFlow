// ============================================================
// EdgeFlow — Tastytrade API Client
// lib/brokers/tastytrade.ts
// ============================================================
// Tastytrade uses session-based auth (not standard OAuth):
//   1. POST /sessions with username + password
//      → returns session-token (hours) + remember-token (30d)
//   2. All subsequent requests use session-token in header
//   3. When session-token expires, POST /sessions/refresh
//      with remember-token to get a new session-token
//
// This client handles:
//   • Session establishment and refresh
//   • Encrypted token storage/retrieval via BrokerCredential
//   • Account data (balances, buying power, Greeks)
//   • Live positions (fetched fresh, not cached)
//   • Option order placement (single-leg buy to open)
//   • Order status polling
// ============================================================

import { PrismaClient } from "@prisma/client";
import { encrypt, decrypt, safeDecrypt } from "@/lib/crypto";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// ─────────────────────────────────────────────────────────────
// BASE URL
// ─────────────────────────────────────────────────────────────

function baseUrl(): string {
  return process.env.TASTYTRADE_USE_SANDBOX === "true"
    ? (process.env.TASTYTRADE_SANDBOX_URL ?? "https://api.cert.tastyworks.com")
    : (process.env.TASTYTRADE_BASE_URL     ?? "https://api.tastyworks.com");
}

// ─────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────

export interface TastySession {
  sessionToken:        string;
  rememberToken:       string;
  sessionExpiresAt:    Date;
  rememberExpiresAt:   Date;
}

export interface TastyBalance {
  accountNumber:           string;
  cashBalance:             number;
  netLiquidatingValue:     number;
  derivativeBuyingPower:   number;
  cashBuyingPower:         number;
  dayTradingBuyingPower:   number;
  maintenanceExcess:       number;
  realizedDayGain:         number;
  unrealizedDayGain:       number;
  netDelta:                number;
}

export interface TastyPosition {
  symbol:          string;     // OCC symbol e.g. "SPY   260620C00543000"
  underlyingSymbol: string;    // "SPY"
  instrumentType:  string;     // "Equity Option"
  quantity:        number;     // positive = long, negative = short
  quantityDirection: string;   // "Long" | "Short"
  closePrice:      number;     // current mark price
  costEffect:      string;     // "Credit" | "Debit"
  averageOpenPrice: number;
  unrealizedDayGainValue: number;
  delta:           number;
  gamma:           number;
  theta:           number;
  vega:            number;
  expiresAt:       string;
  strikePrice:     number;
  optionType:      string;     // "C" | "P"
}

export interface TastyOrderLeg {
  instrumentType: "Equity Option";
  symbol:         string;      // OCC symbol
  action:         "Buy to Open" | "Sell to Close" | "Sell to Open" | "Buy to Close";
  quantity:       number;
}

export interface TastyOrderRequest {
  orderType:   "Limit" | "Market";
  timeInForce: "Day" | "GTC" | "IOC";
  price?:      number;          // limit price (premium per share)
  legs:        TastyOrderLeg[];
}

export interface TastyOrderResult {
  orderId:     string;
  status:      string;
  filledPrice?: number;
  createdAt:   string;
  brokerOrder: Record<string, unknown>;
}

// ─────────────────────────────────────────────────────────────
// OCC SYMBOL BUILDER
// Converts EdgeFlow contract params to the OCC option symbol
// format Tastytrade expects.
// Format: `AAAAAAAAEEEEEEETTTTTTTTTT`
//   AAAAAAAA = ticker padded to 6 chars
//   EEEEEE   = expiration YYMMDD
//   T        = "C" or "P"
//   TTTTTTTT = strike × 1000, zero-padded to 8 digits
// ─────────────────────────────────────────────────────────────

export function buildOCCSymbol(opts: {
  ticker:     string;
  expiration: string;   // YYYY-MM-DD
  optionType: "C" | "P";
  strike:     number;   // e.g. 543.0
}): string {
  const ticker  = opts.ticker.toUpperCase().padEnd(6, " ");
  const [year, month, day] = opts.expiration.split("-");
  const expiry  = `${year.slice(2)}${month}${day}`;   // YYMMDD
  const strike  = Math.round(opts.strike * 1000).toString().padStart(8, "0");
  return `${ticker}${expiry}${opts.optionType}${strike}`;
}

// ─────────────────────────────────────────────────────────────
// HTTP HELPER
// ─────────────────────────────────────────────────────────────

async function tastyFetch<T>(
  path:    string,
  options: RequestInit & { sessionToken?: string } = {}
): Promise<T> {
  const { sessionToken, ...fetchOpts } = options;
  const url = `${baseUrl()}${path}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Accept":       "application/json",
    ...(fetchOpts.headers as Record<string, string> ?? {}),
  };
  if (sessionToken) {
    headers["Authorization"] = sessionToken;
  }

  const res = await fetch(url, { ...fetchOpts, headers });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg  = (body as any)?.error?.message ?? `Tastytrade API error ${res.status}`;
    throw new Error(msg);
  }

  return res.json() as Promise<T>;
}

// ─────────────────────────────────────────────────────────────
// 1. ESTABLISH SESSION
// Called by the connect route after the trader enters credentials.
//
// Fix 2 guarantee: this function receives username/password as
// function parameters only. It does not write them to any
// database, log, or persistent store anywhere in this file —
// only the resulting session-token and remember-token (which
// are then encrypted by the caller) ever get persisted.
// ─────────────────────────────────────────────────────────────

export async function establishSession(
  username: string,
  password: string
): Promise<TastySession> {
  const body = await tastyFetch<any>("/sessions", {
    method: "POST",
    body:   JSON.stringify({
      login:        username,
      password,
      "remember-me": true,        // request a remember-token
    }),
  });

  const data = body?.data ?? body;

  // Tastytrade returns expiry as ISO strings or epoch seconds
  const sessionExpiresAt = new Date(
    data["session-expiration"] ?? Date.now() + 8 * 3600 * 1000
  );
  const rememberExpiresAt = new Date(
    data["remember-token-expiration"] ?? Date.now() + 30 * 24 * 3600 * 1000
  );

  return {
    sessionToken:     data["session-token"],
    rememberToken:    data["remember-token"],
    sessionExpiresAt,
    rememberExpiresAt,
  };
}

// ─────────────────────────────────────────────────────────────
// 2. REFRESH SESSION
// Uses the long-lived remember-token to get a new session-token.
// Called proactively before the session expires.
// ─────────────────────────────────────────────────────────────

export async function refreshSession(rememberToken: string): Promise<TastySession> {
  const body = await tastyFetch<any>("/sessions", {
    method: "POST",
    body:   JSON.stringify({
      "remember-token": rememberToken,
      "remember-me":    true,
    }),
  });

  const data = body?.data ?? body;

  const sessionExpiresAt  = new Date(
    data["session-expiration"] ?? Date.now() + 8 * 3600 * 1000
  );
  const rememberExpiresAt = new Date(
    data["remember-token-expiration"] ?? Date.now() + 30 * 24 * 3600 * 1000
  );

  return {
    sessionToken:    data["session-token"],
    rememberToken:   data["remember-token"] ?? rememberToken,
    sessionExpiresAt,
    rememberExpiresAt,
  };
}

// ─────────────────────────────────────────────────────────────
// 3. GET VALID SESSION TOKEN
// Reads from DB, refreshes if needed, writes back if refreshed.
// This is the function all other API calls use internally.
// ─────────────────────────────────────────────────────────────

export async function getValidSessionToken(
  brokerAccountId: string
): Promise<string> {
  const cred = await prisma.brokerCredential.findUnique({
    where: { brokerAccountId },
  });

  if (!cred) throw new Error("No credentials found for this broker account");

  const sessionToken     = safeDecrypt(cred.encryptedSessionToken);
  const sessionExpiresAt = cred.sessionTokenExpiresAt;

  // Session still valid — use it directly (with 5min buffer)
  const BUFFER_MS = 5 * 60 * 1000;
  if (sessionToken && sessionExpiresAt && sessionExpiresAt > new Date(Date.now() + BUFFER_MS)) {
    return sessionToken;
  }

  // Session expired — try to refresh with remember-token
  if (!cred.encryptedRememberToken) {
    throw new Error("Session expired and no remember-token available. Re-authentication required.");
  }

  const rememberToken = safeDecrypt(cred.encryptedRememberToken);
  if (!rememberToken) {
    throw new Error("Could not decrypt remember-token. Re-authentication required.");
  }

  const newSession = await refreshSession(rememberToken);

  // Persist the new tokens
  await prisma.brokerCredential.update({
    where: { brokerAccountId },
    data: {
      encryptedSessionToken:  encrypt(newSession.sessionToken),
      encryptedRememberToken: encrypt(newSession.rememberToken),
      sessionTokenExpiresAt:  newSession.sessionExpiresAt,
      rememberTokenExpiresAt: newSession.rememberExpiresAt,
    },
  });

  // Update account status back to CONNECTED
  await prisma.brokerAccount.update({
    where: { id: brokerAccountId },
    data: {
      status:           "CONNECTED",
      lastConnectedAt:  new Date(),
    },
  });

  return newSession.sessionToken;
}

// ─────────────────────────────────────────────────────────────
// 4. GET ACCOUNT BALANCES
// ─────────────────────────────────────────────────────────────

export async function getAccountBalances(
  brokerAccountId: string,
  accountNumber:   string
): Promise<TastyBalance> {
  const token = await getValidSessionToken(brokerAccountId);

  const body = await tastyFetch<any>(
    `/accounts/${accountNumber}/balances`,
    { sessionToken: token }
  );

  const d = body?.data ?? body;
  return {
    accountNumber:           d["account-number"] ?? accountNumber,
    cashBalance:             parseFloat(d["cash-balance"]                ?? "0"),
    netLiquidatingValue:     parseFloat(d["net-liquidating-value"]        ?? "0"),
    derivativeBuyingPower:   parseFloat(d["derivative-buying-power"]      ?? "0"),
    cashBuyingPower:         parseFloat(d["cash-buying-power"]            ?? "0"),
    dayTradingBuyingPower:   parseFloat(d["day-trading-buying-power"]     ?? "0"),
    maintenanceExcess:       parseFloat(d["maintenance-excess"]           ?? "0"),
    realizedDayGain:         parseFloat(d["realized-day-gain"]            ?? "0"),
    unrealizedDayGain:       parseFloat(d["unrealized-day-gain"]          ?? "0"),
    netDelta:                parseFloat(d["net-delta"]                    ?? "0"),
  };
}

// ─────────────────────────────────────────────────────────────
// 5. GET LIVE POSITIONS
// ─────────────────────────────────────────────────────────────

export async function getLivePositions(
  brokerAccountId: string,
  accountNumber:   string
): Promise<TastyPosition[]> {
  const token = await getValidSessionToken(brokerAccountId);

  const body = await tastyFetch<any>(
    `/accounts/${accountNumber}/positions`,
    { sessionToken: token }
  );

  const items = body?.data?.items ?? [];

  return items
    .filter((p: any) => p["instrument-type"] === "Equity Option")
    .map((p: any): TastyPosition => ({
      symbol:               p.symbol,
      underlyingSymbol:     p["underlying-symbol"],
      instrumentType:       p["instrument-type"],
      quantity:             parseFloat(p.quantity             ?? "0"),
      quantityDirection:    p["quantity-direction"],
      closePrice:           parseFloat(p["close-price"]       ?? "0"),
      costEffect:           p["cost-effect"],
      averageOpenPrice:     parseFloat(p["average-open-price"] ?? "0"),
      unrealizedDayGainValue: parseFloat(p["unrealized-day-gain-value"] ?? "0"),
      delta:                parseFloat(p.delta                ?? "0"),
      gamma:                parseFloat(p.gamma                ?? "0"),
      theta:                parseFloat(p.theta                ?? "0"),
      vega:                 parseFloat(p.vega                 ?? "0"),
      expiresAt:            p["expires-at"]                   ?? "",
      strikePrice:          parseFloat(p["strike-price"]      ?? "0"),
      optionType:           p["option-type"]                  ?? "",
    }));
}

// ─────────────────────────────────────────────────────────────
// 6. PLACE OPTION ORDER (Buy to Open)
// ─────────────────────────────────────────────────────────────

export async function placeOrder(
  brokerAccountId: string,
  accountNumber:   string,
  order:           TastyOrderRequest
): Promise<TastyOrderResult> {
  const token = await getValidSessionToken(brokerAccountId);

  // Tastytrade order payload
  const payload = {
    "order-type":    order.orderType,
    "time-in-force": order.timeInForce,
    ...(order.price !== undefined ? { price: order.price.toFixed(2) } : {}),
    legs: order.legs.map(leg => ({
      "instrument-type": leg.instrumentType,
      symbol:            leg.symbol,
      action:            leg.action,
      quantity:          leg.quantity,
    })),
  };

  const body = await tastyFetch<any>(
    `/accounts/${accountNumber}/orders`,
    {
      method:       "POST",
      sessionToken: token,
      body:         JSON.stringify(payload),
    }
  );

  const d = body?.data ?? body;

  return {
    orderId:     String(d.order?.id ?? d.id ?? ""),
    status:      d.order?.status ?? d.status ?? "submitted",
    filledPrice: d.order?.["fill-price"] ? parseFloat(d.order["fill-price"]) : undefined,
    createdAt:   d.order?.["updated-at"] ?? new Date().toISOString(),
    brokerOrder: d,
  };
}

// ─────────────────────────────────────────────────────────────
// 7. GET ORDER STATUS
// ─────────────────────────────────────────────────────────────

export async function getOrderStatus(
  brokerAccountId: string,
  accountNumber:   string,
  brokerOrderId:   string
): Promise<{ status: string; filledPrice?: number; filledQty?: number }> {
  const token = await getValidSessionToken(brokerAccountId);

  const body = await tastyFetch<any>(
    `/accounts/${accountNumber}/orders/${brokerOrderId}`,
    { sessionToken: token }
  );

  const d = body?.data ?? body;
  return {
    status:      d.status ?? "unknown",
    filledPrice: d["fill-price"] ? parseFloat(d["fill-price"]) : undefined,
    filledQty:   d.size ? parseInt(d.size) : undefined,
  };
}

// ─────────────────────────────────────────────────────────────
// 8. CANCEL ORDER
// ─────────────────────────────────────────────────────────────

export async function cancelOrder(
  brokerAccountId: string,
  accountNumber:   string,
  brokerOrderId:   string
): Promise<{ cancelled: boolean }> {
  const token = await getValidSessionToken(brokerAccountId);

  await tastyFetch<any>(
    `/accounts/${accountNumber}/orders/${brokerOrderId}`,
    { method: "DELETE", sessionToken: token }
  );

  return { cancelled: true };
}

// ─────────────────────────────────────────────────────────────
// 9. DESTROY SESSION (logout)
// ─────────────────────────────────────────────────────────────

export async function destroySession(sessionToken: string): Promise<void> {
  try {
    await tastyFetch<any>("/sessions", {
      method:       "DELETE",
      sessionToken,
    });
  } catch {
    // Session may already be expired — not a fatal error on disconnect
  }
}