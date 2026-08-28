// ============================================================
// EdgeFlow Market Cycle Intelligence™ — Phase 8B
// lib/bubble-engine.ts
// ============================================================
// The core computation engine. Pure functions wherever possible.
// Called by the nightly job to produce one BubbleSnapshot per day.
//
// Architecture:
//   1. extractCurrentFeatures()     → FeatureVector (today's readings)
//   2. scoreAnalogSimilarity()      → per-analog similarity scores
//   3. computeBubbleProbability()   → 0-100 composite score
//   4. classifyCycleStage()         → CycleStage + confidence
//   5. computeRiskMultiplier()      → position sizing adjustment
//   6. buildBubbleSnapshot()        → assembles the full daily row
// ============================================================

// ─────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────

export type CycleStage =
  | "EARLY_ACCUMULATION"
  | "EXPANSION"
  | "LATE_EXPANSION"
  | "EUPHORIA"
  | "DISTRIBUTION"
  | "CONTRACTION"
  | "CAPITULATION"
  | "RECOVERY";

/** Every measurable dimension the engine uses. All values are
 *  normalized to a 0-100 "heat" scale before scoring —
 *  raw inputs (e.g. a P/E ratio) are converted to a percentile
 *  vs the long-run distribution. 0 = historically cold/cheap,
 *  100 = historically extreme/expensive. */
export interface FeatureVector {
  // ── Valuation ─────────────────────────────────────────────
  peRatioHeat:        number;   // SP500 trailing P/E, 0-100 percentile
  psRatioHeat:        number;   // price-to-sales, tech-weighted
  evEbitdaHeat:       number;
  buffettIndicator:   number;   // market cap / GDP percentile

  // ── Technical ─────────────────────────────────────────────
  pctAbove200maHeat:  number;   // % of SP500 stocks above their 200MA, 0-100
  rsiSpHeat:          number;   // SP500 weekly RSI, 0-100
  breadthHeat:        number;   // advance/decline line deviation from trend
  momentumHeat:       number;   // rate of index change (52-week return percentile)
  accelerationHeat:   number;   // second derivative — is momentum speeding up?

  // ── Sentiment ─────────────────────────────────────────────
  retailOptionsHeat:  number;   // 0DTE volume / total options volume percentile
  putCallRatioHeat:   number;   // INVERTED — low put/call = extreme bullishness
  socialMentionHeat:  number;   // mentions of "stocks", "options" in social media
  fearGreedHeat:      number;   // CNN Fear & Greed or equivalent, 0-100

  // ── Macro ─────────────────────────────────────────────────
  rateHeat:           number;   // 10-year yield change — rising = headwind
  liquidityHeat:      number;   // M2 growth rate percentile (INVERTED — shrinking = headwind)
  creditSpreadHeat:   number;   // HY credit spreads (INVERTED — widening = risk-off)
  yieldCurveHeat:     number;   // inversion depth, 0-100 where 100 = deepest inversion

  // ── Funding / Speculation ──────────────────────────────────
  ipoVolumeHeat:      number;   // IPO count + proceeds percentile
  marginDebtHeat:     number;   // NYSE margin debt as % of market cap, percentile
  spac_Heat:          number;   // SPAC formation volume percentile
  vcFundingHeat:      number;   // VC deal count + size percentile

  // ── Metadata ─────────────────────────────────────────────
  asOf:               Date;
  dataCompleteness:   number;   // 0-1 — what fraction of features were available
}

export interface AnalogSimilarityResult {
  analogId:          string;
  analogName:        string;
  similarity:        number;    // 0-100 overall
  valuationSim:      number;
  technicalSim:      number;
  sentimentSim:      number;
  momentumSim:       number;
  macroSim:          number;
  matchingFactors:   MatchFactor[];
  divergingFactors:  MatchFactor[];
  analogCycleStage?: CycleStage;
  forwardReturn1m?:  number;
  forwardReturn3m?:  number;
  forwardReturn12m?: number;
}

export interface MatchFactor {
  feature:      string;
  currentVal:   number;
  analogVal:    number;
  contribution: number;   // how much this feature drove the similarity score
}

