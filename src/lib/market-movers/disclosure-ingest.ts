import { createHash } from "node:crypto";
import { prisma } from "@/lib/db/client";
import { fetchCongressTrades, fetchInsiderTrades } from "./adapters";

function validDate(value: string) { return value && Number.isFinite(Date.parse(value)); }
function id(parts: unknown[]) { return `disclosure-${createHash("sha256").update(JSON.stringify(parts)).digest("hex")}`; }

export async function ingestDisclosures() {
  const [congressResult, insidersResult] = await Promise.allSettled([fetchCongressTrades(30, true), fetchInsiderTrades(undefined, 30, true)]);
  const congress = congressResult.status === "fulfilled" ? congressResult.value : [];
  const insiders = insidersResult.status === "fulfilled" ? insidersResult.value : [];
  let congressSaved = 0;
  let insidersSaved = 0;
  for (const row of congress) {
    if (!row.politician || !row.ticker || !validDate(row.transactionDate) || !validDate(row.reportedDate) || !["purchase", "sale"].includes(row.tradeType)) continue;
    const data = {
      representative: row.politician, ticker: row.ticker,
      sourceUrl: row.sourceUrl ?? null,
      chamber: row.chamber === "senate" ? "SENATE" as const : "HOUSE" as const,
      direction: row.tradeType === "purchase" ? "BUY" as const : "SELL" as const,
      amountRangeLow: row.amountMin || null, amountRangeHigh: row.amountMax || null,
      transactionDate: new Date(row.transactionDate), disclosureDate: new Date(row.reportedDate),
      dataSource: "UNUSUAL_WHALES" as const,
    };
    const recordId = id(["congress", row.politician, row.ticker, row.transactionDate, row.reportedDate, row.tradeType, row.amountMin, row.amountMax]);
    await prisma.congressionalTrade.upsert({ where: { id: recordId }, create: { id: recordId, ...data }, update: data });
    congressSaved++;
  }
  for (const row of insiders) {
    if (!row.name || !row.ticker || !validDate(row.transactionDate) || !validDate(row.filingDate) || !["P", "S"].includes(row.tradeType) || !Number.isSafeInteger(row.shares) || row.shares < 0 || row.shares > 2147483647) continue;
    const title = row.title.toUpperCase();
    const role = title.includes("CEO") || title.includes("CHIEF EXECUTIVE") ? "CEO" : title.includes("CFO") ? "CFO" : title.includes("DIRECTOR") ? "DIRECTOR" : "OFFICER_OTHER";
    const data = { ticker: row.ticker, insiderName: row.name, role: role as "CEO" | "CFO" | "DIRECTOR" | "OFFICER_OTHER", direction: row.tradeType === "P" ? "BUY" as const : "SELL" as const, shares: row.shares, pricePerShare: row.pricePerShare || null, totalValue: row.totalValue || null, transactionDate: new Date(row.transactionDate), filingDate: new Date(row.filingDate), dataSource: "MANUAL" as const };
    const recordId = id(["insider", row.name, row.ticker, row.transactionDate, row.filingDate, row.tradeType, row.shares, row.pricePerShare]);
    await prisma.insiderActivity.upsert({ where: { id: recordId }, create: { id: recordId, ...data, sourceUrl: row.sourceUrl ?? null }, update: { ...data, sourceUrl: row.sourceUrl ?? null } });
    insidersSaved++;
  }
  return { congressSaved, insidersSaved, congressStatus: congressResult.status, insiderStatus: insidersResult.status, checkedAt: new Date().toISOString() };
}
