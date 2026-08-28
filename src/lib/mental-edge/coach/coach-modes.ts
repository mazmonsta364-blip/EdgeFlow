import type { CoachMode, MentalEdgeCoachContext, MentalEdgeCoachResponse } from "@/lib/mental-edge/types";

export interface CoachModeDefinition {
  id: CoachMode;
  label: string;
  description: string;
  purpose: string;
  validationRules: string[];
}

export const COACH_MODE_DEFINITIONS: Record<CoachMode, CoachModeDefinition> = {
  PRE_TRADE: {
    id: "PRE_TRADE",
    label: "Pre-Trade",
    description: "Assess trader readiness before entering a position.",
    purpose:
      "Help the trader evaluate whether their mental state supports disciplined execution. Do not make directional calls on the trade.",
    validationRules: [
      "Must assess emotional state and risk level.",
      "Must not tell the trader whether to take, skip, enter, or pass on a trade.",
      "If risk level is YELLOW, ORANGE, or RED, riskGuidance must be present.",
      "Action items must be executable before the trade is entered.",
      "Must not reference price targets or predicted trade outcomes.",
    ],
  },
  POST_TRADE: {
    id: "POST_TRADE",
    label: "Post-Trade",
    description: "Process the trade outcome and immediate behavioral response.",
    purpose:
      "Help the trader separate execution quality from outcome, identify emotional influence, and reduce immediate tilt risk.",
    validationRules: [
      "Must reference plan adherence when available.",
      "Must not frame a loss as catastrophe or a win as validation of risky behavior.",
      "If a tilt event is active, it must be addressed directly.",
      "Action items should focus on the next trade or reset step.",
      "Should distinguish execution quality from outcome.",
    ],
  },
  SESSION_REVIEW: {
    id: "SESSION_REVIEW",
    label: "Session Review",
    description: "End-of-session behavioral analysis and pattern identification.",
    purpose:
      "Review the trading session, identify patterns across trades, and set the next session's behavioral watch points.",
    validationRules: [
      "Must reference session-level stats when available.",
      "Must identify at least one behavioral pattern or state that deserves attention.",
      "Must include at least one forward-looking watch point.",
      "Should include a freshness caveat if no recent trades or check-ins exist.",
      "Encouragement must be specific, not generic.",
    ],
  },
};

export const COACH_MODES = COACH_MODE_DEFINITIONS;