export interface BubbleProbabilityResult {
  score:          number;   // 0-100
  valuationScore: number;
  technicalScore: number;
  sentimentScore: number;
  momentumScore:  number;
  macroScore:     number;
  fundingScore:   number;
}

export interface CycleClassification {
  stage:      CycleStage;
  confidence: number;       // 0-100
  signals:    string[];     // plain English evidence for this classification
}

export interface RiskAdjustment {
  multiplier:       number;  // 1.0 = normal, 0.5 = half size, 1.25 = slightly larger
  suggestedRiskPct: number;  // baselineRiskPct × multiplier, floored at 0.25
  rationale:        string;
}

// ─────────────────────────────────────────────────────────────
// FEATURE GROUP WEIGHTS
// Each group's contribution to the final bubble score.
// Valuation is the highest-weight single predictor of extended
// cycles; sentiment is the most volatile but catches manias
// that fundamentals miss.
// ─────────────────────────────────────────────────────────────

const GROUP_WEIGHTS = {
  valuation:  0.30,
  technical:  0.20,
  sentiment:  0.20,
  momentum:   0.10,
  macro:      0.12,
  funding:    0.08,
} as const;

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

const clamp = (v: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));

/** Weighted average of a group of 0-100 heat values. */
function groupScore(values: number[]): number {
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

/** Euclidean distance between two feature vectors, per group,
 *  normalized to a 0-100 similarity (100 = identical). */
function groupSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 50;
  const mse = a.reduce((sum, ai, i) => sum + (ai - b[i]) ** 2, 0) / a.length;
  const rmse = Math.sqrt(mse);
  // RMSE of 0 → similarity 100; RMSE of 50+ → similarity 0
  return Math.round(clamp(100 - rmse * 2));
}

// ─────────────────────────────────────────────────────────────
// 1. COMPUTE BUBBLE PROBABILITY (0-100)
// ─────────────────────────────────────────────────────────────

export function computeBubbleProbability(f: FeatureVector): BubbleProbabilityResult {
  const valuationScore = groupScore([
    f.peRatioHeat, f.psRatioHeat, f.evEbitdaHeat, f.buffettIndicator,
  ]);
  const technicalScore = groupScore([
    f.pctAbove200maHeat, f.rsiSpHeat, f.breadthHeat,
  ]);
  const sentimentScore = groupScore([
    f.retailOptionsHeat, f.putCallRatioHeat, f.socialMentionHeat, f.fearGreedHeat,
  ]);
  const momentumScore = groupScore([
    f.momentumHeat, f.accelerationHeat,
  ]);
  const macroScore = groupScore([
    f.rateHeat, f.liquidityHeat, f.creditSpreadHeat, f.yieldCurveHeat,
  ]);
  const fundingScore = groupScore([
    f.ipoVolumeHeat, f.marginDebtHeat, f.spac_Heat, f.vcFundingHeat,
  ]);

  const score = Math.round(
    valuationScore * GROUP_WEIGHTS.valuation +
    technicalScore * GROUP_WEIGHTS.technical +
    sentimentScore * GROUP_WEIGHTS.sentiment +
    momentumScore  * GROUP_WEIGHTS.momentum  +
    macroScore     * GROUP_WEIGHTS.macro     +
    fundingScore   * GROUP_WEIGHTS.funding
  );

  return { score: clamp(score), valuationScore, technicalScore, sentimentScore, momentumScore, macroScore, fundingScore };
}

// ─────────────────────────────────────────────────────────────
// 2. CLASSIFY CYCLE STAGE
// ─────────────────────────────────────────────────────────────

// Each stage is defined by a pattern of feature readings.
// Rules are ordered by specificity — Euphoria has the tightest
// requirements, Expansion the broadest. A signal list is
// built alongside the classification for AI Coach.

