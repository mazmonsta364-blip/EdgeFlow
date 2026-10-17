export function personKey(name: string) {
  return name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean).sort().join(" ");
}

const sectors: Record<string, string> = {
  NVDA: "Technology", AMD: "Technology", INTC: "Technology", QCOM: "Technology", MSFT: "Technology", AAPL: "Technology", ORCL: "Technology", AVGO: "Technology",
  JPM: "Financials", BAC: "Financials", MA: "Financials", V: "Financials", XLF: "Financials",
  XOM: "Energy", CVX: "Energy", COP: "Energy", XLE: "Energy",
  LMT: "Defense", RTX: "Defense", NOC: "Defense", GD: "Defense", BA: "Defense",
  AMZN: "Consumer", TSLA: "Consumer", PG: "Consumer", CMG: "Consumer", HLT: "Consumer", QSR: "Consumer",
  META: "Communication", GOOGL: "Communication", GOOG: "Communication", NFLX: "Communication",
  UNH: "Healthcare", LLY: "Healthcare", JNJ: "Healthcare", PFE: "Healthcare",
};

export function sectorForTicker(ticker: string) { return sectors[ticker.toUpperCase()] ?? "Other / unclassified"; }

export function sectorActivity(tickers: string[]) {
  const counts = new Map<string, number>();
  for (const ticker of tickers) {
    const sector = sectorForTicker(ticker);
    counts.set(sector, (counts.get(sector) ?? 0) + 1);
  }
  return [...counts].map(([sector, count]) => ({ sector, count, percent: tickers.length ? count / tickers.length * 100 : 0 })).sort((a, b) => b.count - a.count);
}
