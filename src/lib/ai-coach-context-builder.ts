// ============================================================
// EdgeFlow AI Coach — Context Builder
// lib/ai-coach-context-builder.ts
// ============================================================
// Takes five data sources and assembles them into one structured
// CoachContext object. Pure function — no DB access, fully
// testable. The API route gathers the data; this assembles it.
//
// Sources:
//   Signal          — the trade setup itself
//   AlignmentPayload — Phase 8C six-factor score + permission
//   Contracts       — Smart Strike Selector™ tiers
//   BubbleSnapshot  — Phase 8B cycle stage + analog
//   TraderDNA       — Phase 7 behavioral profile
// ============================================================

import type { CycleStage, MarketRegime, TraderDNA } from "./signal-registry.types";
import type { AlignmentResult, TradePermission } from "./smart-money-alignment";

// ─────────────────────────────────────────────────────────────
// INPUT TYPES
// ─────────────────────────────────────────────────────────────

export interface SignalContext {
  id:               string;
  ticker:           string;
  signalType:       "CALL" | "PUT";
  score:            number;          // Smart Money Confluence Score™ from Pine Script
  grade:            string;          // A, B+, etc.
  quality:          string;          // ELITE | STRONG | MODERATE | WEAK
  regime:           MarketRegime;
  pattern:          string;          // BOS Break, Engulfing, etc.
  mtfScore:         string;          // "3/3"
  volumeMultiplier: number;
  entry:            number;
  stopLoss:         number;
  tp1:              number;
  tp2:              number;
  tp3?:             number;
}

export interface ContractTier {
  profile:    "CONSERVATIVE" | "BALANCED" | "AGGRESSIVE";
  strike:     number;
  expiration: string;
  dte:        number;
  delta:      number;
  premium?:   number;
  contracts:  number;
  riskAmount: number;
}

export interface CycleContext {
  stage:            CycleStage;
  bubbleProbability: number;
  topAnalog?:       string;
  topSimilarity?:   number;
  riskMultiplier:   number;
  suggestedRiskPct: number;
  aiNarrative?:     string;
}

// ─────────────────────────────────────────────────────────────
// ASSEMBLED COACH CONTEXT
// Everything the AI Coach needs in one object.
// ─────────────────────────────────────────────────────────────

export interface CoachContext {
  // Signal identity
  signal:     SignalContext;

  // Six-factor alignment
  alignment:  AlignmentResult;

  // Contract options from Smart Strike Selector™
  contracts:  ContractTier[];

  // Market cycle intelligence
  cycle:      CycleContext | null;

  // Trader behavioral profile (null if < 5 trades logged)
  traderDNA:  TraderDNA | null;

  // Pre-trade readiness from Mental Edge check-in
  readiness?: {
    score:      number;    // 1-10
    sleep:      number;    // hours
    confidence: number;    // 1-10
    stress:     number;    // 1-10
    mood:       string;
  };

  // Derived flags — pre-computed so the response builder
  // doesn't re-derive them from raw data
  flags: CoachFlags;
}

export interface CoachFlags {
  // Cycle environment
  isDangerousCycleStage:   boolean;   // Euphoria or Distribution
  isLateStage:             boolean;   // Late Expansion too
  cycleAlignedWithSignal:  boolean;   // cycle direction matches signal

  // Behavioral warnings
  hasBehavioralPattern:    boolean;   // TraderDNA has a known weakness
  relevantPatternForSetup: string | null; // the specific pattern that applies here

  // Signal strength
  isEliteSetup:            boolean;   // quality === ELITE
  isMtfFullAlignment:      boolean;   // mtfScore === "3/3"
  isHighVolume:            boolean;   // volumeMultiplier >= 1.5

  // Permission
  isSizeReduced:           boolean;   // permission !== FULL_SIZE
  isBlocked:               boolean;   // permission === BLOCKED

  // Contract recommendation
  recommendedProfile:      "CONSERVATIVE" | "BALANCED" | "AGGRESSIVE";
  recommendedProfileReason: string;

  // Data completeness
  hasCycleData:            boolean;
  hasTraderDNA:            boolean;
  hasBehavioralScore:      boolean;
}

// ─────────────────────────────────────────────────────────────
// DANGEROUS CYCLE STAGES
// ─────────────────────────────────────────────────────────────

const DANGEROUS_STAGES: CycleStage[] = ["EUPHORIA", "DISTRIBUTION"];
const LATE_STAGES:      CycleStage[] = ["LATE_EXPANSION", "EUPHORIA", "DISTRIBUTION"];

// ─────────────────────────────────────────────────────────────
// CONTRACT PROFILE SELECTOR
// Recommends a tier based on the alignment score, regime,
// and cycle stage. The logic encodes real options strategy:
// — 0DTE/aggressive only when conditions are clean
// — Balanced is the default sensible choice
// — Conservative when environment is hostile or score is low
// ─────────────────────────────────────────────────────────────

