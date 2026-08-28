// ============================================================
// EdgeFlow Signal Registry — Core Utilities
// Phase 3.5
// ============================================================

import type {
  Signal,
  SignalStatus,
  SignalGrade,
  SignalQuality,
  MarketRegime,
  ContractRecommendation,
  ContractProfile,
  TradingViewWebhookPayload,
  TradeExecution,
  MentalEdgeScore,
  TraderDNA,
} from "./signal-registry.types";

// ─────────────────────────────────────────────────────────────
// SIGNAL ID GENERATOR
// Format: EF-YYYYMMDD-TICKER-NNN
// ─────────────────────────────────────────────────────────────

let dailyCounter: Record<string, number> = {};

export function generateSignalId(ticker: string): string {
  const now   = new Date();
  const date  = now.toISOString().slice(0, 10).replace(/-/g, ""); // "20260616"
  const key   = `${date}-${ticker}`;

  dailyCounter[key] = (dailyCounter[key] || 0) + 1;
  const seq = String(dailyCounter[key]).padStart(3, "0");

  return `EF-${date}-${ticker}-${seq}`;
}

// ─────────────────────────────────────────────────────────────
// GRADE + QUALITY DERIVATION
// ─────────────────────────────────────────────────────────────

export function scoreToGrade(score: number): SignalGrade {
  if (score >= 90) return "A+";
  if (score >= 80) return "A";
  if (score >= 70) return "B+";
  if (score >= 60) return "B";
  if (score >= 50) return "C+";
  return "C";
}

export function scoreToQuality(score: number): SignalQuality {
  if (score >= 85) return "ELITE";
  if (score >= 70) return "STRONG";
  if (score >= 55) return "MODERATE";
  if (score >= 40) return "WEAK";
  return "SKIP";
}

export function parseRegime(raw: string): MarketRegime {
  const map: Record<string, MarketRegime> = {
    "TREND DAY":          "TREND_DAY",
    "TREND_DAY":          "TREND_DAY",
    "MOMENTUM":           "MOMENTUM",
    "RANGE DAY":          "RANGE_DAY",
    "RANGE_DAY":          "RANGE_DAY",
    "VOL EXPANSION":      "VOL_EXPANSION",
    "VOL_EXPANSION":      "VOL_EXPANSION",
    "VOLATILITY EXPANSION": "VOL_EXPANSION",
    "VOL COMPRESSION":    "VOL_COMPRESSION",
    "VOL_COMPRESSION":    "VOL_COMPRESSION",
    "VOLATILITY COMPRESSION": "VOL_COMPRESSION",
  };
  return map[raw.toUpperCase()] ?? "RANGE_DAY";
}

// ─────────────────────────────────────────────────────────────
// SIGNAL FACTORY
// Creates a Signal object from a TradingView webhook payload
// ─────────────────────────────────────────────────────────────

export function createSignalFromWebhook(
  payload: TradingViewWebhookPayload,
  traderId: string
): Signal {
  const id      = generateSignalId(payload.ticker);
  const now     = new Date();
  const score   = payload.score;
  const regime  = parseRegime(payload.regime);

  return {
    id,
    createdAt: now,
    updatedAt: now,
    traderId,

    ticker:     payload.ticker,
    assetClass: "OPTIONS",
    signalType: payload.signal,

    score,
    grade:   scoreToGrade(score),
    quality: scoreToQuality(score),

    regime,
    pattern:          payload.pattern,
    mtfScore:         payload.mtfScore,
    volumeMultiplier: payload.volumeMultiplier,

    entry:    payload.entry,
    stopLoss: payload.sl,
    tp1:      payload.tp1,
    tp2:      payload.tp2,
    tp3:      payload.tp3 ?? payload.tp2 * 1.02,

    status: "OPEN",
    statusUpdatedAt: now,

    // Smart Money scores — placeholders until Phase 8
    technicalScore: score,
    flowScore:        undefined,
    congressScore:    undefined,
    institutionalScore: undefined,
    behavioralScore:  undefined,
    alignmentScore:   undefined,
    alignmentGrade:   undefined,

    source: "PINE_SCRIPT_V2",
    webhookPayload: payload as unknown as Record<string, unknown>,
  };
}

// ─────────────────────────────────────────────────────────────
// SIGNAL STATUS MACHINE
// Valid transitions only
// ─────────────────────────────────────────────────────────────

