import { getOrCreateMentalEdgeProfile } from "@/lib/mental-edge/profile";
import { isFeatureEnabled } from "@/lib/mental-edge/types";

type ReplayEvent = {
  timestamp: Date;
  type: "TRADE" | "TILT" | "CHECKIN" | "ALERT" | "RISK";
  title: string;
  detail: string;
  significance: "LOW" | "MEDIUM" | "HIGH";
  data?: Record<string, unknown>;
};

function startOfUtcDay(daysAgo: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - daysAgo);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function tradeValue(execution: { entryPrice: number; contracts: number }) {
  return execution.entryPrice * execution.contracts * 100;
}

export async function buildReplayPackages(userId: string, opts: { daysBack?: number } = {}) {
  const enabled = isFeatureEnabled("FF_ME_REPLAY", false);
  const daysBack = opts.daysBack ?? 7;
  const { prisma } = await import("@/lib/db/client");
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const persisted = [];

  for (let day = 0; day < daysBack; day++) {
    const sessionDate = startOfUtcDay(day);
    const nextDay = new Date(sessionDate);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    const [execs, tiltEvents, checkins, alerts, risks] = await Promise.all([
      prisma.tradeExecution.findMany({
        where: { traderId: userId, createdAt: { gte: sessionDate, lt: nextDay } },
        orderBy: { createdAt: "asc" },
        select: { id: true, ticker: true, status: true, entryPrice: true, contracts: true, pnl: true, createdAt: true },
      }),
      prisma.tiltEvent.findMany({
        where: { userId, createdAt: { gte: sessionDate, lt: nextDay } },
        orderBy: { createdAt: "asc" },
        select: { type: true, severity: true, description: true, createdAt: true },
      }),
      prisma.dailyCheckin.findMany({
        where: { profileId: profile.id, completedAt: { gte: sessionDate, lt: nextDay } },
        orderBy: { completedAt: "asc" },
      }),
      prisma.behavioralAlert.findMany({
        where: { profileId: profile.id, detectedAt: { gte: sessionDate, lt: nextDay } },
        orderBy: { detectedAt: "asc" },
      }),
      prisma.predictiveRisk.findMany({
        where: { profileId: profile.id, computedAt: { gte: sessionDate, lt: nextDay } },
        orderBy: { computedAt: "asc" },
      }),
    ]);

    if (!execs.length && !tiltEvents.length && !checkins.length && !alerts.length && !risks.length) continue;

    const timeline: ReplayEvent[] = [
      ...execs.map(execution => ({
        timestamp: execution.createdAt,
        type: "TRADE" as const,
        title: `${execution.ticker} - ${execution.status ?? ""}`,
        detail: `$${tradeValue(execution).toFixed(0)}`,
        significance: Number(execution.pnl ?? 0) < 0 ? "HIGH" as const : "MEDIUM" as const,
        data: { id: execution.id, pnl: execution.pnl },
      })),
      ...tiltEvents.map(event => ({
        timestamp: event.createdAt,
        type: "TILT" as const,
        title: `${event.type} - ${event.severity}`,
        detail: event.description,
        significance: event.severity === "SEVERE" ? "HIGH" as const : "MEDIUM" as const,
      })),
      ...checkins.map(checkin => ({
        timestamp: checkin.completedAt,
        type: "CHECKIN" as const,
        title: `Readiness - ${checkin.riskLevel}`,
        detail: `Score ${Math.round(checkin.readinessScore)}`,
        significance: checkin.riskLevel === "RED" ? "HIGH" as const : "LOW" as const,
      })),
      ...alerts.map(alert => ({
        timestamp: alert.detectedAt,
        type: "ALERT" as const,
        title: `${alert.alertType} - ${alert.severity}`,
        detail: alert.message,
        significance: alert.severity === "CRITICAL" ? "HIGH" as const : "MEDIUM" as const,
      })),
      ...risks.map(risk => ({
        timestamp: risk.computedAt,
        type: "RISK" as const,
        title: `Risk - ${risk.riskLevel}`,
        detail: risk.recommendation ?? "",
        significance: risk.riskLevel === "RED" ? "HIGH" as const : "LOW" as const,
      })),
    ].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    const replay = await prisma.mentalEdgeReplay.upsert({
      where: { userId_sessionDate: { userId, sessionDate } },
      create: {
        userId,
        sessionDate,
        timeline: timeline as any,
        sessionSummary: {
          tradeCount: execs.length,
          tiltCount: tiltEvents.length,
          checkinCount: checkins.length,
          totalPnl: execs.reduce((sum, execution) => sum + Number(execution.pnl ?? 0), 0),
        },
        coachAnnotations: {},
        keyMoments: timeline.filter(event => event.significance === "HIGH") as any,
        buildStatus: "COMPLETE",
      },
      update: {
        timeline: timeline as any,
        sessionSummary: {
          tradeCount: execs.length,
          tiltCount: tiltEvents.length,
          checkinCount: checkins.length,
          totalPnl: execs.reduce((sum, execution) => sum + Number(execution.pnl ?? 0), 0),
        },
        keyMoments: timeline.filter(event => event.significance === "HIGH") as any,
        buildStatus: "COMPLETE",
        builtAt: new Date(),
      },
    });
    persisted.push(replay);
  }

  const since = new Date(Date.now() - daysBack * 86_400_000);
  const recent = await prisma.mentalEdgeReplay.findMany({
    where: { userId, sessionDate: { gte: since } },
    orderBy: { sessionDate: "desc" },
  });

  return {
    enabled,
    featureFlag: "FF_ME_REPLAY",
    daysBack,
    persistedCount: persisted.length,
    packages: recent,
    timeline: recent.flatMap(replay => (replay.timeline as any[]).map(event => ({ ...event, at: event.timestamp }))),
  };
}
