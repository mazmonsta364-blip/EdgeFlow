import { prisma } from "@/lib/db/client";
import { fetchDarkPool, fetchOptionsFlow } from "@/lib/market-movers/adapters";

export interface SignalSource {
  ticker: string;
  score: number;
  weight: number;
  evidence: string[];
  bias?: "BULLISH" | "BEARISH" | "NEUTRAL";
}

export interface SignalComposite {
  ticker: string;
  direction: "BULLISH" | "BEARISH" | "NEUTRAL";
  overallScore: number;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  sourceBreakdown: {
    optionsFlow: number;
    congress: number;
    insider: number;
    darkPool: number;
    sector: number;
  };
  evidence: string[];
  metadata: Record<string, unknown>;
}

const SOURCE_WEIGHTS = {
  optionsFlow: 0.35,
  congress: 0.25,
  insider: 0.2,
  darkPool: 0.15,
  sector: 0.05,
};

async function ingestProviderFlow(): Promise<{ optionsFlow: number; darkPool: number }> {
  const [optionsFlow, darkPool] = await Promise.all([
    fetchOptionsFlow(100),
    fetchDarkPool(50),
  ]);

  let optionsCount = 0;
  for (const record of optionsFlow) {
    if (!record.ticker || !record.expiry || record.premium <= 0) continue;
    const detectedAt = new Date(record.executedAt);
    const expirationTime = Date.parse(`${record.expiry}T00:00:00Z`);
    const dte = Number.isFinite(expirationTime)
      ? Math.max(0, Math.ceil((expirationTime - detectedAt.getTime()) / 86_400_000))
      : 0;

    await prisma.optionsFlowEvent.create({
      data: {
        detectedAt: Number.isNaN(detectedAt.getTime()) ? new Date() : detectedAt,
        ticker: record.ticker,
        type: record.isUnusual ? "SWEEP" : "BLOCK",
        optionType: record.type === "put" ? "PUT" : "CALL",
        strike: record.strike,
        expiration: record.expiry,
        dte,
        premium: record.premium,
        contractCount: Math.max(1, Math.round(record.volume || record.openInterest || 1)),
        impliedVol: record.impliedVolatility || null,
        atAsk: record.sentiment === "bullish" ? true : record.sentiment === "bearish" ? false : null,
        sentiment: record.sentiment === "bullish" ? "BULLISH" : record.sentiment === "bearish" ? "BEARISH" : "NEUTRAL",
      },
    });
    optionsCount++;
  }

  let darkPoolCount = 0;
  for (const record of darkPool) {
    if (!record.ticker || record.premium <= 0) continue;
    const detectedAt = new Date(record.executedAt);
    await prisma.darkPoolPrint.create({
      data: {
        detectedAt: Number.isNaN(detectedAt.getTime()) ? new Date() : detectedAt,
        ticker: record.ticker,
        price: record.price,
        shares: Math.max(1, Math.round(record.size || (record.price > 0 ? record.premium / record.price : 1))),
        totalValue: record.premium,
        pctOfDailyVolume: record.isBullish ? 1 : -1,
      },
    });
    darkPoolCount++;
  }

  return { optionsFlow: optionsCount, darkPool: darkPoolCount };
}

interface OptionsFlowInput {
  ticker: string;
  premiumTotal: number;
  bullishPct: number;
  unusualCount: number;
  avgIV: number;
}

export function scoreOptionsFlow(inputs: OptionsFlowInput[]): Map<string, SignalSource> {
  const results = new Map<string, SignalSource>();

  for (const input of inputs) {
    const premiumScore = Math.min(100, Math.round(
      input.premiumTotal <= 0 ? 0 : 20 * Math.log10(input.premiumTotal / 100_000),
    ));
    const sentimentScore = Math.round(Math.abs(input.bullishPct - 0.5) * 200);
    const unusualBonus = Math.min(30, input.unusualCount * 5);
    const score = Math.min(100, Math.max(0, Math.round(
      premiumScore * 0.5 + sentimentScore * 0.3 + unusualBonus * 0.2,
    )));

    const evidence: string[] = [];
    if (input.premiumTotal > 1_000_000) evidence.push(`$${(input.premiumTotal / 1_000_000).toFixed(1)}M in unusual premium`);
    if (input.unusualCount >= 3) evidence.push(`${input.unusualCount} unusual options alerts`);
    if (input.bullishPct >= 0.7) evidence.push(`${Math.round(input.bullishPct * 100)}% bullish flow`);
    if (input.bullishPct <= 0.3) evidence.push(`${Math.round((1 - input.bullishPct) * 100)}% bearish flow`);
    if (input.avgIV > 0.5) evidence.push(`Elevated IV (${Math.round(input.avgIV * 100)}%)`);

    results.set(input.ticker, {
      ticker: input.ticker,
      score,
      weight: SOURCE_WEIGHTS.optionsFlow,
      evidence,
      bias: input.bullishPct >= 0.6 ? "BULLISH" : input.bullishPct <= 0.4 ? "BEARISH" : "NEUTRAL",
    });
  }

  return results;
}

