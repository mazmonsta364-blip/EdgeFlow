import { prisma } from "@/lib/db/client";
import type { ProviderBalance } from "@/lib/brokers/types";
import { canUseBrokerAPI } from "@/lib/beta/entitlements";
import { getBetaLimits } from "@/lib/beta/beta-limits";

export interface RiskCheckResult {
  approved: boolean;
  failedCheck?: string;
  reason?: string;
  details?: Record<string, unknown>;
}

export type RiskCheckInput = {
  traderId: string;
  brokerAccountId: string;
  signalId: string;
  ticker: string;
  signalType: "CALL" | "PUT";
  strike: number;
  expiration: string;
  contracts: number;
  estimatedCost: number;
  balance: ProviderBalance;
};

async function getRiskConfig(traderId: string) {
  const config = await prisma.traderRiskConfig.findUnique({
    where: { traderId },
    select: {
      maxDailyLossUsd: true,
      maxOpenPositions: true,
      minBuyingPower: true,
      blockDuplicates: true,
      maxRiskPct: true,
    },
  }).catch(() => null);

  return {
    maxDailyLossUsd: config?.maxDailyLossUsd ?? parseFloat(process.env.RISK_MAX_DAILY_LOSS_USD ?? "500"),
    maxOpenPositions: config?.maxOpenPositions ?? parseInt(process.env.RISK_MAX_OPEN_POSITIONS ?? "10", 10),
    minBuyingPower: config?.minBuyingPower ?? parseFloat(process.env.RISK_MIN_BUYING_POWER_USD ?? "500"),
    blockDuplicates: config?.blockDuplicates ?? process.env.RISK_BLOCK_DUPLICATES !== "false",
    maxRiskPct: config?.maxRiskPct ?? 2.0,
  };
}

async function isKillSwitchClear(): Promise<{ clear: boolean; reason: string | null }> {
  if (process.env.BROKER_API_EXECUTION_ENABLED !== "true") {
    return { clear: false, reason: "BROKER_API_EXECUTION_ENABLED is not 'true'" };
  }

  const killSwitch = await prisma.killSwitch.upsert({
    where: { id: "global" },
    create: { id: "global", engaged: false },
    update: {},
  }).catch(() => null);

  if (killSwitch?.engaged) {
    return { clear: false, reason: killSwitch.reason ?? "Kill switch engaged via admin UI" };
  }

  return { clear: true, reason: null };
}

