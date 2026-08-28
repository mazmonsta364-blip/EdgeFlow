// ============================================================
// EdgeFlow Smart Money Alignment Score™ — Phase 8C
// lib/smart-money-alignment.ts
// ============================================================
// The final intelligence layer. Takes all six sub-scores and
// produces a single trade-grade: Final Alignment Score, Grade,
// Trade Permission, Suggested Risk %, and AI Coach explanation.
//
// Key design rule (per spec):
//   Cycle score is NOT purely additive. In EUPHORIA or
//   DISTRIBUTION stages, it applies a penalty that reduces
//   permission and risk even when technicals and flow are
//   bullish. A great chart in a terrible market environment
//   does not earn full size.
//
// Pipeline:
//   1. Receive six sub-scores (any may be null = not yet available)
//   2. Apply cycle penalty/bonus to the weighted composite
//   3. Compute final score, grade, and permission
//   4. Compute suggested risk % (baseline × multipliers)
//   5. Build structured AI Coach explanation
// ============================================================

import type { CycleStage } from "./signal-registry.types";

// ─────────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────────

export type AlignmentGrade = "A+" | "A" | "A-" | "B+" | "B" | "B-" | "C+" | "C" | "D";

export type TradePermission =
  | "FULL_SIZE"          // ≥85 — all systems aligned, normal or elevated risk
  | "ALLOWED"            // 70-84 — good setup, standard size
  | "REDUCED_SIZE"       // 55-69 — proceed but cut position
  | "CAUTION"            // 40-54 — weak alignment, minimal size only
  | "BLOCKED";           // <40 — too many factors against it

export interface AlignmentInputs {
  // The six intelligence layers — all optional so the score
  // degrades gracefully as data becomes available over time.
  // A null score means "not yet available", not "zero".
  technicalScore?:    number;   // 0-100 from Pine Script V2
  flowScore?:         number;   // 0-100 from Phase 8A options flow
  congressScore?:     number;   // 0-100 from Phase 8A congressional
  institutionalScore?: number;  // 0-100 from Phase 8A 13F/insider
  behavioralScore?:   number;   // 0-100 from Mental Edge (Phase 7)
  cycleScore?:        number;   // 0-100 from Bubble Engine (Phase 8B)

  // Cycle stage — used for the penalty/bonus logic
  // Separate from cycleScore so the penalty can be stage-specific
  // even if the raw score doesn't fully capture the danger
  cycleStage?:        CycleStage;

  // Trader's account baseline risk % (e.g. 1.0 = 1% per trade)
  baselineRiskPct?:   number;

  // Signal direction — affects how cycle stage interacts with score
  // (a CALL during DISTRIBUTION is penalized more than a PUT)
  signalType?:        "CALL" | "PUT";
}

export interface ScoreContribution {
  label:       string;
  score:       number;       // the raw sub-score (0-100)
  weight:      number;       // its weight in the composite
  contribution: number;      // score × weight, contribution to final
  available:   boolean;      // was this score present?
  note:        string;       // one-line plain English read of this score
}

export interface AlignmentResult {
  // Core outputs
  finalScore:       number;           // 0-100
  grade:            AlignmentGrade;
  permission:       TradePermission;
  suggestedRiskPct: number;           // e.g. 0.65 means 0.65% of account

  // Penalty applied by cycle stage
  cyclePenalty:     number;           // 0 = no penalty, negative = reduced score
  cycleWarning:     string | null;    // plain English if penalty was applied

  // Score breakdown — one entry per layer
  contributions:    ScoreContribution[];
  dataCompleteness: number;           // 0-1 — fraction of scores present

  // AI Coach output
  headline:         string;           // e.g. "A- Setup — Reduced Size"
  summary:          string;           // 2-3 sentence plain English explanation
  bullets:          string[];         // supporting evidence list
}

// ─────────────────────────────────────────────────────────────
// WEIGHTS
// Six factors, weights sum to 1.0.
// Technical is the strongest single predictor (it's the chart —
// the most immediate reality). Flow is second because it reflects
// live informed-money positioning. Cycle is the environment check;
// its influence comes partly through the penalty system, not just
// its additive weight.
// ─────────────────────────────────────────────────────────────

