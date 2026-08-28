function average(values: number[]) {
  const clean = values.filter(value => Number.isFinite(value));
  return clean.length ? clean.reduce((sum, value) => sum + value, 0) / clean.length : 0;
}

function clampScore(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function coefficientOfVariation(values: number[]) {
  if (values.length < 2) return 0;
  const mean = average(values);
  if (!mean) return 0;
  const variance = values.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / values.length;
  return Math.sqrt(variance) / Math.abs(mean);
}

export function computeReadinessScore(input: {
  sleepRating: number;
  energyRating: number;
  stressRating: number;
  focusRating: number;
  confidenceRating: number;
}) {
  const positive = average([input.sleepRating, input.energyRating, input.focusRating, input.confidenceRating]);
  const stressPenalty = input.stressRating * 0.8;
  const score = clampScore((positive / 10) * 100 - stressPenalty);
  const riskLevel = score >= 80 ? "GREEN" : score >= 65 ? "YELLOW" : score >= 45 ? "ORANGE" : "RED";
  return { score, riskLevel };
}

export function computeDisciplineScore(trades: Array<{ violationCountCritical: number; violationCountMajor: number; violationCountMinor: number }>) {
  if (!trades.length) return { score: 100, details: { violationsCritical: 0, violationsMajor: 0, violationsMinor: 0 } };
  const critical = trades.reduce((sum, trade) => sum + trade.violationCountCritical, 0);
  const major = trades.reduce((sum, trade) => sum + trade.violationCountMajor, 0);
  const minor = trades.reduce((sum, trade) => sum + trade.violationCountMinor, 0);
  const penalty = critical * 12 + major * 6 + minor * 2;
  return { score: clampScore(100 - penalty / trades.length), details: { violationsCritical: critical, violationsMajor: major, violationsMinor: minor } };
}

export function computeProcessScore(trades: Array<{ checklistCompleted: boolean; tradePlanDocumented: boolean; journalCompleted: boolean }>) {
  if (!trades.length) return { score: 100, details: { checklistRate: 1, planRate: 1, journalRate: 1 } };
  const checklistRate = trades.filter(trade => trade.checklistCompleted).length / trades.length;
  const planRate = trades.filter(trade => trade.tradePlanDocumented).length / trades.length;
  const journalRate = trades.filter(trade => trade.journalCompleted).length / trades.length;
  return { score: clampScore(checklistRate * 40 + planRate * 30 + journalRate * 30), details: { checklistRate, planRate, journalRate } };
}

export function computeDecisionQualityScore(trades: Array<{ setupGrade: number | null; marketContextGrade: number | null; riskRewardGrade: number | null; confluenceCount: number | null }>) {
  const graded = trades.filter(trade => trade.setupGrade);
  if (!graded.length) return { score: 50, details: { avgSetupGrade: 0, avgContextGrade: 0, avgRrGrade: 0, avgConfluenceCount: 0 } };
  const avgSetupGrade = average(graded.map(trade => trade.setupGrade ?? 5));
  const avgContextGrade = average(graded.map(trade => trade.marketContextGrade ?? 5));
  const avgRrGrade = average(graded.map(trade => trade.riskRewardGrade ?? 5));
  const avgConfluenceCount = average(graded.map(trade => trade.confluenceCount ?? 0));
  const score = clampScore((avgSetupGrade / 10) * 35 + (avgContextGrade / 10) * 25 + (avgRrGrade / 10) * 25 + Math.min(15, avgConfluenceCount * 3));
  return { score, details: { avgSetupGrade, avgContextGrade, avgRrGrade, avgConfluenceCount } };
}

export function computeConsistencyScore(trades: Array<{ riskPercent: number; openedAt: Date }>) {
  if (trades.length < 2) return { score: 80, details: { sizeVariance: 0, timeVariance: 0 } };
  const sizeVariance = coefficientOfVariation(trades.map(trade => trade.riskPercent));
  const timeVariance = coefficientOfVariation(trades.map(trade => trade.openedAt.getHours() * 60 + trade.openedAt.getMinutes()));
  return { score: clampScore(100 - ((sizeVariance + timeVariance) / 2) * 100), details: { sizeVariance, timeVariance } };
}

export function computeCompositeScore(input: {
  disciplineScore: number;
  processScore: number;
  decisionQualityScore: number;
  consistencyScore: number;
  readinessScore?: number | null;
}) {
  const readiness = input.readinessScore ?? 75;
  return clampScore(
    input.disciplineScore * 0.3 +
    input.processScore * 0.25 +
    input.decisionQualityScore * 0.2 +
    input.consistencyScore * 0.15 +
    readiness * 0.1
  );
}
