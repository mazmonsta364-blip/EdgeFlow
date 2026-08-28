// ============================================================
// EdgeFlow Phase 9.8 — Broker Stream Service (updated)
// lib/streaming/broker-stream-service.ts
// ============================================================
// Phase 9.8 additions:
//   • StreamWatchdog integrated — starts when the service
//     starts, stops when the service stops.
//   • fallbackToPoller flag exposed on StreamHealth so the
//     broker order poller knows to run at higher frequency.
//   • watchdogStatus field added to StreamHealth.
//   • Reconnect handler wired: watchdog calls
//     service.reconnectMarketData() on silence > 2min.
// ============================================================

import { DXLinkClient, fetchDXLinkToken, type DXLinkEvent, type StreamStatus, type StreamMetrics } from "./dxlink-client";
import { AccountStreamer, type RawAccountEvent, type AccountStreamerStatus, type AccountStreamerMetrics } from "./account-streamer";
import { handleStreamEvent } from "./stream-event-handler";
import { liveQuoteStore }    from "./live-quote-store";
import {
  startWatchdog, stopWatchdog, getWatchdogStates,
  type WatchdogState, type WatchdogStreamStatus,
} from "./stream-watchdog";

// ─────────────────────────────────────────────────────────────
// STREAM HEALTH (updated for Phase 9.8)
// ─────────────────────────────────────────────────────────────

export interface StreamHealth {
  brokerAccountId:    string;
  marketData:         StreamMetrics;
  accountStream:      AccountStreamerMetrics;
  overallStatus:      "HEALTHY" | "DEGRADED" | "FAILED" | "DISCONNECTED";
  // Phase 9.8 additions
  watchdogStatus:     WatchdogStreamStatus | "UNKNOWN";
  fallbackToPoller:   boolean;   // true when watchdog detects silence
  silenceMs:          number;    // ms since last quote event (0 if healthy)
  startedAt:          Date | null;
  lastQuoteAt:        Date | null;
  lastAccountEventAt: Date | null;
}

// ─────────────────────────────────────────────────────────────
// BROKER STREAM SERVICE
// ─────────────────────────────────────────────────────────────

export class BrokerStreamService {
  private dxlink:          DXLinkClient;
  private accountStreamer: AccountStreamer;
  private brokerAccountId: string;
  private accountNumber:   string;
  private startedAt:       Date | null = null;
  private onHealthChange:  (health: StreamHealth) => void = () => {};

  constructor(opts: {
    brokerAccountId:  string;
    accountNumber:    string;
    getSessionToken:  () => Promise<string>;
    onHealthChange?:  (health: StreamHealth) => void;
  }) {
    this.brokerAccountId = opts.brokerAccountId;
    this.accountNumber   = opts.accountNumber;
    if (opts.onHealthChange) this.onHealthChange = opts.onHealthChange;

    this.dxlink = new DXLinkClient({
      brokerAccountId: opts.brokerAccountId,
      fetchToken:      fetchDXLinkToken,
      onEvent:         this.handleMarketDataEvent.bind(this),
      onStatusChange:  this.handleMarketDataStatus.bind(this),
      onError:         (err) => console.error("[BrokerStream] DXLink error:", err.message),
    });

    this.accountStreamer = new AccountStreamer({
      accountNumbers:  [opts.accountNumber],
      getSessionToken: opts.getSessionToken,
      onEvent:         this.handleAccountEvent.bind(this),
      onStatusChange:  this.handleAccountStatus.bind(this),
    });
  }

  // ── Public interface ──────────────────────────────────────

  async start(): Promise<void> {
    this.startedAt = new Date();
    await Promise.all([
      this.dxlink.connect().catch(err =>
        console.error("[BrokerStream] DXLink connect failed:", err.message)
      ),
      this.accountStreamer.connect().catch(err =>
        console.error("[BrokerStream] Account streamer connect failed:", err.message)
      ),
    ]);
  }

  subscribeQuotes(symbols: string[]): void {
    this.dxlink.subscribe(symbols, ["Quote", "Greeks"]);
  }

  unsubscribeQuotes(symbols: string[]): void {
    this.dxlink.unsubscribe(symbols);
  }

  // Phase 9.8: called by the watchdog when silence exceeds reconnect threshold
  async reconnectMarketData(): Promise<void> {
    console.info(`[BrokerStream] Watchdog-triggered reconnect for ${this.brokerAccountId}`);
    this.dxlink.disconnect();
    // Brief pause before reconnecting — avoids hammering a temporarily
    // overloaded DXLink endpoint with immediate retries
    await new Promise(resolve => setTimeout(resolve, 2000));
    await this.dxlink.connect();
  }

  stop(): void {
    this.dxlink.disconnect();
    this.accountStreamer.disconnect();
  }

