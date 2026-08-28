// ============================================================
// EdgeFlow Phase 9.7 — DXLink Market Data Client
// lib/streaming/dxlink-client.ts
// ============================================================
// Manages the DXLink WebSocket connection for real-time market
// data (quotes, greeks) from Tastytrade's dxfeed provider.
//
// Protocol (verified against DXLink AsyncAPI 2.4.0 spec and
// tastytrade-api-js SDK source):
//
//   1. GET /api-quote-tokens          → short-lived DXLink token
//   2. WSS wss://tasty-openapi-ws.dxfeed.com/realtime
//   3. Send SETUP message (keepalive interval)
//   4. Send AUTH message (token from step 1)
//   5. Receive SETUP + AUTH_STATE:AUTHORIZED
//   6. Send CHANNEL_REQUEST (channel_id + FEED service)
//   7. Send FEED_SETUP (acceptAggregationPeriod + eventFields)
//   8. Send FEED_SUBSCRIPTION (add symbols)
//   9. Receive FEED_DATA events
//
// This is a server-side client (Node.js / Vercel Edge runtime).
// The browser connects to EdgeFlow's own streaming API route
// (/api/stream/quotes) via SSE or a browser WebSocket — it does
// NOT connect to DXLink directly. DXLink tokens are server-only.
//
// Sandbox WS: wss://tasty-openapi-ws.dxfeed.com/realtime
// (same URL for sandbox and production; the token scopes access)
//
// Reconnection: exponential backoff, max 3 attempts before
// marking the stream as FAILED and alerting the health dashboard.
// ============================================================

// ─────────────────────────────────────────────────────────────
// TYPES — DXLink protocol message shapes
// ─────────────────────────────────────────────────────────────

export interface DXLinkQuote {
  eventType:        "Quote";
  eventSymbol:      string;   // e.g. "SPY" or OCC option symbol
  bidPrice:         number;
  askPrice:         number;
  bidSize:          number;
  askSize:          number;
  eventTime:        number;   // epoch ms
}

export interface DXLinkGreeks {
  eventType:        "Greeks";
  eventSymbol:      string;
  delta:            number;
  gamma:            number;
  theta:            number;
  vega:             number;
  rho:              number;
  impliedVolatility: number;
  price:            number;   // theoretical option price
  eventTime:        number;
}

export interface DXLinkTrade {
  eventType:        "Trade";
  eventSymbol:      string;
  price:            number;
  size:             number;
  dayVolume:        number;
  eventTime:        number;
}

export type DXLinkEvent = DXLinkQuote | DXLinkGreeks | DXLinkTrade;

export type StreamStatus =
  | "DISCONNECTED"
  | "CONNECTING"
  | "CONNECTED"
  | "AUTHORIZED"
  | "SUBSCRIBED"
  | "FAILED";

export type EventType = "Quote" | "Greeks" | "Trade" | "Candle";

export interface StreamMetrics {
  status:           StreamStatus;
  connectedAt:      Date | null;
  lastEventAt:      Date | null;
  reconnectCount:   number;
  subscriptionCount: number;
  eventsReceived:   number;
  lastError:        string | null;
}

// ─────────────────────────────────────────────────────────────
// CONSTANTS — verified against DXLink spec
// ─────────────────────────────────────────────────────────────

const DXLINK_WS_URL    = "wss://tasty-openapi-ws.dxfeed.com/realtime";
const CHANNEL_ID       = 1;          // feed channel ID (arbitrary positive int)
const KEEPALIVE_SEC    = 30;         // heartbeat interval
const MAX_RECONNECTS   = 5;
const RECONNECT_BASE_MS = 1000;      // exponential: 1s, 2s, 4s, 8s, 16s

// Fields we request per event type — minimised to reduce payload size
const QUOTE_FIELDS   = ["eventType","eventSymbol","bidPrice","askPrice","bidSize","askSize","eventTime"];
const GREEKS_FIELDS  = ["eventType","eventSymbol","delta","gamma","theta","vega","rho","impliedVolatility","price","eventTime"];
const TRADE_FIELDS   = ["eventType","eventSymbol","price","size","dayVolume","eventTime"];

// ─────────────────────────────────────────────────────────────
// DXLINK CLIENT
// ─────────────────────────────────────────────────────────────

