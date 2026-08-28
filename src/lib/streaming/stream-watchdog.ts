// ============================================================
// EdgeFlow Phase 9.8 — Stream Watchdog
// lib/streaming/stream-watchdog.ts
// ============================================================
// Guards against a stream that is technically "connected" but
// has silently stopped delivering data — a failure mode that
// neither the WebSocket onclose event nor the DXLink keepalive
// catches (the WS is alive, but the data feed has stalled).
//
// Logic:
//   Every WATCHDOG_TICK_MS, for each active stream:
//     1. Are we inside regular market hours?
//        If not, silence is expected — no alarm.
//     2. Has a quote event arrived within SILENCE_THRESHOLD_MS?
//        If yes → stream is HEALTHY, clear any degraded flag.
//        If no  → stream is DEGRADED:
//          • Emit onDegraded(brokerAccountId, silenceMs)
//          • Set fallbackToPoller = true on the stream service
//          • Log the silence for the health dashboard
//          • After RECONNECT_THRESHOLD_MS of silence,
//            attempt a full stream reconnect.
//
// Market hours:
//   NYSE regular: 09:30–16:00 ET Monday–Friday.
//   Pre/post market (04:00–09:30 and 16:00–20:00) has reduced
//   liquidity but real quotes still flow. The watchdog uses
//   04:00–20:00 ET as the "expect data" window, which is
//   conservative — silence outside this window is never alarmed.
//
// Why not rely on DXLink keepalives?
//   DXLink keepalives confirm the WebSocket is open. They do
//   not confirm the data feed is healthy. A stalled feed can
//   pass all keepalives while delivering zero quote events.
// ============================================================

import { getAllStreamHealth, getStreamService } from "./broker-stream-service";

// ─────────────────────────────────────────────────────────────
// CONFIGURATION
// ─────────────────────────────────────────────────────────────

const WATCHDOG_TICK_MS      = 15_000;   // how often we check (every 15s)
const SILENCE_THRESHOLD_MS  = 45_000;   // no data for 45s → DEGRADED
const RECONNECT_THRESHOLD_MS = 120_000; // no data for 2min → attempt reconnect

// ET offset from UTC (EST = -5h, EDT = -4h).
// We use a fixed -5 for simplicity — close enough for the
// 04:00–20:00 window check. For production, use a proper tz lib.
const ET_UTC_OFFSET_H = -5;

// ─────────────────────────────────────────────────────────────
// WATCHDOG STATE — per stream
// ─────────────────────────────────────────────────────────────

export type WatchdogStreamStatus =
  | "OK"          // data flowing normally
  | "DEGRADED"    // silence detected during market hours
  | "RECONNECTING"// watchdog triggered a reconnect
  | "OFFLINE";    // outside market hours — silence expected

export interface WatchdogState {
  brokerAccountId:   string;
  status:            WatchdogStreamStatus;
  silenceMs:         number;       // how long since the last event
  fallbackToPoller:  boolean;      // true when DEGRADED or RECONNECTING
  lastCheckedAt:     Date;
  lastEventAt:       Date | null;
  reconnectAttempts: number;
}

// ─────────────────────────────────────────────────────────────
// MARKET HOURS CHECK
// ─────────────────────────────────────────────────────────────

function isMarketOpen(): boolean {
  const now   = new Date();
  const utcH  = now.getUTCHours();
  const utcM  = now.getUTCMinutes();
  const day   = now.getUTCDay(); // 0 = Sunday, 6 = Saturday

  // Weekends: market is closed
  if (day === 0 || day === 6) return false;

  // Convert to ET (UTC-5 approximation)
  const etMinutes = (utcH * 60 + utcM) + ET_UTC_OFFSET_H * 60;
  // Wrap negative values (early UTC morning = previous ET day, but
  // those would be 19:00–24:00 ET which is outside our window anyway)
  if (etMinutes < 0) return false;

  const etH = Math.floor(etMinutes / 60);
  // Extended hours: 04:00–20:00 ET
  return etH >= 4 && etH < 20;
}

// ─────────────────────────────────────────────────────────────
// WATCHDOG CLASS
// ─────────────────────────────────────────────────────────────

export class StreamWatchdog {
  private tickTimer:    ReturnType<typeof setInterval> | null = null;
  private states:       Map<string, WatchdogState> = new Map();
  private onDegraded:   (state: WatchdogState) => void;
  private onRecovered:  (state: WatchdogState) => void;
  private onReconnect:  (brokerAccountId: string) => Promise<void>;

  constructor(opts: {
    // Called when a stream transitions to DEGRADED
    onDegraded:  (state: WatchdogState) => void;
    // Called when a DEGRADED stream recovers
    onRecovered: (state: WatchdogState) => void;
    // Called when silence exceeds RECONNECT_THRESHOLD_MS
    onReconnect: (brokerAccountId: string) => Promise<void>;
  }) {
    this.onDegraded  = opts.onDegraded;
    this.onRecovered = opts.onRecovered;
    this.onReconnect = opts.onReconnect;
  }

