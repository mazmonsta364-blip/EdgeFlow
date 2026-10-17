import { describe, expect, it } from "vitest";
import { personKey, sectorActivity } from "../../src/lib/market-movers/disclosure-summary";

describe("disclosure identity and activity", () => {
  it("matches reversed filing names without matching another officer", () => {
    expect(personKey("MUSK, ELON")).toBe(personKey("Elon Musk"));
    expect(personKey("Elon Reeve Musk")).not.toBe(personKey("Elon Musk"));
    expect(personKey("Robyn Denholm")).not.toBe(personKey("Elon Musk"));
  });
  it("uses transaction counts and preserves unknown sectors", () => {
    const result = sectorActivity(["NVDA", "AMD", "JPM", "UNKNOWN"]);
    expect(result.find((entry) => entry.sector === "Technology")?.percent).toBe(50);
    expect(result.find((entry) => entry.sector === "Other / unclassified")?.percent).toBe(25);
    expect(result.reduce((total, entry) => total + entry.percent, 0)).toBe(100);
    expect(sectorActivity([])).toEqual([]);
  });
});