const WEIGHTS = {
  technical:    0.28,
  flow:         0.22,
  institutional: 0.18,
  congress:     0.12,
  behavioral:   0.10,
  cycle:        0.10,   // additive weight is modest — cycle acts mainly through penalty
} as const;

// ─────────────────────────────────────────────────────────────
// CYCLE PENALTY TABLE
// Applied ON TOP of the weighted composite. The cycle score
// contributes its share of points additively, AND then the
// penalty below adjusts the final score downward for dangerous
// stages — regardless of how good the other five factors look.
//
// Penalty values are negative point adjustments to the final score.
// EUPHORIA: -12 points (a 90-scoring setup becomes 78 in peak mania)
// DISTRIBUTION: -8 points (smart money leaving, fade bullish signals)
// CONTRACTION: -5 points (downtrend, reduce but don't fully block)
// Supportive stages get a small positive adjustment.
// ─────────────────────────────────────────────────────────────

const CYCLE_PENALTY: Record<CycleStage, number> = {
  EARLY_ACCUMULATION: -3,   // uncertainty — slight caution
  EXPANSION:          +4,   // ideal conditions — small bonus
  LATE_EXPANSION:     -2,   // slightly stretched
  EUPHORIA:           -12,  // dangerous — hard penalty
  DISTRIBUTION:       -8,   // smart money exiting
  CONTRACTION:        -5,   // downtrend active
  CAPITULATION:       +2,   // contrarian opportunity forming
  RECOVERY:           +3,   // early uptrend — slight reward
};

// Additional directional penalty: calling long into a DISTRIBUTION
// or EUPHORIA stage is worse than calling short (which aligns
// with the market environment)
const DIRECTIONAL_EXTRA_PENALTY: Partial<Record<CycleStage, number>> = {
  EUPHORIA:     -4,   // extra hit for CALL signals only
  DISTRIBUTION: -4,
  CONTRACTION:  -3,
};

// ─────────────────────────────────────────────────────────────
// GRADE TABLE
// Finer-grained than the 6-tier Signal grade — includes minus
// grades so a 79 "B+" doesn't feel the same as an 85 "A-"
// ─────────────────────────────────────────────────────────────

function scoreToGrade(score: number): AlignmentGrade {
  if (score >= 92) return "A+";
  if (score >= 87) return "A";
  if (score >= 82) return "A-";
  if (score >= 77) return "B+";
  if (score >= 72) return "B";
  if (score >= 65) return "B-";
  if (score >= 58) return "C+";
  if (score >= 48) return "C";
  return "D";
}

function scoreToPermission(score: number): TradePermission {
  if (score >= 85) return "FULL_SIZE";
  if (score >= 70) return "ALLOWED";
  if (score >= 55) return "REDUCED_SIZE";
  if (score >= 40) return "CAUTION";
  return "BLOCKED";
}

// ─────────────────────────────────────────────────────────────
// RISK % CALCULATOR
// Chains two multipliers:
//   1. Permission multiplier — from the trade permission level
//   2. Cycle multiplier — from the stage-specific risk table
//      (same values as Phase 8B, but applied here so the final
//       risk % is the product of both, not just one)
// ─────────────────────────────────────────────────────────────

const PERMISSION_RISK_MULT: Record<TradePermission, number> = {
  FULL_SIZE:    1.00,
  ALLOWED:      1.00,
  REDUCED_SIZE: 0.65,
  CAUTION:      0.40,
  BLOCKED:      0.00,
};

const CYCLE_RISK_MULT: Partial<Record<CycleStage, number>> = {
  EARLY_ACCUMULATION: 0.80,
  EXPANSION:          1.00,
  LATE_EXPANSION:     0.85,
  EUPHORIA:           0.50,
  DISTRIBUTION:       0.65,
  CONTRACTION:        0.60,
  CAPITULATION:       0.80,
  RECOVERY:           0.90,
};

