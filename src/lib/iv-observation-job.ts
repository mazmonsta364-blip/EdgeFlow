import { prisma } from "@/lib/db/client";
import { summarizeIVHistory } from "./iv-history";

const TRACKED_TICKERS = ["SPY", "QQQ", "IWM", "SPX", "AAPL", "NVDA", "MSFT", "TSLA", "AMZN", "META"];
const METHOD = "ATM_CALL_30D_V1";
const environment = () => process.env.TRADIER_ENV === "sandbox" ? "sandbox" : "live";

async function tradier(path: string) {
  const token = process.env.TRADIER_ACCESS_TOKEN;
  if (!token) throw new Error("Tradier credentials missing");
  const host = environment() === "sandbox" ? "sandbox" : "api";
  const response = await fetch(`https://${host}.tradier.com/v1/markets/${path}`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`Tradier returned ${response.status}`);
  return response.json();
}

export async function calculateIVRank(ticker: string, lookbackDays = 30) {
  if (!Number.isInteger(lookbackDays) || lookbackDays < 1 || lookbackDays > 366) throw new Error("Lookback must be 1-366 calendar days");
  const observations = await prisma.iVObservation.findMany({ where: { ticker: ticker.toUpperCase(), environment: environment(), method: METHOD, observedAt: { gte: new Date(Date.now() - lookbackDays * 86400000) } }, orderBy: { observedAt: "asc" } });
  return summarizeIVHistory(observations, lookbackDays);
}

export async function runIVObservationJob() {
  const clock = await tradier("clock");
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const value = (type: string) => parts.find((part) => part.type === type)?.value;
  const day = `${value("year")}-${value("month")}-${value("day")}`;
  if (clock?.clock?.state !== "open" || value("hour") !== "15") return { collected: 0, failed: [], skipped: "Outside the scheduled open-market 15:00-16:00 New York collection window" };
  const failed: string[] = [];
  let collected = 0;
  for (const ticker of TRACKED_TICKERS) {
    try {
      const expirationsData = await tradier(`options/expirations?symbol=${ticker}&includeAllRoots=false`);
      const dates = expirationsData?.expirations?.date;
      const expirations: string[] = Array.isArray(dates) ? dates : typeof dates === "string" ? [dates] : [];
      const expiration = expirations.filter((date) => { const dte = (Date.parse(`${date}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / 86400000; return dte >= 21 && dte <= 45; }).sort((a, b) => Math.abs(Date.parse(a) - Date.parse(day) - 30 * 86400000) - Math.abs(Date.parse(b) - Date.parse(day) - 30 * 86400000))[0];
      if (!expiration) throw new Error("No expiration within 21-45 days");
      const chainData = await tradier(`options/chains?symbol=${ticker}&expiration=${expiration}&greeks=true`);
      const raw = chainData?.options?.option;
      const options = Array.isArray(raw) ? raw : raw ? [raw] : [];
      const calls = options.filter((option) => option.option_type === "call" && Number.isFinite(option.greeks?.delta) && Number.isFinite(option.greeks?.mid_iv) && option.greeks.mid_iv > 0);
      calls.sort((a, b) => Math.abs(a.greeks.delta - 0.5) - Math.abs(b.greeks.delta - 0.5));
      if (!calls.length) throw new Error("No valid ATM call IV");
      const sample = calls[0];
      const updatedAt = sample.greeks.updated_at;
      if (!updatedAt || !Number.isFinite(Date.parse(updatedAt)) || now.getTime() - Date.parse(updatedAt) > 86400000 || Date.parse(updatedAt) > now.getTime() + 300000) throw new Error("IV calculation timestamp missing or stale");
      const data = { iv: sample.greeks.mid_iv, expiration, observedAt: now };
      await prisma.iVObservation.upsert({ where: { ticker_sessionDate_environment_method: { ticker, sessionDate: new Date(`${day}T00:00:00Z`), environment: environment(), method: METHOD } }, create: { ticker, sessionDate: new Date(`${day}T00:00:00Z`), environment: environment(), method: METHOD, ...data }, update: data });
      collected++;
    } catch (error) { failed.push(`${ticker}: ${error instanceof Error ? error.message : "Collection failed"}`); }
  }
  return { collected, failed, environment: environment(), method: METHOD };
}
