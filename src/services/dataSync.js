/**
 * PROBEX DATA SYNC — Sprint 1 Updated
 * ─────────────────────────────────────────────────────────────────
 * Integrates: priceEngine normalization, feedManager retry logic,
 * demo simulator, and all trust-layer improvements.
 *
 * Drop this in place of your original dataSync.js.
 * ─────────────────────────────────────────────────────────────────
 */

import { useProbexStore } from "../store/useProbexStore";
import { adaptPolymarketMarkets, adaptKalshiMarkets, generateAlerts } from "../lib/adapters";
import { computeEdgeMarks } from "../lib/edgemark";
import { buildQuote, RETRY_CONFIG, getRetryDelay } from "../lib/priceEngine";
import { fetchWithRetry, classifyFeedHealth, demoSimulator, FEED_STATES } from "./feedManager";

const CONFIG = {
  POLYMARKET_API:    import.meta.env?.VITE_POLYMARKET_API    ?? "https://clob.polymarket.com",
  KALSHI_API:        import.meta.env?.VITE_KALSHI_API        ?? "https://trading-api.kalshi.co/trade-api/v2",
  KALSHI_TOKEN:      import.meta.env?.VITE_KALSHI_TOKEN      ?? "",
  MARKET_INTERVAL:   parseInt(import.meta.env?.VITE_MARKET_POLL_MS   ?? "30000"),
  POSITION_INTERVAL: parseInt(import.meta.env?.VITE_POSITION_POLL_MS ?? "15000"),
};

let marketTimer     = null;
let positionTimer   = null;
let freshnessTimer  = null;
let prevMarkets     = [];
let polyErrorCount  = 0;
let kalshiErrorCount = 0;

// ─── Quote cache (marketId → ProbexQuote) ─────────────────────────
// Shared across the app via store; components import from hooks.
const quoteCache = {};

// ─── Fetch helpers ────────────────────────────────────────────────
async function fetchPolymarketMarkets() {
  try {
    const data = await fetchWithRetry(
      `${CONFIG.POLYMARKET_API}/markets?active=true&closed=false&limit=100`,
      { headers: { Accept: "application/json" } },
      (attempt, delay) => console.log(`[Poly] retry ${attempt} in ${delay}ms`)
    );
    polyErrorCount = 0;
    const markets = adaptPolymarketMarkets(data.data ?? data);
    const fetchedAt = Date.now();
    markets.forEach(m => { quoteCache[m.id] = buildQuote(m, fetchedAt); });
    useProbexStore.getState().setFeedStatus("polymarket", classifyFeedHealth(fetchedAt, 0));
    return markets;
  } catch {
    polyErrorCount++;
    useProbexStore.getState().setFeedStatus("polymarket", classifyFeedHealth(null, polyErrorCount));
    return [];
  }
}

async function fetchKalshiMarkets() {
  try {
    const headers = { Accept: "application/json" };
    if (CONFIG.KALSHI_TOKEN) headers["Authorization"] = `Bearer ${CONFIG.KALSHI_TOKEN}`;
    const data = await fetchWithRetry(
      `${CONFIG.KALSHI_API}/markets?status=open&limit=100`,
      { headers },
      (attempt, delay) => console.log(`[Kalshi] retry ${attempt} in ${delay}ms`)
    );
    kalshiErrorCount = 0;
    const markets = adaptKalshiMarkets(data.markets ?? []);
    const fetchedAt = Date.now();
    markets.forEach(m => { quoteCache[m.id] = buildQuote(m, fetchedAt); });
    useProbexStore.getState().setFeedStatus("kalshi", classifyFeedHealth(fetchedAt, 0));
    return markets;
  } catch {
    kalshiErrorCount++;
    useProbexStore.getState().setFeedStatus("kalshi", classifyFeedHealth(null, kalshiErrorCount));
    return [];
  }
}