  getHealth(): StreamHealth {
    const mdMetrics  = this.dxlink.getMetrics();
    const accMetrics = this.accountStreamer.getMetrics();

    const mdOk  = ["CONNECTED","AUTHORIZED","SUBSCRIBED"].includes(mdMetrics.status);
    const accOk = ["CONNECTED","SUBSCRIBED"].includes(accMetrics.status);

    // Phase 9.8: pull watchdog state into health
    const watchdogState = getWatchdogStates().find(s => s.brokerAccountId === this.brokerAccountId);
    const watchdogStatus = watchdogState?.status ?? "UNKNOWN";
    const fallbackToPoller = watchdogState?.fallbackToPoller ?? false;
    const silenceMs        = watchdogState?.silenceMs ?? 0;

    const overallStatus =
      mdMetrics.status === "FAILED" || accMetrics.status === "FAILED" ? "FAILED"       :
      watchdogStatus === "DEGRADED" || watchdogStatus === "RECONNECTING" ? "DEGRADED"   :
      (mdOk && accOk)                                                    ? "HEALTHY"     :
      (!mdOk && !accOk)                                                  ? "DISCONNECTED": "DEGRADED";

    return {
      brokerAccountId:    this.brokerAccountId,
      marketData:         mdMetrics,
      accountStream:      accMetrics,
      overallStatus,
      watchdogStatus,
      fallbackToPoller,
      silenceMs,
      startedAt:          this.startedAt,
      lastQuoteAt:        mdMetrics.lastEventAt,
      lastAccountEventAt: accMetrics.lastEventAt,
    };
  }

  // ── Event handlers ─────────────────────────────────────────

  private handleMarketDataEvent(event: DXLinkEvent): void {
    if (event.eventType === "Quote" || event.eventType === "Greeks") {
      liveQuoteStore.update(event.eventSymbol, event);
    }
  }

  private handleMarketDataStatus(_status: StreamStatus, _metrics: StreamMetrics): void {
    this.onHealthChange(this.getHealth());
  }

  private async handleAccountEvent(event: RawAccountEvent): Promise<void> {
    await handleStreamEvent(event, this.brokerAccountId).catch(err =>
      console.error("[BrokerStream] Stream event handler failed:", err.message)
    );
    this.onHealthChange(this.getHealth());
  }

  private handleAccountStatus(_status: AccountStreamerStatus, _metrics: AccountStreamerMetrics): void {
    this.onHealthChange(this.getHealth());
  }
}

// ─────────────────────────────────────────────────────────────
// GLOBAL SERVICE REGISTRY
// ─────────────────────────────────────────────────────────────

const registry = new Map<string, BrokerStreamService>();

export function getStreamService(brokerAccountId: string): BrokerStreamService | null {
  return registry.get(brokerAccountId) ?? null;
}

export async function startStreamService(opts: {
  brokerAccountId: string;
  accountNumber:   string;
  getSessionToken: () => Promise<string>;
  onHealthChange?: (health: StreamHealth) => void;
}): Promise<BrokerStreamService> {
  const existing = registry.get(opts.brokerAccountId);
  if (existing) return existing;

  const service = new BrokerStreamService(opts);
  registry.set(opts.brokerAccountId, service);
  await service.start();

  // Phase 9.8: start the module-level watchdog if not already running.
  // The watchdog is shared across all stream services.
  startWatchdog({
    onDegraded: (state) => {
      console.warn(
        `[StreamWatchdog] ${state.brokerAccountId} DEGRADED — ` +
        `silence ${(state.silenceMs / 1000).toFixed(0)}s. ` +
        `Falling back to order poller.`
      );
      // Surface to health change callback so the dashboard updates
      const svc = registry.get(state.brokerAccountId);
      if (svc) opts.onHealthChange?.(svc.getHealth());
    },
    onRecovered: (state) => {
      console.info(`[StreamWatchdog] ${state.brokerAccountId} recovered.`);
      const svc = registry.get(state.brokerAccountId);
      if (svc) opts.onHealthChange?.(svc.getHealth());
    },
    onReconnect: async (brokerAccountId) => {
      const svc = registry.get(brokerAccountId);
      if (svc) await svc.reconnectMarketData();
    },
  });

  return service;
}

export function stopStreamService(brokerAccountId: string): void {
  const service = registry.get(brokerAccountId);
  if (service) {
    service.stop();
    registry.delete(brokerAccountId);
  }
  // Stop the watchdog if no streams remain
  if (registry.size === 0) stopWatchdog();
}

export function getAllStreamHealth(): StreamHealth[] {
  return [...registry.values()].map(s => s.getHealth());
}

export async function getOrStartPrimaryStreamService(): Promise<BrokerStreamService | null> {
  const { prisma } = await import("@/lib/db/client");
  const { getValidSessionToken } = await import("@/lib/brokers/tastytrade");

  const account = await prisma.brokerAccount.findFirst({
    where: {
      status: "CONNECTED",
      broker: "TASTYTRADE",
    },
    orderBy: [
      { isPrimary: "desc" },
      { createdAt: "asc" },
    ],
    select: {
      id: true,
      brokerAccountNumber: true,
    },
  }).catch(() => null);

  if (!account) {
    return null;
  }

  return startStreamService({
    brokerAccountId: account.id,
    accountNumber: account.brokerAccountNumber,
    getSessionToken: () => getValidSessionToken(account.id),
  });
}
