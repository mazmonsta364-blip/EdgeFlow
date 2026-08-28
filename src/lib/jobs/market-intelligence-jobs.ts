// ============================================================
// EdgeFlow Market Intelligence Network™ — Scheduled Jobs
// lib/jobs/market-intelligence-jobs.ts
// ============================================================
// Three job tiers, matched to how often each source actually
// updates (see the SCHEDULED JOB PLAN comment block in
// schema-market-intelligence.prisma for the full rationale).
//
// Deployment: Vercel Cron, or any scheduler that can hit these
// as authenticated HTTP endpoints / invoke these as functions.
//
// vercel.json:
// {
//   "crons": [
//     { "path": "/api/jobs/nightly-intelligence",  "schedule": "0 6 * * *"  },
//     { "path": "/api/jobs/intraday-flow",          "schedule": "*/15 13-20 * * 1-5" },
//     { "path": "/api/jobs/market-close-rollup",    "schedule": "20 20 * * 1-5" }
//   ]
// }
// (cron times in UTC: 6:00 UTC ≈ 1:00 AM ET nightly run;
//  13:00–20:00 UTC ≈ 9:00 AM–4:00 PM ET intraday window;
//  20:20 UTC ≈ 4:20 PM ET, after close+settlement)
// ============================================================

import { buildMarketIntelligenceBundle, toSnapshotFields } from "@/lib/market-intelligence.utils";
import { prisma } from "@/lib/db/client";

// ─────────────────────────────────────────────────────────────
// JOB AUTH — shared secret for cron-triggered endpoints
// ─────────────────────────────────────────────────────────────

export function verifyJobAuth(req: Request): boolean {
  const auth = req.headers.get("authorization");
  return auth === `Bearer ${process.env.EDGEFLOW_CRON_SECRET}`;
}

// ─────────────────────────────────────────────────────────────
// TIER 1 — NIGHTLY (1:00 AM ET)
// Congressional, insider, 13F, pension. None of these change
// intraday, so this is the only run they need per day.
// ─────────────────────────────────────────────────────────────

export async function runNightlyIntelligenceJob() {
  const startedAt = Date.now();
  const results = { congressional: 0, insider: 0, institutional: 0, pension: 0, errors: [] as string[] };

  try {
    results.congressional = await syncCongressionalTrades();
  } catch (err) {
    results.errors.push(`congressional: ${String(err)}`);
    console.error("[NightlyJob] Congressional sync failed:", err);
  }

  try {
    results.insider = await syncInsiderActivity();
  } catch (err) {
    results.errors.push(`insider: ${String(err)}`);
    console.error("[NightlyJob] Insider sync failed:", err);
  }

  try {
    results.institutional = await syncInstitutionalHoldings();
  } catch (err) {
    results.errors.push(`institutional: ${String(err)}`);
    console.error("[NightlyJob] Institutional sync failed:", err);
  }

  try {
    results.pension = await syncPensionFlow();
  } catch (err) {
    results.errors.push(`pension: ${String(err)}`);
    console.error("[NightlyJob] Pension sync failed:", err);
  }

  console.info(
    `[NightlyJob] Complete in ${Date.now() - startedAt}ms — ` +
    `congress:${results.congressional} insider:${results.insider} ` +
    `13F:${results.institutional} pension:${results.pension} ` +
    `errors:${results.errors.length}`
  );

  return results;
}

async function syncCongressionalTrades(): Promise<number> {
  // TODO Phase 8A-data: call Quiver Quant API, upsert into
  // CongressionalTrade. Dedup key: representative + ticker +
  // transactionDate (a rep can file multiple trades same day).
  //
  // const trades = await quiverClient.getRecentCongressTrades();
  // for (const t of trades) {
  //   await prisma.congressionalTrade.upsert({
  //     where: { representative_ticker_transactionDate: {...} },
  //     create: { ...t, dataSource: "QUIVER_QUANT" },
  //     update: { ...t },
  //   });
  // }
  return 0; // placeholder count
}

async function syncInsiderActivity(): Promise<number> {
  // TODO Phase 8A-data: pull SEC EDGAR Form 4 full-text search
  // or XBRL feed. dataSource: "SEC_EDGAR" (primary source of
  // record — no secondary needed, EDGAR is authoritative).
  return 0;
}

async function syncInstitutionalHoldings(): Promise<number> {
  // TODO Phase 8A-data: pull 13F data, cross-reference with
  // WhaleWisdom for enrichment (fund categorization, "smart
  // money" tagging). dataSource: "SEC_EDGAR" primary,
  // "WHALE_WISDOM" for enriched fields.
  return 0;
}

async function syncPensionFlow(): Promise<number> {
  // TODO Phase 8A-data: pension funds file as 13F filers too —
  // same SEC EDGAR pipeline, filtered to a known list of public
  // pension fund CIK numbers (CalPERS, CalSTRS, NY Common, etc.)
  return 0;
}

