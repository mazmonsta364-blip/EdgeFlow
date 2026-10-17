/**
 * scripts/run-mental-edge-seed.js
 *
 * Plain JS runner for Mental Edge seed/backfill.
 *
 * Run from repo root:
 *   node scripts/run-mental-edge-seed.js
 *
 * Why this exists:
 * Node's direct TypeScript runner does not resolve this repo's extensionless
 * local imports the same way Next.js does. This file avoids that whole class of
 * issue by using Prisma directly and matching the current schema.
 */

require("dotenv/config");

const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");
const { setDefaultResultOrder } = require("node:dns");

setDefaultResultOrder("ipv4first");

function normalizeDatabaseUrl(rawUrl) {
  if (!rawUrl) {
    throw new Error("DATABASE_URL is required.");
  }

  const url = new URL(rawUrl);
  const sslMode = url.searchParams.get("sslmode");

  if (
    sslMode &&
    ["prefer", "require", "verify-ca"].includes(sslMode) &&
    !url.searchParams.has("uselibpqcompat")
  ) {
    url.searchParams.set("uselibpqcompat", "true");
  }

  return url.toString();
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: normalizeDatabaseUrl(process.env.DATABASE_URL) }),
});

function startOfUtcDay(date = new Date()) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function directionFor(signalType) {
  return signalType === "PUT" ? "SHORT" : "LONG";
}

function riskAmountFor(execution) {
  const stopLoss = execution.signal?.stopLoss;
  if (typeof stopLoss !== "number") return 0;
  return Math.max(0, (execution.entryPrice - stopLoss) * execution.contracts * 100);
}

async function getOrCreateProfile(userId) {
  return prisma.mentalEdgeProfile.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      totalScoredTrades: 0,
    },
  });
}

async function seedTraderDNA(traderId, tradeCount) {
  await prisma.traderDNA.upsert({
    where: { traderId },
    create: {
      traderId,
      tradeCount,
      winRateByRegime: {},
      avgPnlByRegime: {},
      winRateByQuality: {},
      avgPnlByQuality: {},
      topTickers: {},
      behavioralPatterns: [],
      patternSummary: {
        seeded: true,
        generatedAt: new Date().toISOString(),
        note: "Seeded from existing executions. Full Trader DNA unlocks after enough trade history exists.",
      },
      tradeCountAtGeneration: tradeCount,
      generatedAt: new Date(),
    },
    update: {
      tradeCount,
      tradeCountAtGeneration: tradeCount,
      generatedAt: new Date(),
    },
  });
}

async function mirrorExecutionsIntoMentalEdgeTrades(traderId, profileId) {
  const executions = await prisma.tradeExecution.findMany({
    where: { traderId },
    orderBy: { createdAt: "asc" },
    include: {
      signal: {
        select: {
          id: true,
          stopLoss: true,
          tp1: true,
        },
      },
    },
  });

  for (const execution of executions) {
    await prisma.mentalEdgeTrade.upsert({
      where: { executionId: execution.id },
      create: {
        profileId,
        executionId: execution.id,
        signalId: execution.signalId,
        openedAt: execution.entryTime ?? execution.createdAt,
        closedAt: execution.exitTime,
        instrument: execution.ticker,
        direction: directionFor(execution.signalType),
        entryPrice: execution.entryPrice,
        exitPrice: execution.exitPrice,
        positionSize: execution.contracts,
        positionValue: execution.entryPrice * execution.contracts * 100,
        riskAmount: riskAmountFor(execution),
        riskPercent: 0,
        accountBalanceAtEntry: 25000,
        stopLossPrice: execution.signal?.stopLoss ?? null,
        takeProfitPrice: execution.signal?.tp1 ?? null,
        pnl: execution.pnl,
        pnlPercent: execution.pnlPct,
        outcome: execution.status,
        checklistCompleted: false,
        tradePlanDocumented: false,
      },
      update: {
        openedAt: execution.entryTime ?? execution.createdAt,
        closedAt: execution.exitTime,
        entryPrice: execution.entryPrice,
        exitPrice: execution.exitPrice,
        positionSize: execution.contracts,
        positionValue: execution.entryPrice * execution.contracts * 100,
        riskAmount: riskAmountFor(execution),
        stopLossPrice: execution.signal?.stopLoss ?? null,
        takeProfitPrice: execution.signal?.tp1 ?? null,
        pnl: execution.pnl,
        pnlPercent: execution.pnlPct,
        outcome: execution.status,
      },
    });
  }

  return executions.length;
}