export class DXLinkClient {
  private ws:              WebSocket | null = null;
  private token:           string = "";
  private status:          StreamStatus = "DISCONNECTED";
  private subscriptions:   Set<string>  = new Set();
  private eventTypes:      Set<EventType> = new Set(["Quote", "Greeks"]);
  private reconnectCount:  number = 0;
  private reconnectTimer:  ReturnType<typeof setTimeout> | null = null;
  private keepaliveTimer:  ReturnType<typeof setInterval> | null = null;
  private metrics:         StreamMetrics = {
    status: "DISCONNECTED", connectedAt: null, lastEventAt: null,
    reconnectCount: 0, subscriptionCount: 0, eventsReceived: 0, lastError: null,
  };

  // Callbacks registered by the stream service
  private onEvent:       (event: DXLinkEvent) => void = () => {};
  private onStatusChange:(status: StreamStatus, metrics: StreamMetrics) => void = () => {};
  private onError:       (err: Error) => void = () => {};

  // Token fetcher — injected so the client doesn't import
  // tastytrade.ts directly (keeps layers clean)
  private fetchToken: (brokerAccountId: string) => Promise<string>;
  private brokerAccountId: string;

  constructor(opts: {
    brokerAccountId:  string;
    fetchToken:       (brokerAccountId: string) => Promise<string>;
    onEvent?:         (event: DXLinkEvent) => void;
    onStatusChange?:  (status: StreamStatus, metrics: StreamMetrics) => void;
    onError?:         (err: Error) => void;
  }) {
    this.brokerAccountId = opts.brokerAccountId;
    this.fetchToken      = opts.fetchToken;
    if (opts.onEvent)        this.onEvent        = opts.onEvent;
    if (opts.onStatusChange) this.onStatusChange = opts.onStatusChange;
    if (opts.onError)        this.onError        = opts.onError;
  }

  // ── Public API ─────────────────────────────────────────────

  async connect(): Promise<void> {
    if (this.status === "CONNECTING" || this.status === "CONNECTED" ||
        this.status === "AUTHORIZED" || this.status === "SUBSCRIBED") return;

    this.setStatus("CONNECTING");
    try {
      this.token = await this.fetchToken(this.brokerAccountId);
    } catch (err: any) {
      this.setStatus("FAILED", err.message);
      throw err;
    }
    this.openWebSocket();
  }

  subscribe(symbols: string[], types: EventType[] = ["Quote", "Greeks"]): void {
    types.forEach(t => this.eventTypes.add(t));
    symbols.forEach(s => this.subscriptions.add(s));

    if (this.status === "SUBSCRIBED" || this.status === "AUTHORIZED") {
      this.sendFeedSetup();
      this.sendSubscription([...this.subscriptions]);
    }
  }

  unsubscribe(symbols: string[]): void {
    symbols.forEach(s => this.subscriptions.delete(s));
    if (this.status === "SUBSCRIBED") {
      this.sendMessage({
        type:      "FEED_SUBSCRIPTION",
        channel:   CHANNEL_ID,
        reset:     false,
        remove:    symbols.map(s => ({ type: "*", symbol: s })),
      });
    }
  }

  disconnect(): void {
    this.clearTimers();
    this.reconnectCount = 0;
    if (this.ws) {
      this.ws.onclose = null;  // suppress reconnect on intentional close
      this.ws.close(1000, "Client disconnect");
      this.ws = null;
    }
    this.setStatus("DISCONNECTED");
  }

  getMetrics(): StreamMetrics { return { ...this.metrics }; }

  // ── WebSocket lifecycle ───────────────────────────────────