const VALID_TRANSITIONS: Record<SignalStatus, SignalStatus[]> = {
  PENDING:  ["OPEN", "EXPIRED"],
  OPEN:     ["EXECUTED", "EXPIRED"],
  EXECUTED: ["TP1", "TP2", "TP3", "STOPPED", "CLOSED"],
  TP1:      ["TP2", "TP3", "CLOSED", "STOPPED"],
  TP2:      ["TP3", "CLOSED", "STOPPED"],
  TP3:      ["CLOSED"],
  STOPPED:  [],
  EXPIRED:  [],
  CLOSED:   [],
};

export function isValidTransition(from: SignalStatus, to: SignalStatus): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export function updateSignalStatus(
  signal: Signal,
  newStatus: SignalStatus
): Signal {
  if (!isValidTransition(signal.status, newStatus)) {
    console.warn(
      `[SignalRegistry] Invalid transition: ${signal.status} → ${newStatus} for ${signal.id}`
    );
    return signal;
  }
  return {
    ...signal,
    status: newStatus,
    statusUpdatedAt: new Date(),
    updatedAt: new Date(),
  };
}

// ─────────────────────────────────────────────────────────────
// SMART STRIKE SELECTOR™
// Phase 5.5 — generates 3 contract tiers from any signal
// Prices are estimated until Tradier integration (Phase 5)
// ─────────────────────────────────────────────────────────────

interface SmartStrikeInput {
  signalId:   string;
  ticker:     string;
  signalType: "CALL" | "PUT";
  entryPrice: number;           // underlying price at signal
  score:      number;
  regime:     MarketRegime;
  accountSize: number;
  riskPct:    number;           // e.g. 1.0 = 1%
}

export function generateSmartStrikes(input: SmartStrikeInput): ContractRecommendation[] {
  const {
    signalId, ticker, signalType,
    entryPrice, score, regime,
    accountSize, riskPct,
  } = input;

  const riskBudget = accountSize * (riskPct / 100);
  const now        = new Date();

  // Profile definitions
  const profiles: Array<{
    profile:    ContractProfile;
    deltaRange: [number, number];
    dteRange:   [number, number];
    riskMult:   number;           // fraction of total risk budget
  }> = [
    { profile: "CONSERVATIVE", deltaRange: [0.20, 0.30], dteRange: [7,  14], riskMult: 0.40 },
    { profile: "BALANCED",     deltaRange: [0.35, 0.45], dteRange: [3,   7], riskMult: 0.40 },
    { profile: "AGGRESSIVE",   deltaRange: [0.50, 0.65], dteRange: [0,   3], riskMult: 0.20 },
  ];

  // Adjust DTE toward shorter on high-score trend days
  const dteBias = (regime === "TREND_DAY" || regime === "MOMENTUM") && score >= 80
    ? -1   // shift 1 day shorter on conviction setups
    : 0;

  return profiles.map((p, i) => {
    const delta  = (p.deltaRange[0] + p.deltaRange[1]) / 2;
    const dte    = Math.max(0, Math.round((p.dteRange[0] + p.dteRange[1]) / 2) + dteBias);

    // Strike calculation
    // For calls: ATM + (1-delta) × ATR proxy; for puts: ATM - same
    const otmOffset = entryPrice * (1 - delta) * 0.02;
    const strike = signalType === "CALL"
      ? Math.round((entryPrice + otmOffset) / 0.5) * 0.5
      : Math.round((entryPrice - otmOffset) / 0.5) * 0.5;

    // Premium estimate (proxy until Phase 5 real data)
    // Higher delta + shorter DTE = higher absolute premium
    const premiumEstimate = +(entryPrice * delta * 0.008 * (1 + dte * 0.05)).toFixed(2);

    // Risk per contract = premium × 100
    const riskPerContract  = premiumEstimate * 100;
    const profileRiskBudget = riskBudget * p.riskMult;
    const contracts        = Math.max(1, Math.floor(profileRiskBudget / riskPerContract));
    const totalRisk        = contracts * riskPerContract;

    // Expiration date
    const expDate = new Date(now);
    expDate.setDate(expDate.getDate() + dte);
    const expiration = expDate.toISOString().slice(0, 10);

    // Break-even
    const breakEven = signalType === "CALL"
      ? strike + premiumEstimate
      : strike - premiumEstimate;

    // POP proxy (rough)
    const probabilityProfit = Math.round(
      ((1 - delta) * 100 * (dte > 0 ? 1 : 0.85))
    );

    return {
      id:         `${signalId}-${p.profile}`,
      signalId,
      createdAt:  now,
      profile:    p.profile,
      strike,
      expiration,
      dte,
      delta,
      premium:    premiumEstimate,
      riskAmount: totalRisk,
      contracts,
      breakEven,
      probabilityProfit,
      // Greeks + real pricing — populated in Phase 5
      iv:     undefined,
      ivRank: undefined,
      bid:    undefined,
      ask:    undefined,
      gamma:  undefined,
      theta:  undefined,
      vega:   undefined,
    };
  });
}

