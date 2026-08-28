import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { SIGNAL_ID_PATTERN } from "@/lib/api/signal-id";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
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
    select: { traderId: true },
  });

  if (!signal || signal.traderId !== userId) {
    return NextResponse.json({ error: "Signal not found" }, { status: 404 });
  }

  const trader = await prisma.user.findUnique({
    where: { id: userId },
    select: { defaultRiskPct: true },
  });

  const { refreshSignalAlignment } = await import("@/lib/jobs/alignment-job");
  const result = await refreshSignalAlignment(signalId, trader?.defaultRiskPct ?? 1.0);

  if (!result) {
    return NextResponse.json(
      { error: "Alignment recompute failed; signal may not have enough data yet" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    signalId,
    alignmentScore: result.finalScore,
    alignmentGrade: result.grade,
    permission: result.permission,
    suggestedRiskPct: result.suggestedRiskPct,
    cyclePenalty: result.cyclePenalty,
    cycleWarning: result.cycleWarning,
    dataCompleteness: result.dataCompleteness,
    headline: result.headline,
    refreshed: true,
    refreshedAt: new Date().toISOString(),
  });
}
