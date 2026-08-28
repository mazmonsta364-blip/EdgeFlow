import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";

type CheckStatus = "PASS" | "FAIL" | "WARN" | "SKIP";

type CheckResult = {
  id: string;
  category: string;
  name: string;
  status: CheckStatus;
  message: string;
  detail?: string;
  critical: boolean;
};

function check(status: CheckStatus, opts: Omit<CheckResult, "status">): CheckResult {
  return { status, ...opts };
}

async function getExecutionEnabledState(prisma: any) {
  const envAllow = process.env.BROKER_API_EXECUTION_ENABLED === "true";
  const killSwitch = await prisma.killSwitch.upsert({
    where: { id: "global" },
    create: { id: "global", engaged: false },
    update: {},
  });
  const dbAllow = !killSwitch.engaged;

  return {
    enabled: envAllow && dbAllow,
    envAllow,
    dbAllow,
    reason: !envAllow
      ? "BROKER_API_EXECUTION_ENABLED is not 'true'"
      : !dbAllow
        ? killSwitch.reason ?? "Disabled via database kill switch"
        : null,
  };
}

async function checkEnvVars(): Promise<CheckResult[]> {
  const required = [
    { key: "BROKER_ENCRYPTION_KEY", desc: "Credential encryption key" },
    { key: "TASTYTRADE_BASE_URL", desc: "Tastytrade API base URL" },
    { key: "TASTYTRADE_SANDBOX_URL", desc: "Tastytrade sandbox URL" },
    { key: "DATABASE_URL", desc: "PostgreSQL connection string" },
    { key: "NEXT_PUBLIC_SUPABASE_URL", desc: "Supabase project URL" },
    { key: "NEXT_PUBLIC_SUPABASE_ANON_KEY", desc: "Supabase anon key" },
  ];
  const optional = [
    { key: "EDGEFLOW_CRON_SECRET", desc: "Cron job auth token" },
    { key: "BROKER_API_EXECUTION_ENABLED", desc: "Broker execution gate" },
    { key: "ANTHROPIC_API_KEY", desc: "AI Coach API key" },
    { key: "RISK_MAX_DAILY_LOSS_USD", desc: "Daily loss limit" },
  ];
  const results: CheckResult[] = [];

  for (const item of required) {
    results.push(check(process.env[item.key] ? "PASS" : "FAIL", {
      id: `env.${item.key}`,
      category: "Environment",
      name: item.desc,
      message: process.env[item.key] ? `${item.key} is set` : `${item.key} is missing`,
      critical: true,
    }));
  }

  for (const item of optional) {
    results.push(check(process.env[item.key] ? "PASS" : "WARN", {
      id: `env.${item.key}`,
      category: "Environment",
      name: item.desc,
      message: process.env[item.key]
        ? `${item.key} is set`
        : `${item.key} not set; default behavior applies`,
      critical: false,
    }));
  }

  const encryptionKey = process.env.BROKER_ENCRYPTION_KEY ?? "";
  if (encryptionKey && !/^[a-f0-9]{64}$/i.test(encryptionKey)) {
    results.push(check("FAIL", {
      id: "env.BROKER_ENCRYPTION_KEY.format",
      category: "Environment",
      name: "Encryption key format",
      message: `BROKER_ENCRYPTION_KEY must be 64 hex characters; got ${encryptionKey.length}`,
      detail: "Generate with: openssl rand -hex 32",
      critical: true,
    }));
  }

  results.push(check(process.env.TASTYTRADE_USE_SANDBOX === "true" ? "PASS" : "WARN", {
    id: "env.sandbox_mode",
    category: "Environment",
    name: "Sandbox mode",
    message: process.env.TASTYTRADE_USE_SANDBOX === "true"
      ? "TASTYTRADE_USE_SANDBOX=true; orders target sandbox"
      : "TASTYTRADE_USE_SANDBOX is not true; broker calls may target live environment",
    detail: process.env.TASTYTRADE_USE_SANDBOX !== "true"
      ? "Set TASTYTRADE_USE_SANDBOX=true for sandbox readiness testing"
      : undefined,
    critical: false,
  }));

  return results;
}