// ─────────────────────────────────────────────────────────────
// TIER 2 — INTRADAY, EVERY 15-30 MIN (market hours only)
// Options flow and dark pool — these are the only sources that
// actually change meaningfully within a trading day.
// ─────────────────────────────────────────────────────────────

export async function runIntradayFlowJob() {
  const startedAt = Date.now();

  if (!isMarketHours()) {
    console.info("[IntradayJob] Outside market hours, skipping.");
    return { skipped: true };
  }

  const results = { optionsFlow: 0, darkPool: 0, errors: [] as string[] };

  try {
    results.optionsFlow = await syncOptionsFlow();
  } catch (err) {
    results.errors.push(`optionsFlow: ${String(err)}`);
    console.error("[IntradayJob] Options flow sync failed:", err);
  }

  try {
    results.darkPool = await syncDarkPoolPrints();
  } catch (err) {
    results.errors.push(`darkPool: ${String(err)}`);
    console.error("[IntradayJob] Dark pool sync failed:", err);
  }

  console.info(
    `[IntradayJob] Complete in ${Date.now() - startedAt}ms — ` +
    `flow:${results.optionsFlow} darkPool:${results.darkPool} errors:${results.errors.length}`
  );

  return results;
}

function isMarketHours(): boolean {
  const now = new Date();
  const et = new Date(now.toLocaleString("en-US", { timeZone: "America/New_York" }));
  const day = et.getDay();
  if (day === 0 || day === 6) return false; // weekend

  const minutes = et.getHours() * 60 + et.getMinutes();
  return minutes >= 9 * 60 + 30 && minutes <= 16 * 60; // 9:30 AM - 4:00 PM ET
}

async function syncOptionsFlow(): Promise<number> {
  // TODO Phase 5: Unusual Whales API poll for new sweeps/blocks
  // since last run. dataSource: "UNUSUAL_WHALES".
  return 0;
}

async function syncDarkPoolPrints(): Promise<number> {
  // TODO Phase 5: FINRA ADF/TRF feed via provider.
  // dataSource: "UNUSUAL_WHALES" (most retail-facing providers
  // bundle dark pool + options flow under one feed/key).
  return 0;
}

// ─────────────────────────────────────────────────────────────
// TIER 3 — MARKET CLOSE ROLLUP (4:20 PM ET, after settlement)
// Computes sector rotation, then aggregates everything into
// MarketMoverSnapshot. Runs LAST — depends on Tier 1 and Tier 2
// data already having landed for the day.
// ─────────────────────────────────────────────────────────────

export async function runMarketCloseRollupJob() {
  const startedAt = Date.now();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const results = { sectorsComputed: 0, tickersSnapshotted: 0, errors: [] as string[] };

  try {
    results.sectorsComputed = await computeSectorRotation();
  } catch (err) {
    results.errors.push(`sectorRotation: ${String(err)}`);
    console.error("[CloseRollupJob] Sector rotation failed:", err);
  }

  try {
    results.tickersSnapshotted = await aggregateMarketMoverSnapshots(today);
  } catch (err) {
    results.errors.push(`snapshotAggregation: ${String(err)}`);
    console.error("[CloseRollupJob] Snapshot aggregation failed:", err);
  }

  console.info(
    `[CloseRollupJob] Complete in ${Date.now() - startedAt}ms — ` +
    `sectors:${results.sectorsComputed} tickers:${results.tickersSnapshotted} errors:${results.errors.length}`
  );

  return results;
}

async function computeSectorRotation(): Promise<number> {
  // TODO Phase 5: pull sector ETF closes (XLK, XLF, XLE, XLV, etc.)
  // vs SPY, compute relative strength, write SectorRotationSnapshot
  // rows. dataSource: "POLYGON".
  return 0;
}

/**
 * The actual fix for review item #2 in practice: this is where
 * a computed bundle's confidence gets written into the DB row,
 * not just returned from the utility function and discarded.
 */
