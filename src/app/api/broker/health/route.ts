import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";

async function getExecutionEnabledState(prisma: any) {
  const envAllow = process.env.BROKER_API_EXECUTION_ENABLED === "true";
  const killSwitch = await prisma.killSwitch.upsert({
    where: { id: "global" },
    create: { id: "global", engaged: false },
    update: {},
  });
  const dbAllow = !killSwitch.engaged;
  const enabled = envAllow && dbAllow;

  return {
    enabled,
    envAllow,
    dbAllow,
    reason: !envAllow
      ? "Env var BROKER_API_EXECUTION_ENABLED is not 'true'"
      : !dbAllow
        ? killSwitch.reason ?? "Disabled via admin kill switch"
        : null,
  };
}

async function getStreamingHealth() {
  try {
    const { getAllStreamHealth } = await import("@/lib/streaming/broker-stream-service");
    return getAllStreamHealth();
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { prisma } = await import("@/lib/db/client");
  const { getBrokerHealthMetrics } = await import("@/lib/brokers/audit");
  const brokerAccountId = req.nextUrl.searchParams.get("brokerAccountId") ?? undefined;
  const windowMin = Math.max(1, Math.min(1440, Number(req.nextUrl.searchParams.get("window") ?? 60) || 60));

  const accounts = await prisma.brokerAccount.findMany({
    where: {
      traderId: userId,
      ...(brokerAccountId ? { id: brokerAccountId } : {}),
    },
    include: {
      snapshots: { orderBy: { capturedAt: "desc" }, take: 1 },
    },
    orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
  });

  const killSwitchState = await getExecutionEnabledState(prisma);
  const accountHealth = await Promise.all(accounts.map(async account => {
    const [metrics, recentRecon, pendingOrders, openExecutions, recentErrors] = await Promise.all([
      getBrokerHealthMetrics(account.id, windowMin).catch(() => null),
      prisma.reconciliationLog.findFirst({
        where: { brokerAccountId: account.id },
        orderBy: { createdAt: "desc" },
      }),
      prisma.brokerOrder.count({
        where: {
          brokerAccountId: account.id,
          status: { notIn: ["FILLED", "CANCELLED", "REJECTED", "EXPIRED", "REMOVED"] as any },
        },
      }),
      prisma.tradeExecution.count({
        where: {
          traderId: userId,
          status: { in: ["OPEN", "PENDING_FILL"] as any },
          executionMode: "BROKER_API",
        },
      }),
      prisma.brokerApiLog.findMany({
        where: { brokerAccountId: account.id, success: false },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          createdAt: true,
          endpoint: true,
          errorMessage: true,
          latencyMs: true,
        },
      }),
    ]);

    const hasAuthError = ["AUTH_ERROR", "TOKEN_EXPIRED", "ERROR"].includes(account.status);
    const highErrorRate = (metrics?.errorRate ?? 0) > 0.1;
    const hasGhosts = (recentRecon?.ghostsFound ?? 0) > 0;
    const hasPhantoms = (recentRecon?.phantomsFound ?? 0) > 0;
    const highLatency = (metrics?.p95LatencyMs ?? 0) > 3000;
    const overallStatus =
      hasAuthError || !killSwitchState.enabled
        ? "CRITICAL"
        : highErrorRate || highLatency || hasGhosts || hasPhantoms
          ? "DEGRADED"
          : "HEALTHY";

    return {
      brokerAccountId: account.id,
      broker: account.broker,
      accountNumber: account.brokerAccountNumber,
      accountName: account.brokerAccountName,
      status: account.status,
      isPrimary: account.isPrimary,
      lastConnectedAt: account.lastConnectedAt,
      lastErrorAt: account.lastErrorAt,
      lastErrorMsg: account.lastErrorMsg,
      overallStatus,
      snapshot: account.snapshots[0] ? {
        capturedAt: account.snapshots[0].capturedAt,
        netLiquidatingValue: account.snapshots[0].netLiquidatingValue,
        derivativeBuyingPower: account.snapshots[0].derivativeBuyingPower,
        realizedDayGain: account.snapshots[0].realizedDayGain,
        unrealizedDayGain: account.snapshots[0].unrealizedDayGain,
        openPositionCount: account.snapshots[0].openPositionCount,
      } : null,
      metrics: metrics ? {
        totalCalls: metrics.totalCalls,
        successCalls: metrics.successCalls,
        failedCalls: metrics.failedCalls,
        errorRate: metrics.errorRate,
        avgLatencyMs: metrics.avgLatencyMs,
        p95LatencyMs: metrics.p95LatencyMs,
        lastErrorMsg: metrics.lastErrorMsg,
        lastErrorAt: metrics.lastErrorAt,
        windowMinutes: windowMin,
      } : null,
      pendingOrders,
      openExecutions,
      reconciliation: recentRecon ? {
        lastRunAt: recentRecon.createdAt,
        ghostsFound: recentRecon.ghostsFound,
        phantomsFound: recentRecon.phantomsFound,
        driftFound: recentRecon.driftFound,
        errors: recentRecon.errors,
        durationMs: recentRecon.durationMs,
      } : null,
      recentErrors,
    };
  }));

  const killSwitchHistory = await prisma.killSwitchEvent.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      createdAt: true,
      engaged: true,
      reason: true,
      source: true,
      triggeredBy: true,
    },
  });

  return NextResponse.json({
    killSwitch: {
      enabled: killSwitchState.enabled,
      envAllow: killSwitchState.envAllow,
      dbAllow: killSwitchState.dbAllow,
      reason: killSwitchState.reason,
      history: killSwitchHistory,
    },
    accounts: accountHealth,
    streaming: await getStreamingHealth(),
    riskConfig: {
      maxDailyLossUsd: Number(process.env.RISK_MAX_DAILY_LOSS_USD ?? 500),
      maxOpenPositions: Number(process.env.RISK_MAX_OPEN_POSITIONS ?? 10),
      minBuyingPower: Number(process.env.RISK_MIN_BUYING_POWER_USD ?? 500),
      blockDuplicates: process.env.RISK_BLOCK_DUPLICATES !== "false",
    },
    generatedAt: new Date().toISOString(),
    windowMinutes: windowMin,
  });
}