async function checkDatabase(prisma: any): Promise<CheckResult[]> {
  const results: CheckResult[] = [];

  try {
    await prisma.$queryRaw`SELECT 1`;
    results.push(check("PASS", {
      id: "db.connectivity",
      category: "Database",
      name: "PostgreSQL connectivity",
      message: "Database connection healthy",
      critical: true,
    }));
  } catch (error: any) {
    return [check("FAIL", {
      id: "db.connectivity",
      category: "Database",
      name: "PostgreSQL connectivity",
      message: `Cannot connect to database: ${error.message}`,
      critical: true,
    })];
  }

  const tables = [
    ["users", "Users"],
    ["signals", "Signal registry"],
    ["broker_accounts", "Broker accounts"],
    ["broker_orders", "Broker orders"],
    ["kill_switch", "Kill switch"],
    ["broker_api_logs", "API audit log"],
    ["reconciliation_logs", "Reconciliation log"],
    ["trader_risk_configs", "Trader risk settings"],
    ["beta_applications", "Beta applications"],
  ];

  for (const [table, label] of tables) {
    try {
      await prisma.$queryRawUnsafe(`SELECT 1 FROM "${table}" LIMIT 1`);
      results.push(check("PASS", {
        id: `db.table.${table}`,
        category: "Database",
        name: label,
        message: `Table "${table}" exists`,
        critical: true,
      }));
    } catch {
      results.push(check("FAIL", {
        id: `db.table.${table}`,
        category: "Database",
        name: label,
        message: `Table "${table}" not found; run migrations before sandbox testing`,
        critical: true,
      }));
    }
  }

  return results;
}

async function checkBrokerAuth(prisma: any, userId: string): Promise<CheckResult[]> {
  const accounts = await prisma.brokerAccount.findMany({
    where: { traderId: userId },
    include: { credential: { select: { sessionTokenExpiresAt: true, rememberTokenExpiresAt: true } } },
  });

  if (!accounts.length) {
    return [check("FAIL", {
      id: "broker.no_account",
      category: "Broker Auth",
      name: "Broker account",
      message: "No broker accounts connected",
      detail: "Connect a Tastytrade sandbox account before testing broker execution",
      critical: true,
    })];
  }

  return accounts.map((account: any) => {
    const sessionOk = account.credential?.sessionTokenExpiresAt
      ? new Date(account.credential.sessionTokenExpiresAt) > new Date(Date.now() + 5 * 60_000)
      : false;
    const rememberOk = account.credential?.rememberTokenExpiresAt
      ? new Date(account.credential.rememberTokenExpiresAt) > new Date()
      : false;
    const ok = account.status === "CONNECTED" && (sessionOk || rememberOk);

    return check(ok ? "PASS" : account.status === "CONNECTED" && rememberOk ? "WARN" : "FAIL", {
      id: `broker.account.${account.id}`,
      category: "Broker Auth",
      name: `${account.broker} ${account.brokerAccountNumber}`,
      message: account.status !== "CONNECTED"
        ? `Account status: ${account.status}`
        : !sessionOk && !rememberOk
          ? "Both session and remember tokens are expired"
          : !sessionOk
            ? "Session token expiring soon; remember token can refresh it"
            : `Connected; session valid until ${new Date(account.credential.sessionTokenExpiresAt).toLocaleString()}`,
      detail: account.lastErrorMsg ?? undefined,
      critical: account.isPrimary,
    });
  });
}

async function checkStreaming(): Promise<CheckResult[]> {
  try {
    const [{ getAllStreamHealth }, { getWatchdogStates }] = await Promise.all([
      import("@/lib/streaming/broker-stream-service"),
      import("@/lib/streaming/stream-watchdog"),
    ]);
    const healthList = getAllStreamHealth();
    const watchdogStates = getWatchdogStates();

    if (!healthList.length) {
      return [check("WARN", {
        id: "stream.not_started",
        category: "Streaming",
        name: "Stream service",
        message: "No streams are running",
        detail: "Start a broker stream service after broker account connection",
        critical: false,
      })];
    }

    return healthList.flatMap((health: any) => {
      const watchdog = watchdogStates.find((state: any) => state.brokerAccountId === health.brokerAccountId);
      return [
        check(health.marketData.status === "SUBSCRIBED" ? "PASS" : ["CONNECTED", "AUTHORIZED"].includes(health.marketData.status) ? "WARN" : "FAIL", {
          id: `stream.market.${health.brokerAccountId}`,
          category: "Streaming",
          name: "DXLink market data",
          message: `Status: ${health.marketData.status}; ${health.marketData.subscriptionCount} subscriptions; ${health.marketData.eventsReceived} events`,
          detail: health.marketData.lastError ?? undefined,
          critical: false,
        }),
        check(health.accountStream.status === "SUBSCRIBED" ? "PASS" : health.accountStream.status === "CONNECTED" ? "WARN" : "FAIL", {
          id: `stream.account.${health.brokerAccountId}`,
          category: "Streaming",
          name: "Account streamer",
          message: `Status: ${health.accountStream.status}; ${health.accountStream.eventsReceived} events`,
          detail: health.accountStream.lastError ?? undefined,
          critical: false,
        }),
        check(!watchdog ? "SKIP" : watchdog.status === "OK" ? "PASS" : watchdog.status === "OFFLINE" ? "SKIP" : watchdog.status === "DEGRADED" ? "WARN" : "FAIL", {
          id: `stream.watchdog.${health.brokerAccountId}`,
          category: "Streaming",
          name: "Stream watchdog",
          message: watchdog
            ? `${watchdog.status}; silence ${(watchdog.silenceMs / 1000).toFixed(0)}s; fallback ${watchdog.fallbackToPoller}`
            : "Watchdog has not started",
          critical: false,
        }),
      ];
    });
  } catch (error: any) {
    return [check("WARN", {
      id: "stream.unavailable",
      category: "Streaming",
      name: "Streaming diagnostics",
      message: `Could not read streaming health: ${error.message}`,
      critical: false,
    })];
  }
}

