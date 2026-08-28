export type TradeForChecking = {
  id: string;
  profileId: string;
  openedAt: Date;
  riskPercent: number;
  stopLossPrice: number | null;
  plannedRiskReward: number | null;
  checklistCompleted: boolean;
  journalCompleted: boolean;
  outcome: string;
};

export type RuleViolation = {
  ruleId: string;
  ruleType: string;
  severity: string;
  details: string;
};

export async function checkViolations(trade: TradeForChecking): Promise<RuleViolation[]> {
  const { prisma } = await import("@/lib/db/client");
  const rules = await prisma.traderRule.findMany({
    where: { profileId: trade.profileId, active: true },
  });
  const previousTrade = await prisma.mentalEdgeTrade.findFirst({
    where: { profileId: trade.profileId, openedAt: { lt: trade.openedAt } },
    orderBy: { openedAt: "desc" },
  });
  const session = await prisma.meTradingSession.findFirst({
    where: { profileId: trade.profileId },
    orderBy: { sessionStart: "desc" },
  });
  const violations: RuleViolation[] = [];

  for (const rule of rules) {
    const value = rule.value as Record<string, any>;
    if (rule.ruleType === "max_risk_per_trade" && trade.riskPercent > Number(value.percent ?? 1)) {
      violations.push({ ruleId: rule.id, ruleType: rule.ruleType, severity: rule.severity, details: `Risk ${trade.riskPercent.toFixed(2)}% exceeds ${value.percent}%` });
    }
    if (rule.ruleType === "required_stop_loss" && trade.stopLossPrice === null) {
      violations.push({ ruleId: rule.id, ruleType: rule.ruleType, severity: rule.severity, details: "Trade entered without a stop loss" });
    }
    if (rule.ruleType === "min_risk_reward" && trade.plannedRiskReward !== null && trade.plannedRiskReward < Number(value.ratio ?? 1)) {
      violations.push({ ruleId: rule.id, ruleType: rule.ruleType, severity: rule.severity, details: `R:R ${trade.plannedRiskReward.toFixed(1)} below ${value.ratio}` });
    }
    if (rule.ruleType === "checklist_required" && !trade.checklistCompleted) {
      violations.push({ ruleId: rule.id, ruleType: rule.ruleType, severity: rule.severity, details: "Pre-trade checklist was not completed" });
    }
    if (rule.ruleType === "journal_required" && trade.outcome !== "OPEN" && !trade.journalCompleted) {
      violations.push({ ruleId: rule.id, ruleType: rule.ruleType, severity: rule.severity, details: "Post-trade journal is missing" });
    }
    if (rule.ruleType === "max_trades_per_day" && session && session.tradesTaken > Number(value.count ?? 5)) {
      violations.push({ ruleId: rule.id, ruleType: rule.ruleType, severity: rule.severity, details: `Trade count ${session.tradesTaken} exceeds ${value.count}` });
    }
    if (rule.ruleType === "cooldown_after_loss" && previousTrade?.outcome === "LOSS") {
      const diffMinutes = (trade.openedAt.getTime() - (previousTrade.closedAt ?? previousTrade.openedAt).getTime()) / 60_000;
      if (diffMinutes < Number(value.minutes ?? 15)) {
        violations.push({ ruleId: rule.id, ruleType: rule.ruleType, severity: rule.severity, details: `Only ${diffMinutes.toFixed(0)} minutes since last loss` });
      }
    }
  }

  return violations;
}