export function classifyCycleStage(
  f: FeatureVector,
  bubble: BubbleProbabilityResult
): CycleClassification {
  const signals: string[] = [];
  let stage: CycleStage;
  let confidence: number;

  const { score, sentimentScore, valuationScore, fundingScore } = bubble;

  if (score >= 78 && sentimentScore >= 70 && f.momentumHeat >= 65) {
    stage = "EUPHORIA";
    confidence = clamp(score * 1.1);
    signals.push(`Bubble score ${score}/100 — historically in the top decile`);
    signals.push(`Sentiment at ${sentimentScore}/100 — retail participation extreme`);
    signals.push(`Momentum heat ${f.momentumHeat} — acceleration phase`);
    if (f.retailOptionsHeat >= 75) signals.push(`0DTE options volume at extreme percentile`);

  } else if (score >= 60 && f.momentumHeat >= 55 && valuationScore >= 65) {
    stage = "LATE_EXPANSION";
    confidence = clamp(75 + (score - 60) * 0.8);
    signals.push(`Valuation at ${valuationScore}/100 — stretched but not extreme`);
    signals.push(`Momentum still positive but decelerating`);
    if (fundingScore >= 60) signals.push(`IPO and venture funding elevated`);

  } else if (score >= 35 && f.momentumHeat >= 40 && f.breadthHeat >= 40) {
    stage = "EXPANSION";
    confidence = clamp(65 + (score - 35) * 0.5);
    signals.push(`Healthy breadth — most stocks participating`);
    signals.push(`Momentum positive, valuations moving higher`);
    signals.push(`Macro conditions supportive`);

  } else if (score >= 65 && f.momentumHeat <= 40) {
    // High valuation but momentum fading — classic distribution
    stage = "DISTRIBUTION";
    confidence = clamp(70 + (valuationScore - 60) * 0.6);
    signals.push(`Valuation elevated at ${valuationScore}/100 but momentum fading`);
    signals.push(`Smart money typically reducing exposure in this pattern`);
    if (f.breadthHeat <= 45) signals.push(`Breadth narrowing — fewer stocks leading`);

  } else if (f.momentumHeat <= 30 && sentimentScore <= 40 && score >= 30) {
    stage = "CONTRACTION";
    confidence = clamp(70 + (30 - f.momentumHeat) * 0.8);
    signals.push(`Momentum negative — trend has reversed`);
    signals.push(`Sentiment deteriorating`);
    if (f.creditSpreadHeat >= 60) signals.push(`Credit spreads widening — risk-off`);

  } else if (sentimentScore <= 25 && f.momentumHeat <= 20 && score <= 35) {
    stage = "CAPITULATION";
    confidence = clamp(65 + (25 - sentimentScore) * 1.2);
    signals.push(`Extreme bearish sentiment — historically a contrarian buy signal`);
    signals.push(`Momentum at lows, valuations compressed`);
    if (f.fearGreedHeat <= 20) signals.push(`Fear & Greed index at extreme fear`);

  } else if (score <= 30 && f.momentumHeat >= 30 && sentimentScore >= 35) {
    stage = "RECOVERY";
    confidence = clamp(60 + (f.momentumHeat - 30) * 0.8);
    signals.push(`Valuations depressed but momentum turning positive`);
    signals.push(`Sentiment recovering from lows`);
    signals.push(`Early accumulation pattern — smart money re-entering`);

  } else {
    stage = "EARLY_ACCUMULATION";
    confidence = 55;
    signals.push(`Conditions mixed — no dominant cycle pattern yet`);
    signals.push(`Low conviction classification — monitor closely`);
  }

  return { stage, confidence: Math.round(confidence), signals };
}

// ─────────────────────────────────────────────────────────────
// 3. HISTORICAL ANALOG SIMILARITY
// Takes the current feature vector and a list of analog feature
// vectors (from HistoricalAnalog.features in the DB) and scores
// each one on dimensional similarity.
// ─────────────────────────────────────────────────────────────

export interface StoredAnalog {
  id:              string;
  name:            string;
  features:        Partial<FeatureVector>;   // JSON from DB
  cycleStage?:     CycleStage;
  forwardReturn1m?: number;
  forwardReturn3m?: number;
  forwardReturn12m?: number;
}