async function aggregateMarketMoverSnapshots(date: Date): Promise<number> {
  // Find every ticker that had ANY intelligence activity today —
  // across all five raw tables — so we only snapshot tickers with
  // real data rather than writing empty rows for the whole market.
  const [congressTickers, insiderTickers, holdingTickers, flowTickers, darkPoolTickers] =
    await Promise.all([
      prisma.congressionalTrade.findMany({ where: { disclosureDate: { gte: date } }, select: { ticker: true }, distinct: ["ticker"] }),
      prisma.insiderActivity.findMany({ where: { filingDate: { gte: date } }, select: { ticker: true }, distinct: ["ticker"] }),
      prisma.institutionalHolding.findMany({ where: { filingDate: { gte: date } }, select: { ticker: true }, distinct: ["ticker"] }),
      prisma.optionsFlowEvent.findMany({ where: { detectedAt: { gte: date } }, select: { ticker: true }, distinct: ["ticker"] }),
      prisma.darkPoolPrint.findMany({ where: { detectedAt: { gte: date } }, select: { ticker: true }, distinct: ["ticker"] }),
    ]);

  const tickers = new Set([
    ...congressTickers.map(t => t.ticker),
    ...insiderTickers.map(t => t.ticker),
    ...holdingTickers.map(t => t.ticker),
    ...flowTickers.map(t => t.ticker),
    ...darkPoolTickers.map(t => t.ticker),
  ]);

  let count = 0;

  for (const ticker of tickers) {
    const inputs = await gatherInputsForTicker(ticker, date);
    const bundle = buildMarketIntelligenceBundle({ ticker, ...inputs });
    const snapshotFields = toSnapshotFields(bundle);

    await prisma.marketMoverSnapshot.upsert({
      where: { ticker_date: { ticker, date } },
      create: {
        ticker,
        date,
        ...snapshotFields,
        congressionalBuyCount30d:  inputs.congressional.buyCount30d,
        congressionalSellCount30d: inputs.congressional.sellCount30d,
        insiderBuyCount30d:        inputs.insider.buyCount30d,
        insiderSellCount30d:       inputs.insider.sellCount30d,
        insiderNetValue30d:        inputs.insider.netValue30d,
        institutionalNewPositions90d:    inputs.institutional.newPositions90d,
        institutionalClosedPositions90d: inputs.institutional.closedPositions90d,
        unusualCallVolume5d: inputs.flow.unusualCallVolume5d,
        unusualPutVolume5d:  inputs.flow.unusualPutVolume5d,
        callPutRatio5d:      inputs.flow.callPutRatio5d,
        netPremiumFlow5d:    inputs.flow.netPremiumFlow5d,
        darkPoolNetValue5d:  inputs.flow.darkPoolNetValue5d,
        largestPrintPct5d:   inputs.flow.largestDarkPoolPrintPct5d,
      },
      update: { ...snapshotFields },
    });

    count++;
  }

  return count;
}

/** Pulls the last 30/90/5-day windows needed by the scoring functions for one ticker. */
async function gatherInputsForTicker(ticker: string, asOf: Date) {
  const days = (n: number) => new Date(asOf.getTime() - n * 24 * 60 * 60 * 1000);

  const [congressBuys, congressSells, insiderTrades, holdings, flowEvents, darkPoolPrints] =
    await Promise.all([
      prisma.congressionalTrade.count({ where: { ticker, direction: "BUY",  disclosureDate: { gte: days(30) } } }),
      prisma.congressionalTrade.count({ where: { ticker, direction: "SELL", disclosureDate: { gte: days(30) } } }),
      prisma.insiderActivity.findMany({ where: { ticker, filingDate: { gte: days(30) } } }),
      prisma.institutionalHolding.findMany({ where: { ticker, filingDate: { gte: days(90) } } }),
      prisma.optionsFlowEvent.findMany({ where: { ticker, detectedAt: { gte: days(5) } } }),
      prisma.darkPoolPrint.findMany({ where: { ticker, detectedAt: { gte: days(5) } } }),
    ]);

  const insiderBuys  = insiderTrades.filter(t => t.direction === "BUY");
  const insiderSells = insiderTrades.filter(t => t.direction === "SELL");
  const insiderNetValue = insiderTrades.reduce(
    (sum, t) => sum + (t.direction === "BUY" ? 1 : -1) * (t.totalValue ?? 0), 0
  );
  const hasCSuiteDiscretionaryBuy = insiderBuys.some(
    t => !t.isPlanTrade && ["CEO", "CFO"].includes(t.role)
  );

  const newPositions    = holdings.filter(h => h.isNewPosition).length;
  const closedPositions = holdings.filter(h => h.isClosedPosition).length;

  const callFlow = flowEvents.filter(e => e.optionType === "CALL");
  const putFlow  = flowEvents.filter(e => e.optionType === "PUT");
  const netPremiumFlow =
    callFlow.reduce((s, e) => s + e.premium, 0) - putFlow.reduce((s, e) => s + e.premium, 0);

  const darkPoolNetValue = darkPoolPrints.reduce((s, p) => s + p.totalValue, 0);
  const largestPrintPct  = darkPoolPrints.reduce((max, p) => Math.max(max, p.pctOfDailyVolume ?? 0), 0);

  return {
    congressional: { buyCount30d: congressBuys, sellCount30d: congressSells },
    insider: {
      buyCount30d: insiderBuys.length,
      sellCount30d: insiderSells.length,
      netValue30d: insiderNetValue,
      hasCSuiteDiscretionaryBuy,
    },
    institutional: {
      newPositions90d: newPositions,
      closedPositions90d: closedPositions,
      netSharesChangePct90d: null, // TODO: compute from holdings deltas once enough history exists
    },
    flow: {
      unusualCallVolume5d: callFlow.length,
      unusualPutVolume5d: putFlow.length,
      callPutRatio5d: putFlow.length > 0 ? callFlow.length / putFlow.length : null,
      netPremiumFlow5d: netPremiumFlow,
      darkPoolNetValue5d: darkPoolNetValue,
      largestDarkPoolPrintPct5d: largestPrintPct,
    },
  };
}
