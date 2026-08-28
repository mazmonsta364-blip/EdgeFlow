// ============================================================
// EdgeFlow Market Intelligence Network™ — Phase 8A
// lib/market-intelligence.utils.ts
// ============================================================
// Pure scoring functions — no DB access, fully testable.
// Each function takes raw aggregated counts (from
// MarketMoverSnapshot) and returns a 0-100 score on the same
// scale as Signal.technicalScore, so all five Phase 8 scores
// are directly comparable and averageable.
// ============================================================

// ─────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────

export interface CongressionalInputs {
  buyCount30d:  number;
  sellCount30d: number;
  // Filings from committee members on relevant committees (e.g.
  // Armed Services member buying a defense contractor) carry
  // more weight — optional, defaults to false if unknown
  hasRelevantCommitteeMember?: boolean;
}

export interface InsiderInputs {
  buyCount30d:  number;
  sellCount30d: number;
  netValue30d:  number;   // positive = net buying in $
  // CEO/CFO discretionary buys are the strongest single signal;
  // 10b5-1 scheduled sells are the weakest (often just diversification)
  hasCSuiteDiscretionaryBuy?: boolean;
}

export interface InstitutionalInputs {
  newPositions90d:    number;
  closedPositions90d: number;
  netSharesChangePct90d: number | null; // % change in aggregate shares held
  // A small number of "smart money" funds (Renaissance, Citadel,
  // Bridgewater-tier) moving together is a stronger signal than
  // many funds making small unrelated moves
  smartMoneyConsensus?: boolean;
}

export interface FlowInputs {
  unusualCallVolume5d: number;
  unusualPutVolume5d:  number;
  callPutRatio5d: number | null;
  netPremiumFlow5d: number | null;  // $ — positive = net bullish
  darkPoolNetValue5d: number | null;
  largestDarkPoolPrintPct5d: number | null; // % of daily volume
}

export interface ScoreBreakdown {
  score: number;       // 0-100
  sentiment: "BULLISH" | "BEARISH" | "NEUTRAL";
  confidence: "LOW" | "MEDIUM" | "HIGH"; // based on sample size
  factors: Array<{ label: string; contribution: number; note: string }>;
}

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

function clamp(v: number, min = 0, max = 100): number {
  return Math.min(max, Math.max(min, v));
}

/** Converts a buy/sell ratio into a 0-100 bullishness score, centered at 50. */
function ratioToScore(buys: number, sells: number, weight = 50): number {
  const total = buys + sells;
  if (total === 0) return 50; // no data = neutral, not a guess
  const buyRatio = buys / total;
  // Scale around 50: pure buys → 50+weight, pure sells → 50-weight
  return clamp(50 + (buyRatio - 0.5) * 2 * weight);
}

function sentimentFromScore(score: number): "BULLISH" | "BEARISH" | "NEUTRAL" {
  if (score >= 60) return "BULLISH";
  if (score <= 40) return "BEARISH";
  return "NEUTRAL";
}

function confidenceFromSampleSize(n: number): "LOW" | "MEDIUM" | "HIGH" {
  if (n >= 10) return "HIGH";
  if (n >= 3) return "MEDIUM";
  return "LOW";
}

// Re-exported as-is — the Prisma ConfidenceLevel enum uses the
// identical string values (LOW/MEDIUM/HIGH), so a score's
// .confidence field can be written directly into
// MarketMoverSnapshot.flowConfidence etc. without translation.
export type StoredConfidenceLevel = "LOW" | "MEDIUM" | "HIGH";

// ─────────────────────────────────────────────────────────────
// CONGRESS SCORE
// ─────────────────────────────────────────────────────────────

export function calculateCongressScore(input: CongressionalInputs): ScoreBreakdown {
  const { buyCount30d, sellCount30d, hasRelevantCommitteeMember } = input;
  const total = buyCount30d + sellCount30d;

  let score = ratioToScore(buyCount30d, sellCount30d, 35);

  const factors: ScoreBreakdown["factors"] = [
    {
      label: "Buy/Sell Ratio",
      contribution: score - 50,
      note: `${buyCount30d} buys vs ${sellCount30d} sells (30d)`,
    },
  ];

  if (hasRelevantCommitteeMember && total > 0) {
    const bump = buyCount30d > sellCount30d ? 8 : -8;
    score = clamp(score + bump);
    factors.push({
      label: "Committee Relevance",
      contribution: bump,
      note: "Trade involves a member with relevant committee oversight",
    });
  }

  return {
    score: Math.round(score),
    sentiment: sentimentFromScore(score),
    confidence: confidenceFromSampleSize(total),
    factors,
  };
}

// ─────────────────────────────────────────────────────────────
// INSIDER / BEHAVIORAL-ADJACENT SCORE
// (feeds into institutionalScore alongside 13F data — insider
// activity is "institutional" in the sense of informed-party
// trading, distinct from retail behavioral score)
// ─────────────────────────────────────────────────────────────

