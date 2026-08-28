import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { analyzeTraderDNA, generateTraderDNA } from "@/lib/mental-edge/dna/dna-analyzer";
import { DNA_TRADE_GATE } from "@/lib/mental-edge/types";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { prisma } = await import("@/lib/db/client");
  const count = await prisma.tradeExecution.count({ where: { traderId: userId } });
  if (count < DNA_TRADE_GATE) {
    const payload = { locked: true, tradesRemaining: DNA_TRADE_GATE - count, tradeCount: count, gate: DNA_TRADE_GATE };
    return NextResponse.json({ ...payload, data: payload });
  }

  await generateTraderDNA(userId);
  const dna = await analyzeTraderDNA(userId);
  return NextResponse.json({ ...dna, data: { locked: false, profile: dna } });
}
