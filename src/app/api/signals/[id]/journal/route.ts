import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { SIGNAL_ID_PATTERN } from "@/lib/api/signal-id";

type Params = { params: Promise<{ id: string }> };

const scoreFields = ["preTradeReadiness", "preTradeConfidence", "preTradeStress", "disciplineScore", "executionScore", "patienceScore", "riskScore"];

function normalizeJournalInput(body: Record<string, unknown>) {
  const data: Record<string, unknown> = {};
  const allowed = [
    "preTradeReadiness",
    "preTradeSleep",
    "preTradeConfidence",
    "preTradeStress",
    "preTradeMood",
    "thesis",
    "executionNotes",
    "exitNotes",
    "followedPlan",
    "followedSizing",
    "followedStopLoss",
    "tookTP1",
    "tookTP2",
    "mistakes",
    "lessons",
    "disciplineScore",
    "executionScore",
    "patienceScore",
    "riskScore",
  ];

  for (const key of allowed) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  for (const key of scoreFields) {
    if (data[key] !== undefined) data[key] = Math.max(0, Math.min(100, Math.trunc(Number(data[key]))));
  }
  if (data.preTradeSleep !== undefined) data.preTradeSleep = Number(data.preTradeSleep);
  if (data.mistakes !== undefined && !Array.isArray(data.mistakes)) data.mistakes = [];

  return data;
}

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
      traderId: true,
      journal: true,
      execution: true,
    },
  });

  if (!signal || signal.traderId !== userId) {
    return NextResponse.json({ error: "Signal not found" }, { status: 404 });
  }

  return NextResponse.json({
    signalId,
    journal: signal.journal,
    execution: signal.execution,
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

  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { prisma } = await import("@/lib/db/client");
  const signal = await prisma.signal.findUnique({
    where: { id: signalId },
    select: {
      traderId: true,
      trader: { select: { defaultRiskPct: true } },
      execution: { select: { id: true } },
    },
  });

  if (!signal || signal.traderId !== userId) {
    return NextResponse.json({ error: "Signal not found" }, { status: 404 });
  }

  const data = normalizeJournalInput(body);
  const journal = await prisma.tradeJournal.upsert({
    where: { signalId },
    create: {
      signalId,
      traderId: userId,
      executionId: signal.execution?.id,
      ...data,
    } as any,
    update: data as any,
  });

  await prisma.signalEvent.create({
    data: {
      signalId,
      eventType: "JOURNAL_CREATED",
      metadata: { journalId: journal.id, updated: true } as any,
    },
  });

  import("@/lib/jobs/alignment-job")
    .then(({ refreshSignalAlignment }) => refreshSignalAlignment(signalId, signal.trader.defaultRiskPct ?? 1.0))
    .catch(error => console.error("[JournalRoute] Alignment refresh failed:", error));

  return NextResponse.json({ signalId, journal });
}
