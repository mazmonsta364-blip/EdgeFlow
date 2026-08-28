"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export interface LiveQuote {
  symbol: string;
  bidPrice: number;
  askPrice: number;
  midPrice: number;
  bidSize: number;
  askSize: number;
  delta?: number;
  gamma?: number;
  theta?: number;
  vega?: number;
  impliedVolatility?: number;
  theoreticalPrice?: number;
  lastUpdatedAt: string;
}

export type QuoteStreamStatus = "connecting" | "live" | "stale" | "error" | "offline";

export interface UseLiveQuotesResult {
  quotes: Record<string, LiveQuote>;
  streamStatus: QuoteStreamStatus;
  fallbackActive: boolean;
  lastEventAt: Date | null;
  eventsReceived: number;
}

const STALE_THRESHOLD_MS = 60_000;
const STALE_CHECK_INTERVAL_MS = 15_000;

export function useLiveQuotes(symbols: string[]): UseLiveQuotesResult {
  const [quotes, setQuotes] = useState<Record<string, LiveQuote>>({});
  const [streamStatus, setStreamStatus] = useState<QuoteStreamStatus>("offline");
  const [lastEventAt, setLastEventAt] = useState<Date | null>(null);
  const [eventsReceived, setEventsReceived] = useState(0);

  const eventSourceRef = useRef<EventSource | null>(null);
  const lastEventRef = useRef<Date | null>(null);
  const staleTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const symbolsKey = useMemo(
    () => [...new Set(symbols.map(symbol => symbol.trim()).filter(Boolean))].sort().join(","),
    [symbols]
  );

  const checkStale = useCallback(() => {
    const last = lastEventRef.current;
    if (!last) return;

    const ageMs = Date.now() - last.getTime();
    if (ageMs > STALE_THRESHOLD_MS) {
      setStreamStatus(previous => previous === "error" ? "error" : "stale");
    }
  }, []);

  useEffect(() => {
    if (!symbolsKey) {
      setQuotes({});
      setStreamStatus("offline");
      setLastEventAt(null);
      setEventsReceived(0);
      lastEventRef.current = null;
      return;
    }

    setStreamStatus("connecting");
    setEventsReceived(0);
    setLastEventAt(null);
    lastEventRef.current = null;

    const params = new URLSearchParams({ symbols: symbolsKey });
    const eventSource = new EventSource(`/api/stream/quotes?${params}`);
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      setStreamStatus("connecting");
    };

    eventSource.onmessage = event => {
      try {
        const data = JSON.parse(event.data) as { symbol: string; quote: LiveQuote };
        const now = new Date();
        lastEventRef.current = now;
        setLastEventAt(now);
        setEventsReceived(count => count + 1);
        setStreamStatus("live");
        setQuotes(previous => ({ ...previous, [data.symbol]: data.quote }));
      } catch {
        // Ignore malformed frames and let EventSource continue.
      }
    };

    eventSource.onerror = () => {
      setStreamStatus(previous => previous === "live" ? "connecting" : "error");
    };

    staleTimerRef.current = setInterval(checkStale, STALE_CHECK_INTERVAL_MS);

    return () => {
      eventSource.close();
      eventSourceRef.current = null;
      if (staleTimerRef.current) {
        clearInterval(staleTimerRef.current);
        staleTimerRef.current = null;
      }
    };
  }, [checkStale, symbolsKey]);

  const fallbackActive = streamStatus === "stale" || streamStatus === "error";

  return { quotes, streamStatus, fallbackActive, lastEventAt, eventsReceived };
}

export function quoteStreamStatusDisplay(status: QuoteStreamStatus): {
  label: string;
  color: string;
  dot: string;
} {
  switch (status) {
    case "live":
      return { label: "Live", color: "#22c55e", dot: "*" };
    case "connecting":
      return { label: "Connecting", color: "#06b6d4", dot: "o" };
    case "stale":
      return { label: "Stale", color: "#f59e0b", dot: "!" };
    case "error":
      return { label: "Error", color: "#ef4444", dot: "x" };
    case "offline":
      return { label: "Offline", color: "#64748b", dot: "-" };
  }
}
