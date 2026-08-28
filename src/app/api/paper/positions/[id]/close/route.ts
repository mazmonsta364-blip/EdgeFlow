import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserId } from "@/lib/auth";

const CLOSE_REASON_MAP = {
  TP1: { eventType: "TP1_HIT", signalStatus: "TP1" },
  TP2: { eventType: "TP2_HIT", signalStatus: "TP2" },
  TP3: { eventType: "TP3_HIT", signalStatus: "TP3" },
  STOP: { eventType: "STOP_HIT", signalStatus: "STOPPED" },
  MANUAL: { eventType: "TRADE_CLOSED", signalStatus: "CLOSED" },
} as const;

const CloseSchema = z.object({
  reason: z.enum(["TP1", "TP2", "TP3", "STOP", "MANUAL"]),
  exitPrice: z.coerce.number().positive().finite(),
  notes: z.string().max(500).optional(),
});

type Params = { params: Promise<{ id: string }> };

function computePnL(entryPrice: number, exitPrice: number, contracts: number) {
  const pnl = (exitPrice - entryPrice) * contracts * 100;
  const pnlPct = ((exitPrice - entryPrice) / entryPrice) * 100;

  return {
    pnl: Number(pnl.toFixed(2)),
    pnlPct: Number(pnlPct.toFixed(2)),
  };
}

export async function POST(req: NextRequest, { params }: Params) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: executionId } = await params;
  if (!executionId) {
    return NextResponse.json({ error: "executionId is required" }, { status: 400 });
  }

  const parsed = CloseSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.issues.map(issue => {
          const path = issue.path.length ? `${issue.path.join(".")}: ` : "";
          return `${path}${issue.message}`;
        }),
      },
      { status: 400 }
    );
  }

  const body = parsed.data;
  const { prisma } = await import("@/lib/db/client");
  const execution = await prisma.tradeExecution.findUnique({
    where: { id: executionId },
    include: {
      signal: {
        select: {
          id: true,
          traderId: true,
          signalType: true,
          status: true,
        },
      },
    },
  });

  if (!execution || execution.traderId !== userId) {
    return NextResponse.json({ error: "Position not found" }, { status: 404 });
  }

  if (execution.status === "CLOSED") {
    return NextResponse.json({
      alreadyClosed: true,
      executionId,
      message: "Position already closed. No action taken.",
    });
  }

  if (!["PAPER", "MANUAL"].includes(execution.executionMode)) {
    return NextResponse.json(
      { error: "This route only closes PAPER and MANUAL positions" },
      { status: 400 }
    );
  }

  const { pnl, pnlPct } = computePnL(
    execution.entryPrice,
    body.exitPrice,
    execution.contracts
  );
  const closeState = CLOSE_REASON_MAP[body.reason];
  const now = new Date();
  const defaultNotes =
    `${execution.executionMode} close: ${body.reason} @ $${body.exitPrice.toFixed(2)}. ` +
    `P&L: ${pnl >= 0 ? "+" : ""}$${pnl.toFixed(2)} ` +
    `(${pnlPct >= 0 ? "+" : ""}${pnlPct.toFixed(1)}%)`;

  await prisma.$transaction(async tx => {
    await tx.tradeExecution.update({
      where: { id: executionId },
      data: {
        exitPrice: body.exitPrice,
        exitTime: now,
        pnl,
        pnlPct,
        exitReason: closeState.signalStatus as any,
        status: "CLOSED",
      },
    });

    await tx.signal.update({
      where: { id: execution.signalId },
      data: {
        status: closeState.signalStatus as any,
        statusUpdatedAt: now,
      },
    });

    await tx.signalEvent.create({
      data: {
        signalId: execution.signalId,
        eventType: closeState.eventType as any,
        fromStatus: execution.signal.status,
        toStatus: closeState.signalStatus as any,
        price: body.exitPrice,
        notes: body.notes ?? defaultNotes,
        metadata: {
          reason: body.reason,
          exitPrice: body.exitPrice,
          entryPrice: execution.entryPrice,
          contracts: execution.contracts,
          pnl,
          pnlPct,
          executionMode: execution.executionMode,
          autoClose: !body.notes,
        } as any,
      },
    });
  });

  void import("@/lib/tax/adapter")
    .then(({ processClosedTradeForTax }) => processClosedTradeForTax(executionId))
    .catch(error => {
      console.warn("[TaxWallet] tax classification skipped:", {
        executionId,
        error: String(error),
      });
    });

  return NextResponse.json({
    executionId,
    signalId: execution.signalId,
    reason: body.reason,
    exitPrice: body.exitPrice,
    entryPrice: execution.entryPrice,
    contracts: execution.contracts,
    pnl,
    pnlPct,
    closedAt: now.toISOString(),
    nextStep: "POST /api/signals/:id/journal to record the post-trade journal",
  });
}
