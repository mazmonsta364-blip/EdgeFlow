// ============================================================
// EdgeFlow Phase 9.5 — Broker Provider Interface
// lib/brokers/types.ts
// ============================================================
// Every broker integration must implement BrokerProvider.
// broker-execution.ts, the order poller, the reconciliation
// engine, and the health dashboard all talk ONLY to this
// interface — never to a broker-specific module directly.
//
// Adding Tradier or IBKR = create providers/tradier/index.ts,
// implement BrokerProvider, register in PROVIDER_REGISTRY.
// No other file changes required.
// ============================================================

// ─────────────────────────────────────────────────────────────
// SHARED VALUE TYPES
// ─────────────────────────────────────────────────────────────

export interface ProviderBalance {
  accountNumber:         string;
  netLiquidatingValue:   number;
  cashBalance:           number;
  derivativeBuyingPower: number;   // usable for new options
  cashBuyingPower:       number;
  dayTradingBuyingPower: number;
  maintenanceExcess:     number;
  realizedDayGain:       number;
  unrealizedDayGain:     number;
  netDelta:              number;
}

export interface ProviderPosition {
  symbol:            string;   // OCC or broker symbol
  underlyingSymbol:  string;
  optionType:        "C" | "P" | null;
  strikePrice:       number | null;
  expiresAt:         string | null;
  quantity:          number;   // signed: positive=long, negative=short
  averageOpenPrice:  number;
  markPrice:         number;   // current market price
  unrealizedDayGain: number;
  delta:             number;
  gamma:             number;
  theta:             number;
  vega:              number;
}

export interface ProviderOrderLeg {
  symbol:    string;           // OCC symbol for options
  action:    "Buy to Open" | "Sell to Close" | "Sell to Open" | "Buy to Close";
  quantity:  number;
}

export interface ProviderOrderRequest {
  orderType:   "Limit" | "Market";
  timeInForce: "Day" | "GTC" | "IOC";
  limitPrice?: number;         // required for Limit orders
  legs:        ProviderOrderLeg[];
}

export interface ProviderOrderResult {
  brokerOrderId: string;
  status:        string;       // broker's raw status string
  filledPrice?:  number;
  filledQty?:    number;
  submittedAt:   Date;
  rawResponse:   Record<string, unknown>;
}

export interface ProviderOrderStatus {
  brokerOrderId: string;
  status:        string;
  filledPrice?:  number;
  filledQty?:    number;
  remainingQty?: number;
}

export interface ProviderSession {
  sessionToken:        string;
  sessionExpiresAt:    Date;
  refreshToken?:       string;
  refreshExpiresAt?:   Date;
}

// ─────────────────────────────────────────────────────────────
// BROKER PROVIDER INTERFACE
// ─────────────────────────────────────────────────────────────

export interface BrokerProvider {
  readonly brokerName: string;           // "TASTYTRADE" | "TRADIER" | "IBKR"

  // Auth lifecycle
  connect(credentials: {
    username: string;
    password: string;
  }): Promise<ProviderSession>;

  refreshSession(
    brokerAccountId: string
  ): Promise<ProviderSession>;

  disconnect(
    brokerAccountId: string
  ): Promise<void>;

  // Account data
  getBalances(
    brokerAccountId:   string,
    accountNumber:     string
  ): Promise<ProviderBalance>;

  getPositions(
    brokerAccountId:   string,
    accountNumber:     string
  ): Promise<ProviderPosition[]>;

  // Order management
  placeOrder(
    brokerAccountId:   string,
    accountNumber:     string,
    order:             ProviderOrderRequest
  ): Promise<ProviderOrderResult>;

  getOrder(
    brokerAccountId:   string,
    accountNumber:     string,
    brokerOrderId:     string
  ): Promise<ProviderOrderStatus>;

  cancelOrder(
    brokerAccountId:   string,
    accountNumber:     string,
    brokerOrderId:     string
  ): Promise<{ cancelled: boolean }>;
}

// ─────────────────────────────────────────────────────────────
// PROVIDER REGISTRY
// Returns the correct BrokerProvider implementation for a given
// broker name. Import from here — never import a provider
// module directly from route code.
// ─────────────────────────────────────────────────────────────

import { TastytradeProvider } from "./tastytrade/index";

const REGISTRY: Record<string, BrokerProvider> = {
  TASTYTRADE: new TastytradeProvider(),
  // TRADIER: new TradierProvider(),     // Phase 10
  // IBKR:    new IBKRProvider(),        // Phase 11
};

export function getProvider(brokerName: string): BrokerProvider {
  const provider = REGISTRY[brokerName.toUpperCase()];
  if (!provider) {
    throw new Error(
      `No BrokerProvider registered for "${brokerName}". ` +
      `Available providers: ${Object.keys(REGISTRY).join(", ")}`
    );
  }
  return provider;
}

// ─────────────────────────────────────────────────────────────
// STATUS MAPPING UTILITIES
// Centralised here so every provider and the poller use the
// same terminal-status definition without duplicating it.
// ─────────────────────────────────────────────────────────────

// Map raw broker status strings to EdgeFlow's BrokerOrderStatus enum.
// Each provider is responsible for normalising its own status
// strings before returning ProviderOrderResult/Status — so this
// maps from normalised EdgeFlow strings, not raw broker strings.
export const TERMINAL_BROKER_STATUSES = new Set([
  "FILLED", "CANCELLED", "REJECTED", "EXPIRED", "REMOVED",
]);

export function isTerminalStatus(status: string): boolean {
  return TERMINAL_BROKER_STATUSES.has(status.toUpperCase());
}