// ─────────────────────────────────────────────────────────────
// ALIGNMENT SCORE CALCULATOR
// Phase 8 — combines all five intelligence layers
// ─────────────────────────────────────────────────────────────

interface AlignmentInput {
  technicalScore:    number;   // from Pine Script V2 (0–100)
  flowScore:         number;   // from options flow / dark pool
  congressScore:     number;   // from congressional trading
  institutionalScore: number;  // from hedge fund / pension positioning
  behavioralScore:   number;   // from Mental Edge trader score
}

interface AlignmentOutput {
  score: number;
  grade: SignalGrade;
  breakdown: AlignmentInput;
}

const ALIGNMENT_WEIGHTS = {
  technicalScore:     0.30,
  flowScore:          0.25,
  institutionalScore: 0.20,
  congressScore:      0.15,
  behavioralScore:    0.10,
};

export function calculateAlignmentScore(input: AlignmentInput): AlignmentOutput {
  const score = Math.round(
    input.technicalScore     * ALIGNMENT_WEIGHTS.technicalScore +
    input.flowScore          * ALIGNMENT_WEIGHTS.flowScore +
    input.institutionalScore * ALIGNMENT_WEIGHTS.institutionalScore +
    input.congressScore      * ALIGNMENT_WEIGHTS.congressScore +
    input.behavioralScore    * ALIGNMENT_WEIGHTS.behavioralScore
  );

  return {
    score,
    grade: scoreToGrade(score),
    breakdown: input,
  };
}

// ─────────────────────────────────────────────────────────────
// P&L CALCULATOR
// ─────────────────────────────────────────────────────────────

export function calculatePnL(execution: TradeExecution): number | null {
  if (!execution.exitPrice) return null;
  const diff = execution.signalType === "CALL"
    ? execution.exitPrice - execution.entryPrice
    : execution.entryPrice - execution.exitPrice;
  return +(diff * 100 * execution.contracts).toFixed(2);
}

// ─────────────────────────────────────────────────────────────
// MENTAL EDGE SCORE CALCULATOR
// Evaluates post-trade behavior against the plan
// ─────────────────────────────────────────────────────────────

interface MentalEdgeInput {
  followedPlan:     boolean;
  followedSizing:   boolean;
  followedStopLoss: boolean;
  tookTP1:          boolean;
  outcome:          SignalStatus;
  signalQuality:    SignalQuality;
  regime:           MarketRegime;
  pnl?:             number;
}

export function calculateMentalEdgeScore(input: MentalEdgeInput): {
  disciplineScore:   number;
  executionScore:    number;
  riskScore:         number;
  consistencyScore:  number;
  overallScore:      number;
} {
  // Discipline: followed the rules?
  const disciplineScore = Math.round(
    (input.followedPlan     ? 40 : 0) +
    (input.followedSizing   ? 30 : 0) +
    (input.followedStopLoss ? 30 : 0)
  );

  // Execution: entered/exited cleanly?
  const executionScore = Math.round(
    (input.tookTP1                ? 50 : 0) +
    (input.outcome !== "STOPPED"  ? 30 : 0) +
    (input.outcome === "TP2" || input.outcome === "TP3" ? 20 : 0)
  );

  // Risk: appropriate for quality and regime?
  const riskScore = Math.round(
    (input.followedSizing                          ? 60 : 20) +
    (input.signalQuality === "ELITE"               ? 20 : 10) +
    (input.regime !== "VOL_COMPRESSION"            ? 20 :  0)
  );

  // Consistency: outcome matches expected for setup quality?
  const qualityMap: Record<SignalQuality, number> = {
    ELITE: 90, STRONG: 75, MODERATE: 55, WEAK: 35, SKIP: 0,
  };
  const expectedBase = qualityMap[input.signalQuality];
  const actualGood   = ["TP1","TP2","TP3","CLOSED"].includes(input.outcome);
  const consistencyScore = Math.round(actualGood ? expectedBase : 100 - expectedBase);

  const overallScore = Math.round(
    disciplineScore  * 0.35 +
    executionScore   * 0.25 +
    riskScore        * 0.25 +
    consistencyScore * 0.15
  );

  return { disciplineScore, executionScore, riskScore, consistencyScore, overallScore };
}

