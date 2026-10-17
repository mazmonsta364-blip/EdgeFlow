export function summarizeIVHistory(observations: Array<{ iv: number; observedAt: Date }>, requestedLookbackDays: number) {
  const valid = observations.filter((row) => Number.isFinite(row.iv) && row.iv > 0).sort((a, b) => a.observedAt.getTime() - b.observedAt.getTime());
  const values = valid.map((row) => row.iv);
  const observationCount = new Set(valid.map((row) => row.observedAt.toISOString().slice(0, 10))).size;
  const coverageDays = valid.length ? Math.floor((valid.at(-1)!.observedAt.getTime() - valid[0].observedAt.getTime()) / 86400000) + 1 : 0;
  const base = { requestedLookbackDays, lookbackDays: coverageDays, observationCount, asOf: valid.at(-1)?.observedAt.toISOString() ?? null };
  if (observationCount < 5) return { ...base, ivRank: null, status: "building_history", label: `IV history (${observationCount} sessions)` };
  const min = Math.min(...values), max = Math.max(...values);
  return { ...base, ivRank: min === max ? 50 : Math.round((values.at(-1)! - min) / (max - min) * 100), status: min === max ? "flat_range" : "available", label: `IV Rank (${coverageDays} calendar days; ${observationCount} sessions)` };
}