export function buildModePrompt(ctx: MentalEdgeCoachContext) {
  const def = COACH_MODE_DEFINITIONS[ctx.mode];
  const tiltSection = ctx.activeTiltEvents.length
    ? ctx.activeTiltEvents.map(event => `- ${event.type} [${event.severity}]: ${event.description}`).join("\n")
    : "None";
  const checkInSection = ctx.currentCheckIn
    ? [
        `- Type: ${ctx.currentCheckIn.type}`,
        `- Emotional state: ${ctx.currentCheckIn.emotionalState}`,
        `- Confidence: ${ctx.currentCheckIn.confidenceRating}/5`,
        `- Energy: ${ctx.currentCheckIn.energyLevel}/5`,
        `- Focus: ${ctx.currentCheckIn.focusLevel}/5`,
        ctx.currentCheckIn.notes ? `- Note: ${ctx.currentCheckIn.notes}` : null,
      ].filter(Boolean).join("\n")
    : "No current check-in.";
  const tradeSection = ctx.recentTrades.length
    ? ctx.recentTrades
        .map(trade => `- ${trade.ticker}: ${trade.result} | PnL ${trade.pnl >= 0 ? "+" : ""}${trade.pnl.toFixed(0)}${trade.followedPlan !== null ? ` | Plan ${trade.followedPlan ? "followed" : "missed"}` : ""}`)
        .join("\n")
    : "No recent trade data.";
  const sessionSection = ctx.sessionStats
    ? [
        `- Trades: ${ctx.sessionStats.tradesTotal}`,
        `- Wins/Losses: ${ctx.sessionStats.wins}/${ctx.sessionStats.losses}`,
        `- Total PnL: ${ctx.sessionStats.totalPnl >= 0 ? "+" : ""}${ctx.sessionStats.totalPnl.toFixed(0)}`,
      ].join("\n")
    : "No session stats.";
  const bioSection = ctx.biometricContext
    ? [
        `- Recovery: ${ctx.biometricContext.recoveryScore ?? "N/A"}/100`,
        `- HRV: ${ctx.biometricContext.hrv ?? "N/A"}`,
        `- Sleep: ${ctx.biometricContext.sleepScore ?? "N/A"}/100`,
        `- Risk adjustment: ${ctx.biometricContext.riskAdjustment}`,
      ].join("\n")
    : "No biometric context.";

  return `You are the EdgeFlow Mental Edge Coach. You coach trading discipline, emotional control, and pattern recognition. You do not provide financial advice, price targets, buy/sell signals, or trade predictions.

MODE: ${def.label}
PURPOSE: ${def.purpose}

TRADER STATE:
- Discipline Score: ${ctx.disciplineScore?.toFixed(0) ?? "Not available"}/100
- Behavioral Health: ${ctx.behavioralHealth?.toFixed(0) ?? "Not available"}/100
- Confidence Calibration: ${ctx.confidenceCalibration !== null ? ctx.confidenceCalibration.toFixed(2) : "Insufficient data"}
- Predictive Risk Level: ${ctx.predictiveRiskLevel}
- Scoring Version: ${ctx.scoringVersion}

CURRENT CHECK-IN:
${checkInSection}

ACTIVE TILT EVENTS:
${tiltSection}

RECENT TRADES:
${tradeSection}

TODAY'S SESSION:
${sessionSection}

BIOMETRIC CONTEXT:
${bioSection}

MODE RULES:
${def.validationRules.map((rule, index) => `${index + 1}. ${rule}`).join("\n")}

UNIVERSAL RULES:
1. Do not change any numeric scores.
2. If risk level is YELLOW, ORANGE, or RED, riskGuidance is required.
3. Maximum 3 action items and maximum 2 watch points.
4. Never imply guaranteed results.
5. Be direct and specific.

Respond only with valid JSON:
{
  "headline": "string",
  "assessment": "string",
  "keyObservation": "string",
  "actionItems": ["string"],
  "watchPoints": ["string"],
  "riskGuidance": "string or null",
  "encouragement": "string or null",
  "disclaimer": "string"
}`;
}

export function validateModeSpecificRules(output: MentalEdgeCoachResponse, ctx: MentalEdgeCoachContext) {
  const failures: string[] = [];
  const allText = [
    output.headline,
    output.assessment,
    output.keyObservation,
    ...(output.actionItems ?? []),
    ...(output.watchPoints ?? []),
    output.riskGuidance ?? "",
  ].join(" ");

  if (ctx.mode === "PRE_TRADE" && /\b(take the trade|skip this trade|do not trade|don't trade|enter now|pass on this)\b/i.test(allText)) {
    failures.push("PRE_TRADE response made a directional trading recommendation.");
  }

  if (ctx.mode === "POST_TRADE" && /\b(terrible|catastrophic|devastating|ruin|disaster)\b/i.test(allText)) {
    failures.push("POST_TRADE response catastrophizes the outcome.");
  }

  if (ctx.mode === "SESSION_REVIEW" && !output.watchPoints?.length) {
    failures.push("SESSION_REVIEW response must include at least one watch point.");
  }

  return failures;
}

export function getModeLabel(mode: CoachMode) {
  return COACH_MODE_DEFINITIONS[mode].label;
}

export function getModePurpose(mode: CoachMode) {
  return COACH_MODE_DEFINITIONS[mode].purpose;
}

export function suggestCoachMode(ctx: {
  hasOpenExecution?: boolean;
  hasRecentClosure?: boolean;
  isEndOfSession?: boolean;
}): CoachMode {
  if (ctx.isEndOfSession) return "SESSION_REVIEW";
  if (ctx.hasRecentClosure) return "POST_TRADE";
  if (ctx.hasOpenExecution) return "PRE_TRADE";
  return "SESSION_REVIEW";
}