async function checkKillSwitch(prisma: any): Promise<CheckResult[]> {
  const state = await getExecutionEnabledState(prisma);
  return [
    check(state.envAllow ? "PASS" : "WARN", {
      id: "kill.env",
      category: "Kill Switch",
      name: "Environment execution gate",
      message: state.envAllow
        ? "BROKER_API_EXECUTION_ENABLED=true"
        : "BROKER_API_EXECUTION_ENABLED is not true",
      critical: false,
    }),
    check(state.dbAllow ? "PASS" : "WARN", {
      id: "kill.db",
      category: "Kill Switch",
      name: "Database kill switch",
      message: state.dbAllow ? "DB kill switch is disengaged" : `DB kill switch engaged: ${state.reason}`,
      critical: false,
    }),
    check(state.enabled ? "PASS" : "WARN", {
      id: "kill.combined",
      category: "Kill Switch",
      name: "Combined execution gate",
      message: state.enabled ? "Both gates clear; broker execution enabled" : `Execution disabled: ${state.reason}`,
      detail: state.enabled ? undefined : "Expected before production. Clear both gates for sandbox order testing.",
      critical: true,
    }),
  ];
}

async function checkRiskEngine(prisma: any, userId: string): Promise<CheckResult[]> {
  const config = await prisma.traderRiskConfig.findUnique({ where: { traderId: userId } }).catch(() => null);
  const maxLoss = config?.maxDailyLossUsd ?? Number(process.env.RISK_MAX_DAILY_LOSS_USD ?? 500);
  const maxPositions = config?.maxOpenPositions ?? Number(process.env.RISK_MAX_OPEN_POSITIONS ?? 10);
  const minBuyingPower = config?.minBuyingPower ?? Number(process.env.RISK_MIN_BUYING_POWER_USD ?? 500);

  const results: CheckResult[] = [
    check("PASS", {
      id: "risk.config",
      category: "Risk Engine",
      name: "Risk limits configured",
      message: `Daily loss: $${maxLoss}; max positions: ${maxPositions}; min buying power: $${minBuyingPower}`,
      detail: config ? "Using DB-backed trader risk settings" : "Using environment/default risk settings",
      critical: false,
    }),
  ];

  const accounts = await prisma.brokerAccount.findMany({
    where: { traderId: userId, status: "CONNECTED" },
    include: { snapshots: { orderBy: { capturedAt: "desc" }, take: 1 } },
  });

  for (const account of accounts) {
    const snapshot = account.snapshots[0];
    if (!snapshot) continue;
    const dayGain = (snapshot.realizedDayGain ?? 0) + (snapshot.unrealizedDayGain ?? 0);
    const lossUsed = maxLoss > 0 ? Math.abs(Math.min(0, dayGain)) / maxLoss : 0;
    results.push(check(dayGain < -maxLoss ? "FAIL" : lossUsed > 0.7 ? "WARN" : "PASS", {
      id: `risk.daily_pnl.${account.id}`,
      category: "Risk Engine",
      name: `Day P&L ${account.brokerAccountNumber}`,
      message: `Day P&L: ${dayGain >= 0 ? "+" : ""}$${dayGain.toFixed(2)}; limit: -$${maxLoss}`,
      critical: dayGain < -maxLoss,
    }));
  }

  const openCount = await prisma.tradeExecution.count({
    where: { traderId: userId, status: { in: ["OPEN", "PENDING_FILL"] }, executionMode: "BROKER_API" },
  });
  results.push(check(openCount >= maxPositions ? "FAIL" : openCount >= maxPositions * 0.8 ? "WARN" : "PASS", {
    id: "risk.open_positions",
    category: "Risk Engine",
    name: "Open broker positions",
    message: `${openCount} / ${maxPositions} open BROKER_API positions`,
    critical: openCount >= maxPositions,
  }));

  return results;
}

