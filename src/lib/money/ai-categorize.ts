import { knownSlugs } from "./rules";

export interface ClassifierConfig {
  allowedSlugs: string[];
  model?: string;
  chunkSize?: number;
}

const DEFAULT_MODEL = "claude-sonnet-4-6";

function buildPrompt(names: string[], allowedSlugs: string[]): string {
  return [
    "Classify each merchant name into exactly one category slug.",
    "",
    "Allowed slugs (use no others):",
    allowedSlugs.join(", "),
    "",
    "Rules:",
    "- If a merchant plausibly belongs to several categories, omit it entirely rather than guessing.",
    "- If a name is too garbled or generic to identify, omit it.",
    "- Do not invent slugs. Do not explain.",
    "",
    "Merchant names:",
    ...names.map((name) => `- ${name}`),
    "",
    "Respond with ONLY a JSON object mapping merchant name to slug, no prose, no markdown fences.",
  ].join("\n");
}

export function createMerchantClassifier(
  callModel: (prompt: string, model: string) => Promise<string>,
  config: ClassifierConfig,
) {
  const allowed = new Set(config.allowedSlugs.length ? config.allowedSlugs : [...knownSlugs()]);
  const chunkSize = config.chunkSize ?? 40;
  const model = config.model ?? DEFAULT_MODEL;

  return async function classifyUnknown(names: string[]): Promise<Map<string, string>> {
    const out = new Map<string, string>();
    for (let i = 0; i < names.length; i += chunkSize) {
      const chunk = names.slice(i, i + chunkSize);
      let raw: string;
      try {
        raw = await callModel(buildPrompt(chunk, [...allowed]), model);
      } catch {
        continue;
      }

      const parsed = parseClassifierResponse(raw);
      if (!parsed) continue;
      for (const [name, slug] of Object.entries(parsed)) {
        if (!allowed.has(slug)) continue;
        if (!chunk.includes(name)) continue;
        out.set(name, slug);
      }
    }
    return out;
  };
}

export function parseClassifierResponse(raw: string): Record<string, string> | null {
  if (!raw) return null;
  let text = raw.trim().replace(/```json/gi, "").replace(/```/g, "").trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  text = text.slice(start, end + 1);

  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === "string") out[key] = value;
    }
    return out;
  } catch {
    return null;
  }
}

export async function callAnthropic(prompt: string, model: string): Promise<string> {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is not configured");

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 2000,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) throw new Error(`Classifier request failed: ${res.status}`);
  const data = await res.json();
  return (data.content ?? [])
    .map((block: { type: string; text?: string }) => (block.type === "text" ? block.text ?? "" : ""))
    .join("\n");
}
