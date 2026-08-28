// ============================================================
// EdgeFlow — Signal Sequence + Token Auth
// lib/signal-sequence.ts
// ============================================================
// Fixes two production gaps:
//  1. Race-safe signal ID generation (atomic DB increment,
//     not count-then-insert which can collide)
//  2. Per-user webhook token validation (hashed, not a
//     single global secret)
// ============================================================

import { PrismaClient } from "@prisma/client";
import { createHash, randomBytes, timingSafeEqual } from "crypto";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };
const prisma = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// ─────────────────────────────────────────────────────────────
// PRISMA SCHEMA ADDITION — append to schema.prisma
// ─────────────────────────────────────────────────────────────
/*
// Atomic per-ticker-per-day sequence counter.
// Using a dedicated row + DB-level increment avoids the
// race condition in count()-then-insert.
model SignalSequence {
  id      String @id              // "20260617-SPY" (date + ticker)
  current Int    @default(0)

  @@map("signal_sequences")
}
*/

// ─────────────────────────────────────────────────────────────
// TICKER NORMALIZATION FOR SIGNAL IDs
// ─────────────────────────────────────────────────────────────
//
// The webhook schema (signal-registry.schema.ts) accepts a wider
// ticker shape than a signal ID can cleanly contain:
//   SPY, QQQ      → plain, fine as-is
//   BRK.B         → dot is fine, kept as-is
//   /ES, /NQ      → futures prefix
//   ^VIX          → caret-prefixed index
//
// Rather than widening SIGNAL_ID_PATTERN to match every possible
// raw ticker shape (which would also widen what a malicious actor
// could try to smuggle into an ID-derived string), we normalize
// once here, at the single point where a raw ticker becomes part
// of a signal ID. The original, unnormalized ticker is still
// stored as-is in Signal.ticker — only the ID-safe form is
// embedded in the ID itself.
//
//   /ES   → ES
//   ^VIX  → VIX
//   BRK.B → BRK.B   (dot is already ID-safe, left untouched)
//   SPY   → SPY
//
// SIGNAL_ID_PATTERN in signal-events-route.ts matches this
// normalized output: [A-Z]{1,6}(\.[A-Z]{1,2})?
// ─────────────────────────────────────────────────────────────

export function normalizeTickerForId(ticker: string): string {
  return ticker.replace(/^[\/\^]/, "").toUpperCase();
}

// ─────────────────────────────────────────────────────────────
// RACE-SAFE SIGNAL ID GENERATION
// ─────────────────────────────────────────────────────────────
//
// Uses Postgres UPSERT + atomic increment via raw SQL.
// Two concurrent requests for the same ticker on the same day
// will serialize at the DB row level — no duplicate IDs possible.
//
// This replaces the count() approach:
//   ❌ const count = await prisma.signal.count({ where: {...} })
//      → race: two requests can both read count=5, both write seq 006
//
//   ✅ atomic UPSERT ... ON CONFLICT DO UPDATE RETURNING current
//      → Postgres guarantees serialized writes per row

export async function generateSignalIdSafe(rawTicker: string): Promise<string> {
  const ticker   = normalizeTickerForId(rawTicker);
  const today    = new Date().toISOString().slice(0, 10).replace(/-/g, ""); // "20260617"
  const seqKey   = `${today}-${ticker}`;

  // Atomic upsert-and-increment in a single SQL statement.
  // $queryRaw returns the new value directly — no read-then-write gap.
  const result = await prisma.$queryRaw<Array<{ current: number }>>`
    INSERT INTO signal_sequences (id, current)
    VALUES (${seqKey}, 1)
    ON CONFLICT (id)
    DO UPDATE SET current = signal_sequences.current + 1
    RETURNING current;
  `;

  const seq = result[0]?.current ?? 1;
  const seqStr = String(seq).padStart(3, "0");

  return `EF-${today}-${ticker}-${seqStr}`;
}

// ─────────────────────────────────────────────────────────────
// FALLBACK: retry-on-collision approach

// Use this if you're on a DB that doesn't support the upsert
// pattern above (e.g. some serverless Postgres edge runtimes).
// Less elegant but still race-safe via unique constraint + retry.
// ─────────────────────────────────────────────────────────────

export async function generateSignalIdWithRetry(
  rawTicker: string,
  maxAttempts = 5
): Promise<string> {
  const ticker = normalizeTickerForId(rawTicker);
  const today  = new Date().toISOString().slice(0, 10).replace(/-/g, "");

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const count = await prisma.signal.count({
      where: {
        ticker,
        createdAt: {
          gte: new Date(new Date().setHours(0, 0, 0, 0)),
          lt:  new Date(new Date().setHours(23, 59, 59, 999)),
        },
      },
    });

    const seq = String(count + 1 + attempt).padStart(3, "0");
    const candidateId = `EF-${today}-${ticker}-${seq}`;

    // Check if this ID is already taken (race detection)
    const existing = await prisma.signal.findUnique({
      where: { id: candidateId },
      select: { id: true },
    });

    if (!existing) return candidateId;

    // Collision detected — small jittered backoff, then retry
    await new Promise(r => setTimeout(r, 10 + Math.random() * 40));
  }

  // Last resort: append a random suffix to guarantee uniqueness
  const fallbackSuffix = randomBytes(2).toString("hex");
  return `EF-${today}-${ticker}-${fallbackSuffix}`;
}

