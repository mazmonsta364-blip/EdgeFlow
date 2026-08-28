import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { SIGNAL_ID_PATTERN } from "@/lib/api/signal-id";
import { selectStrategy } from "@/lib/strategy-selector";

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
      spreadRecommendations: { include: { legs: true } },
    },
  });

  if (!signal || signal.traderId !== userId) {
    return NextResponse.json({ error: "Signal not found" }, { status: 404 });
  }

  const selection = selectStrategy({
    signalType: signal.signalType,
    score: signal.score,
    regime: signal.regime,
    entry: signal.entry,
    ivRank: signal.ivRank,
    ivPercentile: signal.ivPercentile,
    earningsWithinDays: signal.earningsWithinDays,
    isEarningsWeek: signal.isEarningsWeek,
    alignmentScore: signal.alignmentScore,
  });

  return NextResponse.json({
    signalId,
    selected: selection,
    storedStrategy: signal.signalStrategy,
    storedRecommendations: signal.spreadRecommendations,
  });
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

  const { prisma } = await import("@/lib/db/client");
  const signal = await prisma.signal.findUnique({
    where: { id: signalId },
    select: {
      traderId: true,
      signalType: true,
      score: true,
      regime: true,
      entry: true,
      ivRank: true,
      ivPercentile: true,
      earningsWithinDays: true,
      isEarningsWeek: true,
      alignmentScore: true,
    },
  });

  if (!signal || signal.traderId !== userId) {
    return NextResponse.json({ error: "Signal not found" }, { status: 404 });
  }

  const selection = selectStrategy(signal as any);
  await prisma.signal.update({
    where: { id: signalId },
    data: { signalStrategy: selection.strategy as any },
  });

  return NextResponse.json({ signalId, selected: selection, persisted: true });
}