// ─── Market sync ──────────────────────────────────────────────────
async function syncMarkets() {
  const store = useProbexStore.getState();

  // Set initializing on first run only (don't flash "connecting" on re-polls)
  if (!prevMarkets.length) {
    store.setFeedStatus("polymarket", FEED_STATES.INITIALIZING);
    store.setFeedStatus("kalshi",     FEED_STATES.INITIALIZING);
  }

  const [polyMarkets, kalshiMarkets] = await Promise.all([
    fetchPolymarketMarkets(),
    fetchKalshiMarkets(),
  ]);

  const allMarkets = [...polyMarkets, ...kalshiMarkets];
  if (!allMarkets.length) return; // don't clear existing data on empty response

  const edgemarks = computeEdgeMarks(allMarkets);
  const positions = store.portfolio.openPositions;
  const alerts    = generateAlerts({ markets: allMarkets, edgemarks, positions, prevMarkets });

  store.setMarkets(allMarkets);
  Object.entries(edgemarks).forEach(([id, result]) => store.setEdgeMark(id, result));

  // Push normalized quotes into store
  store.setQuotes?.(quoteCache); // add setQuotes to your store if needed

  alerts.forEach(a => store.addAlert(a));
  store.setDataFreshness(0);
  store.setLastSync();
  prevMarkets = allMarkets;
}

// ─── Freshness ticker ─────────────────────────────────────────────
function startFreshnessTicker() {
  freshnessTimer = setInterval(() => {
    const store = useProbexStore.getState();
    store.setDataFreshness((store.feeds.dataFreshnessSeconds ?? 0) + 1);
  }, 1000);
}

// ─── Public API ───────────────────────────────────────────────────
export async function startSync() {
  console.log("[Probex] Starting live data sync…");
  await syncMarkets();
  marketTimer   = setInterval(syncMarkets, CONFIG.MARKET_INTERVAL);
  startFreshnessTicker();
}

export function stopSync() {
  clearInterval(marketTimer);
  clearInterval(positionTimer);
  clearInterval(freshnessTimer);
  marketTimer = positionTimer = freshnessTimer = null;
  demoSimulator.stop();
}

// ─── Paper / Demo sync ────────────────────────────────────────────
export function startPaperSync() {
  const store = useProbexStore.getState();

  // Wire demo simulator → store
  const unsub = demoSimulator.subscribe((markets, quotes) => {
    const edgemarks = computeEdgeMarks(markets);
    store.setMarkets(markets);
    Object.entries(edgemarks).forEach(([id, r]) => store.setEdgeMark(id, r));
    store.setFeedStatus("polymarket", FEED_STATES.LIVE);
    store.setFeedStatus("kalshi",     FEED_STATES.LIVE);
    store.setDataFreshness(0);
    store.setLastSync();
  });

  demoSimulator.start(3000);

  // Seed portfolio
  store.setPortfolio({
    openPositions: [
      { id: "pos_1", marketId: "demo_fed_rate", marketTitle: "Fed holds rates in December 2024?", source: "polymarket", side: "YES", avgPrice: 0.65, currentPrice: 0.72, size: 400, sizeUSD: 260, unrealizedPnl: 28, openedAt: new Date(Date.now() - 86400000 * 3) },
      { id: "pos_2", marketId: "demo_btc_100k", marketTitle: "Bitcoin above $100k before end of 2024?", source: "polymarket", side: "NO", avgPrice: 0.55, currentPrice: 0.59, size: 200, sizeUSD: 110, unrealizedPnl: 8, openedAt: new Date(Date.now() - 86400000) },
      { id: "pos_3", marketId: "demo_recession_q1", marketTitle: "US Recession declared in Q1 2025?", source: "kalshi", side: "NO", avgPrice: 0.20, currentPrice: 0.18, size: 350, sizeUSD: 70, unrealizedPnl: 7, openedAt: new Date(Date.now() - 86400000 * 5) },
    ],
    pnlToday: 1240,
    winRate30d: 0.68,
    cashBalance: 5000,
  });

  store.addAlert({ id: "arb_001", type: "arbitrage", priority: "urgent", read: false, market: "Fed Rate Decision", summary: "29.5% arbitrage spread on Fed rate market", detail: "Poly: 72¢ vs Kalshi: 51¢. Act fast.", createdAt: Date.now() });

  startFreshnessTicker();
  console.log("[Probex] Paper sync active — prices updating every 3s");

  return unsub;
}

export { quoteCache };