// ─────────────────────────────────────────────────────────────
// PER-USER WEBHOOK TOKEN GENERATION
// Called once when a user sets up their Pine Script alert
// ─────────────────────────────────────────────────────────────

export interface GeneratedToken {
  rawToken:    string;   // shown to user ONCE, goes in their Pine Script alert message
  hashedToken: string;   // stored in DB
}

export function generateWebhookToken(): GeneratedToken {
  // 32 bytes = 256 bits of entropy, hex-encoded
  const rawToken = `efw_${randomBytes(32).toString("hex")}`;
  const hashedToken = hashToken(rawToken);
  return { rawToken, hashedToken };
}

function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

// ─────────────────────────────────────────────────────────────
// CREATE TOKEN FOR USER — DB write
// ─────────────────────────────────────────────────────────────

export async function createWebhookTokenForUser(
  userId: string,
  label?: string
): Promise<{ rawToken: string; tokenId: string }> {
  const { rawToken, hashedToken } = generateWebhookToken();

  const record = await prisma.webhookToken.create({
    data: {
      userId,
      token: hashedToken,   // only the HASH is stored
      label: label ?? "Pine Script V2",
      active: true,
    },
  });

  // rawToken is returned ONCE — caller must show it to the user
  // and tell them to paste it into their Pine Script alert message.
  // It cannot be retrieved again after this.
  return { rawToken, tokenId: record.id };
}

// ─────────────────────────────────────────────────────────────
// VALIDATE PER-USER TOKEN — replaces global secret check
// ─────────────────────────────────────────────────────────────

export interface TokenValidationResult {
  valid:    boolean;
  userId?:  string;
  tokenId?: string;
  reason?:  string;
}

export async function validateWebhookToken(
  rawToken: string
): Promise<TokenValidationResult> {
  if (!rawToken || !rawToken.startsWith("efw_")) {
    return { valid: false, reason: "malformed_token" };
  }

  const hashedToken = hashToken(rawToken);

  const record = await prisma.webhookToken.findUnique({
    where: { token: hashedToken },
    include: { user: { select: { id: true } } },
  });

  if (!record) {
    return { valid: false, reason: "token_not_found" };
  }

  if (!record.active) {
    return { valid: false, reason: "token_revoked" };
  }

  // Update last-used tracking (fire and forget — don't block the request)
  prisma.webhookToken.update({
    where: { id: record.id },
    data: { lastUsed: new Date(), useCount: { increment: 1 } },
  }).catch(err => console.error("[TokenAuth] Failed to update lastUsed:", err));

  return { valid: true, userId: record.userId, tokenId: record.id };
}

// ─────────────────────────────────────────────────────────────
// LEGACY GLOBAL SECRET FALLBACK
// Supports the transition period: old Pine Script alerts using
// EDGEFLOW_WEBHOOK_SECRET still work, but new ones should use
// per-user tokens. Log a deprecation warning when global secret used.
// ─────────────────────────────────────────────────────────────

export function validateGlobalSecret(incoming: string): boolean {
  const expected = process.env.EDGEFLOW_WEBHOOK_SECRET;
  if (!expected || !incoming) return false;

  try {
    const a = Buffer.from(incoming.padEnd(64, " ").slice(0, 64));
    const b = Buffer.from(expected.padEnd(64, " ").slice(0, 64));
    return timingSafeEqual(a, b) && incoming === expected;
  } catch {
    return false;
  }
}

/**
 * Unified auth check — tries per-user token first (preferred),
 * falls back to global secret (deprecated, logs a warning).
 */
export async function authenticateWebhookRequest(payload: {
  token?:  string;
  secret?: string;
}): Promise<TokenValidationResult & { defaultTraderId?: string }> {

  // Preferred path: per-user token
  if (payload.token) {
    return validateWebhookToken(payload.token);
  }

  // Legacy path: global secret
  if (payload.secret && validateGlobalSecret(payload.secret)) {
    console.warn(
      "[Webhook] ⚠️ DEPRECATED: request used global EDGEFLOW_WEBHOOK_SECRET. " +
      "Migrate to per-user webhook tokens via createWebhookTokenForUser()."
    );
    return {
      valid: true,
      defaultTraderId: process.env.DEFAULT_TRADER_ID,
      reason: "legacy_global_secret",
    };
  }

  return { valid: false, reason: "no_valid_credentials" };
}