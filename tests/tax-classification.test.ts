import { describe, expect, it } from "vitest";
import { isLongTerm, normalizeTickerForTax } from "../src/lib/tax/classification";

describe("Tax Wallet pure classification helpers", () => {
  it("normalizes index and futures prefixes", () => {
    expect(normalizeTickerForTax("^SPX")).toBe("SPX");
    expect(normalizeTickerForTax("/ES")).toBe("ES");
  });

  it("requires more than one year for long-term treatment", () => {
    expect(isLongTerm(new Date("2025-03-10"), new Date("2026-03-10"))).toBe(false);
    expect(isLongTerm(new Date("2025-03-10"), new Date("2026-03-11"))).toBe(true);
  });
});
