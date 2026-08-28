"use client";

import { useCallback, useEffect, useRef, useState, type MutableRefObject } from "react";

const POLL_INTERVAL_MS = 15_000;
const PRICE_TICK_MS = 3_000;
const TP1_AUTO_CLOSE = true;
const TP2_AUTO_CLOSE = true;
const SL_AUTO_CLOSE = true;

export interface PaperPosition {
  executionId: string;
  signalId: string;
  executionMode: string;
  broker: string;
  ticker: string;
  signalType: "CALL" | "PUT";
  strike: number;
  expiration: string;
  contracts: number;
  entryPrice: number;
  entryTime: string;
  slippage: number | null;
  signalEntry: number;
  stopLoss: number;
  tp1: number;
  tp2: number;
  tp3: number;
  tp1Distance: number;
  tp2Distance: number;
  slDistance: number;
  signalScore: number;
  signalGrade: string;
  signalQuality: string;
  regime: string;
  pattern: string;
  alignmentScore: number | null;
  alignmentGrade: string | null;
  coachHeadline: string | null;
  permission: string | null;
  cycleStage: string | null;
  bubbleProbability: number | null;
  isToday: boolean;
}

export interface LivePosition extends PaperPosition {
  liveUnderlyingPrice: number;
  liveOptionPrice: number;
  livePnL: number;
  livePnLPct: number;
  tp1Progress: number;
  tp2Progress: number;
  slProgress: number;
  nearestLevel: "TP1" | "TP2" | "STOP" | "NONE";
  tp1Hit: boolean;
  tp2Hit: boolean;
  slHit: boolean;
  autoClosePending: boolean;
}

export interface AutoCloseResult {
  reason: "TP1" | "TP2" | "TP3" | "STOP" | "MANUAL";
  exitPrice: number;
  pnl: number;
  pnlPct: number;
  closedAt: string;
}

export interface UsePaperPositionsOptions {
  pollInterval?: number;
  deltaOverride?: number;
  onAutoClose?: (result: AutoCloseResult & { ticker: string; signalId: string }) => void;
  liveQuotes?: Record<string, { midPrice: number }>;
}

const SEED_PRICES: Record<string, number> = {
  SPY: 542.5,
  NVDA: 131.2,
  QQQ: 472.8,
  AAPL: 185,
  AMD: 148,
};

function getSimulatedPrice(
  ticker: string,
  basePrice: number,
  sessionStartRef: MutableRefObject<Record<string, number>>
): number {
  if (!sessionStartRef.current[ticker]) {
    sessionStartRef.current[ticker] = SEED_PRICES[ticker] ?? basePrice;
  }

  const base = sessionStartRef.current[ticker];
  const drift = (Math.random() - 0.48) * 0.0015;
  const next = Number((base * (1 + drift)).toFixed(2));
  const maxSwing = base * 0.03;
  const bounded = Math.max(base - maxSwing, Math.min(base + maxSwing, next));
  sessionStartRef.current[ticker] = bounded;
  return bounded;
}

function estimateLivePosition(opts: {
  signalType: "CALL" | "PUT";
  entryPrice: number;
  signalEntry: number;
  livePrice: number;
  contracts: number;
  delta: number;
}) {
  const direction = opts.signalType === "CALL" ? 1 : -1;
  const underlyingMove = (opts.livePrice - opts.signalEntry) * direction;
  const estimatedPremiumMove = underlyingMove * opts.delta;
  const liveOptionPrice = Math.max(0.01, opts.entryPrice + estimatedPremiumMove);
  const pnl = (liveOptionPrice - opts.entryPrice) * opts.contracts * 100;
  const pnlPct = ((liveOptionPrice - opts.entryPrice) / opts.entryPrice) * 100;

  return {
    liveOptionPrice: Number(liveOptionPrice.toFixed(2)),
    pnl: Number(pnl.toFixed(2)),
    pnlPct: Number(pnlPct.toFixed(2)),
  };
}