function selectContractProfile(
  alignment: AlignmentResult,
  regime: MarketRegime,
  cycle: CycleContext | null,
  traderDNA: TraderDNA | null
): { profile: "CONSERVATIVE" | "BALANCED" | "AGGRESSIVE"; reason: string } {
  const score       = alignment.finalScore;
  const permission  = alignment.permission;
  const stage       = cycle?.stage;

  // Blocked — no contract recommendation
  if (permission === "BLOCKED") {
    return {
      profile: "CONSERVATIVE",
      reason: "No contract recommended — permission is BLOCKED. Stand aside.",
    };
  }

  // Dangerous cycle stage overrides chart quality
  if (stage && DANGEROUS_STAGES.includes(stage)) {
    return {
      profile: "CONSERVATIVE",
      reason: `${stage.replace("_"," ")} cycle stage — use longer DTE (7-14 days) to survive potential volatility spikes.`,
    };
  }

  // Late stage: avoid 0DTE regardless of score
  if (stage && LATE_STAGES.includes(stage) && score < 82) {
    return {
      profile: "BALANCED",
      reason: "Late cycle — enough delta for directional follow-through without 0DTE overexposure.",
    };
  }

  // Aggressive only when: high score + Trend Day + full MTF + good cycle
  if (score >= 85 && (regime === "TREND_DAY" || regime === "MOMENTUM") &&
      (!stage || !LATE_STAGES.includes(stage))) {
    return {
      profile: "AGGRESSIVE",
      reason: "High alignment + Trend Day regime — short DTE maximizes leverage on a clean directional move.",
    };
  }

  // Conservative when: low score, caution permission, or trader DNA shows 0DTE struggles
  if (score < 62 || permission === "CAUTION") {
    const dtePref = traderDNA?.personalDtePreference;
    return {
      profile: "CONSERVATIVE",
      reason: dtePref
        ? `Lower alignment — use longer DTE matching your historical preference (${dtePref}+ days).`
        : "Lower alignment — longer DTE reduces time-decay risk while waiting for the move.",
    };
  }

  // Default: Balanced
  return {
    profile: "BALANCED",
    reason: "Solid alignment — balanced delta and DTE gives enough directional exposure without overcommitting.",
  };
}

// ─────────────────────────────────────────────────────────────
// BEHAVIORAL PATTERN MATCHER
// Finds the TraderDNA pattern most relevant to THIS specific setup.
// Returns null if no relevant pattern exists.
// ─────────────────────────────────────────────────────────────

function findRelevantBehavioralPattern(
  dna: TraderDNA | null,
  regime: MarketRegime,
  signalType: "CALL" | "PUT"
): string | null {
  if (!dna || !dna.behavioralPatterns.length) return null;

  const patterns = dna.behavioralPatterns;

  // Priority order: most specific to least specific
  const regimePatterns = patterns.filter(p =>
    p.toLowerCase().includes(regime.toLowerCase().replace("_", " ")) ||
    p.toLowerCase().includes(regime.toLowerCase().replace("_", ""))
  );
  if (regimePatterns.length) return regimePatterns[0];

  const dirPatterns = patterns.filter(p =>
    p.toLowerCase().includes(signalType === "CALL" ? "call" : "put") ||
    p.toLowerCase().includes(signalType === "CALL" ? "winner" : "loss")
  );
  if (dirPatterns.length) return dirPatterns[0];

  // Return the first general pattern if nothing more specific matches
  return patterns[0] ?? null;
}

// ─────────────────────────────────────────────────────────────
// MAIN — buildCoachContext()
// ─────────────────────────────────────────────────────────────

export function buildCoachContext(opts: {
  signal:     SignalContext;
  alignment:  AlignmentResult;
  contracts:  ContractTier[];
  cycle:      CycleContext | null;
  traderDNA:  TraderDNA | null;
  readiness?: CoachContext["readiness"];
}): CoachContext {
  const { signal, alignment, contracts, cycle, traderDNA, readiness } = opts;

  const stage = cycle?.stage;

  // Contract recommendation
  const { profile: recommendedProfile, reason: recommendedProfileReason } =
    selectContractProfile(alignment, signal.regime, cycle, traderDNA);

  // Behavioral pattern relevant to this setup
  const relevantPattern = findRelevantBehavioralPattern(
    traderDNA, signal.regime, signal.signalType
  );

  // Cycle direction check: is the cycle aligned with the signal?
  // Bullish cycle stages (Expansion, Momentum, Recovery) align with CALLs.
  // Bearish stages (Distribution, Contraction, Capitulation) align with PUTs.
  const bullishStages: CycleStage[] = ["EARLY_ACCUMULATION", "EXPANSION", "RECOVERY"];
  const bearishStages: CycleStage[] = ["DISTRIBUTION", "CONTRACTION", "CAPITULATION"];
  const cycleAligned = stage
    ? (signal.signalType === "CALL" && bullishStages.includes(stage)) ||
      (signal.signalType === "PUT"  && bearishStages.includes(stage))
    : true; // no data = don't penalize

  const flags: CoachFlags = {
    isDangerousCycleStage:    !!stage && DANGEROUS_STAGES.includes(stage),
    isLateStage:              !!stage && LATE_STAGES.includes(stage),
    cycleAlignedWithSignal:   cycleAligned,

    hasBehavioralPattern:     !!relevantPattern,
    relevantPatternForSetup:  relevantPattern,

    isEliteSetup:             signal.quality === "ELITE",
    isMtfFullAlignment:       signal.mtfScore === "3/3",
    isHighVolume:             signal.volumeMultiplier >= 1.5,

    isSizeReduced:            alignment.permission !== "FULL_SIZE" && alignment.permission !== "ALLOWED",
    isBlocked:                alignment.permission === "BLOCKED",

    recommendedProfile,
    recommendedProfileReason,

    hasCycleData:             cycle !== null,
    hasTraderDNA:             traderDNA !== null && (traderDNA.tradeCount ?? 0) >= 5,
    hasBehavioralScore:       (alignment.contributions ?? [])
                                .some(c => c.label === "behavioral" && c.available),
  };

  return { signal, alignment, contracts, cycle, traderDNA, readiness, flags };
}