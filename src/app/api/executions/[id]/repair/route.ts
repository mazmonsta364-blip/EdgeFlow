import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { analyseRepair } from "@/lib/trade-repair-engine";

type Params = { params: Promise<{ id: string }> };

async function getCoachNarrative(brief: string, recommendation: { label: string; rationale: string; tradeoff: string }) {
  if (!process.env.ANTHROPIC_API_KEY) return null;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-5",
        max_tokens: 220,
        system: "You are EdgeFlow Trade Fixer. Give calm, direct, risk-aware options repair guidance in 2-3 sentences.",
        messages: [{
          role: "user",
          content: `${brief}\nTop repair: ${recommendation.label}. ${recommendation.rationale}\nTradeoff: ${recommendation.tradeoff}`,
        }],
      }),
    });

    if (!response.ok) return null;
    const data = await response.json();
    return data.content?.filter((block: any) => block.type === "text").map((block: any) => block.text).join("") ?? null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest, { params }: Params) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const underlyingPrice = Number(req.nextUrl.searchParams.get("underlyingPrice"));
  const markPrice = Number(req.nextUrl.searchParams.get("markPrice"));
  const includeNarrative = req.nextUrl.searchParams.get("narrative") === "true";

  if (!Number.isFinite(underlyingPrice) || underlyingPrice <= 0 || !Number.isFinite(markPrice) || markPrice <= 0) {
    return NextResponse.json({ error: "underlyingPrice and markPrice query params are required" }, { status: 400 });
  }

  const { prisma } = await import("@/lib/db/client");
  const execution = await prisma.tradeExecution.findUnique({
    where: { id },
    include: {
      signal: {
        select: {
          entry: true,
          stopLoss: true,
          tp1: true,
          regime: true,
          score: true,
          ivRank: true,
          cycleStage: true,
          signalStrategy: true,
        },
      },
    },
  });

  if (!execution || execution.traderId !== userId) {
    return NextResponse.json({ error: "Execution not found" }, { status: 404 });
  }
  if (!["OPEN", "PENDING_FILL", "PARTIAL"].includes(execution.status)) {
    return NextResponse.json({ error: `Cannot repair a ${execution.status} position` }, { status: 422 });
  }

  const dteRemaining = Math.max(0, Math.ceil((new Date(execution.expiration).getTime() - Date.now()) / 86_400_000));
  const analysis = analyseRepair({
    executionId: execution.id,
    ticker: execution.ticker,
    signalType: execution.signalType as "CALL" | "PUT",
    strike: execution.strike,
    expiration: execution.expiration,
    contracts: execution.contracts,
    entryPrice: execution.entryPrice,
    executionMode: execution.executionMode,
    originalEntry: execution.signal.entry,
    stopLoss: execution.signal.stopLoss,
    tp1: execution.signal.tp1,
    regime: execution.signal.regime,
    score: execution.signal.score,
    ivRank: execution.signal.ivRank,
    cycleStage: execution.signal.cycleStage,
    currentUnderlyingPrice: underlyingPrice,
    currentMarkPrice: markPrice,
    dteRemaining,
    existingStrategy: execution.signal.signalStrategy,
  });

  const coachNarrative = includeNarrative
    ? await getCoachNarrative(analysis.coachBrief, analysis.topRecommendation)
    : null;

  return NextResponse.json({
    executionId: id,
    ticker: execution.ticker,
    analysis,
    coachNarrative,
    generatedAt: new Date().toISOString(),
  });
}