export function calculateInsiderScore(input: InsiderInputs): ScoreBreakdown {
  const { buyCount30d, sellCount30d, netValue30d, hasCSuiteDiscretionaryBuy } = input;
  const total = buyCount30d + sellCount30d;

  let score = ratioToScore(buyCount30d, sellCount30d, 30);

  const factors: ScoreBreakdown["factors"] = [
    {
      label: "Buy/Sell Ratio",
      contribution: score - 50,
      note: `${buyCount30d} buys vs ${sellCount30d} sells (30d)`,
    },
  ];

  // Net dollar value matters independent of trade count — one
  // $5M CEO buy outweighs ten $50K option exercises
  if (netValue30d !== 0) {
    const valueBump = clamp(Math.log10(Math.abs(netValue30d) + 1) * 3, 0, 15)
      * (netValue30d > 0 ? 1 : -1);
    score = clamp(score + valueBump);
    factors.push({
      label: "Net Dollar Value",
      contribution: valueBump,
      note: `Net ${netValue30d >= 0 ? "buying" : "selling"} of $${Math.abs(netValue30d).toLocaleString()}`,
    });
  }

  if (hasCSuiteDiscretionaryBuy) {
    score = clamp(score + 10);
    factors.push({
      label: "C-Suite Discretionary Buy",
      contribution: 10,
      note: "CEO/CFO bought outside a scheduled 10b5-1 plan — strongest insider signal",
    });
  }

  return {
    score: Math.round(score),
    sentiment: sentimentFromScore(score),
    confidence: confidenceFromSampleSize(total),
    factors,
  };
}

// ─────────────────────────────────────────────────────────────
// INSTITUTIONAL SCORE
// Combines 13F positioning with insider score (both represent
// "informed party" activity, just different informed parties)
// ─────────────────────────────────────────────────────────────

export function calculateInstitutionalScore(
  institutional: InstitutionalInputs,
  insiderScore: ScoreBreakdown
): ScoreBreakdown {
  const { newPositions90d, closedPositions90d, netSharesChangePct90d, smartMoneyConsensus } = institutional;
  const total = newPositions90d + closedPositions90d;

  let thirteenFScore = ratioToScore(newPositions90d, closedPositions90d, 30);

  const factors: ScoreBreakdown["factors"] = [
    {
      label: "New vs Closed Positions",
      contribution: thirteenFScore - 50,
      note: `${newPositions90d} new positions vs ${closedPositions90d} closed (90d)`,
    },
  ];

  if (netSharesChangePct90d !== null && Math.abs(netSharesChangePct90d) > 1) {
    const changeBump = clamp(netSharesChangePct90d * 0.8, -15, 15);
    thirteenFScore = clamp(thirteenFScore + changeBump);
    factors.push({
      label: "Aggregate Share Change",
      contribution: changeBump,
      note: `${netSharesChangePct90d >= 0 ? "+" : ""}${netSharesChangePct90d.toFixed(1)}% shares held (90d)`,
    });
  }

  if (smartMoneyConsensus) {
    const bump = thirteenFScore > 50 ? 8 : -8;
    thirteenFScore = clamp(thirteenFScore + bump);
    factors.push({
      label: "Smart Money Consensus",
      contribution: bump,
      note: "Multiple top-tier funds moved the same direction this quarter",
    });
  }

  // Blend 13F (70%) with insider activity (30%) — 13F is the core
  // institutional signal, insider activity adds informed-party context
  const blended = clamp(thirteenFScore * 0.7 + insiderScore.score * 0.3);

  factors.push({
    label: "Insider Activity Blend",
    contribution: Math.round((insiderScore.score - 50) * 0.3),
    note: `Insider sub-score ${insiderScore.score}/100 weighted at 30%`,
  });

  return {
    score: Math.round(blended),
    sentiment: sentimentFromScore(blended),
    confidence: confidenceFromSampleSize(total),
    factors,
  };
}

// ─────────────────────────────────────────────────────────────
// OPTIONS FLOW SCORE
// ─────────────────────────────────────────────────────────────

