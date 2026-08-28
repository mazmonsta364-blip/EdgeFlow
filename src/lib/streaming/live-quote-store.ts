// ============================================================
// EdgeFlow Phase 9.7 — Live Quote Store
// lib/streaming/live-quote-store.ts   (server-side singleton)
// hooks/useLiveQuotes.ts              (client-side hook)
// ============================================================
// PART 1: LiveQuoteStore
//   Server-side in-memory store for the latest quote/greeks
//   per symbol. The DXLink client calls update() on every
//   incoming event; everything else calls get() to read.
//
//   Why in-memory and not Redis?
//   Quote data changes multiple times per second during market
//   hours. Redis adds ~2ms latency per read and complicates
//   the Vercel deployment. For a single-tenant trading platform
//   (one trader, one Node process), in-memory is the right
//   call. If EdgeFlow becomes multi-tenant, swap the store
//   for Redis and update the SSE route — nothing else changes.
//
// PART 2: useLiveQuotes (React hook)
//   Connects the browser to EdgeFlow's SSE streaming route
//   (/api/stream/quotes) and populates a local symbol→quote
//   map. Components read from this map; they don't know or
//   care whether the price came from DXLink or the polling
//   fallback in usePaperPositions.
//
// PART 3: /api/stream/quotes SSE route
//   Server-Sent Events route that pushes LiveQuoteStore
//   updates to connected browser clients as they arrive.
// ============================================================

// ─────────────────────────────────────────────────────────────
// PART 1 — SERVER-SIDE LIVE QUOTE STORE
// ─────────────────────────────────────────────────────────────

import type { DXLinkEvent, DXLinkQuote, DXLinkGreeks } from "./dxlink-client";

export interface LiveQuote {
  symbol:            string;
  bidPrice:          number;
  askPrice:          number;
  midPrice:          number;   // (bid + ask) / 2
  bidSize:           number;
  askSize:           number;
  delta?:            number;
  gamma?:            number;
  theta?:            number;
  vega?:             number;
  impliedVolatility?: number;
  theoreticalPrice?: number;
  lastUpdatedAt:     Date;
}

// SSE subscriber registry — functions called when a symbol's
// quote updates, allowing the SSE route to push to browsers.
type QuoteListener = (symbol: string, quote: LiveQuote) => void;

class LiveQuoteStoreImpl {
  private store:     Map<string, LiveQuote>    = new Map();
  private listeners: Set<QuoteListener>         = new Set();

  // Called by DXLink client on every incoming event
  update(symbol: string, event: DXLinkEvent): void {
    const existing = this.store.get(symbol) ?? {
      symbol, bidPrice: 0, askPrice: 0, midPrice: 0,
      bidSize: 0, askSize: 0, lastUpdatedAt: new Date(),
    };

    let updated: LiveQuote;

    if (event.eventType === "Quote") {
      const q = event as DXLinkQuote;
      updated = {
        ...existing,
        symbol,
        bidPrice:      q.bidPrice,
        askPrice:      q.askPrice,
        midPrice:      +((q.bidPrice + q.askPrice) / 2).toFixed(4),
        bidSize:       q.bidSize,
        askSize:       q.askSize,
        lastUpdatedAt: new Date(q.eventTime || Date.now()),
      };
    } else if (event.eventType === "Greeks") {
      const g = event as DXLinkGreeks;
      updated = {
        ...existing,
        symbol,
        delta:             g.delta,
        gamma:             g.gamma,
        theta:             g.theta,
        vega:              g.vega,
        impliedVolatility: g.impliedVolatility,
        theoreticalPrice:  g.price,
        lastUpdatedAt:     new Date(g.eventTime || Date.now()),
      };
    } else {
      return; // Trade events don't update the quote store
    }

    this.store.set(symbol, updated);
    // Notify all SSE listeners
    this.listeners.forEach(fn => fn(symbol, updated));
  }