async function ensureBaselineScoreSnapshot(profileId, traderId) {
  const existing = await prisma.mentalEdgeScoreSnapshot.findFirst({
    where: { profileId },
    select: { id: true },
  });

  if (existing) return "existing";

  await prisma.mentalEdgeScoreSnapshot.create({
    data: {
      profileId,
      windowSize: 0,
      disciplineScore: 50,
      processScore: 50,
      patienceScore: 50,
      consistencyScore: 50,
      behavioralHealthScore: 50,
      decisionQualityScore: 50,
      confidenceCalibrationScore: null,
      readinessScore: 50,
      mentalEdgeScore: 50,
      details: {
        seeded: true,
        traderId,
        seededAt: new Date().toISOString(),
        note: "Baseline only. Live paper-trade flow replaces this with computed scores.",
      },
      scoreWeights: {
        discipline: 0.25,
        process: 0.2,
        patience: 0.15,
        consistency: 0.15,
        behavioralHealth: 0.15,
        decisionQuality: 0.1,
      },
    },
  });

  return "created";
}

async function ensureBaselinePredictiveRisk(profileId) {
  const date = startOfUtcDay();

  await prisma.predictiveRisk.upsert({
    where: {
      profileId_date: {
        profileId,
        date,
      },
    },
    update: {},
    create: {
      profileId,
      date,
      riskLevel: "MODERATE",
      score: 50,
      drivers: {
        seeded: true,
        note: "Baseline only. Live trade/check-in data updates this risk score.",
      },
      recommendation: "Use normal paper-trading risk until enough behavior data exists.",
    },
  });
}

async function main() {
  console.log("Running Mental Edge seed/backfill...\n");

  const users = await prisma.user.findMany({
    select: { id: true, email: true },
    orderBy: { createdAt: "asc" },
  });

  let profilesCreatedOrTouched = 0;
  let tradesMirrored = 0;
  let scoreSnapshotsCreated = 0;
  let scoreSnapshotsExisting = 0;

  for (const user of users) {
    const profile = await getOrCreateProfile(user.id);
    const mirrored = await mirrorExecutionsIntoMentalEdgeTrades(user.id, profile.id);

    await prisma.mentalEdgeProfile.update({
      where: { id: profile.id },
      data: { totalScoredTrades: mirrored },
    });

    await seedTraderDNA(user.id, mirrored);
    await ensureBaselinePredictiveRisk(profile.id);

    const scoreStatus = await ensureBaselineScoreSnapshot(profile.id, user.id);
    if (scoreStatus === "created") scoreSnapshotsCreated++;
    else scoreSnapshotsExisting++;

    profilesCreatedOrTouched++;
    tradesMirrored += mirrored;

    console.log(
      `  ${user.email ?? user.id}: profile ready, ${mirrored} execution(s) mirrored, score ${scoreStatus}`,
    );
  }

  console.log("\nMental Edge seed complete.");
  console.log(`  Profiles touched: ${profilesCreatedOrTouched}`);
  console.log(`  Executions mirrored: ${tradesMirrored}`);
  console.log(`  Score snapshots created: ${scoreSnapshotsCreated}`);
  console.log(`  Score snapshots already present: ${scoreSnapshotsExisting}`);
  console.log("\nNext: run one paper trade and verify MentalEdgeTrade, BehavioralCheckIn, and PredictiveRisk rows.");
}

main()
  .catch(error => {
    console.error("Mental Edge seed failed:");
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
