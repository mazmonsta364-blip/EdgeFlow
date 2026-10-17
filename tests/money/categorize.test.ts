import { describe, expect, it } from "vitest";
import { createMerchantClassifier, parseClassifierResponse } from "../../src/lib/money/ai-categorize";
import { categorizeTransactions, type CategorizationDeps } from "../../src/lib/money/categorize";
import { normalizeMerchant } from "../../src/lib/money/normalize";
import { knownSlugs, matchMcc, matchMerchantRule } from "../../src/lib/money/rules";

const SLUGS = [
  "transfer", "coffee", "gas", "streaming", "subscriptions", "groceries",
  "shopping", "restaurants", "fast-food", "rideshare", "fitness",
  "tax-reserve", "paycheck", "delivery", "healthcare", "electronics",
  "rent", "credit-card-payment", "debt-payment", "cash-withdrawal",
];

const categoryIdBySlug = new Map(SLUGS.map((slug) => [slug, `cat_${slug}`]));

function deps(overrides: Partial<CategorizationDeps> = {}): CategorizationDeps {
  return { categoryIdBySlug, userOverrides: new Map(), merchants: new Map(), ...overrides };
}

describe("rules", () => {
  it("maps MCC codes and curated merchant patterns", () => {
    expect(matchMcc("5814")?.slug).toBe("fast-food");
    expect(matchMcc("9999")).toBeNull();
    expect(matchMcc(null)).toBeNull();
    expect(matchMerchantRule("blue bottle coffee")?.slug).toBe("coffee");
    expect(matchMerchantRule("shell oil")?.slug).toBe("gas");
    expect(matchMerchantRule("netflix com")?.slug).toBe("streaming");
    expect(matchMerchantRule("electronic withdrawal to rancho san joaqu")?.slug).toBe("rent");
    expect(matchMerchantRule("electronic withdrawal to capital one")?.slug).toBe("credit-card-payment");
    expect(matchMerchantRule("electronic withdrawal to affirm com payme")?.slug).toBe("debt-payment");
    expect(matchMerchantRule("atm withdrawal bank westpark")?.slug).toBe("cash-withdrawal");
    expect(matchMerchantRule("some unknown deli")).toBeNull();
    expect(knownSlugs().has("coffee")).toBe(true);
  });

  it("flags multi-category merchants instead of guessing confidently", () => {
    const amazon = matchMerchantRule("amazon");
    expect(amazon?.slug).toBe("shopping");
    expect(amazon?.needsReview).toBe(true);
    expect(amazon!.confidence).toBeLessThan(0.5);
  });

  it("gives payment rails no default category", () => {
    expect(matchMerchantRule("venmo")).toBeNull();
    expect(matchMerchantRule("zelle")).toBeNull();
  });
});

