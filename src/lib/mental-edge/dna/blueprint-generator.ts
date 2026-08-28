import { analyzeTraderDNA } from "@/lib/mental-edge/dna/dna-analyzer";
import { BLUEPRINT_TRADE_GATE } from "@/lib/mental-edge/types";

type BlueprintResult = {
  locked: boolean;
  tradeCount: number;
  tradesNeeded?: number;
  tradesRemaining?: number;
  gate: number;
};

const DEFAULT_STRENGTHS = ["Discipline tracking active"];
const DEFAULT_IMPROVEMENT_AREAS = ["Continue building behavioral data"];
const DEFAULT_RITUALS = [
  "Complete the checklist before every entry.",
  "Run a quick emotional reset after every closed trade.",
  "Review sizing before increasing risk after a loss.",
];

export async function generateBlueprint(userId: string): Promise<BlueprintResult> {
  const { prisma } = await import("@/lib/db/client");
  const tradeCount = await prisma.tradeExecution.count({ where: { traderId: userId } });

  if (tradeCount < BLUEPRINT_TRADE_GATE) {
    return {
      locked: true,
      tradeCount,
      tradesNeeded: BLUEPRINT_TRADE_GATE - tradeCount,
      tradesRemaining: BLUEPRINT_TRADE_GATE - tradeCount,
      gate: BLUEPRINT_TRADE_GATE,
    };
  }

  await prisma.performanceBlueprint.upsert({
    where: { userId },
    create: {
      userId,
      status: "GENERATING",
      tradeCountAtGeneration: tradeCount,
    },
    update: {
      status: "GENERATING",
      tradeCountAtGeneration: tradeCount,
    },
  });

  const dna = await analyzeTraderDNA(userId);
  const dominantTilt = "dominantTiltType" in dna ? dna.dominantTiltType : null;
  const executiveSummary = `Blueprint after ${tradeCount} trades. ${dominantTilt ? `Primary behavioral watch point: ${String(dominantTilt).replace("_", " ").toLowerCase()}.` : "No dominant tilt pattern has taken over the profile."}`;

  await prisma.performanceBlueprint.update({
    where: { userId },
    data: {
      status: "COMPLETE",
      executiveSummary,
      strengths: DEFAULT_STRENGTHS,
      improvementAreas: DEFAULT_IMPROVEMENT_AREAS,
      recommendedRituals: DEFAULT_RITUALS,
      positionSizingGuide: {
        normal: "Use baseline risk only when predictive risk is GREEN.",
        elevated: "Reduce size during YELLOW, ORANGE, or RED risk.",
      },
      optimalTradingWindow: {
        start: "09:45",
        end: "11:30",
        reason: "Default window until enough session data identifies a stronger personal pattern.",
      },
      rulesPersonalized: {
        dominantTiltType: dominantTilt,
        checklistRequired: true,
      },
      tradeCountAtGeneration: tradeCount,
      generatedAt: new Date(),
      nextRefreshAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    },
  });

  return { locked: false, tradeCount, gate: BLUEPRINT_TRADE_GATE };
}

export async function generatePerformanceBlueprint(userId: string) {
  const { prisma } = await import("@/lib/db/client");
  const result = await generateBlueprint(userId);

  if (result.locked) {
    return result;
  }

  const [blueprint, dna] = await Promise.all([
    prisma.performanceBlueprint.findUnique({ where: { userId } }),
    analyzeTraderDNA(userId),
  ]);

  return {
    locked: false,
    tradeCount: result.tradeCount,
    generatedAt: blueprint?.generatedAt?.toISOString() ?? new Date().toISOString(),
    executiveSummary: blueprint?.executiveSummary,
    dna,
    guardrails: (blueprint?.recommendedRituals as string[] | null) ?? DEFAULT_RITUALS,
    strengths: (blueprint?.strengths as string[] | null) ?? DEFAULT_STRENGTHS,
    improvementAreas: (blueprint?.improvementAreas as string[] | null) ?? DEFAULT_IMPROVEMENT_AREAS,
    optimalRoutine: {
      preMarket: "Morning readiness, plan review, max risk confirmation.",
      intraday: "One reset after every trade outcome.",
      postMarket: "Journal outcome and note one behavior to repeat or avoid.",
    },
    stored: blueprint,
  };
}