// ─────────────────────────────────────────────────────────────
// TRADER DNA BUILDER
// Aggregates all mental edge scores into a profile
// Requires 100+ trades for full accuracy
// ─────────────────────────────────────────────────────────────

export function buildTraderDNA(
  traderId: string,
  scores: MentalEdgeScore[],
  signals: Signal[],
  executions: TradeExecution[]
): TraderDNA {
  const now = new Date();

  // Build regime performance map
  const regimes: MarketRegime[] = [
    "TREND_DAY","MOMENTUM","RANGE_DAY","VOL_EXPANSION","VOL_COMPRESSION"
  ];
  const qualities: SignalQuality[] = [
    "ELITE","STRONG","MODERATE","WEAK","SKIP"
  ];

  function winsFor(filter: (e: TradeExecution, s: Signal) => boolean) {
    const filtered = executions.filter(e => {
      const sig = signals.find(s => s.id === e.signalId);
      return sig ? filter(e, sig) : false;
    });
    if (!filtered.length) return 0;
    const wins = filtered.filter(e => (e.pnl ?? 0) > 0).length;
    return +(wins / filtered.length).toFixed(3);
  }

  function avgPnlFor(filter: (e: TradeExecution, s: Signal) => boolean) {
    const filtered = executions.filter(e => {
      const sig = signals.find(s => s.id === e.signalId);
      return sig ? filter(e, sig) : false;
    });
    if (!filtered.length) return 0;
    const total = filtered.reduce((sum, e) => sum + (e.pnl ?? 0), 0);
    return +(total / filtered.length).toFixed(2);
  }

  const winRateByRegime = Object.fromEntries(
    regimes.map(r => [r, winsFor((e, s) => s.regime === r)])
  ) as Record<MarketRegime, number>;

  const avgPnlByRegime = Object.fromEntries(
    regimes.map(r => [r, avgPnlFor((e, s) => s.regime === r)])
  ) as Record<MarketRegime, number>;

  const winRateByQuality = Object.fromEntries(
    qualities.map(q => [q, winsFor((e, s) => s.quality === q)])
  ) as Record<SignalQuality, number>;

  const avgPnlByQuality = Object.fromEntries(
    qualities.map(q => [q, avgPnlFor((e, s) => s.quality === q)])
  ) as Record<SignalQuality, number>;

  // Best regime
  const bestRegime = regimes.reduce((best, r) =>
    (winRateByRegime[r] ?? 0) > (winRateByRegime[best] ?? 0) ? r : best
  , regimes[0]);

  // Avg behavioral scores
  const avg = (arr: number[]) =>
    arr.length ? Math.round(arr.reduce((a,b) => a+b, 0) / arr.length) : 0;

  const avgDisciplineScore  = avg(scores.map(s => s.disciplineScore));
  const avgExecutionScore   = avg(scores.map(s => s.executionScore));
  const avgRiskScore        = avg(scores.map(s => s.riskScore));
  const avgConsistencyScore = avg(scores.map(s => s.consistencyScore));

  // Behavioral patterns (simple heuristic)
  const patterns: string[] = [];
  if (avgExecutionScore < 50) patterns.push("Cuts winners early");
  if (avgDisciplineScore < 50) patterns.push("Deviates from plan under pressure");
  if (avgRiskScore < 50) patterns.push("Oversizes on weak setups");
  if (scores.filter(s => s.outcome === "STOPPED").length / (scores.length || 1) > 0.4)
    patterns.push("Stop loss adherence needs work");

  return {
    traderId,
    updatedAt: now,
    tradeCount: executions.length,
    winRateByRegime,
    avgPnlByRegime,
    winRateByQuality,
    avgPnlByQuality,
    topTickers: [],
    bestRegime,
    avgDisciplineScore,
    avgExecutionScore,
    avgRiskScore,
    avgConsistencyScore,
    behavioralPatterns: patterns,
    personalRiskRecommendation: avgDisciplineScore >= 80 ? 1.0 : 0.5,
  };
}