  start(): void {
    if (this.tickTimer) return;
    this.tickTimer = setInterval(() => this.tick(), WATCHDOG_TICK_MS);
    console.info("[StreamWatchdog] Started — checking every " + WATCHDOG_TICK_MS / 1000 + "s");
  }

  stop(): void {
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  getStates(): WatchdogState[] {
    return [...this.states.values()];
  }

  getState(brokerAccountId: string): WatchdogState | null {
    return this.states.get(brokerAccountId) ?? null;
  }

  // ── Main tick ─────────────────────────────────────────────

  private async tick(): Promise<void> {
    const allHealth = getAllStreamHealth();
    const marketOpen = isMarketOpen();

    for (const health of allHealth) {
      const id          = health.brokerAccountId;
      const lastEventAt = health.lastQuoteAt;  // last DXLink quote time
      const silenceMs   = lastEventAt
        ? Date.now() - new Date(lastEventAt).getTime()
        : Infinity;

      const prev = this.states.get(id) ?? {
        brokerAccountId:   id,
        status:            "OK" as WatchdogStreamStatus,
        silenceMs:         0,
        fallbackToPoller:  false,
        lastCheckedAt:     new Date(),
        lastEventAt:       null,
        reconnectAttempts: 0,
      };

      const next: WatchdogState = {
        ...prev,
        silenceMs,
        lastCheckedAt: new Date(),
        lastEventAt:   lastEventAt ? new Date(lastEventAt) : prev.lastEventAt,
      };

      if (!marketOpen) {
        // Outside trading hours — silence is normal
        next.status           = "OFFLINE";
        next.fallbackToPoller = false;
        this.states.set(id, next);
        continue;
      }

      if (silenceMs < SILENCE_THRESHOLD_MS) {
        // Data is flowing — healthy
        const wasDegrade = prev.status === "DEGRADED" || prev.status === "RECONNECTING";
        next.status            = "OK";
        next.fallbackToPoller  = false;
        next.reconnectAttempts = 0;

        if (wasDegrade) {
          console.info(`[StreamWatchdog] ${id} recovered — silence was ${(silenceMs/1000).toFixed(0)}s`);
          this.states.set(id, next);
          this.onRecovered(next);
        } else {
          this.states.set(id, next);
        }
        continue;
      }

      // ── DEGRADED: silence exceeds threshold ───────────────
      if (prev.status === "OK" || prev.status === "OFFLINE") {
        // First tick into degraded state
        console.warn(
          `[StreamWatchdog] ${id} DEGRADED — ` +
          `no quote data for ${(silenceMs/1000).toFixed(0)}s during market hours`
        );
        next.status           = "DEGRADED";
        next.fallbackToPoller = true;
        this.states.set(id, next);
        this.onDegraded(next);
        continue;
      }

      // Already DEGRADED — check reconnect threshold
      if (prev.status === "DEGRADED" && silenceMs >= RECONNECT_THRESHOLD_MS) {
        const maxReconnects = 3;
        if (prev.reconnectAttempts >= maxReconnects) {
          // Exceeded reconnect attempts — stay DEGRADED, let ops team intervene
          console.error(
            `[StreamWatchdog] ${id} — max reconnect attempts (${maxReconnects}) reached. ` +
            `Manual intervention required.`
          );
          next.status = "DEGRADED"; // stays, don't loop reconnects
          this.states.set(id, next);
          continue;
        }

        console.warn(
          `[StreamWatchdog] ${id} — silence ${(silenceMs/1000).toFixed(0)}s, ` +
          `triggering reconnect (attempt ${prev.reconnectAttempts + 1}/${maxReconnects})`
        );

        next.status            = "RECONNECTING";
        next.fallbackToPoller  = true;
        next.reconnectAttempts = prev.reconnectAttempts + 1;
        this.states.set(id, next);

        // Reconnect async — don't block the tick
        this.onReconnect(id).catch(err =>
          console.error(`[StreamWatchdog] Reconnect failed for ${id}:`, err.message)
        );
        continue;
      }

      // Still DEGRADED within the reconnect window — just update silenceMs
      next.status           = prev.status;  // DEGRADED or RECONNECTING
      next.fallbackToPoller = true;
      this.states.set(id, next);
    }
  }
}

// ─────────────────────────────────────────────────────────────
// MODULE-LEVEL SINGLETON
// Created by BrokerStreamService on start(), exposed to the
// health route and dashboard via getWatchdogStates().
// ─────────────────────────────────────────────────────────────

let _watchdog: StreamWatchdog | null = null;

export function getWatchdog(): StreamWatchdog | null {
  return _watchdog;
}

export function getWatchdogStates(): WatchdogState[] {
  return _watchdog?.getStates() ?? [];
}

export function startWatchdog(opts: {
  onDegraded:  (state: WatchdogState) => void;
  onRecovered: (state: WatchdogState) => void;
  onReconnect: (brokerAccountId: string) => Promise<void>;
}): StreamWatchdog {
  if (_watchdog) return _watchdog;
  _watchdog = new StreamWatchdog(opts);
  _watchdog.start();
  return _watchdog;
}

export function stopWatchdog(): void {
  _watchdog?.stop();
  _watchdog = null;
}