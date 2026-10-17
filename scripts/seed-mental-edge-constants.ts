/**
 * EdgeFlow - Mental Edge seed/backfill
 *
 * Run once after the Mental Edge migration is applied.
 *
 * This project uses the newer MentalEdgeProfile + MentalEdgeScoreSnapshot
 * schema, not the older single MentalEdgeScore row from the handoff snippet.
 */

import { prisma } from "../src/lib/db/client.ts";
import { getOrCreateMentalEdgeProfile } from "../src/lib/mental-edge/profile.ts";
import { calculateDisciplineScore } from "../src/lib/mental-edge/scoring/discipline-scorer.ts";

async function seedTraderDNA(traderId: string, tradeCount: number) {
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
    },
  });
}

async function mirrorExecutionsIntoMentalEdgeTrades(traderId: string, profileId: string) {
  const executions = await prisma.tradeExecution.findMany({
    where: { traderId },
    orderBy: { createdAt: "asc" },
    include: {
      signal: {
        select: {
          id: true,
          ticker: true,
          signalType: true,
          entry: true,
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
        direction: execution.signalType === "PUT" ? "SHORT" : "LONG",
        entryPrice: execution.entryPrice,
        exitPrice: execution.exitPrice,
        positionSize: execution.contracts,
        positionValue: execution.entryPrice * execution.contracts * 100,
        riskAmount: Math.max(0, (execution.entryPrice - execution.signal.stopLoss) * execution.contracts * 100),
        riskPercent: 0,
        accountBalanceAtEntry: 25000,
        stopLossPrice: execution.signal.stopLoss,
        takeProfitPrice: execution.signal.tp1,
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
        pnl: execution.pnl,
        pnlPercent: execution.pnlPct,
        outcome: execution.status,
      },
    });
  }

  return executions;
}

async function ensureInitialScore(traderId: string, profileId: string) {
  const existing = await prisma.mentalEdgeScoreSnapshot.findFirst({
    where: { profileId },
    select: { id: true },
  });

  if (existing) return "existing";

  await prisma.mentalEdgeScoreSnapshot.create({
    data: {
      profileId,
      windowSize: 0,
      disciplineScore: 70,
      processScore: 70,
      patienceScore: 70,
      consistencyScore: 70,
      behavioralHealthScore: 70,
      decisionQualityScore: 70,
      readinessScore: null,
      mentalEdgeScore: 70,
      details: {
        seeded: true,
        traderId,
        seededAt: new Date().toISOString(),
      },
      scoreWeights: {
        seededNeutral: true,
      },
    },
  });

  return "created";
}

async function main() {
  console.log("Seeding Mental Edge initial records...");

  const tradersWithExecutions = await prisma.tradeExecution.findMany({
    distinct: ["traderId"],
    select: { traderId: true },
  });

  let profilesTouched = 0;
  let scoresCreated = 0;
  let scoresSkipped = 0;
  let executionsMirrored = 0;

  for (const { traderId } of tradersWithExecutions) {
    const profile = await getOrCreateMentalEdgeProfile(traderId);
    const executions = await mirrorExecutionsIntoMentalEdgeTrades(traderId, profile.id);
    const tradeCount = executions.length;

    await prisma.mentalEdgeProfile.update({
      where: { id: profile.id },
      data: { totalScoredTrades: tradeCount },
    });

    await seedTraderDNA(traderId, tradeCount);
    const scoreStatus = await ensureInitialScore(traderId, profile.id);
    await calculateDisciplineScore(traderId);

    profilesTouched++;
    executionsMirrored += tradeCount;
    if (scoreStatus === "created") scoresCreated++;
    else scoresSkipped++;

    console.log(`  ${traderId}: ${tradeCount} execution(s) mirrored, score ${scoreStatus}`);
  }

  console.log("");
  console.log("Done.");
  console.log(`  Profiles touched: ${profilesTouched}`);
  console.log(`  Executions mirrored: ${executionsMirrored}`);
  console.log(`  Initial scores created: ${scoresCreated}`);
  console.log(`  Initial scores skipped: ${scoresSkipped}`);
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