  // Called by the position stream handler for direct price updates
  updatePrice(symbol: string, price: number): void {
    const existing = this.store.get(symbol);
    if (existing) {
      const updated = { ...existing, midPrice: price, lastUpdatedAt: new Date() };
      this.store.set(symbol, updated);
      this.listeners.forEach(fn => fn(symbol, updated));
    } else {
      // Create a stub entry for position-only symbols
      const stub: LiveQuote = {
        symbol, bidPrice: price * 0.999, askPrice: price * 1.001,
        midPrice: price, bidSize: 0, askSize: 0, lastUpdatedAt: new Date(),
      };
      this.store.set(symbol, stub);
      this.listeners.forEach(fn => fn(symbol, stub));
    }
  }

  get(symbol: string): LiveQuote | null {
    return this.store.get(symbol) ?? null;
  }

  getAll(): Record<string, LiveQuote> {
    return Object.fromEntries(this.store);
  }

  getSymbols(): string[] {
    return [...this.store.keys()];
  }

  // SSE subscription management
  addListener(fn: QuoteListener):    void { this.listeners.add(fn); }
  removeListener(fn: QuoteListener): void { this.listeners.delete(fn); }
  get listenerCount(): number { return this.listeners.size; }
}

// Module-level singleton
export const liveQuoteStore = new LiveQuoteStoreImpl();

// ─────────────────────────────────────────────────────────────
// PART 2 — CLIENT-SIDE REACT HOOK
// hooks/useLiveQuotes.ts
// ─────────────────────────────────────────────────────────────

/*
import { useState, useEffect, useRef } from "react";

export interface LiveQuote {
  symbol:             string;
  bidPrice:           number;
  askPrice:           number;
  midPrice:           number;
  delta?:             number;
  gamma?:             number;
  theta?:             number;
  vega?:              number;
  impliedVolatility?: number;
  lastUpdatedAt:      string;
}

export function useLiveQuotes(symbols: string[]): Record<string, LiveQuote> {
  const [quotes, setQuotes] = useState<Record<string, LiveQuote>>({});
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!symbols.length) return;

    const params = new URLSearchParams({ symbols: symbols.join(",") });
    const es = new EventSource(`/api/stream/quotes?${params}`);
    esRef.current = es;

    es.onmessage = (evt) => {
      try {
        const data = JSON.parse(evt.data) as { symbol: string; quote: LiveQuote };
        setQuotes(prev => ({ ...prev, [data.symbol]: data.quote }));
      } catch { }
    };

    es.onerror = () => {
      // EventSource reconnects automatically — no manual retry needed
      console.warn("[useLiveQuotes] SSE connection error, browser will retry");
    };

    return () => {
      es.close();
      esRef.current = null;
    };
  }, [symbols.join(",")]);

  return quotes;
}
*/

// ─────────────────────────────────────────────────────────────
// PART 3 — SSE ROUTE
// app/api/stream/quotes/route.ts
// ─────────────────────────────────────────────────────────────

/*
import { NextRequest }  from "next/server";
import { liveQuoteStore } from "@/lib/streaming/live-quote-store";

// Edge runtime for lowest latency SSE
export const runtime = "edge";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const symbolsParam     = searchParams.get("symbols") ?? "";
  const requestedSymbols = symbolsParam.split(",").map(s => s.trim()).filter(Boolean);

  // Tell the stream service to subscribe these symbols if not already
  // (import and call subscribeQuotes from broker-stream-service)

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      // Send current snapshot immediately on connect
      requestedSymbols.forEach(symbol => {
        const quote = liveQuoteStore.get(symbol);
        if (quote) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ symbol, quote })}\n\n`)
          );
        }
      });

      // Register for live updates
      const listener = (symbol: string, quote: LiveQuote) => {
        if (!requestedSymbols.includes(symbol)) return;
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ symbol, quote })}\n\n`)
          );
        } catch {
          liveQuoteStore.removeListener(listener);
        }
      };
      liveQuoteStore.addListener(listener);

      // Heartbeat every 15s to keep the connection alive through proxies
      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": heartbeat\n\n"));
        } catch {
          clearInterval(heartbeat);
          liveQuoteStore.removeListener(listener);
        }
      }, 15_000);

      // Clean up when client disconnects
      req.signal.addEventListener("abort", () => {
        clearInterval(heartbeat);
        liveQuoteStore.removeListener(listener);
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type":  "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection":    "keep-alive",
      "X-Accel-Buffering": "no",  // disable Nginx buffering
    },
  });
}
*/