function detectLevels(position: PaperPosition, livePrice: number) {
  const isCall = position.signalType === "CALL";
  const tp1Hit = isCall ? livePrice >= position.tp1 : livePrice <= position.tp1;
  const tp2Hit = isCall ? livePrice >= position.tp2 : livePrice <= position.tp2;
  const slHit = isCall ? livePrice <= position.stopLoss : livePrice >= position.stopLoss;

  const priceMoveFromEntry = isCall
    ? livePrice - position.signalEntry
    : position.signalEntry - livePrice;
  const tp1Range = Math.abs(position.tp1 - position.signalEntry);
  const tp2Range = Math.abs(position.tp2 - position.signalEntry);
  const slRange = Math.abs(position.stopLoss - position.signalEntry);
  const tp1Progress = tp1Range > 0 ? Math.max(0, Math.min(1, priceMoveFromEntry / tp1Range)) : 0;
  const tp2Progress = tp2Range > 0 ? Math.max(0, Math.min(1, priceMoveFromEntry / tp2Range)) : 0;
  const slProgress = slRange > 0 ? Math.max(0, Math.min(1, -priceMoveFromEntry / slRange)) : 0;

  let nearestLevel: LivePosition["nearestLevel"] = "NONE";
  if (tp2Hit) nearestLevel = "TP2";
  else if (tp1Hit) nearestLevel = "TP1";
  else if (slHit) nearestLevel = "STOP";
  else nearestLevel = Math.abs(livePrice - position.tp1) <= Math.abs(livePrice - position.stopLoss) ? "TP1" : "STOP";

  return { tp1Hit, tp2Hit, slHit, tp1Progress, tp2Progress, slProgress, nearestLevel };
}

async function closePosition(
  executionId: string,
  reason: "TP1" | "TP2" | "TP3" | "STOP" | "MANUAL",
  exitPrice: number,
  notes?: string
): Promise<AutoCloseResult> {
  const response = await fetch(`/api/paper/positions/${executionId}/close`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason, exitPrice, notes }),
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data?.message ?? data?.error ?? `Close failed: ${response.status}`);
  }

  return data as AutoCloseResult;
}

const CLOSED_KEY = "edgeflow_paper_closed";

