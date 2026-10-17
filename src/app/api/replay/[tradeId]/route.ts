import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";

const db = prisma as any;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ tradeId: string }> },
) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { tradeId } = await params;
  const trade = await db.tradeExecution.findUnique({
    where: { id: tradeId },
    include: {
      signal: {
        select: {
          id: true,
          score: true,
          alignmentScore: true,
          grade: true,
          createdAt: true,
          pattern: true,
          signalStrategy: true,
        },
      },
      contractRecommendation: {
        select: {
          strike: true,
          expiration: true,
          dte: true,
          profile: true,
          midpoint: true,
          tier: true,
          reasoning: true,
          mid: true,
        },
      },
      journal: true,
    },
  });

  if (!trade) return NextResponse.json({ error: "Trade not found" }, { status: 404 });
  if (trade.traderId !== userId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const snapshot = await db.marketSnapshot.findFirst({
    where: {
      OR: [
        { capturedAt: { lte: trade.entryTime } },
        { createdAt: { lte: trade.entryTime } },
      ],
    },
    orderBy: [{ capturedAt: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      capturedAt: true,
      createdAt: true,
      spyPrice: true,
      qqqPrice: true,
      vixLevel: true,
      vixIvr: true,
      putCallRatio: true,
      marketRegime: true,
      breadthScore: true,
      vix: true,
      putCallRatioSpx: true,
      breadth: true,
    },
  }).catch(() => null);

  const signalAge = trade.signal
    ? trade.entryTime.getTime() - new Date(trade.signal.createdAt).getTime()
    : 0;
  const isStale = signalAge > 3 * 60 * 1000;
  const rec = trade.contractRecommendation;

  const coachDebrief = trade.journal?.aiDebrief ??
    trade.journal?.lessons ??
    await generateCoachDebrief({
      ticker: trade.ticker,
      direction: trade.signalType,
      strategyType: trade.signal?.signalStrategy ?? "",
      entryPrice: trade.entryPrice,
      exitPrice: trade.exitPrice,
      pnl: trade.pnl,
      signalScore: trade.signal?.score ?? null,
      alignmentScore: trade.signal?.alignmentScore ?? null,
      planAdherence: trade.journal?.followedPlan === true ? 100 : trade.journal?.followedPlan === false ? 40 : null,
      processScore: trade.journal?.executionScore ?? null,
      emotionalState: trade.journal?.preTradeMood ?? null,
      marketRegime: snapshot?.marketRegime ?? null,
      vixLevel: snapshot?.vixLevel ?? snapshot?.vix ?? null,
      isStale,
    });

  return NextResponse.json({
    trade: {
      id: trade.id,
      ticker: trade.ticker,
      direction: trade.signalType,
      strategyType: trade.signal?.signalStrategy ?? "DIRECTIONAL",
      entryPrice: trade.entryPrice,
      exitPrice: trade.exitPrice,
      quantity: trade.contracts,
      openedAt: trade.entryTime,
      closedAt: trade.exitTime,
      status: trade.status,
      pnl: trade.pnl,
      pnlPct: trade.pnlPct,
      executionMode: trade.executionMode,
      strike: rec?.strike ?? trade.strike,
      expiration: rec?.expiration ?? trade.expiration,
      dte: rec?.dte ?? null,
      tier: rec?.tier ?? rec?.profile ?? null,
    },
    signal: trade.signal
      ? {
          id: trade.signal.id,
          overallScore: trade.signal.score,
          alignmentScore: trade.signal.alignmentScore ?? 0,
          permissionTier: trade.signal.grade,
          isStale,
          strategyReasoning: [trade.signal.pattern].filter(Boolean),
        }
      : null,
    snapshot: snapshot
      ? {
          id: snapshot.id,
          capturedAt: (snapshot.capturedAt ?? snapshot.createdAt).toISOString(),
          spyPrice: snapshot.spyPrice ?? 0,
          vixLevel: snapshot.vixLevel ?? snapshot.vix ?? 0,
          vixIvr: snapshot.vixIvr ?? 0,
          putCallRatio: snapshot.putCallRatio ?? snapshot.putCallRatioSpx ?? 0,
          marketRegime: snapshot.marketRegime ?? "RANGING",
          breadthScore: snapshot.breadthScore ?? Math.round(snapshot.breadth ?? 50),
        }
      : null,
    journal: trade.journal
      ? {
          id: trade.journal.id,
          planAdherence: trade.journal.followedPlan === true ? 100 : trade.journal.followedPlan === false ? 40 : null,
          processScore: trade.journal.executionScore,
          emotionalState: trade.journal.preTradeMood,
          notes: trade.journal.executionNotes ?? trade.journal.exitNotes,
          lessonsLearned: trade.journal.lessons,
          tags: trade.journal.mistakes ?? [],
        }
      : null,
    strikeReasoning: Array.isArray(rec?.reasoning) ? rec.reasoning : null,
    coachDebrief,
  });
}

interface DebriefContext {
  ticker: string;
  direction: string;
  strategyType: string;
  entryPrice: number;
  exitPrice: number | null;
  pnl: number | null;
  signalScore: number | null;
  alignmentScore: number | null;
  planAdherence: number | null;
  processScore: number | null;
  emotionalState: string | null;
  marketRegime: string | null;
  vixLevel: number | null;
  isStale: boolean;
}

async function generateCoachDebrief(ctx: DebriefContext): Promise<string | null> {
  if (!process.env.ANTHROPIC_API_KEY) return null;

  try {
    const outcome = ctx.pnl !== null
      ? `${ctx.pnl >= 0 ? "Win" : "Loss"} of $${Math.abs(ctx.pnl).toFixed(2)}`
      : "Outcome unknown";

    const prompt = `You are EdgeFlow's AI Trade Coach. Analyze this completed trade and provide a focused, actionable debrief.

Trade: ${ctx.ticker} ${ctx.direction} ${ctx.strategyType.replace(/_/g, " ")}
Entry: $${ctx.entryPrice.toFixed(2)} -> Exit: ${ctx.exitPrice ? `$${ctx.exitPrice.toFixed(2)}` : "Not yet closed"}
Outcome: ${outcome}
Signal score: ${ctx.signalScore ?? "N/A"} · Alignment: ${ctx.alignmentScore ?? "N/A"}
Plan adherence: ${ctx.planAdherence ?? "N/A"}/100 · Process score: ${ctx.processScore ?? "N/A"}/100
Emotional state at entry: ${ctx.emotionalState ?? "Not recorded"}
Market regime: ${ctx.marketRegime ?? "Unknown"} · VIX: ${ctx.vixLevel ?? "N/A"}
Signal staleness: ${ctx.isStale ? "Signal was stale (>3 min) at execution" : "Signal was fresh"}

Provide a 3-paragraph debrief:
1. What the trade data says about execution quality.
2. What the market context suggests about timing.
3. One specific thing to do differently next time.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-5",
        max_tokens: 400,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) return null;
    const data = await response.json();
    return (data.content ?? [])
      .filter((block: { type: string }) => block.type === "text")
      .map((block: { text: string }) => block.text)
      .join("") || null;
  } catch {
    return null;
  }
}
