import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ ticker: string }> },
) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { ticker: rawTicker } = await params;
  const ticker = rawTicker.trim().toUpperCase();
  if (!/^[A-Z0-9.]{1,10}$/.test(ticker)) {
    return NextResponse.json({ error: "Invalid ticker" }, { status: 400 });
  }

  await prisma.marketMoverWatchlist.deleteMany({ where: { userId, ticker } });
  return NextResponse.json({ ok: true });
}
