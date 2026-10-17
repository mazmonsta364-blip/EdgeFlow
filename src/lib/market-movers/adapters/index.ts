const UW_BASE = "https://api.unusualwhales.com/api";
const EODHD_BASE = "https://eodhd.com/api";

function uwHeaders() {
  return {
    Authorization: `Bearer ${process.env.UNUSUAL_WHALES_API_KEY ?? ""}`,
    "Content-Type": "application/json",
  };
}

function eodhdParams(extra: Record<string, string> = {}) {
  return new URLSearchParams({
    api_token: process.env.EODHD_API_KEY ?? "",
    fmt: "json",
    ...extra,
  });
}

export interface OptionsFlowRecord {
  ticker: string;
  strike: number;
  expiry: string;
  type: "call" | "put";
  premium: number;
  volume: number;
  openInterest: number;
  impliedVolatility: number;
  sentiment: "bullish" | "bearish" | "neutral";
  isUnusual: boolean;
  executedAt: string;
}

export interface CongressTradeRecord {
  sourceUrl?: string;
  politician: string;
  chamber: "senate" | "house";
  ticker: string;
  tradeType: "purchase" | "sale" | "exchange";
  amountMin: number;
  amountMax: number;
  transactionDate: string;
  reportedDate: string;
  assetType: string;
}

export interface DarkPoolRecord {
  ticker: string;
  price: number;
  size: number;
  premium: number;
  executedAt: string;
  exchange: string;
  isBullish: boolean;
}

export interface InsiderTradeRecord {
  sourceUrl?: string;
  ticker: string;
  name: string;
  title: string;
  tradeType: "P" | "S";
  shares: number;
  pricePerShare: number;
  totalValue: number;
  filingDate: string;
  transactionDate: string;
  ownershipType: "D" | "I";
}

export async function fetchOptionsFlow(limit = 100): Promise<OptionsFlowRecord[]> {
  try {
    const res = await fetch(`${UW_BASE}/option-trades/flow-alerts?limit=${limit}&is_unusual=true`, {
      headers: uwHeaders(),
      next: { revalidate: 300 },
    });
    if (!res.ok) throw new Error(`UW options flow ${res.status}`);
    const data = await res.json();

    return (data?.data ?? []).map((r: Record<string, unknown>) => ({
      ticker: String(r.ticker ?? "").toUpperCase(),
      strike: Number(r.strike ?? 0),
      expiry: String(r.expiry ?? ""),
      type: String(r.option_type ?? "call").toLowerCase() as "call" | "put",
      premium: Number(r.premium ?? 0),
      volume: Number(r.volume ?? 0),
      openInterest: Number(r.open_interest ?? 0),
      impliedVolatility: Number(r.implied_volatility ?? 0),
      sentiment: String(r.sentiment ?? "neutral").toLowerCase() as "bullish" | "bearish" | "neutral",
      isUnusual: Boolean(r.is_unusual ?? false),
      executedAt: String(r.executed_at ?? new Date().toISOString()),
    }));
  } catch (err) {
    console.error("[market-movers] UW options flow fetch failed", err);
    return [];
  }
}

export async function fetchCongressTrades(days = 7, strict = false): Promise<CongressTradeRecord[]> {
  try {
    const res = await fetch(`${UW_BASE}/congress/recent?days=${days}`, {
      headers: uwHeaders(),
      next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error(`UW congress ${res.status}`);
    const data = await res.json();

    return (data?.data ?? []).map((r: Record<string, unknown>) => ({
      politician: String(r.politician ?? ""),
      sourceUrl: typeof r.source_url === "string" && r.source_url.startsWith("https://") ? r.source_url : undefined,
      chamber: String(r.chamber ?? "house").toLowerCase() as "senate" | "house",
      ticker: String(r.ticker ?? "").toUpperCase(),
      tradeType: String(r.transaction_type ?? "purchase").toLowerCase() as "purchase" | "sale" | "exchange",
      amountMin: Number(r.amount_min ?? 0),
      amountMax: Number(r.amount_max ?? 0),
      transactionDate: String(r.transaction_date ?? ""),
      reportedDate: String(r.reported_date ?? ""),
      assetType: String(r.asset_type ?? "stock"),
    }));
  } catch (err) {
    console.error("[market-movers] UW congress fetch failed", err);
    if (strict) throw new Error("Congress provider request failed");
    return [];
  }
}

export async function fetchDarkPool(limit = 50): Promise<DarkPoolRecord[]> {
  try {
    const res = await fetch(`${UW_BASE}/darkpool/recent?limit=${limit}`, {
      headers: uwHeaders(),
      next: { revalidate: 300 },
    });
    if (!res.ok) throw new Error(`UW dark pool ${res.status}`);
    const data = await res.json();

    return (data?.data ?? []).map((r: Record<string, unknown>) => ({
      ticker: String(r.ticker ?? "").toUpperCase(),
      price: Number(r.price ?? 0),
      size: Number(r.size ?? 0),
      premium: Number(r.premium ?? 0),
      executedAt: String(r.executed_at ?? new Date().toISOString()),
      exchange: String(r.exchange ?? ""),
      isBullish: String(r.sentiment ?? "").toLowerCase() === "bullish",
    }));
  } catch (err) {
    console.error("[market-movers] UW dark pool fetch failed", err);
    return [];
  }
}

export async function fetchInsiderTrades(ticker?: string, days = 7, strict = false): Promise<InsiderTradeRecord[]> {
  try {
    const params = eodhdParams({
      from: new Date(Date.now() - days * 86_400_000).toISOString().split("T")[0],
      to: new Date().toISOString().split("T")[0],
      ...(ticker ? { code: `${ticker}.US` } : {}),
    });

    const res = await fetch(`${EODHD_BASE}/insider-transactions?${params}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error(`EODHD insider ${res.status}`);
    const data: unknown = await res.json();

    return (Array.isArray(data) ? data : []).map((r) => {
      const rec = r as Record<string, unknown>;
      return {
        ticker: String(rec.code ?? "").replace(".US", "").toUpperCase(),
        name: String(rec.ownerName ?? ""),
        sourceUrl: typeof rec.link === "string" && rec.link.startsWith("https://") ? rec.link : undefined,
        title: String(rec.ownerRelationship ?? ""),
        tradeType: String(rec.transactionCode ?? "P") as "P" | "S",
        shares: Number(rec.numberOfShares ?? 0),
        pricePerShare: Number(rec.sharePrice ?? 0),
        totalValue: Number(rec.totalValue ?? 0),
        filingDate: String(rec.filingDate ?? ""),
        transactionDate: String(rec.transactionDate ?? ""),
        ownershipType: String(rec.ownerType ?? "D") as "D" | "I",
      };
    });
  } catch (err) {
    console.error("[market-movers] EODHD insider fetch failed", err);
    if (strict) throw new Error("Insider provider request failed");
    return [];
  }
}

export async function checkDataSources(): Promise<{ unusualWhales: "ok" | "error"; eodhd: "ok" | "error" }> {
  const [uwResult, eodhdResult] = await Promise.allSettled([
    fetch(`${UW_BASE}/option-trades/flow-alerts?limit=1`, { headers: uwHeaders() }),
    fetch(`${EODHD_BASE}/insider-transactions?${eodhdParams({ limit: "1" })}`),
  ]);

  return {
    unusualWhales: uwResult.status === "fulfilled" && uwResult.value.ok ? "ok" : "error",
    eodhd: eodhdResult.status === "fulfilled" && eodhdResult.value.ok ? "ok" : "error",
  };
}
