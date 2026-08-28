// ============================================================
// EdgeFlow Phase 9.5 — Broker API Audit Log Schema + Wrapper
// ============================================================
// PART 1: schema-broker-audit.prisma
//   Append to schema.prisma alongside the Phase 9 models.
//
// PART 2: lib/brokers/audit.ts
//   auditedCall() wraps any broker API function and writes one
//   BrokerApiLog row regardless of whether the call succeeded.
//   Every broker method call goes through this wrapper so the
//   audit log is complete — useful for debugging live order
//   rejections, fill discrepancies, and auth failures.
// ============================================================

// ─────────────────────────────────────────────────────────────
// SCHEMA (append to schema.prisma)
// ─────────────────────────────────────────────────────────────

/*
model BrokerApiLog {
  id              String   @id @default(uuid())
  createdAt       DateTime @default(now())

  brokerAccountId String?         // null for auth calls before account exists
  broker          String          // "TASTYTRADE" | "TRADIER" | "IBKR"
  endpoint        String          // e.g. "/accounts/5WX12345/orders"
  method          String          // GET | POST | DELETE | PUT
  requestBody     Json?           // sanitised — tokens stripped, passwords never included
  responseBody    Json?           // full broker response
  httpStatus      Int?            // HTTP status code (null if network timeout)
  latencyMs       Int             // round-trip time in milliseconds
  success         Boolean
  errorMessage    String?         // broker error message on failure
  orderId         String?         // broker order ID if response contains one (for quick lookup)
  signalId        String?         // link to signal if this call is order-related

  @@index([brokerAccountId])
  @@index([createdAt])
  @@index([success])
  @@index([orderId])
  @@map("broker_api_logs")
}
*/

// ─────────────────────────────────────────────────────────────
// lib/brokers/audit.ts — auditedCall() wrapper
// ─────────────────────────────────────────────────────────────

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export interface AuditContext {
  broker:          string;
  endpoint:        string;
  method:          "GET" | "POST" | "DELETE" | "PUT" | "PATCH";
  brokerAccountId?: string;
  requestBody?:    Record<string, unknown>;
  signalId?:       string;
}

export interface AuditResult<T> {
  result:    T;
  latencyMs: number;
  logId:     string;
}

/**
 * Wraps any async broker API call, writes a BrokerApiLog row
 * regardless of success or failure, and rethrows on failure.
 *
 * Usage:
 *   const { result } = await auditedCall(
 *     { broker:"TASTYTRADE", endpoint:"/sessions", method:"POST" },
 *     () => tastyFetch("/sessions", { method:"POST", body:JSON.stringify({...}) })
 *   );
 *
 * The requestBody is sanitised before writing — any field named
 * "password", "token", "secret", or "key" is replaced with "[REDACTED]"
 * so audit logs cannot be used as a credential store.
 */
export async function auditedCall<T>(
  ctx:  AuditContext,
  call: () => Promise<T>
): Promise<AuditResult<T>> {
  const start = Date.now();
  let success = false;
  let errorMessage: string | undefined;
  let responseBody: Record<string, unknown> | undefined;
  let httpStatus: number | undefined;
  let orderId: string | undefined;
  let result: T;

  try {
    result  = await call();
    success = true;

    // Try to extract order ID from the response for quick lookup
    const r = result as any;
    orderId = r?.orderId ?? r?.data?.order?.id ?? r?.id ?? undefined;

    // Capture a sanitised snapshot of the response
    try {
      const raw = JSON.parse(JSON.stringify(result));
      responseBody = sanitise(raw);
    } catch { /* non-JSON response — skip */ }

  } catch (err: any) {
    errorMessage = err.message ?? String(err);
    // Try to get HTTP status from the error if it was attached
    httpStatus = err.status ?? err.statusCode ?? undefined;
    throw err; // always rethrow — this is a passthrough wrapper
  } finally {
    const latencyMs = Date.now() - start;

    // Write the audit log row async — never block the caller
    writeBrokerApiLog({
      brokerAccountId: ctx.brokerAccountId ?? null,
      broker:          ctx.broker,
      endpoint:        ctx.endpoint,
      method:          ctx.method,
      requestBody:     ctx.requestBody ? sanitise(ctx.requestBody) : undefined,
      responseBody,
      httpStatus,
      latencyMs,
      success,
      errorMessage,
      orderId,
      signalId:        ctx.signalId ?? null,
    }).catch(err =>
      console.error("[BrokerAudit] Failed to write log row:", err.message)
    );
  }

  return { result: result!, latencyMs: Date.now() - start, logId: "" };
}

