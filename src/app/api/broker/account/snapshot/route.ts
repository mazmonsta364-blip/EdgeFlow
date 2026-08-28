import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";

function sumGreek(positions: Array<{ [key: string]: any }>, greek: "delta" | "gamma" | "theta" | "vega") {
  return positions.reduce((sum, position) => {
    const value = Number(position[greek] ?? 0);
    const quantity = Number(position.quantity ?? 0);
    return sum + value * quantity;
  }, 0);
}

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { prisma } = await import("@/lib/db/client");
  let brokerAccountId = req.nextUrl.searchParams.get("brokerAccountId");

  if (!brokerAccountId) {
    const primary = await prisma.brokerAccount.findFirst({
      where: {
        traderId: userId,
        status: "CONNECTED",
        broker: { not: "PAPER" },
        isPrimary: true,
      },
    });

    if (!primary) {
      return NextResponse.json(
        { error: "No connected broker account found", hint: "POST /api/broker/tastytrade/connect" },
        { status: 404 }
      );
    }

    brokerAccountId = primary.id;
  }

  const account = await prisma.brokerAccount.findUnique({
    where: { id: brokerAccountId },
  });

  if (!account || account.traderId !== userId) {
    return NextResponse.json({ error: "Broker account not found" }, { status: 404 });
  }

  if (account.status !== "CONNECTED") {
    return NextResponse.json(
      {
        error: "Broker account is not connected",
        status: account.status,
        hint: account.status === "TOKEN_EXPIRED"
          ? "Session will auto-refresh on next API call. If it fails, re-authenticate."
          : "Re-authenticate via POST /api/broker/tastytrade/connect",
      },
      { status: 422 }
    );
  }

  const { getAccountBalances, getLivePositions } = await import("@/lib/brokers/tastytrade");
  let balances;
  let positions;

  try {
    [balances, positions] = await Promise.all([
      getAccountBalances(brokerAccountId, account.brokerAccountNumber),
      getLivePositions(brokerAccountId, account.brokerAccountNumber),
    ]);
  } catch (error: any) {
    await prisma.brokerAccount.update({
      where: { id: brokerAccountId },
      data: {
        lastErrorAt: new Date(),
        lastErrorMsg: error.message,
        status: error.message?.toLowerCase().includes("session") ? "TOKEN_EXPIRED" : "ERROR",
      },
    });

    return NextResponse.json(
      { error: "Failed to fetch account data", message: error.message },
      { status: 502 }
    );
  }

  const netDelta = sumGreek(positions, "delta");
  const netGamma = sumGreek(positions, "gamma");
  const netTheta = sumGreek(positions, "theta");
  const netVega = sumGreek(positions, "vega");

  const snapshot = await prisma.brokerAccountSnapshot.create({
    data: {
      brokerAccountId,
      traderId: userId,
      netLiquidatingValue: balances.netLiquidatingValue,
      totalCash: balances.cashBalance,
      derivativeBuyingPower: balances.derivativeBuyingPower,
      cashBuyingPower: balances.cashBuyingPower,
      dayTradingBuyingPower: balances.dayTradingBuyingPower,
      maintenanceExcess: balances.maintenanceExcess,
      realizedDayGain: balances.realizedDayGain,
      unrealizedDayGain: balances.unrealizedDayGain,
      netDelta: Number(netDelta.toFixed(4)),
      netGamma: Number(netGamma.toFixed(4)),
      netTheta: Number(netTheta.toFixed(4)),
      netVega: Number(netVega.toFixed(4)),
      openPositionCount: positions.length,
    },
  });

  await prisma.brokerAccount.update({
    where: { id: brokerAccountId },
    data: {
      lastConnectedAt: new Date(),
      lastErrorAt: null,
      lastErrorMsg: null,
      status: "CONNECTED",
    },
  });

  return NextResponse.json({
    brokerAccountId,
    accountNumber: account.brokerAccountNumber,
    broker: account.broker,
    capturedAt: snapshot.capturedAt,
    environment: process.env.TASTYTRADE_USE_SANDBOX === "true" ? "sandbox" : "live",
    balances: {
      netLiquidatingValue: balances.netLiquidatingValue,
      cashBalance: balances.cashBalance,
      derivativeBuyingPower: balances.derivativeBuyingPower,
      cashBuyingPower: balances.cashBuyingPower,
      dayTradingBuyingPower: balances.dayTradingBuyingPower,
      maintenanceExcess: balances.maintenanceExcess,
      realizedDayGain: balances.realizedDayGain,
      unrealizedDayGain: balances.unrealizedDayGain,
      totalDayGain: Number((balances.realizedDayGain + balances.unrealizedDayGain).toFixed(2)),
    },
    greeks: {
      netDelta: Number(netDelta.toFixed(4)),
      netGamma: Number(netGamma.toFixed(4)),
      netTheta: Number(netTheta.toFixed(4)),
      netVega: Number(netVega.toFixed(4)),
    },
    positions: positions.map(position => ({
      symbol: position.symbol,
      underlying: position.underlyingSymbol,
      optionType: position.optionType,
      strikePrice: position.strikePrice,
      expiresAt: position.expiresAt,
      quantity: position.quantity,
      direction: position.quantityDirection,
      markPrice: position.closePrice,
      averageOpenPrice: position.averageOpenPrice,
      unrealizedGain: position.unrealizedDayGainValue,
      delta: position.delta,
      gamma: position.gamma,
      theta: position.theta,
      vega: position.vega,
    })),
    positionCount: positions.length,
  });
}
