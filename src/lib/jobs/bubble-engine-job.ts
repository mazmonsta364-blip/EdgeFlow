// ============================================================
// EdgeFlow Market Cycle Intelligence™ — Nightly Bubble Job
// lib/jobs/bubble-engine-job.ts
// ============================================================
// Called by the nightly job AFTER MarketMoverSnapshot lands.
// Produces one BubbleSnapshot row per day and fires CycleEvents
// when the stage changes or thresholds are crossed.
//
// Add to vercel.json crons:
//   { "path": "/api/jobs/bubble-engine", "schedule": "30 6 * * *" }
// (30 min after nightly-intelligence, so MoverSnapshots exist)
// ============================================================

import {
  computeBubbleProbability,
  classifyCycleStage,
  scoreAnalogSimilarity,
  computeRiskAdjustment,
  buildCycleNarrative,
  type FeatureVector,
  HISTORICAL_ANALOG_SEEDS,
} from "@/lib/bubble-engine";
import { prisma } from "@/lib/db/client";

// ─────────────────────────────────────────────────────────────
// SEED ANALOGS (idempotent — run once or re-run safely)
// ─────────────────────────────────────────────────────────────

export async function seedHistoricalAnalogs(): Promise<number> {
  let count = 0;
  for (const seed of HISTORICAL_ANALOG_SEEDS) {
    const forwardReturn1m = "forwardReturn1m" in seed ? seed.forwardReturn1m as number : null;
    const forwardReturn3m = "forwardReturn3m" in seed ? seed.forwardReturn3m as number : null;

    await prisma.historicalAnalog.upsert({
      where: { name: seed.name },
      create: {
        name:             seed.name,
        startDate:        new Date(seed.startDate),
        endDate:          new Date(seed.endDate),
        assetClass:       seed.assetClass,
        description:      seed.description,
        // Typed columns — NOT buried in features JSON
        cycleStage:       seed.cycleStage as any,
        forwardReturn1m,
        forwardReturn3m,
        forwardReturn12m: seed.forwardReturn12m ?? null,
        // Feature vector stays in JSON — it's a flexible bag of heat scores
        features: seed.features as any,
      },
      update: {
        features:         seed.features as any,
        description:      seed.description,
        cycleStage:       seed.cycleStage as any,
        forwardReturn1m,
        forwardReturn3m,
        forwardReturn12m: seed.forwardReturn12m ?? null,
      },
    });
    count++;
  }
  console.info(`[BubbleJob] ${count} historical analogs seeded`);
  return count;
}

// ─────────────────────────────────────────────────────────────
// FEATURE EXTRACTION
// Pulls today's market readings from MarketMoverSnapshot and
// whatever macro data is available, normalizes them to 0-100.
// In production, macro inputs (rates, M2, etc.) come from
// Polygon or FRED. For Phase 8B, they're placeholder stubs
// marked TODO — the engine and schema are live; only the data
// wiring is deferred.
// ─────────────────────────────────────────────────────────────

async function extractCurrentFeatures(asOf: Date): Promise<FeatureVector> {
  // ── Options flow from MarketMoverSnapshot (SPY = market proxy) ──
  const moverSnapshot = await prisma.marketMoverSnapshot.findFirst({
    where: {
      ticker: "SPY",
      date: {
        gte: new Date(asOf.getTime() - 24 * 60 * 60 * 1000),
        lte: asOf,
      },
    },
    orderBy: { date: "desc" },
  });

  // Options sentiment: low put/call ratio = bullish/complacent (higher heat)
  const callPutRatio = moverSnapshot?.callPutRatio5d ?? 1.0;
  const putCallHeat  = Math.round(Math.max(0, 100 - ((callPutRatio - 0.5) / 1.5) * 100));
  const flowHeat     = Math.round((moverSnapshot?.flowScore ?? 50));

  // Placeholder feature values — replace with real API calls in Phase 8A-data
  // Each value is a 0-100 "heat" percentile vs long-run history.
  // Comments show what data source to use for each.
  return {
    // Valuation — TODO: Polygon financials or Quandl MULTPL
    peRatioHeat:       75, // Shiller CAPE, current vs long-run distribution
    psRatioHeat:       78,
    evEbitdaHeat:      72,
    buffettIndicator:  76, // Wilshire 5000 / GDP

    // Technical — TODO: Polygon price data
    pctAbove200maHeat: 68,
    rsiSpHeat:         65,
    breadthHeat:       55,
    momentumHeat:      70,
    accelerationHeat:  62,

    // Sentiment — options flow from MarketMoverSnapshot + TODO: CNN F&G
    retailOptionsHeat: flowHeat,
    putCallRatioHeat:  putCallHeat,
    socialMentionHeat: 72, // TODO: social media API or Google Trends
    fearGreedHeat:     68, // TODO: CNN Fear & Greed API

    // Macro — TODO: FRED API for rates, M2, credit spreads
    rateHeat:          74, // 10-year yield vs long-run avg
    liquidityHeat:     48, // M2 growth rate (INVERTED)
    creditSpreadHeat:  40, // HY spreads (INVERTED)
    yieldCurveHeat:    60, // 10y-2y spread (INVERTED for inversion depth)

    // Funding / Speculation — TODO: IPO data from Polygon
    ipoVolumeHeat:     55,
    marginDebtHeat:    68, // FINRA margin debt
    spac_Heat:         22,
    vcFundingHeat:     60, // Crunchbase or PitchBook

    asOf,
    dataCompleteness: 0.65, // ~65% of features from real data in Phase 8B
  };
}