  private openWebSocket(): void {
    try {
      const WS = (globalThis as any).WebSocket;
      if (!WS) {
        throw new Error("WebSocket is not available in this runtime");
      }
      this.ws = new WS(DXLINK_WS_URL);
    } catch (err: any) {
      this.setStatus("FAILED", `WebSocket constructor failed: ${err.message}`);
      return;
    }

    this.ws!.onopen = () => {
      this.metrics.connectedAt = new Date();
      this.reconnectCount = 0;
      this.metrics.reconnectCount = this.reconnectCount;
      this.setStatus("CONNECTED");
      this.sendSetup();
      this.startKeepalive();
    };

    this.ws!.onmessage = (ev: MessageEvent) => {
      try {
        const msg = JSON.parse(typeof ev.data === "string" ? ev.data : ev.data.toString());
        this.handleMessage(msg);
      } catch {
        // Non-JSON frame — ignore
      }
    };

    this.ws!.onerror = (ev: Event) => {
      const msg = (ev as any).message ?? "WebSocket error";
      this.onError(new Error(msg));
      this.metrics.lastError = msg;
    };

    this.ws!.onclose = (ev: CloseEvent) => {
      this.clearTimers();
      const wasClean = ev.code === 1000;
      if (!wasClean) this.scheduleReconnect();
      else this.setStatus("DISCONNECTED");
    };
  }

  // ── DXLink protocol message handlers ─────────────────────

  private handleMessage(msg: Record<string, unknown>): void {
    switch (msg.type) {
      case "SETUP":
        // Server confirms setup — send auth
        this.sendAuth();
        break;

      case "AUTH_STATE": {
        const state = msg.state as string;
        if (state === "AUTHORIZED") {
          this.setStatus("AUTHORIZED");
          this.sendChannelRequest();
        } else if (state === "UNAUTHORIZED") {
          this.setStatus("FAILED", "DXLink auth rejected — token may have expired");
          this.onError(new Error("DXLink UNAUTHORIZED — refresh token and reconnect"));
        }
        break;
      }

      case "CHANNEL_OPENED":
        // Feed channel is open — configure it
        this.sendFeedSetup();
        // Subscribe to any symbols already queued
        if (this.subscriptions.size > 0) {
          this.sendSubscription([...this.subscriptions]);
          this.setStatus("SUBSCRIBED");
        } else {
          this.setStatus("AUTHORIZED");
        }
        break;

      case "FEED_DATA": {
        // Event data arrives as arrays of field values, not objects.
        // DXLink sends: { type:"FEED_DATA", channel:1, data:[[fieldValues...], ...] }
        const data = msg.data as unknown[][];
        if (!Array.isArray(data)) break;
        data.forEach(item => {
          const parsed = this.parseFeedDataItem(item);
          if (parsed) {
            this.metrics.lastEventAt = new Date();
            this.metrics.eventsReceived++;
            this.onEvent(parsed);
          }
        });
        break;
      }

      case "KEEPALIVE":
        // Server-initiated keepalive — send one back
        this.sendMessage({ type: "KEEPALIVE", channel: 0 });
        break;

      case "ERROR":
        this.onError(new Error(`DXLink server error: ${msg.message ?? JSON.stringify(msg)}`));
        break;

      default:
        // Unknown message type — ignore silently
        break;
    }
  }

  // DXLink FEED_DATA items are compact arrays with fields in the
  // order specified in FEED_SETUP. The first element is the eventType.
  private parseFeedDataItem(item: unknown[]): DXLinkEvent | null {
    if (!Array.isArray(item) || item.length < 2) return null;
    const type = item[0] as string;

    try {
      if (type === "Quote") {
        return {
          eventType:   "Quote",
          eventSymbol: item[1] as string,
          bidPrice:    Number(item[2]) || 0,
          askPrice:    Number(item[3]) || 0,
          bidSize:     Number(item[4]) || 0,
          askSize:     Number(item[5]) || 0,
          eventTime:   Number(item[6]) || Date.now(),
        };
      }
      if (type === "Greeks") {
        return {
          eventType:         "Greeks",
          eventSymbol:       item[1] as string,
          delta:             Number(item[2]) || 0,
          gamma:             Number(item[3]) || 0,
          theta:             Number(item[4]) || 0,
          vega:              Number(item[5]) || 0,
          rho:               Number(item[6]) || 0,
          impliedVolatility: Number(item[7]) || 0,
          price:             Number(item[8]) || 0,
          eventTime:         Number(item[9]) || Date.now(),
        };
      }
      if (type === "Trade") {
        return {
          eventType:   "Trade",
          eventSymbol: item[1] as string,
          price:       Number(item[2]) || 0,
          size:        Number(item[3]) || 0,
          dayVolume:   Number(item[4]) || 0,
          eventTime:   Number(item[5]) || Date.now(),
        };
      }
    } catch { /* parse error — skip */ }
    return null;
  }

  // ── DXLink protocol message senders ──────────────────────