async function checkOrderFlow(prisma: any, userId: string): Promise<CheckResult[]> {
  const account = await prisma.brokerAccount.findFirst({
    where: { traderId: userId, status: "CONNECTED", broker: "TASTYTRADE" },
    orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
  });

  if (!account) {
    return [check("SKIP", {
      id: "order.no_account",
      category: "Order Flow",
      name: "Sandbox order round trip",
      message: "Skipped because no connected Tastytrade account exists",
      critical: false,
    })];
  }

  const pendingOrders = await prisma.brokerOrder.count({
    where: {
      brokerAccountId: account.id,
      status: { notIn: ["FILLED", "CANCELLED", "REJECTED", "EXPIRED", "REMOVED"] },
    },
  });

  return [check(process.env.TASTYTRADE_USE_SANDBOX === "true" ? "PASS" : "WARN", {
    id: "order.sandbox_ready",
    category: "Order Flow",
    name: "Sandbox order flow readiness",
    message: process.env.TASTYTRADE_USE_SANDBOX === "true"
      ? `Sandbox mode enabled; ${pendingOrders} non-terminal broker order(s) tracked`
      : "Sandbox mode is off; automatic test order intentionally skipped",
    detail: "This checklist does not place a real order. Use Options Terminal for an explicit sandbox test order.",
    critical: false,
  })];
}

async function checkReconciliation(prisma: any): Promise<CheckResult[]> {
  const lastRecon = await prisma.reconciliationLog.findFirst({
    orderBy: { createdAt: "desc" },
  }).catch(() => null);

  if (!lastRecon) {
    return [check("WARN", {
      id: "recon.never_run",
      category: "Reconciliation",
      name: "Reconciliation history",
      message: "Reconciler has never run",
      detail: "Schedule /api/jobs/broker-reconcile in vercel.json",
      critical: false,
    })];
  }

  const ageMin = Math.round((Date.now() - new Date(lastRecon.createdAt).getTime()) / 60_000);
  const results = [
    check(ageMin > 30 ? "WARN" : "PASS", {
      id: "recon.freshness",
      category: "Reconciliation",
      name: "Last reconciliation run",
      message: `Last run ${ageMin} minutes ago; duration ${lastRecon.durationMs}ms`,
      critical: false,
    }),
  ];

  if (lastRecon.ghostsFound > 0 || lastRecon.phantomsFound > 0) {
    results.push(check("WARN", {
      id: "recon.parity",
      category: "Reconciliation",
      name: "Position parity",
      message: `${lastRecon.ghostsFound} ghost(s), ${lastRecon.phantomsFound} phantom(s) found last run`,
      critical: false,
    }));
  } else {
    results.push(check("PASS", {
      id: "recon.parity",
      category: "Reconciliation",
      name: "Position parity",
      message: "No ghosts or phantoms in last reconciliation run",
      critical: false,
    }));
  }

  return results;
}

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { prisma } = await import("@/lib/db/client");
  const [envChecks, dbChecks] = await Promise.all([
    checkEnvVars(),
    checkDatabase(prisma),
  ]);

  const databaseBlocked = dbChecks.some(item => item.id === "db.connectivity" && item.status === "FAIL");
  const remainingChecks = databaseBlocked
    ? []
    : await Promise.all([
        checkBrokerAuth(prisma, userId),
        checkStreaming(),
        checkKillSwitch(prisma),
        checkRiskEngine(prisma, userId),
        checkOrderFlow(prisma, userId),
        checkReconciliation(prisma),
      ]);

  const checks = [
    ...envChecks,
    ...dbChecks,
    ...remainingChecks.flat(),
  ];
  const failCount = checks.filter(item => item.status === "FAIL").length;
  const warnCount = checks.filter(item => item.status === "WARN").length;
  const passCount = checks.filter(item => item.status === "PASS").length;
  const criticalFails = checks.filter(item => item.status === "FAIL" && item.critical).length;
  const overallStatus = criticalFails > 0 ? "BLOCKED" : failCount > 0 || warnCount > 0 ? "WARNINGS" : "READY";

  return NextResponse.json({
    overallStatus,
    summary: {
      total: checks.length,
      pass: passCount,
      warn: warnCount,
      fail: failCount,
      criticalFails,
    },
    checks,
    environment: process.env.TASTYTRADE_USE_SANDBOX === "true" ? "sandbox" : "production",
    checkedAt: new Date().toISOString(),
  });
}

export async function POST(req: NextRequest) {
  return GET(req);
}
