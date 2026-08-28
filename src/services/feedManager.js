/**
 * PROBEX FEED MANAGER — Tickets 2 & 6
 * ─────────────────────────────────────────────────────────────────
 * Handles:
 *   - Graceful feed initialization (no scary red on load)
 *   - Retry + reconnect logic with exponential backoff
 *   - Demo mode with live-like simulated market movement
 *   - Feed state machine: initializing → live | delayed | degraded
 * ─────────────────────────────────────────────────────────────────
 */

import { getRetryDelay, RETRY_CONFIG, buildQuote } from "../lib/priceEngine";

// ─── Feed state machine ───────────────────────────────────────────
// States: "initializing" | "live" | "delayed" | "degraded" | "offline"
// Never surface raw "error" — always map to one of these states.

export const FEED_STATES = {
  INITIALIZING: "initializing",
  LIVE:         "live",
  DELAYED:      "delayed",
  DEGRADED:     "degraded",
  OFFLINE:      "offline",
};

export const FEED_STATE_CONFIG = {
  initializing: { label: "Connecting to live feeds…", color: "#4a90d9", dot: "pulse"  },
  live:         { label: "Live",                       color: "#00d4aa", dot: "solid"  },
  delayed:      { label: "Delayed",                    color: "#f5a623", dot: "solid"  },
  degraded:     { label: "Feed issues",                color: "#f5a623", dot: "pulse"  },
  offline:      { label: "Offline",                    color: "#ff4d4d", dot: "solid"  },
};

// ─── Fetch with retry ─────────────────────────────────────────────
export async function fetchWithRetry(url, options = {}, onRetry = () => {}) {
  let lastError;
  for (let attempt = 0; attempt < RETRY_CONFIG.maxRetries; attempt++) {
    try {
      const res = await fetch(url, { ...options, signal: AbortSignal.timeout(10_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      lastError = err;
      if (attempt < RETRY_CONFIG.maxRetries - 1) {
        const delay = getRetryDelay(attempt);
        onRetry(attempt + 1, delay);
        await new Promise(r => setTimeout(r, delay));
      }
    }
  }
  throw lastError;
}

// ─── Feed health classifier ───────────────────────────────────────
export function classifyFeedHealth(fetchedAt, errorCount = 0) {
  if (errorCount >= RETRY_CONFIG.maxRetries) return FEED_STATES.DEGRADED;
  if (!fetchedAt) return FEED_STATES.INITIALIZING;

  const ageMs = Date.now() - fetchedAt;
  if (ageMs < 30_000)  return FEED_STATES.LIVE;
  if (ageMs < 120_000) return FEED_STATES.DELAYED;
  return FEED_STATES.DEGRADED;
}

// ─── Demo / Paper mode simulator ─────────────────────────────────
// Generates realistic market movement so demo always looks alive.

const DEMO_SEED_MARKETS = [
  {
    id: "demo_fed_rate",
    source: "polymarket",
    title: "Fed holds rates at December 2024 meeting?",
    category: "economics",
    yesPrice: 0.72, noPrice: 0.28,
    bestBid: 0.71, bestAsk: 0.73,
    volume: 1_850_000, openInterest: 420_000, liquidity: 95_000,
    priceChange1h: 0.02, priceChange24h: 0.05,
    closesAt: new Date("2024-12-18"),
    fairValue: 0.78,
  },
  {
    id: "demo_btc_100k",
    source: "polymarket",
    title: "Bitcoin above $100k before end of 2024?",
    category: "crypto",
    yesPrice: 0.41, noPrice: 0.59,
    bestBid: 0.40, bestAsk: 0.42,
    volume: 3_200_000, openInterest: 780_000, liquidity: 210_000,
    priceChange1h: -0.03, priceChange24h: -0.08,
    closesAt: new Date("2024-12-31"),
    fairValue: 0.38,
  },
  {
    id: "demo_recession_q1",
    source: "kalshi",
    title: "US Recession declared in Q1 2025?",
    category: "economics",
    yesPrice: 0.18, noPrice: 0.82,
    bestBid: 0.17, bestAsk: 0.19,
    volume: 920_000, openInterest: 310_000, liquidity: 55_000,
    priceChange1h: 0.01, priceChange24h: 0.02,
    closesAt: new Date("2025-04-01"),
    fairValue: 0.15,
  },
  {
    id: "demo_trump_tariffs",
    source: "polymarket",
    title: "New US tariffs on EU goods in Q1 2025?",
    category: "politics",
    yesPrice: 0.63, noPrice: 0.37,
    bestBid: 0.62, bestAsk: 0.64,
    volume: 2_100_000, openInterest: 540_000, liquidity: 130_000,
    priceChange1h: 0.04, priceChange24h: 0.09,
    closesAt: new Date("2025-03-31"),
    fairValue: 0.67,
  },
  {
    id: "demo_sp500_5500",
    source: "kalshi",
    title: "S&P 500 closes above 5,500 in December?",
    category: "economics",
    yesPrice: 0.54, noPrice: 0.46,
    bestBid: 0.53, bestAsk: 0.55,
    volume: 750_000, openInterest: 190_000, liquidity: 42_000,
    priceChange1h: -0.01, priceChange24h: 0.03,
    closesAt: new Date("2024-12-31"),
    fairValue: 0.56,
  },
  {
    id: "demo_eth_staking",
    source: "polymarket",
    title: "Ethereum staking yield above 4% APY in Q1 2025?",
    category: "crypto",
    yesPrice: 0.31, noPrice: 0.69,
    bestBid: 0.30, bestAsk: 0.32,
    volume: 410_000, openInterest: 98_000, liquidity: 28_000,
    priceChange1h: 0.00, priceChange24h: -0.02,
    closesAt: new Date("2025-03-31"),
    fairValue: 0.29,
  },
];

// Simulate realistic Brownian motion on prices
function simulatePriceMove(currentYes, volatility = 0.008) {
  const move = (Math.random() - 0.5) * 2 * volatility;
  const newYes = Math.min(0.97, Math.max(0.03, currentYes + move));
  return Math.round(newYes * 1000) / 1000;
}

// Simulate volume growth
function simulateVolumeGrowth(currentVolume) {
  const growth = currentVolume * (0.0001 + Math.random() * 0.0005);
  return Math.round(currentVolume + growth);
}

class DemoSimulator {
  constructor() {
    this.markets = DEMO_SEED_MARKETS.map(m => ({ ...m }));
    this.quotes = {};
    this.timer = null;
    this.listeners = new Set();
    this._buildQuotes();
  }

  _buildQuotes() {
    this.markets.forEach(m => {
      this.quotes[m.id] = buildQuote(m, Date.now());
    });
  }

  _tick() {
    const now = Date.now();
    this.markets = this.markets.map(m => {
      const newYes = simulatePriceMove(m.yesPrice);
      const updated = {
        ...m,
        yesPrice:  newYes,
        noPrice:   1 - newYes,
        bestBid:   Math.max(0.01, newYes - 0.01),
        bestAsk:   Math.min(0.99, newYes + 0.01),
        volume:    simulateVolumeGrowth(m.volume),
        priceChange1h: newYes - m.yesPrice,
      };
      this.quotes[m.id] = buildQuote(updated, now);
      return updated;
    });
    this.listeners.forEach(fn => fn(this.markets, this.quotes));
  }

  start(intervalMs = 3000) {
    this._tick();
    this.timer = setInterval(() => this._tick(), intervalMs);
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getMarkets() { return this.markets; }
  getQuotes()  { return this.quotes;  }
}

export const demoSimulator = new DemoSimulator();
