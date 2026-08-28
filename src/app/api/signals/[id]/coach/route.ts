import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { SIGNAL_ID_PATTERN } from "@/lib/api/signal-id";
import { buildCoachContext } from "@/lib/ai-coach-context-builder";
import { generateCoachResponse } from "@/lib/ai-coach-response";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: signalId } = await params;
  if (!SIGNAL_ID_PATTERN.test(signalId)) {
    return NextResponse.json({ error: "Invalid signal ID format" }, { status: 400 });
  }

  const { prisma } = await import("@/lib/db/client");
  const signal = await prisma.signal.findUnique({
    where: { id: signalId },
    include: {
      contractRecommendations: true,
      mentalEdgeScore: true,
      marketIntelligence: true,
      trader: { include: { traderDNA: true } },
    },
  });

  if (!signal || signal.traderId !== userId) {
    return NextResponse.json({ error: "Signal not found" }, { status: 404 });
  }

  const payload = signal.alignmentPayload as any;
  const alignment = payload ?? {
    finalScore: signal.alignmentScore ?? signal.score,
    grade: signal.alignmentGrade ?? signal.grade,
    permission: "ALLOWED",
    suggestedRiskPct: signal.suggestedRiskPct ?? signal.trader.defaultRiskPct ?? 1,
    cyclePenalty: 0,
    cycleWarning: null,
    dataCompleteness: 0.5,
    contributions: [],
    headline: "Alignment score pending",
    summary: "This signal can be reviewed with the currently stored data.",
    bullets: [],
  };

  const ctx = buildCoachContext({
    signal: {
      id: signal.id,
      ticker: signal.ticker,
      signalType: signal.signalType,
      score: signal.score,
      grade: signal.grade as any,
      quality: signal.quality,
      regime: signal.regime,
      pattern: signal.pattern,
      mtfScore: signal.mtfScore,
      volumeMultiplier: signal.volumeMultiplier,
      entry: signal.entry,
      stopLoss: signal.stopLoss,
      tp1: signal.tp1,
      tp2: signal.tp2,
      status: signal.status,
      createdAt: signal.createdAt,
    } as any,
    alignment,
    contracts: signal.contractRecommendations as any,
    cycle: signal.cycleStage ? {
      stage: signal.cycleStage,
      bubbleProbability: signal.bubbleProbability ?? 0,
      historicalAnalog: signal.historicalAnalog ?? undefined,
    } as any : null,
    traderDNA: signal.trader.traderDNA as any,
  });

  const coach = await generateCoachResponse(ctx, {
    useLLM: req.nextUrl.searchParams.get("llm") !== "false",
  });

  const executionWithTaxLot = await prisma.tradeExecution.findUnique({
    where: { signalId },
    include: { taxLot: true },
  });
  const taxContext = executionWithTaxLot?.taxLot
    ? await import("@/lib/tax/coach-tax-context")
      .then(({ buildTaxCoachContext }) => buildTaxCoachContext({
        userId,
        closedLot: executionWithTaxLot.taxLot!,
        taxYear: new Date().getFullYear(),
      }))
    : null;

  return NextResponse.json({ signalId, coach, taxContext });
}
