import { describe, expect, it } from "vitest";
import {
  DEFAULT_ASSUMPTIONS,
  computeOpportunity,
  futureValueLumpSum,
  futureValueMonthlySeries,
  headlineScenario,
  monthlyRate,
  redirectRecurring,
  toRealValue,
  validateAssumptions,
} from "../../src/lib/money/opportunity";

describe("rate conversion", () => {
  it("converts an effective annual rate, not a nominal one", () => {
    const rate = monthlyRate(0.07);
    expect(Math.pow(1 + rate, 12)).toBeCloseTo(1.07, 12);
    expect(rate).toBeLessThan(0.07 / 12);
  });
});

describe("compounding", () => {
  it("grows a lump sum", () => {
    expect(futureValueLumpSum(100_000, 0.07, 0)).toBe(100_000);
    expect(futureValueLumpSum(100_000, 0.07, 1)).toBe(107_000);
    expect(futureValueLumpSum(100_000, 0, 10)).toBe(100_000);
  });

  it("grows a monthly series", () => {
    const futureValue = futureValueMonthlySeries(1549, 0.07, 20) / 100;
    expect(futureValue).toBeGreaterThan(7000);
    expect(futureValue).toBeLessThan(8500);
  });

  it("handles the zero-rate and zero-horizon edges without dividing by zero", () => {
    expect(futureValueMonthlySeries(1000, 0, 10)).toBe(120_000);
    expect(futureValueMonthlySeries(1000, 0.07, 0)).toBe(0);
  });

  it("discounts a future amount to today's purchasing power", () => {
    const real = toRealValue(100_000, 0.03, 20);
    expect(real).toBeLessThan(100_000);
    expect(real / 100_000).toBeCloseTo(1 / Math.pow(1.03, 20), 3);
  });
});

describe("computeOpportunity", () => {
  it("stays honest about how small a single purchase is", () => {
    const result = computeOpportunity({ amountCents: 845, mode: "ONE_TIME" });
    const twenty = result.scenarios.find((scenario) => scenario.kind === "ETF" && scenario.horizonYears === 20)!;

    expect(twenty.contributed).toBe(8.45);
    expect(twenty.nominalValue).toBeGreaterThan(8.45);
    expect(twenty.realValue).toBeLessThan(twenty.nominalValue);
  });

  it("normalizes a negative amount", () => {
    expect(computeOpportunity({ amountCents: -845, mode: "ONE_TIME" }).input.amount).toBe(8.45);
  });

  it("stamps the assumption set onto the result", () => {
    const custom = { ...DEFAULT_ASSUMPTIONS, etfAnnualReturn: 0.05, horizonsYears: [10] };
    const result = computeOpportunity({ amountCents: 10_000, mode: "MONTHLY" }, custom);

    expect(result.assumptions.etfAnnualReturn).toBe(0.05);
    expect(result.assumptions.horizonsYears).toEqual([10]);
    expect(result.scenarios.find((scenario) => scenario.kind === "ETF")!.rate).toBe(0.05);
    expect(result.disclaimer).toBeTruthy();
  });

  it("reports emergency fund runway only when essentials are supplied", () => {
    const withEssentials = computeOpportunity({
      amountCents: 20_000,
      mode: "MONTHLY",
      monthlyEssentialCents: 400_000,
    });
    expect(withEssentials.emergencyFundMonths).toBe(0.6);

    const withoutEssentials = computeOpportunity({ amountCents: 20_000, mode: "MONTHLY" });
    expect(withoutEssentials.emergencyFundMonths).toBeNull();
  });

  it("keeps growth consistent with nominal minus contributed", () => {
    const result = computeOpportunity({ amountCents: 1549, mode: "MONTHLY" });
    for (const scenario of result.scenarios) {
      expect(scenario.growth).toBeCloseTo(scenario.nominalValue - scenario.contributed, 1);
    }
  });
});

describe("MI-4 composition", () => {
  it("projects an active subscription redirect", () => {
    const result = redirectRecurring({
      displayName: "Netflix",
      monthlyEquivalent: 15.49,
      isActive: true,
    })!;

    const twenty = result.scenarios.find((scenario) => scenario.kind === "ETF" && scenario.horizonYears === 20)!;
    expect(twenty.contributed).toBe(15.49 * 240);
    expect(twenty.nominalValue).toBeGreaterThan(twenty.contributed);
    expect(result.input.sourceLabel).toBe("Netflix");
    expect(result.input.mode).toBe("MONTHLY");
  });

  it("refuses to project a cancelled or zero-value series", () => {
    expect(redirectRecurring({ displayName: "Old gym", monthlyEquivalent: 9.99, isActive: false })).toBeNull();
    expect(redirectRecurring({ displayName: "Zero", monthlyEquivalent: 0, isActive: true })).toBeNull();
  });
});

describe("headlineScenario", () => {
  it("picks the longest horizon and the highest value within it", () => {
    const headline = headlineScenario(computeOpportunity({ amountCents: 1549, mode: "MONTHLY" }))!;
    expect(headline.horizonYears).toBe(20);
    expect(headline.kind).toBe("DEBT_PAYDOWN");
  });

  it("returns null when there are no scenarios", () => {
    const empty = computeOpportunity(
      { amountCents: 1000, mode: "ONE_TIME" },
      { ...DEFAULT_ASSUMPTIONS, horizonsYears: [] },
    );
    expect(headlineScenario(empty)).toBeNull();
  });
});

describe("validateAssumptions", () => {
  it("catches the 7-versus-0.07 mistake", () => {
    expect(validateAssumptions({ etfAnnualReturn: 0.07 })).toEqual([]);
    expect(validateAssumptions({ etfAnnualReturn: 7 })).toHaveLength(1);
  });

  it("rejects non-finite rates and bad horizons", () => {
    expect(validateAssumptions({ inflationRate: NaN })).toHaveLength(1);
    expect(validateAssumptions({ horizonsYears: [] })).toHaveLength(1);
    expect(validateAssumptions({ horizonsYears: [99] })).toHaveLength(1);
  });

  it("accepts an empty patch", () => {
    expect(validateAssumptions({})).toEqual([]);
  });
});