export function calculateFlowScore(input: FlowInputs): ScoreBreakdown {
  const {
    unusualCallVolume5d, unusualPutVolume5d, callPutRatio5d,
    netPremiumFlow5d, darkPoolNetValue5d, largestDarkPoolPrintPct5d,
  } = input;

  const totalUnusual = unusualCallVolume5d + unusualPutVolume5d;
  let score = ratioToScore(unusualCallVolume5d, unusualPutVolume5d, 30);

  const factors: ScoreBreakdown["factors"] = [
    {
      label: "Unusual Call/Put Volume",
      contribution: score - 50,
      note: `${unusualCallVolume5d} unusual calls vs ${unusualPutVolume5d} unusual puts (5d)`,
    },
  ];

  if (netPremiumFlow5d !== null && netPremiumFlow5d !== 0) {
    const premiumBump = clamp(Math.log10(Math.abs(netPremiumFlow5d) + 1) * 4, 0, 20)
      * (netPremiumFlow5d > 0 ? 1 : -1);
    score = clamp(score + premiumBump);
    factors.push({
      label: "Net Premium Flow",
      contribution: premiumBump,
      note: `Net ${netPremiumFlow5d >= 0 ? "bullish" : "bearish"} premium: $${Math.abs(netPremiumFlow5d).toLocaleString()}`,
    });
  }

  if (darkPoolNetValue5d !== null && darkPoolNetValue5d !== 0) {
    const dpBump = clamp(Math.log10(Math.abs(darkPoolNetValue5d) + 1) * 2, 0, 10)
      * (darkPoolNetValue5d > 0 ? 1 : -1);
    score = clamp(score + dpBump);
    factors.push({
      label: "Dark Pool Net Value",
      contribution: dpBump,
      note: `Net dark pool flow: $${Math.abs(darkPoolNetValue5d).toLocaleString()}`,
    });
  }

  if (largestDarkPoolPrintPct5d !== null && largestDarkPoolPrintPct5d > 10) {
    factors.push({
      label: "Large Block Alert",
      contribution: 0,
      note: `Largest print was ${largestDarkPoolPrintPct5d.toFixed(1)}% of daily volume — informational, not scored`,
    });
  }

  return {
    score: Math.round(score),
    sentiment: sentimentFromScore(score),
    confidence: confidenceFromSampleSize(totalUnusual),
    factors,
  };
}

// ─────────────────────────────────────────────────────────────
// SECTOR ROTATION SUMMARY
// Not a 0-100 score — a ranked list for the Rotation Tracker™ UI
// ─────────────────────────────────────────────────────────────

export interface SectorRotationInput {
  sector: string;
  direction: "IN" | "OUT";
  strength: number;
  relativeStrength5d: number | null;
}

export function rankSectorRotation(sectors: SectorRotationInput[]): {
  inflowLeaders:  SectorRotationInput[];
  outflowLeaders: SectorRotationInput[];
} {
  const sorted = [...sectors].sort((a, b) => b.strength - a.strength);
  return {
    inflowLeaders:  sorted.filter(s => s.direction === "IN").slice(0, 5),
    outflowLeaders: sorted.filter(s => s.direction === "OUT").slice(0, 5),
  };
}

// ─────────────────────────────────────────────────────────────
// FULL MARKET INTELLIGENCE BUNDLE
// Convenience wrapper — computes all sub-scores for one ticker
// in a single call, matching what MarketIntelligence.signalId
// will store once a signal references this ticker.
// ─────────────────────────────────────────────────────────────

export interface MarketIntelligenceBundle {
  ticker: string;
  flowScore:          ScoreBreakdown;
  congressScore:      ScoreBreakdown;
  institutionalScore: ScoreBreakdown;
  overallConfidence:  "LOW" | "MEDIUM" | "HIGH";
}

export function buildMarketIntelligenceBundle(opts: {
  ticker: string;
  flow:           FlowInputs;
  congressional:  CongressionalInputs;
  insider:        InsiderInputs;
  institutional:  InstitutionalInputs;
}): MarketIntelligenceBundle {
  const flowScore     = calculateFlowScore(opts.flow);
  const congressScore = calculateCongressScore(opts.congressional);
  const insiderScore  = calculateInsiderScore(opts.insider);
  const institutionalScore = calculateInstitutionalScore(opts.institutional, insiderScore);

  const confidences = [flowScore.confidence, congressScore.confidence, institutionalScore.confidence];
  const overallConfidence =
    confidences.filter(c => c === "HIGH").length >= 2 ? "HIGH" :
    confidences.filter(c => c === "LOW").length  >= 2 ? "LOW"  : "MEDIUM";

  return {
    ticker: opts.ticker,
    flowScore,
    congressScore,
    institutionalScore,
    overallConfidence,
  };
}

// ─────────────────────────────────────────────────────────────
// SNAPSHOT PERSISTENCE SHAPE
// Maps a computed bundle directly onto MarketMoverSnapshot's
// Prisma fields, including confidence — so the nightly/15-min
// jobs can spread this straight into a prisma.marketMoverSnapshot
// .upsert({ data: { ...toSnapshotFields(bundle) } }) call without
// hand-mapping each field at the call site every time.
// ─────────────────────────────────────────────────────────────

export function toSnapshotFields(bundle: MarketIntelligenceBundle) {
  return {
    flowScore:          bundle.flowScore.score,
    congressScore:       bundle.congressScore.score,
    institutionalScore:  bundle.institutionalScore.score,
    flowConfidence:          bundle.flowScore.confidence,
    congressConfidence:      bundle.congressScore.confidence,
    institutionalConfidence: bundle.institutionalScore.confidence,
    overallConfidence:       bundle.overallConfidence,
  };
}