import {
  ME_COACH_MODEL,
  ME_COACH_PROMPT_VERSION,
  ME_SCORING_VERSION,
  type CoachMode,
  type MentalEdgeCoachContext,
  type MentalEdgeCoachResponse,
} from "@/lib/mental-edge/types";
import { buildCoachContext, buildCoachFingerprint } from "@/lib/mental-edge/coach/coach-context-builder";
import { buildModePrompt, validateModeSpecificRules } from "@/lib/mental-edge/coach/coach-modes";

export { buildCoachContext, buildCoachFingerprint };

export type LegacyCoachMode = "morning" | "nudge" | "post_trade" | "debrief" | "weekly";

function validateCoachResponse(output: MentalEdgeCoachResponse, ctx: MentalEdgeCoachContext) {
  const reasons = validateModeSpecificRules(output, ctx);
  if (!output.headline) reasons.push("Missing headline.");
  if (!output.assessment) reasons.push("Missing assessment.");
  if (!output.keyObservation) reasons.push("Missing keyObservation.");
  if (!output.disclaimer) reasons.push("Missing disclaimer.");
  if ((output.actionItems?.length ?? 0) > 3) reasons.push("Too many action items.");
  if ((output.watchPoints?.length ?? 0) > 2) reasons.push("Too many watch points.");
  if (ctx.predictiveRiskLevel !== "GREEN" && !output.riskGuidance) reasons.push("riskGuidance required.");

  const allText = [
    output.headline,
    output.assessment,
    output.keyObservation,
    ...(output.actionItems ?? []),
    ...(output.watchPoints ?? []),
  ].join(" ");
  if (/guaranteed?\s+return|will\s+definitely|certain\s+to/i.test(allText)) {
    reasons.push("Contains guarantee language.");
  }

  return { valid: reasons.length === 0, reasons };
}

function buildFallbackResponse(ctx: MentalEdgeCoachContext): MentalEdgeCoachResponse {
  const elevated = ctx.predictiveRiskLevel !== "GREEN";
  const activeTilt = ctx.activeTiltEvents[0];

  return {
    headline: `Mental Edge ${ctx.mode.replace("_", " ")} - Risk ${ctx.predictiveRiskLevel}`,
    assessment: `Discipline is ${ctx.disciplineScore?.toFixed(0) ?? "not available"}/100 and behavioral health is ${ctx.behavioralHealth?.toFixed(0) ?? "not available"}/100. ${activeTilt ? `Active tilt pattern detected: ${activeTilt.type}.` : "No active tilt pattern is currently unresolved."}`,
    keyObservation: activeTilt?.description ?? "The highest value move is keeping each trade tied to a documented plan and fresh check-in.",
    actionItems: [
      "Complete the next check-in before acting.",
      "Review position size against the plan.",
      "Write one sentence on what would invalidate the setup.",
    ],
    watchPoints: ["Position sizing consistency", "Emotional state before the next execution"],
    riskGuidance: elevated
      ? `Current risk is ${ctx.predictiveRiskLevel}. Reduce size and require checklist completion before acting.`
      : null,
    encouragement: null,
    disclaimer: "Mental Edge coaching is behavioral feedback only. It does not constitute financial or investment advice.",
  };
}

async function persistCoachSession(
  ctx: MentalEdgeCoachContext,
  fingerprint: string,
  response: MentalEdgeCoachResponse,
  isFallback: boolean,
) {
  const { prisma } = await import("@/lib/db/client");
  await prisma.coachSession.create({
    data: {
      userId: ctx.userId,
      mode: ctx.mode,
      contextSnapshot: ctx as any,
      modelId: isFallback ? "deterministic" : ME_COACH_MODEL,
      promptVersion: ME_COACH_PROMPT_VERSION,
      response: response as any,
      isDeterministicFallback: isFallback,
      inputFingerprint: fingerprint,
      expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000),
    },
  });
}

export async function generateCoachResponse(
  ctx: MentalEdgeCoachContext,
  fingerprint = buildCoachFingerprint(ctx),
): Promise<{ response: MentalEdgeCoachResponse; isDeterministicFallback: boolean }> {
  const { prisma } = await import("@/lib/db/client");
  const cached = await prisma.coachSession.findFirst({
    where: { userId: ctx.userId, inputFingerprint: fingerprint, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
    select: { response: true, isDeterministicFallback: true },
  });

  if (cached) {
    return {
      response: cached.response as unknown as MentalEdgeCoachResponse,
      isDeterministicFallback: cached.isDeterministicFallback,
    };
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    const fallback = buildFallbackResponse(ctx);
    await persistCoachSession(ctx, fingerprint, fallback, true);
    return { response: fallback, isDeterministicFallback: true };
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: ME_COACH_MODEL,
        max_tokens: 800,
        messages: [{ role: "user", content: buildModePrompt(ctx) }],
      }),
    });

    if (!response.ok) throw new Error(`Anthropic ${response.status}`);

    const data = await response.json() as { content?: Array<{ type: string; text: string }> };
    const rawText = data.content?.find(block => block.type === "text")?.text ?? "";
    const parsed = JSON.parse(rawText.replace(/```json\s*|```/g, "").trim()) as MentalEdgeCoachResponse;
    const { valid } = validateCoachResponse(parsed, ctx);
    if (!valid) throw new Error("Coach response failed validation");

    await persistCoachSession(ctx, fingerprint, parsed, false);
    return { response: parsed, isDeterministicFallback: false };
  } catch {
    const fallback = buildFallbackResponse(ctx);
    await persistCoachSession(ctx, fingerprint, fallback, true);
    return { response: fallback, isDeterministicFallback: true };
  }
}

function normalizeLegacyMode(mode: LegacyCoachMode | CoachMode): CoachMode {
  if (mode === "post_trade") return "POST_TRADE";
  if (mode === "debrief" || mode === "weekly") return "SESSION_REVIEW";
  if (mode === "morning" || mode === "nudge") return "PRE_TRADE";
  return mode;
}

export async function generateCoachMessage(input: {
  mode: LegacyCoachMode | CoachMode;
  riskLevel?: string | null;
  score?: number | null;
  context?: string;
}) {
  const mode = normalizeLegacyMode(input.mode);
  const syntheticContext: MentalEdgeCoachContext = {
    userId: "local-preview",
    mode,
    scoringVersion: ME_SCORING_VERSION,
    disciplineScore: input.score ?? null,
    behavioralHealth: null,
    tiltScore: null,
    confidenceCalibration: null,
    predictiveRiskLevel: (input.riskLevel ?? "GREEN") as MentalEdgeCoachContext["predictiveRiskLevel"],
    recentTrades: [],
    currentCheckIn: input.context
      ? {
          type: mode === "POST_TRADE" ? "POST_TRADE" : "PRE_TRADE",
          emotionalState: "CALM",
          confidenceRating: 3,
          energyLevel: 3,
          focusLevel: 3,
          notes: input.context,
        }
      : undefined,
    activeTiltEvents: [],
  };

  const response = buildFallbackResponse(syntheticContext);
  return { message: response.assessment, structured: response, usedLLM: false };
}