export function scoreAnalogSimilarity(
  current: FeatureVector,
  analog: StoredAnalog
): AnalogSimilarityResult {
  const af = analog.features;

  // Per-group similarity
  const valuationSim = groupSimilarity(
    [current.peRatioHeat, current.psRatioHeat, current.buffettIndicator],
    [(af.peRatioHeat ?? 50), (af.psRatioHeat ?? 50), (af.buffettIndicator ?? 50)]
  );
  const technicalSim = groupSimilarity(
    [current.pctAbove200maHeat, current.rsiSpHeat, current.breadthHeat],
    [(af.pctAbove200maHeat ?? 50), (af.rsiSpHeat ?? 50), (af.breadthHeat ?? 50)]
  );
  const sentimentSim = groupSimilarity(
    [current.retailOptionsHeat, current.fearGreedHeat, current.socialMentionHeat],
    [(af.retailOptionsHeat ?? 50), (af.fearGreedHeat ?? 50), (af.socialMentionHeat ?? 50)]
  );
  const momentumSim = groupSimilarity(
    [current.momentumHeat, current.accelerationHeat],
    [(af.momentumHeat ?? 50), (af.accelerationHeat ?? 50)]
  );
  const macroSim = groupSimilarity(
    [current.rateHeat, current.liquidityHeat, current.creditSpreadHeat],
    [(af.rateHeat ?? 50), (af.liquidityHeat ?? 50), (af.creditSpreadHeat ?? 50)]
  );

  // Weighted overall
  const similarity = Math.round(
    valuationSim * GROUP_WEIGHTS.valuation +
    technicalSim * GROUP_WEIGHTS.technical +
    sentimentSim * GROUP_WEIGHTS.sentiment +
    momentumSim  * GROUP_WEIGHTS.momentum  +
    macroSim     * GROUP_WEIGHTS.macro
  );

  // Identify the top 3 matching and diverging features
  const featureComparisons: MatchFactor[] = [
    { feature: "peRatioHeat",    currentVal: current.peRatioHeat,   analogVal: af.peRatioHeat    ?? 50, contribution: 0 },
    { feature: "psRatioHeat",    currentVal: current.psRatioHeat,   analogVal: af.psRatioHeat    ?? 50, contribution: 0 },
    { feature: "sentimentScore", currentVal: current.fearGreedHeat, analogVal: af.fearGreedHeat  ?? 50, contribution: 0 },
    { feature: "momentumHeat",   currentVal: current.momentumHeat,  analogVal: af.momentumHeat   ?? 50, contribution: 0 },
    { feature: "breadthHeat",    currentVal: current.breadthHeat,   analogVal: af.breadthHeat    ?? 50, contribution: 0 },
    { feature: "rateHeat",       currentVal: current.rateHeat,      analogVal: af.rateHeat       ?? 50, contribution: 0 },
    { feature: "fundingHeat",    currentVal: current.ipoVolumeHeat, analogVal: af.ipoVolumeHeat  ?? 50, contribution: 0 },
  ].map(f => ({
    ...f,
    contribution: Math.round(100 - Math.abs(f.currentVal - f.analogVal)),
  })).sort((a, b) => b.contribution - a.contribution);

  return {
    analogId:          analog.id,
    analogName:        analog.name,
    similarity:        clamp(similarity),
    valuationSim,
    technicalSim,
    sentimentSim,
    momentumSim,
    macroSim,
    matchingFactors:   featureComparisons.slice(0, 3),
    divergingFactors:  featureComparisons.slice(-3).reverse(),
    analogCycleStage:  analog.cycleStage,
    forwardReturn1m:   analog.forwardReturn1m,
    forwardReturn3m:   analog.forwardReturn3m,
    forwardReturn12m:  analog.forwardReturn12m,
  };
}

// ─────────────────────────────────────────────────────────────
// 4. RISK MULTIPLIER
// How much the cycle stage should adjust normal position sizing.
// This is the output that plugs directly into AI Coach.
// ─────────────────────────────────────────────────────────────

