import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { generateBlueprint, generatePerformanceBlueprint } from "@/lib/mental-edge/dna/blueprint-generator";
import { BLUEPRINT_TRADE_GATE } from "@/lib/mental-edge/types";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { prisma } = await import("@/lib/db/client");
  const count = await prisma.tradeExecution.count({ where: { traderId: userId } });
  if (count < BLUEPRINT_TRADE_GATE) {
    const payload = { locked: true, tradesRemaining: BLUEPRINT_TRADE_GATE - count, tradeCount: count, gate: BLUEPRINT_TRADE_GATE };
    return NextResponse.json({ ...payload, data: payload });
  }

  await generateBlueprint(userId);
  const blueprint = await generatePerformanceBlueprint(userId);
  return NextResponse.json({ ...blueprint, data: { locked: false, blueprint } });
}

export async function POST(req: NextRequest) {
  return GET(req);
}