function computeSuggestedRisk(
  permission: TradePermission,
  stage: CycleStage | undefined,
  baseline: number
): number {
  const permMult  = PERMISSION_RISK_MULT[permission];
  const cycleMult = stage ? (CYCLE_RISK_MULT[stage] ?? 1.0) : 1.0;
  // Take the MORE conservative of the two multipliers —
  // don't compound them multiplicatively or tiny scores
  // vanish to near-zero, which is harder to explain to a trader.
  const effectiveMult = Math.min(permMult, cycleMult);
  const raw = baseline * effectiveMult;
  return Math.max(0, +raw.toFixed(2));
}

// ─────────────────────────────────────────────────────────────
// SCORE NOTES — human-readable interpretation of each sub-score
// ─────────────────────────────────────────────────────────────

function scoreNote(label: string, score: number): string {
  const tier = score >= 80 ? "strong" : score >= 60 ? "moderate" : score >= 40 ? "mixed" : "weak";
  const notes: Record<string, Record<string, string>> = {
    technical:     { strong:"Chart aligned, multi-TF bullish, BOS confirmed", moderate:"Mixed price action — some confluence", mixed:"Partial alignment only", weak:"Chart not supportive" },
    flow:          { strong:"Large bullish options sweep + dark pool activity", moderate:"Options flow slightly bullish", mixed:"Flow neutral or split", weak:"Bearish flow or no unusual activity" },
    institutional: { strong:"13F + insider buying confirmed", moderate:"Mild institutional accumulation", mixed:"No clear institutional direction", weak:"Institutional distribution detected" },
    congress:      { strong:"Multiple congressional buys, committee-relevant", moderate:"One or two congressional disclosures", mixed:"Mixed signals", weak:"Congressional selling detected" },
    behavioral:    { strong:"Discipline and execution scores high", moderate:"Average behavioral consistency", mixed:"Some behavioral risk factors", weak:"Behavioral pattern suggests caution" },
    cycle:         { strong:"Cycle conditions supportive", moderate:"Moderate cycle environment", mixed:"Late-stage — caution warranted", weak:"Cycle conditions hostile to longs" },
  };
  return notes[label]?.[tier] ?? `Score ${score}/100`;
}

// ─────────────────────────────────────────────────────────────
// AI COACH EXPLANATION BUILDER
// ─────────────────────────────────────────────────────────────