describe("categorization cascade", () => {
  it("never re-categorizes a transfer as spending", async () => {
    const result = await categorizeTransactions([{ id: "a", normalizedName: "blue bottle coffee", isTransfer: true }], deps(), { disableAi: true });
    expect(result.transactions[0].categoryId).toBe("cat_transfer");
  });

  it("puts user override above every other layer", async () => {
    const result = await categorizeTransactions(
      [{ id: "a", normalizedName: "blue bottle coffee", mcc: "5814" }],
      deps({
        userOverrides: new Map([["blue bottle coffee", "cat_groceries"]]),
        merchants: new Map([["blue bottle coffee", { id: "m1", normalizedName: "blue bottle coffee", defaultCategoryId: "cat_shopping", isVerified: true }]]),
      }),
      { disableAi: true },
    );
    expect(result.transactions[0].categoryId).toBe("cat_groceries");
    expect(result.transactions[0].categorySource).toBe("USER_OVERRIDE");
    expect(result.transactions[0].confidence).toBe(1);
  });

  it("prefers MCC over curated rule", async () => {
    const result = await categorizeTransactions([{ id: "a", normalizedName: "blue bottle coffee", mcc: "5814" }], deps(), { disableAi: true });
    expect(result.transactions[0].categoryId).toBe("cat_fast-food");
  });

  it("lets verified merchant profile beat a rule, but not unverified one", async () => {
    const verified = await categorizeTransactions(
      [{ id: "a", normalizedName: "blue bottle coffee" }],
      deps({ merchants: new Map([["blue bottle coffee", { id: "m1", normalizedName: "blue bottle coffee", defaultCategoryId: "cat_restaurants", isVerified: true }]]) }),
      { disableAi: true },
    );
    expect(verified.transactions[0].categorySource).toBe("MERCHANT_MAP");
    expect(verified.transactions[0].categoryId).toBe("cat_restaurants");

    const unverified = await categorizeTransactions(
      [{ id: "a", normalizedName: "blue bottle coffee" }],
      deps({ merchants: new Map([["blue bottle coffee", { id: "m1", normalizedName: "blue bottle coffee", defaultCategoryId: "cat_restaurants", isVerified: false }]]) }),
      { disableAi: true },
    );
    expect(unverified.transactions[0].categorySource).toBe("RULE");
    expect(unverified.transactions[0].categoryId).toBe("cat_coffee");
  });

  it("falls back to unverified profile when no rule matches", async () => {
    const result = await categorizeTransactions(
      [{ id: "a", normalizedName: "joes corner deli" }],
      deps({ merchants: new Map([["joes corner deli", { id: "m9", normalizedName: "joes corner deli", defaultCategoryId: "cat_restaurants", isVerified: false }]]) }),
      { disableAi: true },
    );
    expect(result.transactions[0].categoryId).toBe("cat_restaurants");
    expect(result.transactions[0].confidence).toBe(0.7);
  });

  it("sends each unknown merchant to the model once", async () => {
    const calls: string[][] = [];
    const result = await categorizeTransactions(
      [...Array.from({ length: 40 }, (_, i) => ({ id: `t${i}`, normalizedName: "joes corner deli" })), { id: "x", normalizedName: "another unknown spot" }],
      deps({ classifyUnknown: async (names) => { calls.push(names); return new Map(names.map((name) => [name, "restaurants"])); } }),
    );
    expect(calls).toHaveLength(1);
    expect(calls[0]).toHaveLength(2);
    expect(result.stats.AI).toBe(41);
    expect(result.learnedMerchants).toHaveLength(2);
    expect(result.transactions[0].needsReview).toBe(true);
  });

  it("degrades to uncategorized when model fails", async () => {
    const result = await categorizeTransactions(
      [{ id: "a", normalizedName: "joes corner deli" }],
      deps({ classifyUnknown: async () => { throw new Error("model down"); } }),
    );
    expect(result.transactions[0].categoryId).toBeNull();
    expect(result.transactions[0].categorySource).toBe("UNCATEGORIZED");
  });

  it("ignores invented slugs and does not send ambiguous merchants", async () => {
    const invented = await categorizeTransactions(
      [{ id: "a", normalizedName: "joes corner deli" }],
      deps({ classifyUnknown: async (names) => new Map(names.map((name) => [name, "not-a-real-slug"])) }),
    );
    expect(invented.transactions[0].categoryId).toBeNull();

    let sent: string[] = [];
    await categorizeTransactions([{ id: "a", normalizedName: "venmo" }], deps({ classifyUnknown: async (names) => { sent = names; return new Map(); } }));
    expect(sent).toEqual([]);
  });
});

describe("classifier output validation", () => {
  it("parses through markdown fences and surrounding prose", () => {
    expect(parseClassifierResponse('```json\n{"a":"coffee"}\n```')).toEqual({ a: "coffee" });
    expect(parseClassifierResponse('Sure: {"a":"coffee"} hope that helps')).toEqual({ a: "coffee" });
    expect(parseClassifierResponse("not json")).toBeNull();
    expect(parseClassifierResponse("[1,2,3]")).toBeNull();
    expect(parseClassifierResponse("")).toBeNull();
  });

  it("drops invented slugs and merchants never sent", async () => {
    const classify = createMerchantClassifier(
      async () => JSON.stringify({ "joes deli": "restaurants", "evil corp": "coffee", "other deli": "made-up-slug" }),
      { allowedSlugs: ["restaurants", "coffee"] },
    );
    const out = await classify(["joes deli"]);
    expect(out.get("joes deli")).toBe("restaurants");
    expect(out.has("evil corp")).toBe(false);
    expect(out.size).toBe(1);
  });
});

describe("normalize to categorize end to end", () => {
  it("resolves real bank descriptions through deterministic layers", async () => {
    const names = [
      "RECURRING PAYMENT NETFLIX.COM",
      "SQ *BLUE BOTTLE COFFEE LOS ANGELES CA",
      "SHELL OIL 5744 CA",
      "AMAZON MKTP US*2X4B1",
    ].map(normalizeMerchant);
    const result = await categorizeTransactions(names.map((name, i) => ({ id: `e${i}`, normalizedName: name })), deps(), { disableAi: true });
    expect(result.transactions[0].categoryId).toBe("cat_streaming");
    expect(result.transactions[1].categoryId).toBe("cat_coffee");
    expect(result.transactions[2].categoryId).toBe("cat_gas");
    expect(result.transactions[3].needsReview).toBe(true);
    expect(result.stats.aiCalls).toBe(0);
  });
});
