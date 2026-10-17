import { prisma } from "@/lib/db/client";

const db = prisma as any;

export interface MarketSnapshotInput {
  spyPrice: number;
  qqqPrice: number;
  iwmPrice: number;
  vixLevel: number;
  vixIvr: number;
  putCallRatio: number;
  indexPutCallRatio: number;
  advanceDeclineRatio: number;
  newHighs: number;
  newLows: number;
  tenYearYield: number;
  fedFundsRate: number;
  sectorChanges: Record<string, number>;
  capturedAt?: Date;
}

export interface MarketSnapshotRecord {
  id: string;
  capturedAt: Date;
  spyPrice: number;
  qqqPrice: number;
  vixLevel: number;
  vixIvr: number;
  putCallRatio: number;
  marketRegime: string;
  breadthScore: number;
  data: Record<string, unknown>;
}

export function classifyRegime(input: MarketSnapshotInput) {
  if (input.vixLevel >= 30) return "HIGH_VOLATILITY";
  if (input.advanceDeclineRatio >= 2.0 && input.putCallRatio < 0.85) return "TRENDING_UP";
  if (input.advanceDeclineRatio <= 0.5 && input.putCallRatio > 1.10) return "TRENDING_DOWN";
  return "RANGING";
}

export function computeBreadthScore(input: MarketSnapshotInput) {
  const adrScore = Math.min(100, Math.max(0, (input.advanceDeclineRatio - 0.5) * 100));
  const totalHighLow = input.newHighs + input.newLows;
  const highLowScore = totalHighLow > 0 ? Math.min(100, (input.newHighs / totalHighLow) * 100) : 50;
  const putCallScore = Math.min(100, Math.max(0, (1.2 - input.putCallRatio) * 500));
  const vixScore = Math.min(100, Math.max(0, (30 - input.vixLevel) * (100 / 15)));
  return Math.round(adrScore * 0.30 + highLowScore * 0.25 + putCallScore * 0.25 + vixScore * 0.20);
}

export async function captureMarketSnapshot(input: MarketSnapshotInput): Promise<MarketSnapshotRecord> {
  const capturedAt = input.capturedAt ?? new Date();
  const marketRegime = classifyRegime(input);
  const breadthScore = computeBreadthScore(input);

  const snapshot = await db.marketSnapshot.create({
    data: {
      capturedAt,
      spyPrice: input.spyPrice,
      qqqPrice: input.qqqPrice,
      iwmPrice: input.iwmPrice,
      vixLevel: input.vixLevel,
      vixIvr: input.vixIvr,
      putCallRatio: input.putCallRatio,
      marketRegime,
      breadthScore,
      data: {
        indexPutCallRatio: input.indexPutCallRatio,
        advanceDeclineRatio: input.advanceDeclineRatio,
        newHighs: input.newHighs,
        newLows: input.newLows,
        tenYearYield: input.tenYearYield,
        fedFundsRate: input.fedFundsRate,
        sectorChanges: input.sectorChanges,
      },
    },
  });

  return {
    id: snapshot.id,
    capturedAt: snapshot.capturedAt,
    spyPrice: snapshot.spyPrice,
    qqqPrice: snapshot.qqqPrice,
    vixLevel: snapshot.vixLevel,
    vixIvr: snapshot.vixIvr,
    putCallRatio: snapshot.putCallRatio,
    marketRegime: snapshot.marketRegime,
    breadthScore: snapshot.breadthScore,
    data: snapshot.data ?? {},
  };
}

const TRADIER_BASE = process.env.TRADIER_ENV === "sandbox"
  ? "https://sandbox.tradier.com/v1"
  : "https://api.tradier.com/v1";

export async function fetchMarketData(): Promise<MarketSnapshotInput | null> {
  if (!process.env.TRADIER_ACCESS_TOKEN) return null;

  try {
    const tickers = "SPY,QQQ,IWM,VIX,XLK,XLF,XLE,XLV,XLI,XLU,XLB,XLRE,XLC,XLP,XLY";
    const res = await fetch(`${TRADIER_BASE}/markets/quotes?symbols=${tickers}&greeks=false`, {
      headers: {
        Authorization: `Bearer ${process.env.TRADIER_ACCESS_TOKEN}`,
        Accept: "application/json",
      },
    });
    if (!res.ok) return null;

    const data = await res.json();
    const rawQuotes = data?.quotes?.quote ?? [];
    const quotes: Record<string, { last: number; prevclose: number }> = {};
    for (const quote of Array.isArray(rawQuotes) ? rawQuotes : [rawQuotes]) {
      quotes[quote.symbol] = { last: Number(quote.last ?? 0), prevclose: Number(quote.prevclose ?? quote.last ?? 0) };
    }

    const pct = (symbol: string) => {
      const quote = quotes[symbol];
      if (!quote?.prevclose) return 0;
      return ((quote.last - quote.prevclose) / quote.prevclose) * 100;
    };

    return {
      spyPrice: quotes.SPY?.last ?? 0,
      qqqPrice: quotes.QQQ?.last ?? 0,
      iwmPrice: quotes.IWM?.last ?? 0,
      vixLevel: quotes.VIX?.last ?? 0,
      vixIvr: 50,
      putCallRatio: 0.90,
      indexPutCallRatio: 1.05,
      advanceDeclineRatio: 1.2,
      newHighs: 80,
      newLows: 20,
      tenYearYield: 4.35,
      fedFundsRate: 5.25,
      sectorChanges: {
        XLK: pct("XLK"),
        XLF: pct("XLF"),
        XLE: pct("XLE"),
        XLV: pct("XLV"),
        XLI: pct("XLI"),
        XLU: pct("XLU"),
        XLB: pct("XLB"),
        XLRE: pct("XLRE"),
        XLC: pct("XLC"),
        XLP: pct("XLP"),
        XLY: pct("XLY"),
      },
    };
  } catch {
    return null;
  }
}
