import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { SIGNAL_ID_PATTERN } from "@/lib/api/signal-id";

type Params = { params: Promise<{ id: string }> };

function clampScore(value: unknown, fallback = 70) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.max(0, Math.min(100, Math.trunc(numeric)));
}

function deriveScores(journal: any, signal: any) {
  const disciplineScore = clampScore(journal?.disciplineScore ?? (journal?.followedPlan === false ? 45 : 80));
  const executionScore = clampScore(journal?.executionScore ?? (journal?.followedSizing === false ? 55 : 78));
  const riskScore = clampScore(journal?.riskScore ?? (journal?.followedStopLoss === false ? 45 : 80));
  const patienceScore = clampScore(journal?.patienceScore ?? ((journal?.tookTP1 || journal?.tookTP2) ? 78 : 68));
  const consistencyScore = Math.round((disciplineScore + executionScore + riskScore + patienceScore) / 4);
  const overallScore = Math.round(disciplineScore * 0.30 + executionScore * 0.25 + riskScore * 0.25 + consistencyScore * 0.20);

  const strengths = [
    disciplineScore >= 75 ? "Plan discipline held up" : null,
    executionScore >= 75 ? "Execution quality was controlled" : null,
    riskScore >= 75 ? "Risk rules were respected" : null,
  ].filter(Boolean) as string[];

  const weaknesses = [
    disciplineScore < 70 ? "Improve plan discipline before entry" : null,
    executionScore < 70 ? "Tighten fill and timing process" : null,
    riskScore < 70 ? "Reduce sizing or stop-loss drift" : null,
  ].filter(Boolean) as string[];

  return {
    disciplineScore,
    executionScore,
    riskScore,
    consistencyScore,
    overallScore,
    strengths,
    weaknesses,
    pattern: weaknesses[0] ?? strengths[0] ?? `Neutral behavior in ${signal.regime}`,
  };
}

export async function POST(req: NextRequest, { params }: Params) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: signalId } = await params;
  if (!SIGNAL_ID_PATTERN.test(signalId)) {
    return NextResponse.json({ error: "Invalid signal ID format" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({})) as Record<string, unknown>;
  const { prisma } = await import("@/lib/db/client");
  const signal = await prisma.signal.findUnique({
    where: { id: signalId },
    include: {
      journal: true,
      execution: true,
      trader: { select: { defaultRiskPct: true } },
    },
  });

  if (!signal || signal.traderId !== userId) {
    return NextResponse.json({ error: "Signal not found" }, { status: 404 });
  }

  const scores = deriveScores({ ...signal.journal, ...body }, signal);
  const outcome = signal.execution?.exitReason ?? signal.status;

  const mentalEdgeScore = await prisma.mentalEdgeScore.upsert({
    where: { signalId },
    create: {
      signalId,
      traderId: userId,
      disciplineScore: scores.disciplineScore,
      executionScore: scores.executionScore,
      riskScore: scores.riskScore,
      consistencyScore: scores.consistencyScore,
      overallScore: scores.overallScore,
      regime: signal.regime,
      signalQuality: signal.quality,
      outcome,
      pnl: signal.execution?.pnl,
      strengths: scores.strengths,
      weaknesses: scores.weaknesses,
      pattern: scores.pattern,
    } as any,
    update: {
      disciplineScore: scores.disciplineScore,
      executionScore: scores.executionScore,
      riskScore: scores.riskScore,
      consistencyScore: scores.consistencyScore,
      overallScore: scores.overallScore,
      outcome,
      pnl: signal.execution?.pnl,
      strengths: scores.strengths,
      weaknesses: scores.weaknesses,
      pattern: scores.pattern,
    } as any,
  });

  await prisma.$transaction([
    prisma.signal.update({
      where: { id: signalId },
      data: { behavioralScore: scores.overallScore },
    }),
    prisma.signalEvent.create({
      data: {
        signalId,
        eventType: "MENTAL_EDGE_SCORED",
        metadata: { overallScore: scores.overallScore, mentalEdgeScoreId: mentalEdgeScore.id } as any,
      },
    }),
  ]);

  import("@/lib/jobs/alignment-job")
    .then(({ refreshSignalAlignment }) => refreshSignalAlignment(signalId, signal.trader.defaultRiskPct ?? 1.0))
    .catch(error => console.error("[MentalEdgeRoute] Alignment refresh failed:", error));

  return NextResponse.json({ signalId, mentalEdgeScore });
}
