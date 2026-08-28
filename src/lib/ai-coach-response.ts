// ============================================================
// EdgeFlow AI Coach — Response Generator
// lib/ai-coach-response.ts
// ============================================================
// Takes a CoachContext and produces the full coach output:
//   • Trade permission statement
//   • Why it scored that way (alignment explanation)
//   • Suggested risk %
//   • Contract tier recommendation + reason
//   • Mental Edge behavioral warning (if applicable)
//   • Cycle warning (if in hostile stage)
//
// Two modes:
//   generateStructuredCoachResponse()  — pure logic, no API call
//     Fast, deterministic, works without an API key.
//     Returns a structured CoachResponse object.
//     Used for in-line display in the Options Terminal.
//
//   generateNarrativeCoachResponse()   — calls Claude API
//     Takes the structured response and asks Claude to write
//     it as one coherent paragraph in EdgeFlow's voice.
//     Used for the full AI Coach panel and email notifications.
// ============================================================

import type { CoachContext, CoachFlags } from "./ai-coach-context-builder";
import type { TradePermission }          from "./smart-money-alignment";
import type { ContractTier }             from "./ai-coach-context-builder";

// ─────────────────────────────────────────────────────────────
// OUTPUT TYPE
// ─────────────────────────────────────────────────────────────

export interface CoachResponse {
  // The six structured sections
  permissionStatement: string;      // e.g. "B+ Setup — Reduced Size"
  alignmentExplanation: string;     // why it scored this way
  riskStatement: string;            // suggested risk with before/after
  contractRecommendation: {
    profile:    ContractTier["profile"] | null;
    label:      string;             // "SPY 543 Call · 4 DTE · Δ0.40"
    reason:     string;
    contract:   ContractTier | null;
  };
  mentalEdgeNote: string | null;    // behavioral warning, or null
  cycleWarning: string | null;      // cycle context, or null

  // One-paragraph narrative (populated by generateNarrativeCoachResponse)
  narrative: string | null;

  // Metadata
  signalId:    string;
  generatedAt: string;
  usedLLM:     boolean;
}

// ─────────────────────────────────────────────────────────────
// PERMISSION LABEL
// ─────────────────────────────────────────────────────────────

const PERMISSION_LABELS: Record<TradePermission, string> = {
  FULL_SIZE:    "Full Size",
  ALLOWED:      "Allowed",
  REDUCED_SIZE: "Reduced Size",
  CAUTION:      "Caution",
  BLOCKED:      "Blocked — Do Not Trade",
};

// ─────────────────────────────────────────────────────────────
// CONTRACT LABEL FORMATTER
// ─────────────────────────────────────────────────────────────

function formatContractLabel(c: ContractTier, ticker: string, signalType: string): string {
  const optionLetter = signalType === "CALL" ? "C" : "P";
  const premium = c.premium ? ` · ~$${c.premium.toFixed(2)}` : "";
  return `${ticker} $${c.strike} ${optionLetter} · ${c.dte}DTE · Δ${c.delta.toFixed(2)}${premium}`;
}

// ─────────────────────────────────────────────────────────────
// STRUCTURED RESPONSE BUILDER — pure logic, no API
// ─────────────────────────────────────────────────────────────