const STAGE_RISK_MULTIPLIERS: Record<CycleStage, number> = {
  EARLY_ACCUMULATION: 0.75,  // uncertainty is high, size down until trend confirms
  EXPANSION:          1.00,  // normal conditions — full size
  LATE_EXPANSION:     0.85,  // stretched but still trending — slight reduction
  EUPHORIA:           0.50,  // historically dangerous — half size
  DISTRIBUTION:       0.65,  // smart money leaving — reduce
  CONTRACTION:        0.60,  // active downtrend — only high-conviction setups
  CAPITULATION:       0.80,  // contrarian opportunity emerging, but volatile
  RECOVERY:           0.90,  // early uptrend — not full size until confirmed
};

export function computeRiskAdjustment(
  stage: CycleStage,
  bubbleScore: number,
  baselineRiskPct = 1.0
): RiskAdjustment {
  let multiplier = STAGE_RISK_MULTIPLIERS[stage];

  // Additional compression if bubble probability is extreme —
  // a Euphoria stage at bubble score 95 is worse than one at 78
  if (bubbleScore >= 85 && stage === "EUPHORIA") {
    multiplier = Math.max(0.25, multiplier - 0.15);
  }

  const suggestedRiskPct = Math.max(0.25, baselineRiskPct * multiplier);

  const rationaleMap: Record<CycleStage, string> = {
    EARLY_ACCUMULATION: "Cycle stage is uncertain — size down until trend clearly establishes.",
    EXPANSION:          "Normal cycle conditions. Full position sizing is appropriate.",
    LATE_EXPANSION:     "Market is extended — reduce size slightly to protect against a reversal.",
    EUPHORIA:           "Historical analogs show extreme downside risk from this stage. Half size.",
    DISTRIBUTION:       "Institutional distribution patterns detected. Reduce exposure.",
    CONTRACTION:        "Active downtrend. Only take the highest-conviction signals.",
    CAPITULATION:       "Sentiment at extremes — contrarian opportunity may be emerging, but size conservatively.",
    RECOVERY:           "Early recovery — reduce size until uptrend is confirmed across timeframes.",
  };

  return {
    multiplier: +multiplier.toFixed(2),
    suggestedRiskPct: +suggestedRiskPct.toFixed(2),
    rationale: rationaleMap[stage],
  };
}

// ─────────────────────────────────────────────────────────────
// 5. AI NARRATIVE BUILDER
// Assembles the data into a structured brief for AI Coach to
// either use as-is or pass into an LLM for language polish.
// Returns a structured object, not a raw string — callers decide
// how to render or further process it.
// ─────────────────────────────────────────────────────────────

export interface CycleNarrative {
  headline:         string;
  stageSentence:    string;
  bubbleSentence:   string;
  analogSentence:   string | null;
  riskSentence:     string;
  evidenceBullets:  string[];
}

export function buildCycleNarrative(
  stage: CycleClassification,
  bubble: BubbleProbabilityResult,
  topAnalog: AnalogSimilarityResult | null,
  risk: RiskAdjustment
): CycleNarrative {
  const stageLabels: Record<CycleStage, string> = {
    EARLY_ACCUMULATION: "Early Accumulation",
    EXPANSION:          "Expansion",
    LATE_EXPANSION:     "Late Expansion",
    EUPHORIA:           "Euphoria",
    DISTRIBUTION:       "Distribution",
    CONTRACTION:        "Contraction",
    CAPITULATION:       "Capitulation",
    RECOVERY:           "Recovery",
  };

  const stageLabel = stageLabels[stage.stage];
  const dangerZones = ["EUPHORIA", "DISTRIBUTION", "CONTRACTION"] as CycleStage[];
  const isDanger = dangerZones.includes(stage.stage);

  return {
    headline: isDanger
      ? `Market Cycle Alert — ${stageLabel} Stage Detected`
      : `Market Cycle — ${stageLabel} Phase`,

    stageSentence: `Current conditions classify as ${stageLabel} (${stage.confidence}% confidence).`,

    bubbleSentence: `Bubble Probability Score is ${bubble.score}/100 — ` +
      (bubble.score >= 80 ? "historically extreme, in the top 10% of all readings." :
       bubble.score >= 60 ? "elevated, consistent with a late-stage cycle." :
       bubble.score >= 40 ? "moderate, within historical norms." :
       "low, suggesting early-cycle or recovering conditions."),

    analogSentence: topAnalog
      ? `Closest historical analog: ${topAnalog.analogName} (${topAnalog.similarity}% match). ` +
        (topAnalog.forwardReturn12m !== undefined
          ? `In that period, the market returned ${topAnalog.forwardReturn12m >= 0 ? "+" : ""}${topAnalog.forwardReturn12m?.toFixed(1)}% over the following 12 months.`
          : "")
      : null,

    riskSentence: `Recommended position sizing: ${(risk.multiplier * 100).toFixed(0)}% of normal (${risk.suggestedRiskPct.toFixed(2)}% risk per trade). ${risk.rationale}`,

    evidenceBullets: stage.signals,
  };
}

