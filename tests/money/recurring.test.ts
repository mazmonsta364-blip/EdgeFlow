import { describe, expect, it } from "vitest";
import {
  detectLapsedSeries,
  detectOverlappingServices,
  detectRecurring,
  totalMonthlyRecurring,
  type RecurringInput,
} from "../../src/lib/money/recurring";

function charge(
  id: string,
  postedOn: string,
  cents: number,
  normalizedName: string,
  extra: Partial<RecurringInput> = {},
): RecurringInput {
  return {
    id,
    postedOn,
    amountCents: -Math.abs(cents),
    merchantId: null,
    normalizedName,
    displayName: normalizedName,
    categoryId: null,
    categorySlug: null,
    isTransfer: false,
    ...extra,
  };
}

function monthly(name: string, cents: number, categorySlug?: string): RecurringInput[] {
  return ["2026-03-05", "2026-04-05", "2026-05-05"].map((date, index) =>
    charge(`${name}${index}`, date, cents, name, { categorySlug: categorySlug ?? null }),
  );
}

describe("detectRecurring", () => {
  it("identifies a monthly subscription and projects next charge by calendar day", () => {
    const txns = ["2026-01-05", "2026-02-05", "2026-03-05", "2026-04-05", "2026-05-05", "2026-06-05"]
      .map((date, index) => charge(`n${index}`, date, 1549, "netflix com", { categorySlug: "streaming" }));

    const [series] = detectRecurring(txns, "2026-06-20");
    expect(series.cadence).toBe("MONTHLY");
    expect(series.occurrences).toBe(6);
    expect(series.averageAmount).toBe(15.49);
    expect(series.monthlyEquivalent).toBe(15.49);
    expect(series.amountStability).toBe("FIXED");
    expect(series.isActive).toBe(true);
    expect(series.nextExpected).toBe("2026-07-05");
    expect(series.confidence).toBeGreaterThan(0.85);
  });

  it("keeps billing day when the month is shorter", () => {
    const txns = ["2025-12-31", "2026-01-31", "2026-02-28", "2026-03-31"].map((date, index) =>
      charge(`e${index}`, date, 999, "edge case sub"),
    );
    const [series] = detectRecurring(txns, "2026-04-05");
    expect(series.nextExpected).toBe("2026-04-30");
  });

  it("handles weekly and annual cadences", () => {
    const weekly = ["2026-05-01", "2026-05-08", "2026-05-15", "2026-05-22", "2026-05-29"]
      .map((date, index) => charge(`w${index}`, date, 2200, "weekly cleaner"));
    const [w] = detectRecurring(weekly, "2026-06-01");
    expect(w.cadence).toBe("WEEKLY");
    expect(w.monthlyEquivalent).toBeCloseTo(95.33, 1);

    const annual = ["2024-03-01", "2025-03-02", "2026-03-01"].map((date, index) =>
      charge(`a${index}`, date, 9900, "domain registrar"),
    );
    const [a] = detectRecurring(annual, "2026-04-01");
    expect(a.cadence).toBe("ANNUAL");
    expect(a.monthlyEquivalent).toBe(8.25);
  });

  it("does not mistake frequent visits for a subscription", () => {
    const coffee = ["2026-03-02", "2026-03-03", "2026-03-11", "2026-03-28", "2026-04-01", "2026-04-19"]
      .map((date, index) => charge(`c${index}`, date, 645, "blue bottle coffee"));
    expect(detectRecurring(coffee, "2026-04-25")).toHaveLength(0);
  });

  it("requires at least three charges", () => {
    expect(detectRecurring(["2026-04-01", "2026-05-01"].map((date, index) => charge(`x${index}`, date, 1000, "thing")), "2026-05-15")).toHaveLength(0);
  });

  it("catches recurring bills whose amount varies", () => {
    const utility = [
      ["2026-01-10", 8400],
      ["2026-02-10", 11200],
      ["2026-03-10", 9100],
      ["2026-04-10", 7600],
    ].map(([date, cents], index) => charge(`u${index}`, date as string, cents as number, "socalgas"));
    const [series] = detectRecurring(utility, "2026-04-20");
    expect(series.cadence).toBe("MONTHLY");
    expect(series.amountStability).toBe("VARIABLE");
  });

  it("flags a price increase against prior baseline", () => {
    const txns = [
      ["2026-01-05", 1549],
      ["2026-02-05", 1549],
      ["2026-03-05", 1549],
      ["2026-04-05", 1799],
    ].map(([date, cents], index) => charge(`p${index}`, date as string, cents as number, "netflix com"));
    const [series] = detectRecurring(txns, "2026-04-20");
    expect(series.priceChange).not.toBeNull();
    expect(series.priceChange!.to).toBe(17.99);
    expect(series.priceChange!.percent).toBeGreaterThan(0.1);
  });

  it("marks a stopped series inactive and stops projecting it", () => {
    const txns = ["2025-09-01", "2025-10-01", "2025-11-01"].map((date, index) => charge(`l${index}`, date, 999, "old gym"));
    const [series] = detectRecurring(txns, "2026-06-01");
    expect(series.isActive).toBe(false);
    expect(series.nextExpected).toBeNull();
    expect(detectLapsedSeries([series])).toHaveLength(1);
  });

  it("treats two charges on one day as a single billing event", () => {
    const txns = [
      charge("d1", "2026-01-05", 1000, "thing"),
      charge("d2", "2026-01-05", 500, "thing"),
      charge("d3", "2026-02-05", 1500, "thing"),
      charge("d4", "2026-03-05", 1500, "thing"),
    ];
    const [series] = detectRecurring(txns, "2026-03-20");
    expect(series.occurrences).toBe(3);
    expect(series.cadence).toBe("MONTHLY");
    expect(series.averageAmount).toBe(15);
    expect(series.transactionIds).toHaveLength(4);
  });

  it("ignores inflows and transfers", () => {
    const txns: RecurringInput[] = [
      ...["2026-01-01", "2026-02-01", "2026-03-01"].map((date, index) => ({
        ...charge(`i${index}`, date, 320000, "payroll"),
        amountCents: 320000,
      })),
      ...["2026-01-02", "2026-02-02", "2026-03-02"].map((date, index) =>
        charge(`x${index}`, date, 50000, "transfer to savings", { isTransfer: true }),
      ),
    ];
    expect(detectRecurring(txns, "2026-03-15")).toHaveLength(0);
  });

  it("sorts by monthly cost, descending", () => {
    const series = detectRecurring([...monthly("cheap", 500), ...monthly("pricey", 9900)], "2026-05-20");
    expect(series[0].displayName).toBe("pricey");
  });
});

describe("rollups", () => {
  const series = detectRecurring(
    [
      ...monthly("netflix com", 1549, "streaming"),
      ...monthly("hulu", 1799, "streaming"),
      ...monthly("disney plus", 999, "streaming"),
      ...monthly("socalgas", 8000, "electric"),
    ],
    "2026-05-20",
  );

  it("totals only active series", () => {
    expect(totalMonthlyRecurring(series)).toBe(123.47);
  });

  it("groups overlapping services in watched category", () => {
    const overlaps = detectOverlappingServices(series);
    expect(overlaps).toHaveLength(1);
    expect(overlaps[0].categorySlug).toBe("streaming");
    expect(overlaps[0].services).toHaveLength(3);
    expect(overlaps[0].combinedMonthly).toBe(43.47);
    expect(overlaps[0].services[0].displayName).toBe("hulu");
  });

  it("does not flag single service as overlap", () => {
    const solo = detectRecurring(monthly("netflix com", 1549, "streaming"), "2026-05-20");
    expect(detectOverlappingServices(solo)).toHaveLength(0);
  });
});
