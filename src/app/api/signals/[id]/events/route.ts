import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { SIGNAL_ID_PATTERN } from "@/lib/api/signal-id";

export { SIGNAL_ID_PATTERN };

const EVENT_TYPES = new Set([
  "SIGNAL_CREATED",
  "CONTRACTS_GENERATED",
  "NOTIFICATION_SENT",
  "NOTIFICATION_FAILED",
  "SIGNAL_VIEWED",
  "TRADE_EXECUTED",
  "TP1_HIT",
  "TP2_HIT",
  "TP3_HIT",
  "STOP_HIT",
  "TRADE_CLOSED",
  "JOURNAL_CREATED",
  "AI_DEBRIEF_GENERATED",
  "MENTAL_EDGE_SCORED",
  "STATUS_CHANGED",
  "ALIGNMENT_UPDATED",
  "EXPIRED",
  "EXECUTION_FAILED",
  "RECONCILIATION_CLOSED",
  "KILL_SWITCH_ENGAGED",
  "KILL_SWITCH_DISENGAGED",
]);

const STATUSES = new Set(["PENDING", "OPEN", "EXECUTED", "TP1", "TP2", "TP3", "STOPPED", "EXPIRED", "CLOSED"]);

type Params = { params: Promise<{ id: string }> };

async function authorizeSignal(signalId: string, userId: string) {
  const { prisma } = await import("@/lib/db/client");
  const signal = await prisma.signal.findUnique({
    where: { id: signalId },
    select: { id: true, traderId: true, status: true },
  });

  if (!signal || signal.traderId !== userId) return null;
  return { prisma, signal };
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

  const authorized = await authorizeSignal(signalId, userId);
  if (!authorized) {
    return NextResponse.json({ error: "Signal not found" }, { status: 404 });
  }

  const events = await authorized.prisma.signalEvent.findMany({
    where: { signalId },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ signalId, events });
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

  const authorized = await authorizeSignal(signalId, userId);
  if (!authorized) {
    return NextResponse.json({ error: "Signal not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null) as {
    eventType?: string;
    toStatus?: string;
    price?: number;
    notes?: string;
    metadata?: unknown;
  } | null;

  const eventType = body?.eventType?.toUpperCase();
  const toStatus = body?.toStatus?.toUpperCase();
  if (!eventType || !EVENT_TYPES.has(eventType)) {
    return NextResponse.json({ error: "Invalid event type" }, { status: 400 });
  }
  if (toStatus && !STATUSES.has(toStatus)) {
    return NextResponse.json({ error: "Invalid target status" }, { status: 400 });
  }

  const result = await authorized.prisma.$transaction(async tx => {
    const event = await tx.signalEvent.create({
      data: {
        signalId,
        eventType: eventType as any,
        fromStatus: toStatus ? authorized.signal.status : undefined,
        toStatus: toStatus as any,
        price: typeof body?.price === "number" ? body.price : undefined,
        notes: body?.notes,
        metadata: body?.metadata as any,
      },
    });

    if (toStatus) {
      await tx.signal.update({
        where: { id: signalId },
        data: { status: toStatus as any, statusUpdatedAt: new Date() },
      });
    }

    return event;
  });

  if (["TP1_HIT", "TP2_HIT", "TP3_HIT", "STOP_HIT", "TRADE_CLOSED"].includes(eventType)) {
    try {
      const execution = await authorized.prisma.tradeExecution.findUnique({
        where: { signalId },
        select: { id: true },
      });
      if (execution) {
        const metadata = (body?.metadata ?? {}) as { pnl?: number; pnlPct?: number };
        await authorized.prisma.mentalEdgeTrade.updateMany({
          where: { executionId: execution.id },
          data: {
            closedAt: new Date(),
            exitPrice: typeof body?.price === "number" ? body.price : undefined,
            pnl: typeof metadata.pnl === "number" ? metadata.pnl : undefined,
            pnlPercent: typeof metadata.pnlPct === "number" ? metadata.pnlPct : undefined,
            outcome: eventType === "STOP_HIT" ? "LOSS" : eventType === "TRADE_CLOSED" ? "CLOSED" : "WIN",
          },
        });
        const [{ updateConfidenceCalibration }, { detectTilt }] = await Promise.all([
          import("@/lib/mental-edge/scoring/confidence-calibrator"),
          import("@/lib/mental-edge/scoring/tilt-detector"),
        ]);
        await Promise.all([
          updateConfidenceCalibration(userId, execution.id),
          detectTilt(userId),
        ]);
      }
    } catch (error) {
      console.warn("[MentalEdge] Post-outcome calibration skipped:", error);
    }
  }

  return NextResponse.json({ signalId, event: result }, { status: 201 });
}
