import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { SIGNAL_ID_PATTERN } from "@/lib/api/signal-id";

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
    select: {
      id: true,
      traderId: true,
      ticker: true,
      signalType: true,
      technicalScore: true,
      alignmentScore: true,
      alignmentGrade: true,
      alignmentPayload: true,
    },
  });

  if (!signal || signal.traderId !== userId) {
    return NextResponse.json({ error: "Signal not found" }, { status: 404 });
  }

  if (!signal.alignmentPayload) {
    const trader = await prisma.user.findUnique({
      where: { id: userId },
      select: { defaultRiskPct: true },
    });
    const { refreshSignalAlignment } = await import("@/lib/jobs/alignment-job");
    const result = await refreshSignalAlignment(signalId, trader?.defaultRiskPct ?? 1.0);

    if (!result) {
      return NextResponse.json({ error: "Could not compute alignment" }, { status: 500 });
    }

    return NextResponse.json({
      signalId,
      ticker: signal.ticker,
      signalType: signal.signalType,
      technicalScore: signal.technicalScore,
      alignmentScore: result.finalScore,
      alignmentGrade: result.grade,
      alignment: result,
      freshlyComputed: true,
    });
  }

  const payload = signal.alignmentPayload as Record<string, any>;
  return NextResponse.json({
    signalId,
    ticker: signal.ticker,
    signalType: signal.signalType,
    technicalScore: signal.technicalScore,
    alignmentScore: signal.alignmentScore,
    alignmentGrade: signal.alignmentGrade,
    alignment: {
      finalScore: signal.alignmentScore,
      grade: payload.grade ?? signal.alignmentGrade,
      permission: payload.permission,
      suggestedRiskPct: payload.suggestedRiskPct,
      cyclePenalty: payload.cyclePenalty,
      cycleWarning: payload.cycleWarning,
      dataCompleteness: payload.dataCompleteness,
      contributions: payload.contributions ?? [],
      headline: payload.headline,
      summary: payload.summary,
      bullets: payload.bullets ?? [],
      computedAt: payload.computedAt,
    },
    freshlyComputed: false,
  });
}