export async function runRiskChecks(opts: RiskCheckInput): Promise<RiskCheckResult> {
  const cfg = await getRiskConfig(opts.traderId);

  const killSwitch = await isKillSwitchClear();
  if (!killSwitch.clear) {
    return {
      approved: false,
      failedCheck: "KILL_SWITCH",
      reason: killSwitch.reason ?? "Execution disabled",
    };
  }

  const entitlement = await canUseBrokerAPI(opts.traderId);
  if (!entitlement.allowed) {
    return {
      approved: false,
      failedCheck: "BETA_ENTITLEMENT",
      reason: entitlement.reason ?? "Broker API execution not permitted for this account tier",
    };
  }

  if (entitlement.sandboxOnly && process.env.TASTYTRADE_USE_SANDBOX !== "true") {
    return {
      approved: false,
      failedCheck: "SANDBOX_ONLY",
      reason: "This account is restricted to sandbox execution. Live capital requires admin approval.",
    };
  }

  const betaLimits = await getBetaLimits(opts.traderId);
  if (betaLimits) {
    if (opts.estimatedCost > betaLimits.maxPositionSizeUsd) {
      return {
        approved: false,
        failedCheck: "BETA_MAX_POSITION_SIZE",
        reason:
          `Beta accounts are limited to $${betaLimits.maxPositionSizeUsd} per trade. ` +
          `This order costs $${opts.estimatedCost.toFixed(0)}.`,
      };
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayOrders = await prisma.tradeExecution.count({
      where: {
        traderId: opts.traderId,
        executionMode: "BROKER_API",
        createdAt: { gte: todayStart },
      },
    });

    if (todayOrders >= betaLimits.maxDailyOrderCount) {
      return {
        approved: false,
        failedCheck: "BETA_DAILY_ORDER_LIMIT",
        reason:
          `Beta accounts are limited to ${betaLimits.maxDailyOrderCount} orders per day. ` +
          `${todayOrders} orders placed today.`,
      };
    }

    const totalDayGain = opts.balance.realizedDayGain + opts.balance.unrealizedDayGain;
    if (totalDayGain < -betaLimits.maxDailyLossUsd) {
      return {
        approved: false,
        failedCheck: "BETA_DAILY_LOSS",
        reason:
          `Beta daily loss limit of $${betaLimits.maxDailyLossUsd} reached. ` +
          `Current day P&L: $${totalDayGain.toFixed(2)}.`,
      };
    }
  }

  const totalDayGain = opts.balance.realizedDayGain + opts.balance.unrealizedDayGain;
  if (totalDayGain < -cfg.maxDailyLossUsd) {
    return {
      approved: false,
      failedCheck: "MAX_DAILY_LOSS",
      reason:
        `Daily loss limit of $${cfg.maxDailyLossUsd} exceeded. ` +
        `Current day P&L: $${totalDayGain.toFixed(2)}. No new orders allowed today.`,
      details: { totalDayGain, limit: cfg.maxDailyLossUsd },
    };
  }

  const availableBuyingPower = opts.balance.derivativeBuyingPower;
  if (availableBuyingPower < cfg.minBuyingPower) {
    return {
      approved: false,
      failedCheck: "INSUFFICIENT_BUYING_POWER",
      reason:
        `Derivative buying power ($${availableBuyingPower.toFixed(2)}) is below the ` +
        `minimum threshold of $${cfg.minBuyingPower}. Cannot open new positions.`,
      details: { availableBuyingPower, required: cfg.minBuyingPower },
    };
  }

  if (opts.estimatedCost > availableBuyingPower) {
    return {
      approved: false,
      failedCheck: "ORDER_EXCEEDS_BUYING_POWER",
      reason:
        `Order cost ($${opts.estimatedCost.toFixed(2)}) exceeds available ` +
        `derivative buying power ($${availableBuyingPower.toFixed(2)}).`,
      details: { estimatedCost: opts.estimatedCost, availableBuyingPower },
    };
  }

  const netLiquidatingValue = opts.balance.netLiquidatingValue || 0;
  const maxRiskUsd = netLiquidatingValue * (cfg.maxRiskPct / 100);
  if (netLiquidatingValue > 0 && opts.estimatedCost > maxRiskUsd) {
    return {
      approved: false,
      failedCheck: "MAX_RISK_PCT",
      reason:
        `Order cost ($${opts.estimatedCost.toFixed(2)}) exceeds the ` +
        `${cfg.maxRiskPct}% per-trade risk cap ($${maxRiskUsd.toFixed(2)}).`,
      details: { estimatedCost: opts.estimatedCost, maxRiskUsd, maxRiskPct: cfg.maxRiskPct },
    };
  }

  if (cfg.blockDuplicates) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const duplicate = await prisma.tradeExecution.findFirst({
      where: {
        traderId: opts.traderId,
        ticker: opts.ticker,
        signalType: opts.signalType,
        strike: opts.strike,
        expiration: opts.expiration,
        status: { in: ["OPEN", "PENDING_FILL"] },
        createdAt: { gte: todayStart },
        executionMode: "BROKER_API",
      },
    });

    if (duplicate) {
      return {
        approved: false,
        failedCheck: "DUPLICATE_ORDER",
        reason:
          `An identical BROKER_API execution already exists for ` +
          `${opts.ticker} $${opts.strike} ${opts.signalType} ${opts.expiration} ` +
          `today (execution ID: ${duplicate.id}). Close or cancel it before opening another.`,
        details: { existingExecutionId: duplicate.id },
      };
    }
  }

  const openCount = await prisma.tradeExecution.count({
    where: {
      traderId: opts.traderId,
      status: { in: ["OPEN", "PENDING_FILL"] },
      executionMode: "BROKER_API",
    },
  });

  const maxOpenPositions = betaLimits?.maxOpenPositions ?? cfg.maxOpenPositions;
  if (openCount >= maxOpenPositions) {
    return {
      approved: false,
      failedCheck: betaLimits ? "BETA_MAX_OPEN_POSITIONS" : "MAX_OPEN_POSITIONS",
      reason:
        `Maximum open position limit (${maxOpenPositions}) reached. ` +
        `Currently ${openCount} open BROKER_API positions. Close at least one before opening another.`,
      details: { openCount, limit: maxOpenPositions },
    };
  }

  return { approved: true };
}

export interface KillSwitchResult {
  engaged: boolean;
  timestamp: Date;
  reason: string;
}

export async function engageKillSwitch(
  reason: string,
  triggeredBy: string = "system"
): Promise<KillSwitchResult> {
  await prisma.killSwitch.upsert({
    where: { id: "global" },
    create: {
      id: "global",
      engaged: true,
      engagedAt: new Date(),
      engagedBy: triggeredBy,
      reason,
    },
    update: {
      engaged: true,
      engagedAt: new Date(),
      engagedBy: triggeredBy,
      reason,
    },
  });

  await prisma.killSwitchEvent.create({
    data: {
      engaged: true,
      triggeredBy,
      reason,
      source: triggeredBy === "system" ? "auto_risk" : "api",
    },
  });

  return {
    engaged: true,
    timestamp: new Date(),
    reason,
  };
}
