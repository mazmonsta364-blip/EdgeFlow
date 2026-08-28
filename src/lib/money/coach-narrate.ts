import { allowedFigures, type CoachBrief, type Insight } from "./coach";

export interface NarrationConfig {
  model?: string;
  disabled?: boolean;
}

const DEFAULT_MODEL = "claude-sonnet-4-6";
const NUMBER_PATTERN = /\d[\d,]*(?:\.\d+)?/g;

function buildPrompt(insights: Insight[]): string {
  return [
    "You are writing a short financial summary for someone reviewing their own spending.",
    "",
    "Findings (already computed and verified):",
    ...insights.map((insight) => `- ${insight.headline}`),
    "",
    "Write 2-3 sentences connecting these findings.",
    "",
    "Rules:",
    "- Use ONLY the numbers above. Never calculate, estimate, or introduce a new figure.",
    "- Observe, do not judge. No \"you overspent\", no \"you should\", no praise or criticism.",
    "- This is the reader's own money and their own decisions. Neutral and factual.",
    "- No greeting, no sign-off, no headings. Plain prose only.",
  ].join("\n");
}

export function containsUnknownFigures(text: string, allowed: Set<string>): boolean {
  const matches = text.match(NUMBER_PATTERN);
  if (!matches) return false;

  for (const raw of matches) {
    const stripped = raw.replace(/,/g, "");
    if (allowed.has(raw) || allowed.has(stripped)) continue;

    const numeric = Number(stripped);
    if (!Number.isFinite(numeric)) continue;

    if (Number.isInteger(numeric) && numeric <= 12 && allowed.has(String(numeric))) continue;

    if (
      allowed.has(String(Math.round(numeric))) ||
      allowed.has(numeric.toFixed(2)) ||
      allowed.has(Math.round(numeric).toLocaleString("en-US"))
    ) {
      continue;
    }

    return true;
  }

  return false;
}

export interface NarrationResult {
  text: string;
  source: "model" | "fallback";
  rejectedReason?: "invented_figures" | "model_error" | "empty";
}

export function fallbackNarration(insights: Insight[]): string {
  return insights
    .filter((insight) => insight.kind !== "DATA_QUALITY")
    .slice(0, 3)
    .map((insight) => insight.headline)
    .join(" ");
}

export async function narrateBrief(
  brief: CoachBrief,
  callModel: (prompt: string, model: string) => Promise<string>,
  config: NarrationConfig = {},
): Promise<NarrationResult> {
  const insights = brief.insights.filter((insight) => insight.kind !== "DATA_QUALITY");

  if (insights.length === 0) {
    return { text: "", source: "fallback", rejectedReason: "empty" };
  }

  if (config.disabled) {
    return { text: fallbackNarration(insights), source: "fallback" };
  }

  let raw: string;
  try {
    raw = await callModel(buildPrompt(insights), config.model ?? DEFAULT_MODEL);
  } catch {
    return {
      text: fallbackNarration(insights),
      source: "fallback",
      rejectedReason: "model_error",
    };
  }

  const text = raw.trim();
  if (!text) {
    return { text: fallbackNarration(insights), source: "fallback", rejectedReason: "empty" };
  }

  if (containsUnknownFigures(text, allowedFigures(insights))) {
    return {
      text: fallbackNarration(insights),
      source: "fallback",
      rejectedReason: "invented_figures",
    };
  }

  return { text, source: "model" };
}