export function generateStructuredCoachResponse(ctx: CoachContext): CoachResponse {
  const { signal, alignment, contracts, cycle, traderDNA, readiness, flags } = ctx;

  // ── 1. Permission statement ──────────────────────────────────
  const gradeLetter  = alignment.grade;
  const permLabel    = PERMISSION_LABELS[alignment.permission];
  const permissionStatement = `${signal.ticker} ${signal.signalType} — ${gradeLetter} Setup, ${permLabel}`;

  // ── 2. Alignment explanation ─────────────────────────────────
  // Finds the top 2 bullish contributors and the biggest detractor
  const available = (alignment.contributions ?? []).filter(c => c.available);
  const sorted    = [...available].sort((a,b) => b.score - a.score);
  const top2      = sorted.slice(0, 2);
  const weakest   = [...available].sort((a,b) => a.score - b.score)[0];

  let alignmentExplanation = "";

  if (flags.isBlocked) {
    alignmentExplanation = `Final Alignment is ${alignment.finalScore}/100 — too many factors are working against this trade. ` +
      `${weakest ? `The weakest layer is ${weakest.label} at ${weakest.score}/100. ` : ""}` +
      `Stand aside until conditions improve.`;
  } else if (top2.length >= 2) {
    alignmentExplanation = `${top2[0].label.charAt(0).toUpperCase() + top2[0].label.slice(1)} ` +
      `(${top2[0].score}/100) and ${top2[1].label} (${top2[1].score}/100) are the strongest factors. `;

    if (flags.isMtfFullAlignment) {
      alignmentExplanation += `All three timeframes are aligned. `;
    }
    if (flags.isHighVolume) {
      alignmentExplanation += `Volume is ${signal.volumeMultiplier.toFixed(1)}× average. `;
    }
    if (flags.isLateStage && alignment.cyclePenalty < 0) {
      alignmentExplanation += `A cycle stage penalty of ${alignment.cyclePenalty} points was applied.`;
    }
  } else {
    alignmentExplanation = alignment.summary;
  }

  // ── 3. Risk statement ────────────────────────────────────────
  const baseline = traderDNA?.personalRiskRecommendation ?? 1.0;
  const suggested = alignment.suggestedRiskPct;
  const riskStatement = suggested < baseline
    ? `EdgeFlow recommends ${suggested.toFixed(2)}% risk instead of your normal ${baseline.toFixed(2)}%. ` +
      (alignment.cycleWarning ? alignment.cycleWarning : "")
    : `Normal position sizing of ${suggested.toFixed(2)}% is appropriate for this setup.`;

  // ── 4. Contract recommendation ───────────────────────────────
  const selectedTier = contracts.find(c => c.profile === flags.recommendedProfile)
    ?? contracts.find(c => c.profile === "BALANCED")
    ?? contracts[0]
    ?? null;

  const contractLabel = selectedTier
    ? formatContractLabel(selectedTier, signal.ticker, signal.signalType)
    : null;

  const contractRecommendation = {
    profile:  flags.recommendedProfile,
    label:    contractLabel ?? "No contract available",
    reason:   flags.recommendedProfileReason,
    contract: selectedTier,
  };

  // ── 5. Mental Edge note ──────────────────────────────────────
  let mentalEdgeNote: string | null = null;

  // Readiness check — warn if trader is not in good shape
  if (readiness) {
    const issues: string[] = [];
    if (readiness.sleep < 6)        issues.push(`only ${readiness.sleep}h sleep`);
    if (readiness.stress >= 7)      issues.push(`high stress (${readiness.stress}/10)`);
    if (readiness.confidence <= 4)  issues.push(`low confidence (${readiness.confidence}/10)`);
    if (issues.length) {
      mentalEdgeNote = `⚠️ Pre-trade readiness check: ${issues.join(", ")}. ` +
        `Consider reducing size by 50% or sitting this one out.`;
    }
  }

  // Behavioral pattern from Trader DNA — more specific than readiness
  if (!mentalEdgeNote && flags.hasBehavioralPattern && flags.relevantPatternForSetup) {
    const pattern = flags.relevantPatternForSetup;

    // Produce actionable advice, not just a restatement of the pattern
    const advice = pattern.toLowerCase().includes("early")
      ? "Take partial at TP1, then trail the remaining position."
      : pattern.toLowerCase().includes("oversiz") || pattern.toLowerCase().includes("risk")
      ? "Stick to the recommended contract count — don't add size mid-trade."
      : pattern.toLowerCase().includes("plan")
      ? "Write your exit rules before entering. Do not deviate."
      : pattern.toLowerCase().includes("overtrad")
      ? "This is signal #1 today. Maximum one more after this."
      : "Review your last three similar trades before executing.";

    const regimeLabel = signal.regime.replace("_", " ").toLowerCase();
    mentalEdgeNote = `You have historically ${pattern.toLowerCase()} on ${regimeLabel} setups. ${advice}`;
  }

  // ── 6. Cycle warning ────────────────────────────────────────
  let cycleWarning: string | null = null;

  if (cycle) {
    const stageLabel = cycle.stage.replace(/_/g, " ");

    if (flags.isDangerousCycleStage) {
      const analogNote = cycle.topAnalog
        ? ` Current conditions match ${cycle.topAnalog} at ${cycle.topSimilarity}% similarity.`
        : "";
      cycleWarning = `Market is in ${stageLabel} — historically a high-risk stage for new ${signal.signalType} entries.` +
        analogNote;
    } else if (flags.isLateStage) {
      const analogNote = cycle.topAnalog
        ? ` Closest analog: ${cycle.topAnalog} (${cycle.topSimilarity}% match).`
        : "";
      cycleWarning = `Market Cycle: ${stageLabel}.${analogNote} Bubble probability is ${cycle.bubbleProbability}/100. ` +
        `Position size reduced to account for late-stage conditions.`;
    } else if (!flags.cycleAlignedWithSignal) {
      cycleWarning = `Cycle stage (${stageLabel}) is not aligned with this ${signal.signalType} signal. Trade with caution.`;
    }
  }

  return {
    permissionStatement,
    alignmentExplanation,
    riskStatement,
    contractRecommendation,
    mentalEdgeNote,
    cycleWarning,
    narrative:   null,   // populated by generateNarrativeCoachResponse()
    signalId:    signal.id,
    generatedAt: new Date().toISOString(),
    usedLLM:     false,
  };
}