// ─────────────────────────────────────────────────────────────
// CREDENTIAL SANITISER
// Strips any key whose name looks like a credential from an
// object before it touches the database.
// ─────────────────────────────────────────────────────────────

const SENSITIVE_KEYS = new Set([
  "password", "token", "secret", "key", "authorization",
  "session-token", "remember-token", "access_token", "refresh_token",
]);

function sanitise(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SENSITIVE_KEYS.has(k.toLowerCase())) {
      out[k] = "[REDACTED]";
    } else if (v && typeof v === "object" && !Array.isArray(v)) {
      out[k] = sanitise(v as Record<string, unknown>);
    } else {
      out[k] = v;
    }
  }
  return out;
}

async function writeBrokerApiLog(data: {
  brokerAccountId: string | null;
  broker:          string;
  endpoint:        string;
  method:          string;
  requestBody?:    Record<string, unknown>;
  responseBody?:   Record<string, unknown>;
  httpStatus?:     number;
  latencyMs:       number;
  success:         boolean;
  errorMessage?:   string;
  orderId?:        string;
  signalId?:       string | null;
}): Promise<void> {
  await (prisma as any).brokerApiLog.create({ data });
}

// ─────────────────────────────────────────────────────────────
// HEALTH QUERY UTILITIES
// Used by the broker health dashboard to surface latency trends,
// error rates, and recent failures without a full analytics stack.
// ─────────────────────────────────────────────────────────────

/**
 * Returns error rate + average latency for the last N minutes.
 */
export async function getBrokerHealthMetrics(
  brokerAccountId: string,
  windowMinutes = 60
): Promise<{
  totalCalls:   number;
  successCalls: number;
  failedCalls:  number;
  errorRate:    number;   // 0–1
  avgLatencyMs: number;
  p95LatencyMs: number;
  lastErrorMsg: string | null;
  lastErrorAt:  Date | null;
}> {
  const since = new Date(Date.now() - windowMinutes * 60 * 1000);

  const logs = await (prisma as any).brokerApiLog.findMany({
    where: { brokerAccountId, createdAt: { gte: since } },
    select: { success: true, latencyMs: true, errorMessage: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 500,
  });

  if (!logs.length) {
    return { totalCalls:0, successCalls:0, failedCalls:0, errorRate:0,
             avgLatencyMs:0, p95LatencyMs:0, lastErrorMsg:null, lastErrorAt:null };
  }

  const total    = logs.length;
  const successes = logs.filter((l: any) => l.success).length;
  const latencies = logs.map((l: any) => l.latencyMs as number).sort((a: number, b: number) => a - b);
  const p95idx   = Math.floor(latencies.length * 0.95);
  const lastErr  = logs.find((l: any) => !l.success);

  return {
    totalCalls:   total,
    successCalls: successes,
    failedCalls:  total - successes,
    errorRate:    +(( total - successes) / total).toFixed(3),
    avgLatencyMs: Math.round(latencies.reduce((a: number, b: number) => a + b, 0) / total),
    p95LatencyMs: latencies[p95idx] ?? 0,
    lastErrorMsg: lastErr?.errorMessage ?? null,
    lastErrorAt:  lastErr?.createdAt ?? null,
  };
}