import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { checkEntitlement } from "@/lib/market-movers/billing/entitlement";

function aiExplainEnabled() {
  return process.env.FF_MM_AI_EXPLAIN === "true";
}

export async function POST(req: NextRequest) {
  if (!aiExplainEnabled()) return NextResponse.json({ error: "Feature not enabled" }, { status: 503 });
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!await checkEntitlement(userId, "market-movers")) {
    return NextResponse.json({ error: "Subscription required" }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const signalId = typeof body.signalId === "string" ? body.signalId : null;
  if (!signalId) return NextResponse.json({ error: "signalId required" }, { status: 400 });

  const signal = await prisma.marketMoverSignal.findUnique({
    where: { id: signalId },
    select: { ticker: true, direction: true, overallScore: true, sourceBreakdown: true, confidence: true, metadata: true },
  });
  if (!signal) return NextResponse.json({ error: "Signal not found" }, { status: 404 });

  const breakdown = signal.sourceBreakdown as Record<string, number>;
  const evidence = ((signal.metadata as Record<string, unknown> | null)?.evidence as string[] | undefined) ?? [];

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({
      explanation: `${signal.ticker} is showing a ${signal.direction.toLowerCase()} Market Movers signal with a ${signal.overallScore}/100 score. The strongest visible contributors are ${Object.entries(breakdown).filter(([, score]) => score > 0).map(([key]) => key).join(", ") || "still forming"}.`,
      signalId,
      source: "fallback",
    });
  }

  const prompt = [
    "You are EdgeFlow's Market Intelligence Coach. Explain this market signal to a professional trader.",
    "",
    `Ticker: ${signal.ticker}`,
    `Direction: ${signal.direction}`,
    `Overall Score: ${signal.overallScore}/100`,
    `Confidence: ${signal.confidence}`,
    "",
    "Source scores:",
    `- Unusual Options Flow: ${breakdown.optionsFlow ?? 0}/100`,
    `- Congress Activity: ${breakdown.congress ?? 0}/100`,
    `- Insider Activity: ${breakdown.insider ?? 0}/100`,
    `- Dark Pool: ${breakdown.darkPool ?? 0}/100`,
    `- Sector Rotation: ${breakdown.sector ?? 0}/100`,
    "",
    "Evidence points:",
    ...evidence.map((item) => `- ${item}`),
    "",
    "Write 2-3 concise paragraphs. Reference only the data provided.",
  ].join("\n");

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: process.env.COACH_MODEL ?? "claude-sonnet-4-6",
      max_tokens: 400,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!response.ok) {
    return NextResponse.json({ error: "AI explanation failed" }, { status: 502 });
  }

  const data = await response.json();
  const explanation = (data.content ?? [])
    .filter((block: { type?: string }) => block.type === "text")
    .map((block: { text?: string }) => block.text ?? "")
    .join("");

  return NextResponse.json({ explanation, signalId, source: "anthropic" });
}
