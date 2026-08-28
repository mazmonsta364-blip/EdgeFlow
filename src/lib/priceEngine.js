/**
 * PROBEX PRICE ENGINE — Ticket 1
 * ─────────────────────────────────────────────────────────────────
 * Single source of truth for ALL binary price/probability math.
 * Import from here everywhere — Scanner, Trade Panel, Chart,
 * Combo Builder, Copilot. Never calculate prices inline.
 *
 * Rules enforced:
 *   YES% + NO% = 100% (always normalized)
 *   YES price = YES probability / 100
 *   NO  price = NO  probability / 100
 *   Stale detection at configurable thresholds
 * ─────────────────────────────────────────────────────────────────
 */

// ─── Stale thresholds (ms) ────────────────────────────────────────
export const STALE_THRESHOLDS = {
  LIVE:     0,
  WARNING:  30_000,
  STALE:    60_000,
  CRITICAL: 300_000,
};

// ─── Core normalization ───────────────────────────────────────────
export function normalizeBinaryPrices(rawYes, rawNo) {
  let yes = rawYes != null ? Number(rawYes) : null;
  let no  = rawNo  != null ? Number(rawNo)  : null;

  if (yes != null && yes > 1) yes = yes / 100;
  if (no  != null && no  > 1) no  = no  / 100;

  if (yes != null) yes = Math.min(1, Math.max(0, yes));
  if (no  != null) no  = Math.min(1, Math.max(0, no));

  if (yes != null && no == null)  no  = 1 - yes;
  if (no  != null && yes == null) yes = 1 - no;
  if (yes == null && no == null)  return { yes: 0.5, no: 0.5 };

  const total = yes + no;
  if (total === 0) return { yes: 0.5, no: 0.5 };

  return { yes: yes / total, no: no / total };
}

export function priceToDisplay(p) {
  return {
    probability: p,
    percent:     Math.round(p * 1000) / 10,
    cents:       Math.round(p * 100),
    percentStr:  `${(p * 100).toFixed(1)}%`,
    centsStr:    `${Math.round(p * 100)}¢`,
  };
}

function normalizeBidAsk(rawBid, rawAsk, mid) {
  let bid = rawBid != null ? Number(rawBid) : null;
  let ask = rawAsk != null ? Number(rawAsk) : null;
  if (bid != null && bid > 1) bid = bid / 100;
  if (ask != null && ask > 1) ask = ask / 100;
  const m = mid ?? 0.5;
  if (bid == null) bid = Math.max(0, m - 0.01);
  if (ask == null) ask = Math.min(1, m + 0.01);
  if (bid >= ask) { bid = m - 0.005; ask = m + 0.005; }
  const spread = ask - bid;
  return { bid, ask, spread, spreadPct: m > 0 ? spread / m : 0 };
}

export function buildQuote(raw, fetchedAt = Date.now()) {
  const { yes, no } = normalizeBinaryPrices(raw.yesPrice, raw.noPrice);
  const bidAsk = normalizeBidAsk(raw.bestBid, raw.bestAsk, yes);
  return {
    marketId: raw.id, source: raw.source, title: raw.title,
    yes, no,
    yesDisplay: priceToDisplay(yes),
    noDisplay:  priceToDisplay(no),
    bestBid: bidAsk.bid, bestAsk: bidAsk.ask,
    spread: bidAsk.spread, spreadPct: bidAsk.spreadPct,
    volume: raw.volume ?? 0,
    openInterest: raw.openInterest ?? 0,
    liquidity: raw.liquidity ?? 0,
    priceChange1h: raw.priceChange1h ?? 0,
    priceChange24h: raw.priceChange24h ?? 0,
    fetchedAt,
  };
}

export function getFreshness(quote) {
  const ageMs = Date.now() - quote.fetchedAt;
  let status = "live";
  if (ageMs >= STALE_THRESHOLDS.CRITICAL)     status = "critical";
  else if (ageMs >= STALE_THRESHOLDS.STALE)   status = "stale";
  else if (ageMs >= STALE_THRESHOLDS.WARNING) status = "delayed";
  const s = Math.floor(ageMs / 1000);
  const label =
    s < 5    ? "Live"
    : s < 60   ? `${s}s ago`
    : s < 3600 ? `${Math.floor(s / 60)}m ago`
    : `${Math.floor(s / 3600)}h ago`;
  return { status, ageMs, ageSeconds: s, label };
}

export function detectPriceMismatch(quoteA, quoteB, threshold = 0.03) {
  const diff = Math.abs(quoteA.yes - quoteB.yes);
  if (diff < threshold) return null;
  return {
    hasMismatch: true, diff,
    diffPct: (diff * 100).toFixed(1),
    sourceA: quoteA.source, sourceB: quoteB.source,
    yesA: quoteA.yesDisplay.percentStr,
    yesB: quoteB.yesDisplay.percentStr,
    isArbitrage: diff >= 0.05,
  };
}

export function calcComboProbability(legs) {
  if (!legs.length) return null;
  const combined = legs.reduce((acc, leg) => {
    return acc * (leg.side === "YES" ? leg.yes : 1 - leg.yes);
  }, 1);
  const adjusted = combined * 0.97;
  return {
    combined:    Math.round(combined * 10000) / 100,
    adjusted:    Math.round(adjusted * 10000) / 100,
    impliedOdds: combined > 0 ? Math.round((1 / combined) * 100) / 100 : 0,
    payout:      combined > 0 ? Math.round(((1 / combined) - 1) * 100) / 100 : 0,
  };
}

export const RETRY_CONFIG = {
  maxRetries: 3, baseDelayMs: 2000, maxDelayMs: 30_000, backoffFactor: 2,
};

export function getRetryDelay(attempt) {
  return Math.min(
    RETRY_CONFIG.baseDelayMs * Math.pow(RETRY_CONFIG.backoffFactor, attempt),
    RETRY_CONFIG.maxDelayMs
  );
}
