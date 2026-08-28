import { describe, expect, it } from "vitest";
import { detectTransfers } from "../../src/lib/money/transfers";
import type { TransferCandidate } from "../../src/lib/money/types";

function txn(id: string, accountId: string, postedOn: string, amountCents: number, normalizedName = "misc"): TransferCandidate {
  return { id, accountId, postedOn, amountCents, normalizedName };
}

describe("detectTransfers", () => {
  it("matches a credit card payment across accounts", () => {
    const result = detectTransfers([
      txn("t1", "checking", "2026-03-04", -85000, "chase card payment"),
      txn("t2", "card", "2026-03-06", 85000, "payment thank you"),
      txn("t3", "checking", "2026-03-04", -1200, "blue bottle coffee"),
    ]);

    expect(result.pairs).toHaveLength(1);
    expect(result.pairs[0].outflowId).toBe("t1");
    expect(result.pairs[0].inflowId).toBe("t2");
    expect(result.pairs[0].dayGap).toBe(2);
    expect(result.pairs[0].confidence).toBeGreaterThan(0.9);
    expect(result.transferIds.has("t3")).toBe(false);
  });

  it("matches savings transfer and tax reserve contribution", () => {
    const result = detectTransfers([
      txn("s1", "checking", "2026-03-01", -200000, "transfer to savings"),
      txn("s2", "savings", "2026-03-01", 200000, "transfer from checking"),
      txn("r1", "checking", "2026-03-02", -50000, "edgeflow tax reserve"),
      txn("r2", "reserve", "2026-03-02", 50000, "edgeflow tax reserve"),
    ]);
    expect(result.pairs).toHaveLength(2);
    expect(result.transferIds.size).toBe(4);
  });

  it("does not pair legs in same account", () => {
    const result = detectTransfers([
      txn("a", "checking", "2026-03-04", -5000, "amazon"),
      txn("b", "checking", "2026-03-06", 5000, "amazon refund"),
    ]);
    expect(result.pairs).toHaveLength(0);
    expect(result.transferIds.size).toBe(0);
  });

  it("respects the day window", () => {
    expect(detectTransfers([
      txn("a", "checking", "2026-03-01", -50000, "transfer"),
      txn("b", "savings", "2026-03-20", 50000, "transfer"),
    ]).pairs).toHaveLength(0);
    expect(detectTransfers([
      txn("a", "checking", "2026-03-01", -50000, "transfer"),
      txn("b", "savings", "2026-03-20", 50000, "transfer"),
    ], { windowDays: 30 }).pairs).toHaveLength(1);
  });

  it("consumes each transaction at most once", () => {
    const result = detectTransfers([
      txn("o1", "checking", "2026-03-01", -10000, "transfer"),
      txn("o2", "checking", "2026-03-01", -10000, "transfer"),
      txn("i1", "savings", "2026-03-01", 10000, "transfer"),
    ]);
    expect(result.pairs).toHaveLength(1);
    expect(result.transferIds.size).toBe(2);
  });

  it("picks the nearest date when several legs match", () => {
    const result = detectTransfers([
      txn("out", "checking", "2026-03-05", -30000, "transfer"),
      txn("far", "savings", "2026-03-08", 30000, "transfer"),
      txn("near", "savings", "2026-03-05", 30000, "transfer"),
    ]);
    expect(result.pairs[0].inflowId).toBe("near");
  });

  it("flags one-sided transfer as a hint rather than excluding it", () => {
    const result = detectTransfers([
      txn("x", "checking", "2026-03-04", -75000, "wire transfer outgoing"),
      txn("y", "checking", "2026-03-04", -1200, "blue bottle coffee"),
    ]);
    expect(result.pairs).toHaveLength(0);
    expect(result.transferIds.size).toBe(0);
    expect(result.unmatchedHints.map((hint) => hint.id)).toEqual(["x"]);
  });

  it("is stable on an empty set", () => {
    const result = detectTransfers([]);
    expect(result.pairs).toHaveLength(0);
    expect(result.unmatchedHints).toHaveLength(0);
  });
});