// ─────────────────────────────────────────────────────────────
// MAIN JOB
// ─────────────────────────────────────────────────────────────

export async function runBubbleEngineJob(date?: Date): Promise<{
  snapshotId:       string;
  bubbleScore:      number;
  stage:            string;
  topAnalog:        string | null;
  topSimilarity:    number | null;
  riskMultiplier:   number;
  eventsEmitted:    number;
}> {
  const asOf = date ?? new Date();
  asOf.setHours(0, 0, 0, 0);

  const startedAt = Date.now();

  // 1. Extract features
  const features = await extractCurrentFeatures(asOf);

  // 2. Compute bubble probability
  const bubble = computeBubbleProbability(features);

  // 3. Classify cycle stage
  const cycle = classifyCycleStage(features, bubble);

  // 4. Load all historical analogs from DB and score similarity
  const storedAnalogs = await prisma.historicalAnalog.findMany();
  const analogResults = storedAnalogs.map(a => scoreAnalogSimilarity(features, {
    id:              a.id,
    name:            a.name,
    features:        a.features as Partial<FeatureVector>,
    // Read from proper typed columns, not from features JSON
    cycleStage:      (a as any).cycleStage   ?? undefined,
    forwardReturn1m:  (a as any).forwardReturn1m  ?? undefined,
    forwardReturn3m:  (a as any).forwardReturn3m  ?? undefined,
    forwardReturn12m: (a as any).forwardReturn12m ?? undefined,
  })).sort((a, b) => b.similarity - a.similarity);

  const topAnalog = analogResults[0] ?? null;

  // 5. Compute risk adjustment
  const risk = computeRiskAdjustment(cycle.stage, bubble.score, 1.0);

  // 6. Build narrative
  const narrative = buildCycleNarrative(cycle, bubble, topAnalog, risk);

  // 7. Fetch previous snapshot to detect events
  const previousSnapshot = await prisma.bubbleSnapshot.findFirst({
    orderBy: { date: "desc" },
    where: { date: { lt: asOf } },
  });

  // 8. Write BubbleSnapshot (upsert — safe to re-run)
  const snapshot = await prisma.bubbleSnapshot.upsert({
    where: { date: asOf },
    create: {
      date:             asOf,
      bubbleProbability: bubble.score,
      valuationScore:   bubble.valuationScore,
      technicalScore:   bubble.technicalScore,
      sentimentScore:   bubble.sentimentScore,
      momentumScore:    bubble.momentumScore,
      macroScore:       bubble.macroScore,
      fundingScore:     bubble.fundingScore,
      cycleStage:       cycle.stage as any,
      cycleStageConfidence: cycle.confidence,
      topAnalogName:    topAnalog?.analogName ?? null,
      topAnalogSimilarity: topAnalog?.similarity ?? null,
      riskMultiplier:   risk.multiplier,
      suggestedRiskPct: risk.suggestedRiskPct,
      baselineRiskPct:  1.0,
      aiNarrative:      [
        narrative.headline,
        narrative.stageSentence,
        narrative.bubbleSentence,
        narrative.analogSentence,
        narrative.riskSentence,
      ].filter(Boolean).join(" "),
    },
    update: {
      bubbleProbability: bubble.score,
      valuationScore:   bubble.valuationScore,
      technicalScore:   bubble.technicalScore,
      sentimentScore:   bubble.sentimentScore,
      momentumScore:    bubble.momentumScore,
      macroScore:       bubble.macroScore,
      fundingScore:     bubble.fundingScore,
      cycleStage:       cycle.stage as any,
      cycleStageConfidence: cycle.confidence,
      topAnalogName:    topAnalog?.analogName ?? null,
      topAnalogSimilarity: topAnalog?.similarity ?? null,
      riskMultiplier:   risk.multiplier,
      suggestedRiskPct: risk.suggestedRiskPct,
      aiNarrative:      [
        narrative.headline,
        narrative.stageSentence,
        narrative.bubbleSentence,
        narrative.analogSentence,
        narrative.riskSentence,
      ].filter(Boolean).join(" "),
    },
  });

  // 9. Write AnalogMatch rows
  await prisma.analogMatch.deleteMany({ where: { snapshotId: snapshot.id } });
  await prisma.analogMatch.createMany({
    data: analogResults.map(r => ({
      snapshotId:         snapshot.id,
      historicalAnalogId: r.analogId,
      similarity:         r.similarity,
      valuationSim:       r.valuationSim,
      technicalSim:       r.technicalSim,
      sentimentSim:       r.sentimentSim,
      momentumSim:        r.momentumSim,
      macroSim:           r.macroSim,
      matchingFactors:    r.matchingFactors as any,
      divergingFactors:   r.divergingFactors as any,
      analogCycleStage:   r.analogCycleStage as any ?? null,
      forwardReturn1m:    r.forwardReturn1m  ?? null,
      forwardReturn3m:    r.forwardReturn3m  ?? null,
      forwardReturn12m:   r.forwardReturn12m ?? null,
    })),
  });

  // 10. Emit CycleEvents for meaningful changes
  let eventsEmitted = 0;

  if (previousSnapshot) {
    // Stage change
    if (previousSnapshot.cycleStage !== cycle.stage) {
      await prisma.cycleEvent.create({
        data: {
          snapshotId: snapshot.id,
          eventType:  "STAGE_CHANGE",
          fromValue:  previousSnapshot.cycleStage,
          toValue:    cycle.stage,
          note:       `Cycle stage shifted from ${previousSnapshot.cycleStage} to ${cycle.stage}. ${cycle.signals[0] ?? ""}`,
        },
      });
      eventsEmitted++;
    }

    // Bubble threshold crossings: 50, 70, 80
    const thresholds = [50, 70, 80];
    for (const t of thresholds) {
      if (previousSnapshot.bubbleProbability < t && bubble.score >= t) {
        await prisma.cycleEvent.create({
          data: {
            snapshotId: snapshot.id,
            eventType:  "BUBBLE_THRESHOLD",
            fromValue:  String(previousSnapshot.bubbleProbability),
            toValue:    String(bubble.score),
            note:       `Bubble Probability crossed ${t} (now ${bubble.score}). Historical analogs at this level: ${topAnalog?.analogName ?? "none"}.`,
          },
        });
        eventsEmitted++;
      }
    }

    // New top analog
    if (previousSnapshot.topAnalogName !== topAnalog?.analogName && topAnalog) {
      await prisma.cycleEvent.create({
        data: {
          snapshotId: snapshot.id,
          eventType:  "ANALOG_MATCH_NEW",
          fromValue:  previousSnapshot.topAnalogName ?? "none",
          toValue:    topAnalog.analogName,
          note:       `New closest analog: ${topAnalog.analogName} at ${topAnalog.similarity}% similarity.`,
        },
      });
      eventsEmitted++;
    }

    // Risk adjustment changed materially (>10% shift)
    if (Math.abs(previousSnapshot.riskMultiplier - risk.multiplier) >= 0.10) {
      await prisma.cycleEvent.create({
        data: {
          snapshotId: snapshot.id,
          eventType:  "RISK_ADJUSTMENT_CHANGE",
          fromValue:  String(previousSnapshot.riskMultiplier),
          toValue:    String(risk.multiplier),
          note:       `Position sizing recommendation changed: ${(previousSnapshot.riskMultiplier * 100).toFixed(0)}% → ${(risk.multiplier * 100).toFixed(0)}% of normal. ${risk.rationale}`,
        },
      });
      eventsEmitted++;
    }
  }

  console.info(
    `[BubbleJob] Complete in ${Date.now() - startedAt}ms — ` +
    `score:${bubble.score} stage:${cycle.stage} ` +
    `topAnalog:"${topAnalog?.analogName}" sim:${topAnalog?.similarity} ` +
    `risk:${risk.multiplier}× events:${eventsEmitted}`
  );

  return {
    snapshotId:      snapshot.id,
    bubbleScore:     bubble.score,
    stage:           cycle.stage,
    topAnalog:       topAnalog?.analogName ?? null,
    topSimilarity:   topAnalog?.similarity ?? null,
    riskMultiplier:  risk.multiplier,
    eventsEmitted,
  };
}
