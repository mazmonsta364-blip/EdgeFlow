import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { prisma } = await import("@/lib/db/client");
  const accounts = await prisma.brokerAccount.findMany({
    where: { traderId: userId },
    include: {
      snapshots: {
        orderBy: { capturedAt: "desc" },
        take: 1,
      },
    },
    orderBy: [
      { isPrimary: "desc" },
      { createdAt: "asc" },
    ],
  });

  return NextResponse.json({
    accounts: accounts.map(account => ({
      brokerAccountId: account.id,
      broker: account.broker,
      accountNumber: account.brokerAccountNumber,
      accountName: account.brokerAccountName,
      status: account.status,
      isPrimary: account.isPrimary,
      isMargined: account.isMargined,
      isIra: account.isIra,
      lastConnectedAt: account.lastConnectedAt,
      lastErrorMsg: account.lastErrorMsg,
      snapshot: account.snapshots[0] ? {
        capturedAt: account.snapshots[0].capturedAt,
        netLiquidatingValue: account.snapshots[0].netLiquidatingValue,
        derivativeBuyingPower: account.snapshots[0].derivativeBuyingPower,
        realizedDayGain: account.snapshots[0].realizedDayGain,
        unrealizedDayGain: account.snapshots[0].unrealizedDayGain,
        openPositionCount: account.snapshots[0].openPositionCount,
        netDelta: account.snapshots[0].netDelta,
      } : null,
    })),
    hasLiveAccount: accounts.some(account =>
      account.status === "CONNECTED" && account.broker !== "PAPER"
    ),
  });
}
