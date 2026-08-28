import { describe, expect, it } from "vitest";
import {
  centsToDecimalString,
  centsToNumber,
  decimalToCents,
  parseMoneyToCents,
  safeShare,
} from "../../src/lib/money/money";
import { dedupeHash, identityKey, normalizeMerchant, toDisplayName } from "../../src/lib/money/normalize";

describe("parseMoneyToCents", () => {
  it("parses plain and formatted amounts", () => {
    expect(parseMoneyToCents("12.34")).toBe(1234);
    expect(parseMoneyToCents("$1,234.56")).toBe(123456);
    expect(parseMoneyToCents("  8.45  ")).toBe(845);
    expect(parseMoneyToCents("100")).toBe(10000);
    expect(parseMoneyToCents("0.09")).toBe(9);
    expect(parseMoneyToCents(".5")).toBe(50);
  });

  it("handles negatives in common bank notations", () => {
    expect(parseMoneyToCents("-12.34")).toBe(-1234);
    expect(parseMoneyToCents("(12.34)")).toBe(-1234);
    expect(parseMoneyToCents("($1,234.56)")).toBe(-123456);
    expect(parseMoneyToCents("12.34 CR")).toBe(-1234);
  });

  it("rounds a third decimal", () => {
    expect(parseMoneyToCents("12.345")).toBe(1235);
    expect(parseMoneyToCents("12.344")).toBe(1234);
  });

  it("parses European decimal notation", () => {
    expect(parseMoneyToCents("1.234,56")).toBe(123456);
  });

  it("returns null on garbage instead of importing zero", () => {
    expect(parseMoneyToCents("")).toBeNull();
    expect(parseMoneyToCents("   ")).toBeNull();
    expect(parseMoneyToCents("n/a")).toBeNull();
    expect(parseMoneyToCents("--12")).toBeNull();
    expect(parseMoneyToCents(null)).toBeNull();
  });

  it("survives a large ledger without float drift", () => {
    let total = 0;
    for (let i = 0; i < 10_000; i++) total += parseMoneyToCents("0.10")!;
    expect(total).toBe(100_000);
    expect(centsToNumber(total)).toBe(1000);
  });
});

describe("cents conversion", () => {
  it("round-trips through Decimal string form", () => {
    expect(centsToDecimalString(123456)).toBe("1234.56");
    expect(centsToDecimalString(-5)).toBe("-0.05");
    expect(centsToDecimalString(0)).toBe("0.00");
    expect(decimalToCents({ toString: () => "1234.56" })).toBe(123456);
    expect(decimalToCents({ toString: () => "-0.05" })).toBe(-5);
    expect(decimalToCents(null)).toBe(0);
  });

  it("never returns Infinity or NaN from zero denominator", () => {
    expect(safeShare(500, 0)).toBe(0);
    expect(safeShare(250, 1000)).toBe(0.25);
  });
});

describe("normalizeMerchant", () => {
  it("strips processor prefixes, store numbers, city and state", () => {
    expect(normalizeMerchant("SQ *BLUE BOTTLE COFFEE 0123 LOS ANGELES CA 90012")).toBe("blue bottle coffee");
    expect(normalizeMerchant("TST* PIZZERIA MOZZA  LOS ANGELES CA")).toBe("pizzeria mozza");
  });

  it("strips bank transaction-type prefixes", () => {
    expect(normalizeMerchant("POS DEBIT WHOLE FOODS MKT 10234")).toBe("whole foods mkt");
    expect(normalizeMerchant("CHECKCARD 0412 SHELL OIL 5744 CA")).toBe("shell oil");
    expect(normalizeMerchant("RECURRING PAYMENT NETFLIX.COM")).toBe("netflix com");
  });

  it("collapses variants of the same merchant to one key", () => {
    const variants = [
      "STARBUCKS STORE 08812 LOS ANGELES CA",
      "SQ *STARBUCKS 12/04",
      "POS DEBIT STARBUCKS #08812",
      "STARBUCKS   90210",
    ];
    const keys = new Set(variants.map(normalizeMerchant));
    expect(keys.size).toBe(1);
    expect([...keys][0]).toBe("starbucks");
  });

  it("is stable on empty or odd input", () => {
    expect(normalizeMerchant("")).toBe("");
    expect(normalizeMerchant(null)).toBe("");
    expect(normalizeMerchant("   ---   ")).toBe("");
  });

  it("produces readable display names", () => {
    expect(toDisplayName("blue bottle coffee")).toBe("Blue Bottle Coffee");
    expect(toDisplayName("")).toBe("Unknown");
  });
});

describe("dedupe hashing", () => {
  const base = {
    accountId: "acct_1",
    postedOn: "2026-03-04",
    amountCents: -645,
    normalizedName: "starbucks",
  };

  it("is deterministic and preserves repeats", () => {
    expect(dedupeHash({ ...base, ordinal: 0 })).toBe(dedupeHash({ ...base, ordinal: 0 }));
    expect(dedupeHash({ ...base, ordinal: 0 })).not.toBe(dedupeHash({ ...base, ordinal: 1 }));
  });

  it("separates accounts, dates and amounts", () => {
    const a = dedupeHash({ ...base, ordinal: 0 });
    expect(dedupeHash({ ...base, accountId: "acct_2", ordinal: 0 })).not.toBe(a);
    expect(dedupeHash({ ...base, postedOn: "2026-03-05", ordinal: 0 })).not.toBe(a);
    expect(dedupeHash({ ...base, amountCents: -646, ordinal: 0 })).not.toBe(a);
  });

  it("identityKey ignores ordinal", () => {
    expect(identityKey(base)).toBe(identityKey({ ...base }));
  });
});