// ─────────────────────────────────────────────────────────────
// NARRATIVE RESPONSE — calls Claude API for language polish
// ─────────────────────────────────────────────────────────────

export async function generateNarrativeCoachResponse(
  ctx: CoachContext,
  structured: CoachResponse
): Promise<CoachResponse> {
  // Guard: if no API key is configured, skip the LLM entirely
  // and return the structured response with a concatenated fallback
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.warn("[AICoach] ANTHROPIC_API_KEY not set — using structured fallback");
    const fallback = [
      structured.permissionStatement + ".",
      structured.alignmentExplanation,
      structured.riskStatement,
      structured.cycleWarning ?? "",
      structured.mentalEdgeNote ?? "",
    ].filter(Boolean).join(" ").trim();
    return { ...structured, narrative: fallback, usedLLM: false };
  }

  // Model is configurable so switching between Claude versions
  // requires only an env var change, no code deploy
  const model = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-5";

  // Build the system prompt that defines EdgeFlow AI Coach's voice
  const systemPrompt = `You are EdgeFlow AI Coach — a professional options trading coach integrated into the EdgeFlow Options Intelligence platform.

Your voice:
- Direct and specific. Never vague. Always reference the actual ticker, score, and numbers.
- Knowledgeable but not condescending. The trader has experience; you provide context they might miss.
- Honest about risk. You never sugarcoat a dangerous setup.
- Concise. Your output is 3-4 sentences maximum. No bullet points — prose only.
- You speak about the trade, the market, and the trader's own history in one integrated picture.

Format: Return only the narrative paragraph. No headers, no lists, no preamble.`;

  // Build the user message from structured sections
  const userMessage = `Write a 3-4 sentence AI Coach brief for this trade.

Signal: ${ctx.signal.ticker} ${ctx.signal.signalType}
Permission: ${structured.permissionStatement}
Alignment: ${structured.alignmentExplanation}
Risk: ${structured.riskStatement}
Contract: Best profile is ${structured.contractRecommendation.profile} — ${structured.contractRecommendation.label}. ${structured.contractRecommendation.reason}
${structured.mentalEdgeNote ? `Mental Edge: ${structured.mentalEdgeNote}` : ""}
${structured.cycleWarning    ? `Cycle: ${structured.cycleWarning}` : ""}

Write the coach brief now. Weave all relevant sections together naturally. If there is a mental edge note, end with it — it should be the last thing the trader reads before executing.`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type":    "application/json",
        "x-api-key":       apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 300,
        system:     systemPrompt,
        messages:   [{ role: "user", content: userMessage }],
      }),
    });

    if (!response.ok) {
      throw new Error(`Anthropic API error: ${response.status}`);
    }

    const data = await response.json();
    const narrative = data.content
      ?.filter((b: any) => b.type === "text")
      .map((b: any) => b.text)
      .join("")
      .trim() ?? null;

    return { ...structured, narrative, usedLLM: true };

  } catch (err) {
    // Graceful fallback — return structured without narrative
    // rather than failing the whole coach response
    console.error("[AICoach] Narrative generation failed:", err);
    const fallback = [
      structured.permissionStatement + ".",
      structured.alignmentExplanation,
      structured.riskStatement,
      structured.cycleWarning ?? "",
      structured.mentalEdgeNote ?? "",
    ].filter(Boolean).join(" ").trim();

    return { ...structured, narrative: fallback, usedLLM: false };
  }
}

// ─────────────────────────────────────────────────────────────
// CONVENIENCE — full pipeline in one call
// ─────────────────────────────────────────────────────────────

export async function generateCoachResponse(
  ctx: CoachContext,
  options: { useLLM?: boolean } = {}
): Promise<CoachResponse> {
  const structured = generateStructuredCoachResponse(ctx);

  if (options.useLLM !== false) {
    return generateNarrativeCoachResponse(ctx, structured);
  }
  return structured;
}