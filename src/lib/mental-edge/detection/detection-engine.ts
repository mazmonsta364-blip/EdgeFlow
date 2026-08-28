export async function runAllDetections(profileId: string) {
  const { prisma } = await import("@/lib/db/client");
  const trades = await prisma.mentalEdgeTrade.findMany({
    where: { profileId },
    orderBy: { openedAt: "desc" },
    take: 20,
  });
  const alerts: Array<{ alertType: string; severity: string; message: string; recommendation: string; evidence: Record<string, unknown> }> = [];

  const recentLosses = trades.slice(0, 5).filter(trade => trade.outcome === "LOSS").length;
  if (recentLosses >= 3) {
    alerts.push({
      alertType: "REVENGE_PATTERN",
      severity: "WARNING",
      message: "Several recent losses detected close together.",
      recommendation: "Reduce size and require a completed checklist before the next trade.",
      evidence: { recentLosses },
    });
  }

  const avgRisk = trades.length ? trades.reduce((sum, trade) => sum + trade.riskPercent, 0) / trades.length : 0;
  const lastRisk = trades[0]?.riskPercent ?? 0;
  if (avgRisk > 0 && lastRisk > avgRisk * 1.5) {
    alerts.push({
      alertType: "POSITION_SIZE_DRIFT",
      severity: "CRITICAL",
      message: "Current position risk is materially above your recent average.",
      recommendation: "Return to baseline size until discipline score improves.",
      evidence: { avgRisk, lastRisk },
    });
  }

  const saved = [];
  for (const alert of alerts) {
    saved.push(await prisma.behavioralAlert.create({ data: { profileId, ...alert, evidence: alert.evidence as any } }));
  }

  return saved;
}
