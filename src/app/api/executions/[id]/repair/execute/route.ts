import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserId } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

const repairSchema = z.object({
  action: z.enum([
    "ROLL_OUT",
    "ROLL_DOWN",
    "ROLL_UP",
    "ADD_OPPOSITE_SIDE",
    "WIDEN_CONDOR",
    "CONVERT_TO_SPREAD",
    "CLOSE_AND_REVERSE",
    "HOLD",
    "CLOSE_FOR_LOSS",
  ]),
  executionMode: z.enum(["PAPER", "MANUAL", "BROKER_API"]).default("PAPER"),
  legs: z.array(z.object({
    action: z.string(),
    optionType: z.enum(["CALL", "PUT"]),
    strike: z.number(),
    expiration: z.string(),
    contracts: z.number().int().positive(),
    estimatedFill: z.number().optional(),
    limitPrice: z.number().positive().optional(),
    role: z.string().optional(),
  })).default([]),
  accountId: z.string().optional(),
  notes: z.string().max(500).optional(),
  currentMarkPrice: z.number().positive().optional(),
});

export async function POST(req: NextRequest, { params }: Params) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = repairSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.flatten() }, { status: 400 });
  }

  const { id } = await params;
  const body = parsed.data;
  const { prisma } = await import("@/lib/db/client");
  const execution = await prisma.tradeExecution.findUnique({
    where: { id },
    include: { signal: { select: { id: true, status: true } } },
  });

  if (!execution || execution.traderId !== userId) {
    return NextResponse.json({ error: "Execution not found" }, { status: 404 });
  }

  if (body.executionMode === "BROKER_API") {
    return NextResponse.json({
      error: "Broker API repair execution is not enabled in this pre-wire route yet",
      detail: "Use PAPER or MANUAL repair logging until live broker repair order mapping is reviewed.",
    }, { status: 422 });
  }

  const closeAction = body.action === "CLOSE_FOR_LOSS" || body.action === "CLOSE_AND_REVERSE";
  const exitPrice = body.currentMarkPrice ?? body.legs[0]?.limitPrice ?? body.legs[0]?.estimatedFill;
  const pnl = closeAction && exitPrice
    ? (exitPrice - execution.entryPrice) * execution.contracts * 100
    : undefined;
  const pnlPct = closeAction && exitPrice
    ? ((exitPrice - execution.entryPrice) / execution.entryPrice) * 100
    : undefined;

  const result = await prisma.$transaction(async tx => {
    const event = await tx.signalEvent.create({
      data: {
        signalId: execution.signal.id,
        eventType: closeAction ? "TRADE_CLOSED" : "STATUS_CHANGED",
        fromStatus: closeAction ? execution.signal.status : undefined,
        toStatus: closeAction ? "CLOSED" : undefined,
        price: exitPrice,
        notes: `Trade Fixer (${body.executionMode}): ${body.action}. ${body.notes ?? ""}`.trim(),
        metadata: {
          repairAction: body.action,
          executionId: id,
          legs: body.legs,
          mode: body.executionMode,
          pnl,
          pnlPct,
        } as any,
      },
    });

    if (closeAction) {
      await tx.tradeExecution.update({
        where: { id },
        data: {
          status: "CLOSED",
          exitTime: new Date(),
          exitPrice,
          pnl,
          pnlPct,
          exitReason: "CLOSED",
        },
      });
      await tx.signal.update({
        where: { id: execution.signal.id },
        data: { status: "CLOSED", statusUpdatedAt: new Date() },
      });
    }

    return event;
  });

  return NextResponse.json({
    executed: true,
    action: body.action,
    mode: body.executionMode,
    ordersPlaced: 0,
    event: result,
    closed: closeAction,
  });
}