function buildExplanation(
  inputs: AlignmentInputs,
  result: Omit<AlignmentResult, "headline" | "summary" | "bullets">
): { headline: string; summary: string; bullets: string[] } {
  const { finalScore, grade, permission, suggestedRiskPct, cyclePenalty, contributions } = result;
  const stage = inputs.cycleStage;
  const type  = inputs.signalType ?? "CALL";
  const baseline = inputs.baselineRiskPct ?? 1.0;

  // Headline
  const permLabel: Record<TradePermission, string> = {
    FULL_SIZE:    "Full Size",
    ALLOWED:      "Allowed",
    REDUCED_SIZE: "Reduced Size",
    CAUTION:      "Caution",
    BLOCKED:      "Blocked",
  };
  const headline = `${grade} Setup — ${permLabel[permission]}`;

  // Summary — 2-3 sentences
  const available = contributions.filter(c => c.available);
  const top2 = available.sort((a,b) => b.score - a.score).slice(0, 2).map(c => c.label);
  const bottom1 = available.sort((a,b) => a.score - b.score).slice(0, 1).map(c => c.label);

  let summary = "";

  if (permission === "BLOCKED") {
    summary = `Final Alignment is ${finalScore}/100 — insufficient confluence to justify a ${type} entry. `;
    summary += `Multiple factors are not supportive. Stand aside until conditions improve.`;
  } else if (cyclePenalty < -6 && stage) {
    const stageLabel: Partial<Record<CycleStage, string>> = {
      EUPHORIA:     "Euphoria",
      DISTRIBUTION: "Distribution",
      CONTRACTION:  "Contraction",
    };
    summary = `${type === "CALL" ? "Technicals" : "Setup"} and options flow are ${top2[0] === "technical" ? "bullish" : "aligned"}, `;
    summary += `but cycle conditions are ${stageLabel[stage] ?? stage.toLowerCase().replace("_"," ")}. `;
    summary += `Position size reduced from ${baseline.toFixed(2)}% to ${suggestedRiskPct.toFixed(2)}% to account for the elevated cycle risk.`;
  } else if (permission === "FULL_SIZE") {
    summary = `Strong alignment across ${available.length} intelligence layers. `;
    summary += `${top2.map(l => l.charAt(0).toUpperCase() + l.slice(1)).join(" and ")} are the strongest contributors. `;
    summary += `Normal position sizing is appropriate.`;
  } else {
    summary = `Moderate alignment — ${top2[0] ? top2[0] + " is bullish" : "setup shows some confluence"} `;
    summary += `${bottom1[0] ? `but ${bottom1[0]} is weaker than ideal` : ""}. `;
    summary += `Reduce position size to ${suggestedRiskPct.toFixed(2)}% and target TP1 only.`;
  }

  // Evidence bullets
  const bullets: string[] = [];

  for (const c of contributions.filter(c => c.available).sort((a,b) => b.score - a.score)) {
    const arrow = c.score >= 70 ? "✅" : c.score >= 50 ? "⚠️" : "❌";
    bullets.push(`${arrow} ${c.label.charAt(0).toUpperCase() + c.label.slice(1)}: ${c.score}/100 — ${c.note}`);
  }

  if (cyclePenalty !== 0 && stage) {
    const sign = cyclePenalty > 0 ? "+" : "";
    bullets.push(
      `${cyclePenalty < 0 ? "⚠️" : "✅"} Cycle Adjustment: ${sign}${cyclePenalty} pts — ` +
      `${stage.replace("_"," ")} stage ${cyclePenalty < 0 ? "reduces" : "supports"} the final score`
    );
  }

  if (!contributions.every(c => c.available)) {
    const missing = contributions.filter(c => !c.available).map(c => c.label);
    bullets.push(`ℹ️ Missing data: ${missing.join(", ")} — score computed from available layers only`);
  }

  return { headline, summary, bullets };
}

// ─────────────────────────────────────────────────────────────
// MAIN FUNCTION — calculateAlignmentScore()
// ─────────────────────────────────────────────────────────────