  private sendSetup(): void {
    this.sendMessage({
      type:                  "SETUP",
      channel:               0,
      version:               "0.1",
      keepaliveTimeout:      KEEPALIVE_SEC,
      acceptKeepaliveTimeout: KEEPALIVE_SEC,
    });
  }

  private sendAuth(): void {
    this.sendMessage({ type: "AUTH", channel: 0, token: this.token });
  }

  private sendChannelRequest(): void {
    this.sendMessage({
      type:     "CHANNEL_REQUEST",
      channel:  CHANNEL_ID,
      service:  "FEED",
      parameters: { contract: "AUTO" },
    });
  }

  private sendFeedSetup(): void {
    const eventFields: Record<string, string[]> = {};
    if (this.eventTypes.has("Quote"))   eventFields["Quote"]   = QUOTE_FIELDS;
    if (this.eventTypes.has("Greeks"))  eventFields["Greeks"]  = GREEKS_FIELDS;
    if (this.eventTypes.has("Trade"))   eventFields["Trade"]   = TRADE_FIELDS;

    this.sendMessage({
      type:                    "FEED_SETUP",
      channel:                 CHANNEL_ID,
      acceptAggregationPeriod: 0.5,    // 500ms aggregation
      acceptDataFormat:        "COMPACT",
      acceptEventFields:       eventFields,
    });
  }

  private sendSubscription(symbols: string[]): void {
    const add = symbols.flatMap(symbol => (
      [...this.eventTypes].map(type => ({ type, symbol }))
    ));
    this.sendMessage({
      type:    "FEED_SUBSCRIPTION",
      channel: CHANNEL_ID,
      reset:   true,   // replace current subscriptions with this list
      add,
    });
    this.metrics.subscriptionCount = this.subscriptions.size;
  }

  private sendMessage(msg: Record<string, unknown>): void {
    if (this.ws?.readyState === 1 /* OPEN */) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  // ── Housekeeping ──────────────────────────────────────────

  private startKeepalive(): void {
    this.keepaliveTimer = setInterval(() => {
      this.sendMessage({ type: "KEEPALIVE", channel: 0 });
    }, KEEPALIVE_SEC * 1000);
  }

  private clearTimers(): void {
    if (this.keepaliveTimer) { clearInterval(this.keepaliveTimer); this.keepaliveTimer = null; }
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
    console.info(`[DXLink] Reconnecting in ${delay}ms (attempt ${this.reconnectCount}/${MAX_RECONNECTS})`);
    this.setStatus("CONNECTING");
    this.reconnectTimer = setTimeout(() => this.openWebSocket(), delay);
  }

  private setStatus(status: StreamStatus, errorMsg?: string): void {
    this.status            = status;
    this.metrics.status    = status;
    if (errorMsg) this.metrics.lastError = errorMsg;
    this.onStatusChange(status, { ...this.metrics });
  }
}

// ─────────────────────────────────────────────────────────────
// TOKEN FETCHER — calls Tastytrade REST to get a DXLink token.
// Tastytrade's endpoint: GET /api-quote-tokens
// Returns: { data: { token: string, dxlink-url: string,
//                    websocket-url: string } }
// Token is short-lived (seconds to minutes) — fetch fresh on
// every connect/reconnect, don't cache.
// ─────────────────────────────────────────────────────────────

export async function fetchDXLinkToken(brokerAccountId: string): Promise<string> {
  const { getValidSessionToken } = await import("@/lib/brokers/tastytrade");
  const sessionToken = await getValidSessionToken(brokerAccountId);

  const baseUrl = process.env.TASTYTRADE_USE_SANDBOX === "true"
    ? (process.env.TASTYTRADE_SANDBOX_URL ?? "https://api.cert.tastyworks.com")
    : (process.env.TASTYTRADE_BASE_URL     ?? "https://api.tastyworks.com");

  const res = await fetch(`${baseUrl}/api-quote-tokens`, {
    headers: {
      "Authorization": sessionToken,
      "Accept":        "application/json",
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      `Failed to get DXLink token: ${(body as any)?.error?.message ?? res.status}`
    );
  }

  const data = await res.json();
  const token = data?.data?.token ?? data?.token;
  if (!token) throw new Error("DXLink token not found in response");
  return token;
}