interface CongressInput {
  ticker: string;
  recentTrades: Array<{
    tradeType: "purchase" | "sale";
    amountMid: number;
    daysSinceTransaction: number;
    chamber: "senate" | "house";
  }>;
}

export function scoreCongress(inputs: CongressInput[]): Map<string, SignalSource> {
  const results = new Map<string, SignalSource>();

  for (const input of inputs) {
    let bullishSignal = 0;
    let bearishSignal = 0;
    const evidence: string[] = [];

    for (const trade of input.recentTrades) {
      const recency = Math.max(0, 1 - trade.daysSinceTransaction / 30);
      const chamberWeight = trade.chamber === "senate" ? 1.3 : 1;
      const amountScore = Math.min(90, Math.round(
        trade.amountMid > 0 ? 20 * Math.log10(trade.amountMid / 1000) : 0,
      ));
      const weighted = amountScore * recency * chamberWeight;

      if (trade.tradeType === "purchase") {
        bullishSignal += weighted;
        evidence.push(`${trade.chamber === "senate" ? "Senator" : "House member"} purchased $${(trade.amountMid / 1000).toFixed(0)}K`);
      } else {
        bearishSignal += weighted;
        evidence.push(`${trade.chamber === "senate" ? "Senator" : "House member"} sold $${(trade.amountMid / 1000).toFixed(0)}K`);
      }
    }

    results.set(input.ticker, {
      ticker: input.ticker,
      score: Math.min(100, Math.round(Math.abs(bullishSignal - bearishSignal))),
      weight: SOURCE_WEIGHTS.congress,
      evidence,
      bias: bullishSignal > bearishSignal ? "BULLISH" : bearishSignal > bullishSignal ? "BEARISH" : "NEUTRAL",
    });
  }

  return results;
}

const ROLE_WEIGHTS: Record<string, number> = {
  CEO: 1.5,
  CFO: 1.3,
  COO: 1.2,
  President: 1.2,
  Director: 1,
  VP: 0.8,
  "10%": 0.9,
  Other: 0.7,
};

interface InsiderInput {
  ticker: string;
  trades: Array<{
    tradeType: "P" | "S";
    totalValue: number;
    title: string;
    daysSinceFiling: number;
    ownershipType: "D" | "I";
  }>;
}

export function scoreInsider(inputs: InsiderInput[]): Map<string, SignalSource> {
  const results = new Map<string, SignalSource>();

  for (const input of inputs) {
    let buySignal = 0;
    let sellSignal = 0;
    const evidence: string[] = [];

    for (const trade of input.trades) {
      const recency = Math.max(0, 1 - trade.daysSinceFiling / 30);
      const roleWeight = ROLE_WEIGHTS[trade.title] ?? ROLE_WEIGHTS.Other;
      const ownershipWeight = trade.ownershipType === "D" ? 1.2 : 0.8;
      const valueScore = Math.min(80, Math.round(
        trade.totalValue > 0 ? 15 * Math.log10(trade.totalValue / 10_000) : 0,
      ));
      const weighted = valueScore * recency * roleWeight * ownershipWeight;

      if (trade.tradeType === "P") {
        buySignal += weighted;
        evidence.push(`${trade.title || "Insider"} purchased $${(trade.totalValue / 1000).toFixed(0)}K`);
      } else {
        sellSignal += weighted;
        evidence.push(`${trade.title || "Insider"} sold $${(trade.totalValue / 1000).toFixed(0)}K`);
      }
    }

    const raw = buySignal > sellSignal ? Math.abs(buySignal - sellSignal) : Math.abs(buySignal - sellSignal) * 0.5;
    results.set(input.ticker, {
      ticker: input.ticker,
      score: Math.min(100, Math.round(raw)),
      weight: SOURCE_WEIGHTS.insider,
      evidence,
      bias: buySignal > sellSignal ? "BULLISH" : sellSignal > buySignal ? "BEARISH" : "NEUTRAL",
    });
  }

  return results;
}