export function calculateAlignmentScore(inputs: AlignmentInputs): AlignmentResult {
  const baseline = inputs.baselineRiskPct ?? 1.0;

  // Define all six layers with their weights and input values
  const layers: Array<{
    key:    keyof typeof WEIGHTS;
    label:  string;
    value:  number | undefined;
  }> = [
    { key: "technical",    label: "technical",    value: inputs.technicalScore    },
    { key: "flow",         label: "flow",         value: inputs.flowScore         },
    { key: "institutional",label: "institutional",value: inputs.institutionalScore},
    { key: "congress",     label: "congress",     value: inputs.congressScore     },
    { key: "behavioral",   label: "behavioral",   value: inputs.behavioralScore   },
    { key: "cycle",        label: "cycle",        value: inputs.cycleScore        },
  ];

  // How many layers are available?
  const available = layers.filter(l => l.value !== undefined && l.value !== null);
  const dataCompleteness = available.length / layers.length;

  // If no data at all, return a neutral result
  if (available.length === 0) {
    return {
      finalScore: 50, grade: "C+", permission: "CAUTION",
      suggestedRiskPct: baseline * 0.5, cyclePenalty: 0, cycleWarning: null,
      contributions: layers.map(l => ({
        label: l.label, score: 0, weight: WEIGHTS[l.key],
        contribution: 0, available: false,
        note: "No data available",
      })),
      dataCompleteness: 0,
      headline: "Insufficient Data", summary: "No intelligence data available yet.", bullets: [],
    };
  }

  // Re-normalize weights across only the available layers
  const totalWeight = available.reduce((sum, l) => sum + WEIGHTS[l.key], 0);

  const contributions: ScoreContribution[] = layers.map(l => {
    const isAvailable = l.value !== undefined && l.value !== null;
    const score = isAvailable ? (l.value as number) : 0;
    const normalizedWeight = isAvailable ? WEIGHTS[l.key] / totalWeight : 0;
    return {
      label:        l.label,
      score,
      weight:       WEIGHTS[l.key],
      contribution: +(score * normalizedWeight).toFixed(1),
      available:    isAvailable,
      note:         isAvailable ? scoreNote(l.label, score) : "Not yet available",
    };
  });

  // Weighted composite of available scores
  const weightedSum = contributions.reduce((sum, c) => sum + c.contribution, 0);
  let finalScore = Math.round(weightedSum);

  // Apply cycle stage penalty/bonus
  let cyclePenalty = 0;
  let cycleWarning: string | null = null;
  const stage = inputs.cycleStage;

  if (stage) {
    cyclePenalty = CYCLE_PENALTY[stage] ?? 0;

    // Extra directional penalty for hostile-cycle + bullish-signal combos
    if (inputs.signalType === "CALL" && DIRECTIONAL_EXTRA_PENALTY[stage]) {
      cyclePenalty += DIRECTIONAL_EXTRA_PENALTY[stage]!;
    }
    // PUT signals in hostile CALL environments get a slight bonus
    if (inputs.signalType === "PUT" &&
        (stage === "DISTRIBUTION" || stage === "CONTRACTION" || stage === "EUPHORIA")) {
      cyclePenalty = Math.min(cyclePenalty + 3, 0); // never positive from this path
    }

    finalScore = Math.max(0, Math.min(100, finalScore + cyclePenalty));

    if (cyclePenalty < 0) {
      const stageLabel = stage.replace(/_/g, " ");
      cycleWarning = `${stageLabel} stage applied ${cyclePenalty} point cycle penalty to final score.`;
    } else if (cyclePenalty > 0) {
      const stageLabel = stage.replace(/_/g, " ");
      cycleWarning = `${stageLabel} stage applied +${cyclePenalty} point cycle bonus.`;
    }
  }

  const grade      = scoreToGrade(finalScore);
  const permission = scoreToPermission(finalScore);
  const suggestedRiskPct = computeSuggestedRisk(permission, stage, baseline);

  const base: Omit<AlignmentResult, "headline" | "summary" | "bullets"> = {
    finalScore, grade, permission, suggestedRiskPct,
    cyclePenalty, cycleWarning, contributions, dataCompleteness,
  };

  const { headline, summary, bullets } = buildExplanation(inputs, base);

  return { ...base, headline, summary, bullets };
}

// ─────────────────────────────────────────────────────────────
// CONVENIENCE — maps a Signal record to AlignmentInputs
// ─────────────────────────────────────────────────────────────

export function signalToAlignmentInputs(signal: {
  technicalScore?:    number | null;
  flowScore?:         number | null;
  congressScore?:     number | null;
  institutionalScore?: number | null;
  behavioralScore?:   number | null;
  cycleStage?:        string | null;
  bubbleProbability?: number | null;
  signalType:         string;
}, traderBaseline = 1.0): AlignmentInputs {
  // Derive cycle score from bubble probability if a discrete
  // cycleScore field isn't stored (Phase 8B stores bubble probability,
  // not a separate "cycleScore" — bubble probability is the score)
  const cycleScore = signal.bubbleProbability !== null && signal.bubbleProbability !== undefined
    ? Math.round(100 - signal.bubbleProbability) // invert: high bubble = low cycle health
    : undefined;

  return {
    technicalScore:     signal.technicalScore    ?? undefined,
    flowScore:          signal.flowScore         ?? undefined,
    congressScore:      signal.congressScore     ?? undefined,
    institutionalScore: signal.institutionalScore ?? undefined,
    behavioralScore:    signal.behavioralScore   ?? undefined,
    cycleScore,
    cycleStage:         (signal.cycleStage as CycleStage) ?? undefined,
    baselineRiskPct:    traderBaseline,
    signalType:         signal.signalType as "CALL" | "PUT",
  };
}