import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { selectStrikes, type OptionContract } from "@/lib/strikes/selector";

const TRADIER_BASE = "https://api.tradier.com/v1";
const TRADIER_SANDBOX = "https://sandbox.tradier.com/v1";

interface TradierOption {
  symbol: string;
  strike: number;
  expiration_date: string;
  option_type: "call" | "put";
  greeks: {
    delta: number;
    gamma: number;
    theta: number;
    vega: number;
    mid_iv: number;
  } | null;
  bid: number;
  ask: number;
  volume: number | null;
  open_interest: number | null;
}

function tradierBase() {
  return process.env.TRADIER_ENV === "sandbox" ? TRADIER_SANDBOX : TRADIER_BASE;
}

function tradierHeaders() {
  return {
    Authorization: `Bearer ${process.env.TRADIER_ACCESS_TOKEN}`,
    Accept: "application/json",
  };
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const ticker = String(body?.ticker ?? "").trim().toUpperCase();
  const direction = body?.direction === "put" ? "put" : body?.direction === "call" ? "call" : null;
  const strategyType = String(body?.strategyType ?? "VERTICAL_SPREAD");

  if (!ticker || !direction) {
    return NextResponse.json({ error: "ticker and direction are required" }, { status: 400 });
  }
  if (!process.env.TRADIER_ACCESS_TOKEN) {
    return NextResponse.json({ error: "Tradier not configured" }, { status: 503 });
  }

  try {
    const chainFetchedAt = new Date();
    const expirations = (await fetchExpirations(ticker)).slice(0, 4);
    if (!expirations.length) {
      return NextResponse.json({ error: `No expirations found for ${ticker}` }, { status: 404 });
    }

    const chains = await Promise.all(expirations.map(exp => fetchChain(ticker, exp, direction).catch(() => [])));
    const fullChain = chains.flat().map(mapTradierOption);
    if (!fullChain.length) {
      return NextResponse.json({ error: "Empty options chain from Tradier" }, { status: 502 });
    }

    return NextResponse.json(selectStrikes(fullChain, direction, strategyType, chainFetchedAt));
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Unknown error";
    console.error("[strikes/select]", detail);
    return NextResponse.json({ error: "Chain fetch failed", detail }, { status: 502 });
  }
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const body = {
    ticker: params.get("ticker"),
    direction: params.get("direction"),
    strategyType: params.get("strategyType") ?? "VERTICAL_SPREAD",
  };

  const nextReq = new NextRequest(req.url, {
    method: "POST",
    body: JSON.stringify(body),
    headers: req.headers,
  });
  return POST(nextReq);
}

async function fetchExpirations(ticker: string): Promise<string[]> {
  const res = await fetch(
    `${tradierBase()}/markets/options/expirations?symbol=${encodeURIComponent(ticker)}&includeAllRoots=false&strikes=false`,
    { headers: tradierHeaders(), next: { revalidate: 300 } },
  );
  if (!res.ok) throw new Error(`Tradier expirations ${res.status}`);
  const data = await res.json();
  const dates = data?.expirations?.date ?? [];
  return Array.isArray(dates) ? dates : [dates].filter(Boolean);
}

async function fetchChain(ticker: string, expiration: string, optionType: "call" | "put"): Promise<TradierOption[]> {
  const res = await fetch(
    `${tradierBase()}/markets/options/chains?symbol=${encodeURIComponent(ticker)}&expiration=${expiration}&greeks=true`,
    { headers: tradierHeaders(), next: { revalidate: 30 } },
  );
  if (!res.ok) throw new Error(`Tradier chain ${res.status}`);
  const data = await res.json();
  const raw = data?.options?.option ?? [];
  const options = Array.isArray(raw) ? raw : [raw].filter(Boolean);
  return options.filter((option: TradierOption) => option.option_type === optionType);
}

function mapTradierOption(option: TradierOption): OptionContract {
  return {
    symbol: option.symbol,
    strike: option.strike,
    expiration: option.expiration_date,
    type: option.option_type,
    delta: option.greeks?.delta ?? 0,
    gamma: option.greeks?.gamma ?? 0,
    theta: option.greeks?.theta ?? 0,
    vega: option.greeks?.vega ?? 0,
    iv: option.greeks?.mid_iv ?? 0,
    bid: option.bid ?? 0,
    ask: option.ask ?? 0,
    volume: option.volume ?? 0,
    openInterest: option.open_interest ?? 0,
    dte: computeDte(option.expiration_date),
  };
}

function computeDte(expiration: string): number {
  const exp = new Date(`${expiration}T16:00:00-05:00`);
  return Math.max(0, Math.ceil((exp.getTime() - Date.now()) / 86_400_000));
}