interface DarkPoolInput {
  ticker: string;
  prints: Array<{
    premium: number;
    isBullish: boolean;
    hoursAgo: number;
  }>;
}

export function scoreDarkPool(inputs: DarkPoolInput[]): Map<string, SignalSource> {
  const results = new Map<string, SignalSource>();

  for (const input of inputs) {
    let bullishPremium = 0;
    let bearishPremium = 0;
    let totalPremium = 0;

    for (const print of input.prints) {
      const recency = Math.max(0, 1 - print.hoursAgo / 48);
      const weighted = print.premium * recency;
      totalPremium += print.premium;
      if (print.isBullish) bullishPremium += weighted;
      else bearishPremium += weighted;
    }

    const activePremium = bullishPremium + bearishPremium;
    const score = Math.min(100, Math.round(totalPremium > 0 ? (Math.abs(bullishPremium - bearishPremium) / totalPremium) * 100 : 0));
    const evidence: string[] = [];
    if (totalPremium > 500_000) evidence.push(`$${(totalPremium / 1_000_000).toFixed(1)}M dark pool volume`);
    if (activePremium > 0) {
      const leader = bullishPremium >= bearishPremium ? bullishPremium : bearishPremium;
      evidence.push(`${Math.round((leader / activePremium) * 100)}% ${bullishPremium >= bearishPremium ? "bullish" : "bearish"} dark pool prints`);
    }

    results.set(input.ticker, {
      ticker: input.ticker,
      score,
      weight: SOURCE_WEIGHTS.darkPool,
      evidence,
      bias: bullishPremium > bearishPremium ? "BULLISH" : bearishPremium > bullishPremium ? "BEARISH" : "NEUTRAL",
    });
  }

  return results;
}

export function buildComposite(
  ticker: string,
  optionsFlow: SignalSource | null,
  congress: SignalSource | null,
  insider: SignalSource | null,
  darkPool: SignalSource | null,
  sectorScore = 0,
): SignalComposite {
  const scores = {
    optionsFlow: optionsFlow?.score ?? 0,
    congress: congress?.score ?? 0,
    insider: insider?.score ?? 0,
    darkPool: darkPool?.score ?? 0,
    sector: sectorScore,
  };

  const overallScore = Math.round(
    scores.optionsFlow * SOURCE_WEIGHTS.optionsFlow +
    scores.congress * SOURCE_WEIGHTS.congress +
    scores.insider * SOURCE_WEIGHTS.insider +
    scores.darkPool * SOURCE_WEIGHTS.darkPool +
    scores.sector * SOURCE_WEIGHTS.sector,
  );

  const directionalSources = [optionsFlow, congress, insider, darkPool].filter((source): source is SignalSource => Boolean(source));
  const bullishWeight = directionalSources
    .filter((source) => source.bias === "BULLISH")
    .reduce((sum, source) => sum + source.score * source.weight, 0);
  const bearishWeight = directionalSources
    .filter((source) => source.bias === "BEARISH")
    .reduce((sum, source) => sum + source.score * source.weight, 0);
  const direction = Math.max(bullishWeight, bearishWeight) < 8
    ? "NEUTRAL"
    : bullishWeight >= bearishWeight
      ? "BULLISH"
      : "BEARISH";
  const confidence = overallScore >= 75 ? "HIGH" : overallScore >= 50 ? "MEDIUM" : "LOW";
  const evidence = [
    ...(optionsFlow?.evidence ?? []),
    ...(congress?.evidence ?? []),
    ...(insider?.evidence ?? []),
    ...(darkPool?.evidence ?? []),
  ].slice(0, 8);

  return {
    ticker,
    direction,
    overallScore,
    confidence,
    sourceBreakdown: scores,
    evidence,
    metadata: {
      sourceCount: [optionsFlow, congress, insider, darkPool].filter((source) => source && source.score > 0).length,
    },
  };
}