// ─────────────────────────────────────────────────────────────
// 6. SEED DATA — Historical Analog Library
// Pre-built feature vectors for the reference periods.
// These populate the HistoricalAnalog table via a seed script.
// Values are 0-100 heat scores based on historical research.
// ─────────────────────────────────────────────────────────────

export const HISTORICAL_ANALOG_SEEDS: Array<{
  name: string;
  startDate: string;
  endDate: string;
  assetClass: string;
  description: string;
  cycleStage: CycleStage;
  forwardReturn12m: number;   // % from the peak
  features: Partial<FeatureVector>;
}> = [
  {
    name: "Dot-Com Bubble Peak 1999–2000",
    startDate: "1999-01-01",
    endDate: "2000-03-31",
    assetClass: "SECTOR:TECHNOLOGY",
    description: "Peak of the internet bubble. Nasdaq rose 85% in 1999 before collapsing 78% over 2.5 years.",
    cycleStage: "EUPHORIA",
    forwardReturn12m: -38.5,
    features: {
      peRatioHeat:       95, psRatioHeat:       97, buffettIndicator: 88,
      pctAbove200maHeat: 82, rsiSpHeat:         88, breadthHeat:      65,
      momentumHeat:      92, accelerationHeat:  85,
      retailOptionsHeat: 78, fearGreedHeat:     90, socialMentionHeat: 70,
      ipoVolumeHeat:     98, marginDebtHeat:    85, spac_Heat:         40,
      rateHeat:          55, liquidityHeat:     72, creditSpreadHeat:  35,
    },
  },
  {
    name: "Housing Bubble Peak 2006–2007",
    startDate: "2006-01-01",
    endDate: "2007-10-31",
    assetClass: "SECTOR:HOUSING",
    description: "Peak of the US housing and credit bubble. S&P 500 fell 57% from October 2007 to March 2009.",
    cycleStage: "LATE_EXPANSION",
    forwardReturn12m: -43.1,
    features: {
      peRatioHeat:       72, psRatioHeat:       65, buffettIndicator: 78,
      pctAbove200maHeat: 75, rsiSpHeat:         72, breadthHeat:      58,
      momentumHeat:      65, accelerationHeat:  40,
      retailOptionsHeat: 55, fearGreedHeat:     68, socialMentionHeat: 50,
      ipoVolumeHeat:     75, marginDebtHeat:    80, spac_Heat:         30,
      rateHeat:          80, liquidityHeat:     45, creditSpreadHeat:  35,
    },
  },
  {
    name: "Post-COVID Meme Mania 2021",
    startDate: "2021-01-01",
    endDate: "2021-11-30",
    assetClass: "EQUITY",
    description: "Stimulus-fueled retail mania. Meme stocks, SPACs, crypto. Nasdaq fell ~35% in H1 2022.",
    cycleStage: "EUPHORIA",
    forwardReturn12m: -24.6,
    features: {
      peRatioHeat:       88, psRatioHeat:       92, buffettIndicator: 85,
      pctAbove200maHeat: 85, rsiSpHeat:         80, breadthHeat:      72,
      momentumHeat:      80, accelerationHeat:  72,
      retailOptionsHeat: 96, fearGreedHeat:     85, socialMentionHeat: 95,
      ipoVolumeHeat:     88, marginDebtHeat:    88, spac_Heat:         98,
      rateHeat:          18, liquidityHeat:     95, creditSpreadHeat:  20,
    },
  },
  {
    name: "Semiconductor Supercycle 2023–2024",
    startDate: "2023-01-01",
    endDate: "2024-06-30",
    assetClass: "SECTOR:SEMICONDUCTORS",
    description: "AI-driven semiconductor demand cycle. NVDA rose 800% from Jan 2023 to mid-2024.",
    cycleStage: "LATE_EXPANSION",
    forwardReturn12m: 12.5,   // forward from mid-2024 — still elevated
    features: {
      peRatioHeat:       82, psRatioHeat:       85, buffettIndicator: 76,
      pctAbove200maHeat: 78, rsiSpHeat:         76, breadthHeat:      55,
      momentumHeat:      88, accelerationHeat:  75,
      retailOptionsHeat: 80, fearGreedHeat:     75, socialMentionHeat: 82,
      ipoVolumeHeat:     45, marginDebtHeat:    70, spac_Heat:         20,
      rateHeat:          72, liquidityHeat:     55, creditSpreadHeat:  42,
    },
  },
  {
    name: "Mid-Cycle Expansion 2016–2017",
    startDate: "2016-01-01",
    endDate: "2017-12-31",
    assetClass: "EQUITY",
    description: "Healthy mid-cycle expansion post-financial crisis. Low volatility, broad participation.",
    cycleStage: "EXPANSION",
    forwardReturn12m: 21.8,
    features: {
      peRatioHeat:       55, psRatioHeat:       52, buffettIndicator: 58,
      pctAbove200maHeat: 65, rsiSpHeat:         62, breadthHeat:      72,
      momentumHeat:      58, accelerationHeat:  50,
      retailOptionsHeat: 38, fearGreedHeat:     58, socialMentionHeat: 35,
      ipoVolumeHeat:     48, marginDebtHeat:    55, spac_Heat:         15,
      rateHeat:          42, liquidityHeat:     62, creditSpreadHeat:  40,
    },
  },
  {
    name: "COVID Capitulation March 2020",
    startDate: "2020-02-15",
    endDate: "2020-03-23",
    assetClass: "EQUITY",
    description: "Fastest 30% decline in market history. Fear extreme. V-shaped recovery followed.",
    cycleStage: "CAPITULATION",
    forwardReturn12m: 74.8,
    features: {
      peRatioHeat:       28, psRatioHeat:       30, buffettIndicator: 32,
      pctAbove200maHeat: 8,  rsiSpHeat:         12, breadthHeat:      5,
      momentumHeat:      5,  accelerationHeat:  8,
      retailOptionsHeat: 85, fearGreedHeat:     3,  socialMentionHeat: 92,
      ipoVolumeHeat:     5,  marginDebtHeat:    30, spac_Heat:         5,
      rateHeat:          15, liquidityHeat:     80, creditSpreadHeat:  95,
    },
  },
  {
    name: "AI Expansion 2025–Present",
    startDate: "2025-01-01",
    endDate: "2026-06-01",
    assetClass: "SECTOR:AI",
    description: "Broad AI infrastructure buildout. Valuation stretched in AI names, macro headwinds from rates.",
    cycleStage: "LATE_EXPANSION",
    forwardReturn12m: null as any,   // forward returns not yet known
    features: {
      peRatioHeat:       78, psRatioHeat:       82, buffettIndicator: 80,
      pctAbove200maHeat: 72, rsiSpHeat:         70, breadthHeat:      52,
      momentumHeat:      75, accelerationHeat:  62,
      retailOptionsHeat: 82, fearGreedHeat:     72, socialMentionHeat: 85,
      ipoVolumeHeat:     55, marginDebtHeat:    68, spac_Heat:         25,
      rateHeat:          78, liquidityHeat:     48, creditSpreadHeat:  38,
    },
  },
];