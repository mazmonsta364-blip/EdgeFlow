/**
 * EdgeFlow - Mental Edge score backfill
 *
 * Run after seeding. Recalculates discipline, behavioral health, and tilt
 * scores for traders who already have executions or Mental Edge profiles.
 */

import { prisma } from "../src/lib/db/client.ts";
import { recalculateDisciplineScoreForUser } from "../src/lib/mental-edge/scoring/discipline-scorer.ts";
import { calculateBehavioralHealthScore } from "../src/lib/mental-edge/scoring/behavioral-health-scorer.ts";
import { detectTilt } from "../src/lib/mental-edge/scoring/tilt-detector.ts";

const BATCH_SIZE = 50;
const DELAY_MS = 100;

async function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  const startedAt = Date.now();
  console.log("Starting Mental Edge backfill...");

  const [profiles, executionUsers] = await Promise.all([
    prisma.mentalEdgeProfile.findMany({ select: { userId: true } }),
    prisma.tradeExecution.findMany({
      distinct: ["traderId"],
      select: { traderId: true },
    }),
  ]);

  const userIds: string[] = [
    ...new Set<string>([
      ...profiles.map((profile: { userId: string }) => profile.userId),
      ...executionUsers.map((execution: { traderId: string }) => execution.traderId),
    ]),
  ];

  console.log(`Users to process: ${userIds.length}`);

  let processed = 0;
  let errors = 0;

  for (let index = 0; index < userIds.length; index += BATCH_SIZE) {
    const batch = userIds.slice(index, index + BATCH_SIZE);

    await Promise.allSettled(batch.map(async userId => {
      try {
        const disciplineScore = await recalculateDisciplineScoreForUser(userId);
        const healthScore = await calculateBehavioralHealthScore(userId);
        const tilt = await detectTilt(userId);
        processed++;
        console.log(
          `  ${userId} - discipline: ${disciplineScore}, health: ${healthScore.behavioralHealthScore}, risk: ${tilt.risk.riskLevel}`,
        );
      } catch (error) {
        errors++;
        console.error(`  ${userId} - ${String(error).slice(0, 160)}`);
      }
    }));

    if (index + BATCH_SIZE < userIds.length) {
      await delay(DELAY_MS);
    }
  }

  const durationSec = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log("");
  console.log(`Backfill complete in ${durationSec}s`);
  console.log(`Processed: ${processed} | Errors: ${errors}`);
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
