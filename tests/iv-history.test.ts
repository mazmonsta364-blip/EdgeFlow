import { describe, expect, it } from "vitest";
import { summarizeIVHistory } from "../src/lib/iv-history";
const samples = (values: number[]) => values.map((iv, day) => ({ iv, observedAt: new Date(Date.UTC(2026, 9, day + 1)) }));
describe("IV history", () => {
  it("does not report rank from insufficient sessions", () => { expect(summarizeIVHistory(samples([0.2, 0.3]), 30).ivRank).toBeNull(); });
  it("labels actual history and calculates rank", () => { const result = summarizeIVHistory(samples([0.2, 0.4, 0.3, 0.25, 0.3]), 30); expect(result.ivRank).toBe(50); expect(result.lookbackDays).toBe(5); expect(result.requestedLookbackDays).toBe(30); });
  it("identifies flat history", () => { expect(summarizeIVHistory(samples([0.2, 0.2, 0.2, 0.2, 0.2]), 30)).toMatchObject({ ivRank: 50, status: "flat_range" }); });
  it("does not count duplicate sessions as more history", () => { const rows = samples([0.2]); expect(summarizeIVHistory(Array(10).fill(rows[0]), 30).observationCount).toBe(1); });
});
