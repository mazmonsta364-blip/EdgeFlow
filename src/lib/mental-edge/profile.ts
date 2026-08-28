import { DEFAULT_CHECKLIST_ITEMS, RULE_TEMPLATES, type TradingStyleKey } from "./rules/rule-templates";

export function todayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export async function getOrCreateMentalEdgeProfile(userId: string, tradingStyle: TradingStyleKey = "MIXED") {
  const { prisma } = await import("@/lib/db/client");
  const existing = await prisma.mentalEdgeProfile.findUnique({ where: { userId } });
  if (existing) return existing;

  return prisma.$transaction(async tx => {
    const profile = await tx.mentalEdgeProfile.create({
      data: {
        userId,
        tradingStyle,
        mentalEdgeTier: "CORE",
      },
    });

    await tx.traderRule.createMany({
      data: RULE_TEMPLATES[tradingStyle].map(rule => ({
        profileId: profile.id,
        category: rule.category,
        ruleType: rule.ruleType,
        displayName: rule.displayName,
        value: rule.value as any,
        unit: rule.unit,
        severity: rule.severity,
        source: "TEMPLATE",
      })),
    });

    await tx.preTradeChecklist.create({
      data: {
        profileId: profile.id,
        name: "Default Mental Edge Checklist",
        items: DEFAULT_CHECKLIST_ITEMS as any,
      },
    });

    return profile;
  });
}

export async function getProfileBundle(userId: string) {
  const { prisma } = await import("@/lib/db/client");
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const [rules, checklists, latestCheckin, latestScore, alerts, latestRisk] = await Promise.all([
    prisma.traderRule.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "asc" } }),
    prisma.preTradeChecklist.findMany({ where: { profileId: profile.id }, orderBy: { createdAt: "asc" } }),
    prisma.dailyCheckin.findFirst({ where: { profileId: profile.id }, orderBy: { completedAt: "desc" } }),
    prisma.mentalEdgeScoreSnapshot.findFirst({ where: { profileId: profile.id }, orderBy: { computedAt: "desc" } }),
    prisma.behavioralAlert.findMany({ where: { profileId: profile.id, acknowledged: false, dismissed: false }, orderBy: { detectedAt: "desc" }, take: 10 }),
    prisma.predictiveRisk.findFirst({ where: { profileId: profile.id }, orderBy: { computedAt: "desc" } }),
  ]);

  return { profile, rules, checklists, latestCheckin, latestScore, alerts, latestRisk };
}