function getClosedIds(): Set<string> {
  try {
    const raw = sessionStorage.getItem(CLOSED_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function markClosed(id: string): void {
  try {
    const ids = getClosedIds();
    ids.add(id);
    sessionStorage.setItem(CLOSED_KEY, JSON.stringify(Array.from(ids).slice(-100)));
  } catch {
    // Ignore storage failures; in-memory close tracking still prevents duplicate calls.
  }
}

export function usePaperPositions(options: UsePaperPositionsOptions = {}) {
  const {
    pollInterval = POLL_INTERVAL_MS,
    deltaOverride = 0.4,
    onAutoClose,
    liveQuotes,
  } = options;

  const [positions, setPositions] = useState<LivePosition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastFetch, setLastFetch] = useState<Date | null>(null);
  const [priceSource, setPriceSource] = useState<"live" | "simulated">("simulated");

  const closingRef = useRef<Set<string>>(new Set());
  const sessionPricesRef = useRef<Record<string, number>>({});
  const rawPositionsRef = useRef<PaperPosition[]>([]);

  const isAlreadyClosed = useCallback((id: string) => {
    return closingRef.current.has(id) || getClosedIds().has(id);
  }, []);

  const fetchPositions = useCallback(async () => {
    try {
      const response = await fetch("/api/paper/positions");
      if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);
      const data = await response.json();
      const closedIds = getClosedIds();
      rawPositionsRef.current = (data.positions as PaperPosition[]).filter(
        position => !closedIds.has(position.executionId)
      );
      setLastFetch(new Date());
      setError(null);
    } catch (fetchError: any) {
      setError(fetchError.message ?? "Failed to fetch positions");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleAutoClose = useCallback(async (
    position: LivePosition,
    reason: "TP1" | "TP2" | "STOP" | "MANUAL"
  ) => {
    const id = position.executionId;
    if (isAlreadyClosed(id)) return;
    closingRef.current.add(id);

    setPositions(previous => previous.map(item =>
      item.executionId === id ? { ...item, autoClosePending: true } : item
    ));

    try {
      const result = await closePosition(
        id,
        reason,
        position.liveOptionPrice,
        `Auto-closed by Paper Position Monitor: ${reason} hit at underlying $${position.liveUnderlyingPrice.toFixed(2)}`
      );

      markClosed(id);
      setPositions(previous => previous.filter(item => item.executionId !== id));
      rawPositionsRef.current = rawPositionsRef.current.filter(item => item.executionId !== id);
      onAutoClose?.({ ...result, ticker: position.ticker, signalId: position.signalId });
    } catch (closeError: any) {
      console.error(`[usePaperPositions] Auto-close failed for ${id}:`, closeError.message);
      setPositions(previous => previous.map(item =>
        item.executionId === id ? { ...item, autoClosePending: false } : item
      ));
      closingRef.current.delete(id);
    }
  }, [isAlreadyClosed, onAutoClose]);

  const tick = useCallback(() => {
    const raw = rawPositionsRef.current;
    if (!raw.length) return;

    let anyLive = false;
    const nextPositions = raw.map(position => {
      const liveQuote = liveQuotes?.[position.ticker];
      const liveUnderlyingPrice = liveQuote?.midPrice && liveQuote.midPrice > 0
        ? liveQuote.midPrice
        : getSimulatedPrice(position.ticker, position.signalEntry, sessionPricesRef);

      if (liveQuote?.midPrice && liveQuote.midPrice > 0) anyLive = true;

      const livePosition = estimateLivePosition({
        signalType: position.signalType,
        entryPrice: position.entryPrice,
        signalEntry: position.signalEntry,
        livePrice: liveUnderlyingPrice,
        contracts: position.contracts,
        delta: deltaOverride,
      });
      const levels = detectLevels(position, liveUnderlyingPrice);

      return {
        ...position,
        liveUnderlyingPrice,
        liveOptionPrice: livePosition.liveOptionPrice,
        livePnL: livePosition.pnl,
        livePnLPct: livePosition.pnlPct,
        ...levels,
        autoClosePending: closingRef.current.has(position.executionId),
      };
    });

    setPriceSource(anyLive ? "live" : "simulated");
    setPositions(nextPositions);

    nextPositions.forEach(position => {
      if (isAlreadyClosed(position.executionId)) return;
      if (position.tp2Hit && TP2_AUTO_CLOSE) handleAutoClose(position, "TP2");
      else if (position.tp1Hit && TP1_AUTO_CLOSE) handleAutoClose(position, "TP1");
      else if (position.slHit && SL_AUTO_CLOSE) handleAutoClose(position, "STOP");
    });
  }, [deltaOverride, handleAutoClose, isAlreadyClosed, liveQuotes]);

  useEffect(() => {
    fetchPositions();
    const pollId = setInterval(fetchPositions, pollInterval);
    return () => clearInterval(pollId);
  }, [fetchPositions, pollInterval]);

  useEffect(() => {
    const tickId = setInterval(tick, PRICE_TICK_MS);
    tick();
    return () => clearInterval(tickId);
  }, [tick]);

  const manualClose = useCallback(async (executionId: string, exitPrice: number, notes?: string) => {
    const position = positions.find(item => item.executionId === executionId);
    if (!position || isAlreadyClosed(executionId)) return;

    closingRef.current.add(executionId);
    const result = await closePosition(executionId, "MANUAL", exitPrice, notes);
    markClosed(executionId);
    setPositions(previous => previous.filter(item => item.executionId !== executionId));
    rawPositionsRef.current = rawPositionsRef.current.filter(item => item.executionId !== executionId);
    onAutoClose?.({ ...result, ticker: position.ticker, signalId: position.signalId });
  }, [isAlreadyClosed, onAutoClose, positions]);

  return {
    positions,
    loading,
    error,
    lastFetch,
    priceSource,
    manualClose,
    refresh: fetchPositions,
  };
}