export async function runSignalEngine(): Promise<{ signalsGenerated: number; ingested: { optionsFlow: number; darkPool: number } }> {
  const ingested = await ingestProviderFlow();
  const lookbackDays = 7;
  const since = new Date(Date.now() - lookbackDays * 86_400_000);
  const expiresAt = new Date(Date.now() + 24 * 3_600_000);

  const [optionsEvents, darkPoolPrints, snapshots] = await Promise.all([
    prisma.optionsFlowEvent.findMany({
      where: { detectedAt: { gte: since } },
      select: { ticker: true, premium: true, sentiment: true, type: true, optionType: true, impliedVol: true },
    }).catch(() => []),
    prisma.darkPoolPrint.findMany({
      where: { detectedAt: { gte: since } },
      select: { ticker: true, totalValue: true, pctOfDailyVolume: true, detectedAt: true },
    }).catch(() => []),
    prisma.marketMoverSnapshot.findMany({
      where: { date: { gte: since } },
      select: { ticker: true, congressScore: true, institutionalScore: true, flowScore: true },
    }).catch(() => []),
  ]);

  const tickers = new Set([
    ...optionsEvents.map((event) => event.ticker),
    ...darkPoolPrints.map((print) => print.ticker),
    ...snapshots.map((snapshot) => snapshot.ticker),
  ]);

  let signalsGenerated = 0;
  const today = new Date().toISOString().slice(0, 10);

  for (const ticker of tickers) {
    const tickerOptions = optionsEvents.filter((event) => event.ticker === ticker);
    const tickerDarkPool = darkPoolPrints.filter((print) => print.ticker === ticker);
    const tickerSnapshots = snapshots.filter((snapshot) => snapshot.ticker === ticker);
    const bullishCount = tickerOptions.filter((event) => event.sentiment === "BULLISH" || event.optionType === "CALL").length;

    const optionsInput: OptionsFlowInput = {
      ticker,
      premiumTotal: tickerOptions.reduce((sum, event) => sum + (event.premium ?? 0), 0),
      bullishPct: tickerOptions.length > 0 ? bullishCount / tickerOptions.length : 0.5,
      unusualCount: tickerOptions.filter((event) => event.type === "SWEEP" || event.type === "BLOCK").length,
      avgIV: tickerOptions.length > 0
        ? tickerOptions.reduce((sum, event) => sum + (event.impliedVol ?? 0), 0) / tickerOptions.length
        : 0,
    };

    const dpInput: DarkPoolInput = {
      ticker,
      prints: tickerDarkPool.map((print) => ({
        premium: print.totalValue ?? 0,
        isBullish: (print.pctOfDailyVolume ?? 0) >= 0,
        hoursAgo: (Date.now() - print.detectedAt.getTime()) / 3_600_000,
      })),
    };

    const snapshot = tickerSnapshots.sort((a, b) => (b.flowScore ?? 0) - (a.flowScore ?? 0))[0];
    const optionsScore = scoreOptionsFlow([optionsInput]).get(ticker) ?? null;
    const darkPoolScore = scoreDarkPool([dpInput]).get(ticker) ?? null;
    const congressScore = snapshot?.congressScore
      ? { ticker, score: snapshot.congressScore, weight: SOURCE_WEIGHTS.congress, evidence: [`Congress score ${snapshot.congressScore}/100`], bias: "NEUTRAL" as const }
      : null;
    const insiderScore = snapshot?.institutionalScore
      ? { ticker, score: snapshot.institutionalScore, weight: SOURCE_WEIGHTS.insider, evidence: [`Institutional score ${snapshot.institutionalScore}/100`], bias: "NEUTRAL" as const }
      : null;

    const composite = buildComposite(ticker, optionsScore, congressScore, insiderScore, darkPoolScore, snapshot?.flowScore ?? 0);
    const strongestSourceScore = Math.max(
      composite.sourceBreakdown.optionsFlow,
      composite.sourceBreakdown.congress,
      composite.sourceBreakdown.insider,
      composite.sourceBreakdown.darkPool,
      composite.sourceBreakdown.sector,
    );
    if (composite.overallScore < 20 && strongestSourceScore < 70) continue;

    await prisma.marketMoverSignal.upsert({
      where: { id: `${ticker}-${today}` },
      update: {
        direction: composite.direction,
        overallScore: composite.overallScore,
        sourceBreakdown: composite.sourceBreakdown,
        confidence: composite.confidence,
        metadata: { ...composite.metadata, evidence: composite.evidence },
        expiresAt,
      },
      create: {
        id: `${ticker}-${today}`,
        ticker,
        direction: composite.direction,
        overallScore: composite.overallScore,
        sourceBreakdown: composite.sourceBreakdown,
        signalType: "SMART_MONEY",
        confidence: composite.confidence,
        dataWindowDays: lookbackDays,
        expiresAt,
        metadata: { ...composite.metadata, evidence: composite.evidence },
      },
    });

    signalsGenerated++;
  }

  return { signalsGenerated, ingested };
}
