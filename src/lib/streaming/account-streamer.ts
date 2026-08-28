// ============================================================
// EdgeFlow Phase 9.7 — Account Streamer Client
// lib/streaming/account-streamer.ts
// ============================================================
// Manages the Tastytrade Account Streamer WebSocket for
// real-time order status and position updates.
//
// This is a SEPARATE connection from DXLink — different URL,
// different protocol, different auth. DXLink carries market
// data (quotes, greeks); the account streamer carries account
// events (order fills, position changes, balance updates).
//
// Protocol (verified from tastytrade-api-js SDK source):
//   1. Connect to wss://streamer.tastyworks.com (prod)
//         or wss://streamer.cert.tastyworks.com (sandbox)
//   2. Send: { action: "connect", value: [accountNumber] }
//   3. Receive heartbeats every 10s: { action: "heartbeat" }
//   4. Receive account events as JSON messages:
//      { action: "account-subscribe", type: "order", ... }
//      { action: "account-subscribe", type: "order-filled", ... }
//      { action: "account-subscribe", type: "position", ... }
//      { action: "account-subscribe", type: "balance", ... }
//
// The stream-event-handler.ts normalises these raw events
// into EdgeFlow domain events that update TradeExecution and
// trigger SignalEvents — account-streamer.ts just receives
// and forwards them.
// ============================================================

export type AccountEventType =
  | "order"           // order status change
  | "order-filled"    // order fully filled
  | "position"        // position update
  | "balance"         // balance/buying power change
  | "heartbeat"
  | "unknown";

export interface RawAccountEvent {
  type:        AccountEventType;
  rawMessage:  Record<string, unknown>;
  receivedAt:  Date;
}

export type AccountStreamerStatus =
  | "DISCONNECTED" | "CONNECTING" | "CONNECTED" | "SUBSCRIBED" | "FAILED";

export interface AccountStreamerMetrics {
  status:         AccountStreamerStatus;
  connectedAt:    Date | null;
  lastEventAt:    Date | null;
  lastHeartbeatAt: Date | null;
  reconnectCount: number;
  eventsReceived: number;
  lastError:      string | null;
}

// ─────────────────────────────────────────────────────────────
// CONSTANTS — verified URLs from Tastytrade documentation
// ─────────────────────────────────────────────────────────────

function accountStreamerUrl(): string {
  return process.env.TASTYTRADE_USE_SANDBOX === "true"
    ? "wss://streamer.cert.tastyworks.com"
    : "wss://streamer.tastyworks.com";
}

const HEARTBEAT_INTERVAL_MS = 10_000;
const MAX_RECONNECTS         = 5;
const RECONNECT_BASE_MS      = 1500;

// ─────────────────────────────────────────────────────────────
// ACCOUNT STREAMER
// ─────────────────────────────────────────────────────────────

export class AccountStreamer {
  private ws:              WebSocket | null = null;
  private sessionToken:    string = "";
  private accountNumbers:  string[] = [];
  private status:          AccountStreamerStatus = "DISCONNECTED";
  private reconnectCount:  number = 0;
  private reconnectTimer:  ReturnType<typeof setTimeout>  | null = null;
  private heartbeatTimer:  ReturnType<typeof setInterval> | null = null;
  private metrics:         AccountStreamerMetrics = {
    status: "DISCONNECTED", connectedAt: null, lastEventAt: null,
    lastHeartbeatAt: null, reconnectCount: 0, eventsReceived: 0, lastError: null,
  };

  private onEvent:        (event: RawAccountEvent) => void = () => {};
  private onStatusChange: (status: AccountStreamerStatus, metrics: AccountStreamerMetrics) => void = () => {};

  // Token getter — injected so we can refresh on reconnect
  private getSessionToken: () => Promise<string>;

  constructor(opts: {
    accountNumbers:  string[];
    getSessionToken: () => Promise<string>;
    onEvent?:        (event: RawAccountEvent) => void;
    onStatusChange?: (status: AccountStreamerStatus, metrics: AccountStreamerMetrics) => void;
  }) {
    this.accountNumbers  = opts.accountNumbers;
    this.getSessionToken = opts.getSessionToken;
    if (opts.onEvent)        this.onEvent        = opts.onEvent;
    if (opts.onStatusChange) this.onStatusChange = opts.onStatusChange;
  }

  async connect(): Promise<void> {
    if (this.status === "CONNECTED" || this.status === "CONNECTING" ||
        this.status === "SUBSCRIBED") return;

    this.setStatus("CONNECTING");
    try {
      this.sessionToken = await this.getSessionToken();
    } catch (err: any) {
      this.setStatus("FAILED", err.message);
      throw err;
    }
    this.openWebSocket();
  }

  disconnect(): void {
    this.clearTimers();
    this.reconnectCount = 0;
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close(1000, "Client disconnect");
      this.ws = null;
    }
    this.setStatus("DISCONNECTED");
  }

  getMetrics(): AccountStreamerMetrics { return { ...this.metrics }; }

  // ── WebSocket lifecycle ───────────────────────────────────

  private openWebSocket(): void {
    const url = accountStreamerUrl();
    try {
      const WS = (globalThis as any).WebSocket;
      if (!WS) {
        throw new Error("WebSocket is not available in this runtime");
      }
      // Tastytrade account streamer requires the session token as
      // the WebSocket sub-protocol for authentication.
      this.ws = new WS(url, this.sessionToken);
    } catch (err: any) {
      this.setStatus("FAILED", err.message);
      return;
    }

    this.ws!.onopen = () => {
      this.metrics.connectedAt = new Date();
      this.setStatus("CONNECTED");
      this.subscribeToAccounts();
      this.startHeartbeat();
    };

    this.ws!.onmessage = (ev: MessageEvent) => {
      try {
        const msg = JSON.parse(typeof ev.data === "string" ? ev.data : ev.data.toString());
        this.handleMessage(msg);
      } catch { /* non-JSON — ignore */ }
    };

    this.ws!.onerror = () => {
      this.metrics.lastError = "WebSocket error";
    };

    this.ws!.onclose = (ev: CloseEvent) => {
      this.clearTimers();
      if (ev.code !== 1000) this.scheduleReconnect();
      else this.setStatus("DISCONNECTED");
    };
  }

  // ── Account streamer protocol ─────────────────────────────

  private subscribeToAccounts(): void {
    // Subscribe to all tracked account numbers in one message.
    // Tastytrade format: { action: "connect", value: [accountNumbers] }
    this.sendMessage({ action: "connect", value: this.accountNumbers });
    this.setStatus("SUBSCRIBED");
  }

  private handleMessage(msg: Record<string, unknown>): void {
    const action = msg.action as string;

    if (action === "heartbeat") {
      this.metrics.lastHeartbeatAt = new Date();
      // Echo heartbeat back to keep connection alive
      this.sendMessage({ action: "heartbeat" });
      return;
    }

    // All account events come through the "account-subscribe" action.
    // The `type` field distinguishes order vs position vs balance events.
    if (action === "account-subscribe") {
      const type = (msg.type as string ?? "unknown") as AccountEventType;
      this.metrics.lastEventAt = new Date();
      this.metrics.eventsReceived++;

      this.onEvent({
        type,
        rawMessage: msg,
        receivedAt: new Date(),
      });
      return;
    }

    // Tastytrade sends a confirmation on successful subscribe
    if (action === "connect" || action === "connected") {
      // Already handled by status machine — nothing to do
      return;
    }
  }

  private sendMessage(msg: Record<string, unknown>): void {
    if (this.ws?.readyState === 1) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  // ── Housekeeping ──────────────────────────────────────────

  private startHeartbeat(): void {
    this.heartbeatTimer = setInterval(() => {
      this.sendMessage({ action: "heartbeat" });
    }, HEARTBEAT_INTERVAL_MS);
  }

  private clearTimers(): void {
    if (this.heartbeatTimer) { clearInterval(this.heartbeatTimer); this.heartbeatTimer = null; }
    if (this.reconnectTimer) { clearTimeout(this.reconnectTimer);  this.reconnectTimer = null; }
  }

  private scheduleReconnect(): void {
    if (this.reconnectCount >= MAX_RECONNECTS) {
      this.setStatus("FAILED", `Max reconnects (${MAX_RECONNECTS}) reached`);
      return;
    }
    const delay = RECONNECT_BASE_MS * Math.pow(2, this.reconnectCount);
    this.reconnectCount++;
    this.metrics.reconnectCount = this.reconnectCount;
    this.setStatus("CONNECTING");
    this.reconnectTimer = setTimeout(async () => {
      // Refresh the session token before reconnecting — it may have
      // expired during the disconnection window
      try {
        this.sessionToken = await this.getSessionToken();
      } catch (err: any) {
        this.setStatus("FAILED", `Token refresh failed on reconnect: ${err.message}`);
        return;
      }
      this.openWebSocket();
    }, delay);
  }

  private setStatus(status: AccountStreamerStatus, errorMsg?: string): void {
    this.status         = status;
    this.metrics.status = status;
    if (errorMsg) this.metrics.lastError = errorMsg;
    this.onStatusChange(status, { ...this.metrics });
  }
}
