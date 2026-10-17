require("dotenv/config");

const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");
const { setDefaultResultOrder } = require("node:dns");

setDefaultResultOrder("ipv4first");

function normalizeDatabaseUrl(rawUrl) {
  if (!rawUrl) throw new Error("DATABASE_URL is required.");
  const url = new URL(rawUrl);
  const sslMode = url.searchParams.get("sslmode");
  if (sslMode && ["prefer", "require", "verify-ca"].includes(sslMode) && !url.searchParams.has("uselibpqcompat")) {
    url.searchParams.set("uselibpqcompat", "true");
  }
  return url.toString();
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: normalizeDatabaseUrl(process.env.DATABASE_URL) }),
});

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S2M8 === "true";
const SCHOOL_SLUG = "OPTIONS_TRADING";
const MODULE_TITLE = "Butterflies";

const LESSONS = [
  {
    slug: "iron-butterfly-construction-and-mechanics",
    title: "Iron Butterfly Construction and Mechanics",
    sortOrder: 1,
    description: "How iron butterflies sell maximum ATM extrinsic value, collect dense premium, and create a narrow range around the center strike.",
    estimatedMinutes: 34,
    difficultyLevel: 4,
    conceptTags: ["iron-butterfly", "butterfly", "atm-options", "premium-density", "gamma-risk"],
    readingContent: `An iron butterfly is a four-leg options position where both the short put and short call are at the same strike — typically at-the-money. The result is a position that collects significantly more premium than an iron condor but has a much narrower profit zone centered exactly at the short strike.

The iron butterfly is the iron condor taken to its logical extreme: sell maximum premium, accept maximum gamma risk, profit only if the underlying pins at your strike at expiration.

---

### The Construction

Using SPY at $550, 21 DTE:

**Put side:**

- Sell the $550 put (ATM) for $5.20
- Buy the $535 put for $1.80

**Call side:**

- Sell the $550 call (ATM) for $5.00
- Buy the $565 call for $1.50

**Total premium collected:**

- Short put: $5.20
- Short call: $5.00
- Long put cost: $1.80
- Long call cost: $1.50
- Net credit: $6.90 ($690 per butterfly)

Maximum loss: wing width ($15) - net credit ($6.90) = $8.10 per butterfly ($810).

Maximum profit: $6.90 ($690), achieved only if SPY closes exactly at $550 at expiration.

Breakevens: $550 - $6.90 = $543.10 and $550 + $6.90 = $556.90.

The profit zone is only $13.80 wide, from $543.10 to $556.90, approximately +/-2.5% from current price. Compare that with the iron condor from Module 7 with a roughly $40 wide profit zone. The butterfly trades a dramatically narrower profit range for dramatically higher premium.

---

### Why the Credit Is So Much Higher

The iron condor's two short strikes are OTM. They have only extrinsic value, no intrinsic value. The premium is moderate because the strikes are away from the money.

The iron butterfly's two short strikes are ATM. These are the options with the highest extrinsic value on the entire chain. Selling both the ATM put and ATM call simultaneously collects the maximum available extrinsic value on both sides.

This is the defining mathematical property of the butterfly:

**ATM options have maximum extrinsic value, so selling both ATM options produces maximum premium collection per dollar of wing width.**

The credit-to-width ratio for an iron butterfly is typically 45-55%, far higher than the 25-35% range for an iron condor. A 15-point butterfly collecting $6.90 has a 46% credit-to-width ratio. An equivalent 15-point condor might collect $2.50, or 17%.

That higher ratio means the breakeven range, while narrow in absolute terms, is relatively favorable given the premium collected. You collect enough premium that the breakevens extend +/-$6.90 from the center, capturing the most likely landing zone if the underlying stays approximately flat.

---

### P&L Zones at Expiration

**Zone 1 — Maximum profit:** underlying closes exactly at the short strike. Maximum credit is kept.

**Zone 2 — Partial profit:** underlying closes between the short strike and either breakeven. The trade is profitable, but less than full credit.

**Zone 3 — Breakeven to wing:** underlying closes between a breakeven and the long option strike. The position is losing, but has not reached maximum loss.

**Zone 4 — Maximum loss:** underlying closes beyond either long option strike. Maximum loss is reached.

Most explanations skip the partial-loss zone between breakeven and the wings. That omission creates confusion because most real positions spend time there before expiration. This zone is where management decisions happen.

---

### The Greek Profile

**Delta:** near zero at entry. The ATM short put and short call approximately offset. Delta shifts rapidly as the underlying moves because gamma is high.

**Theta:** strongly positive. ATM options decay fastest, and you are short both ATM options simultaneously.

**Gamma:** strongly negative. ATM options have maximum gamma. A 1% move can significantly change position value.

**Vega:** strongly negative. ATM options have maximum vega. A spike in IV after entry is more damaging to an iron butterfly than to a comparably sized iron condor.

The butterfly is the most aggressive expression of the short theta / short gamma / short vega profile. It earns the most from time passing and IV compression. It suffers the most from large moves and IV spikes.

---

### When the Butterfly Is Worth Considering

The iron butterfly suits specific conditions:

**Genuinely flat markets.** Not just "rangebound," but specific evidence that the underlying has been oscillating tightly and the catalyst calendar is clear.

**Very high IVR.** When IVR is above 70%, the ATM premium may compensate for the gamma risk, and IV mean reversion provides a tailwind.

**Shorter DTE than condors.** Iron butterflies are often used at 14-21 DTE rather than 30-45 DTE. The higher theta decay rate in the final weeks makes the ATM premium decay quickly when price stays flat.

**Pin plays around key levels.** When strong technical or positioning evidence suggests the underlying will pin near a specific strike, the butterfly directly monetizes that thesis.`,
  },
  {
    slug: "iron-butterfly-vs-iron-condor-when-each-wins",
    title: "Iron Butterfly vs. Iron Condor: When Each Wins",
    sortOrder: 2,
    description: "A decision framework for choosing iron butterflies, iron condors, or wide butterflies based on premium, range width, IV, and market behavior.",
    estimatedMinutes: 34,
    difficultyLevel: 4,
    conceptTags: ["iron-butterfly", "iron-condor", "wide-butterfly", "strategy-selection", "probability"],
    readingContent: `The iron butterfly and iron condor serve the same general thesis — the underlying will not move dramatically — but they express it differently. Understanding which structure is superior in which environment is what makes a systematic premium seller adaptable rather than mechanical.

---

### The Core Difference

**Iron condor:** wide profit zone, lower premium, lower gamma risk. Profits when the underlying stays within a broad range. More forgiving of moderate moves.

**Iron butterfly:** narrow profit zone, higher premium, higher gamma risk. Profits most when the underlying stays approximately flat near the center strike. Less forgiving of any meaningful move.

The choice between them is a question of how much you believe in the range versus how much premium you want to collect per unit of gamma risk accepted.

---

### Comparing by Credit-to-Width Ratio

The most useful comparison metric is credit-to-width ratio: how much of the potential maximum loss you collect in premium.

Example: SPY at $550, 21 DTE.

**Iron condor:**

- Short $530 put and $570 call
- Long $520 put and $580 call
- Total credit: $1.80
- Maximum loss: $10 - $1.80 = $8.20
- Credit-to-width ratio: 18%
- Profit zone width: $40, from $530 to $570

**Iron butterfly:**

- Short $550 put and $550 call
- Long $535 put and $565 call
- Total credit: $6.90
- Maximum loss: $15 - $6.90 = $8.10
- Credit-to-width ratio: 46%
- Profit zone width: $13.80, from $543.10 to $556.90

Both structures have approximately the same maximum loss. But the butterfly collects $5.10 more premium, a 283% higher credit, in exchange for a profit zone that is much narrower.

The butterfly wins if the underlying stays close to current price. The condor wins if the underlying moves moderately but remains inside a wider range.

---

### Decision Framework

Use the iron condor when:

1. IV is moderate, with IVR around 30-60%.
2. You are targeting 30-45 DTE.
3. You have uncertainty about near-term direction.
4. You want the most systematic, manageable structure for monthly income.
5. The underlying has been volatile within a broad range.

Use the iron butterfly when:

1. IV is very high, with IVR above 70%.
2. You are targeting 14-21 DTE.
3. The underlying has been genuinely flat.
4. Large open interest or positioning creates a plausible pin.
5. You want maximum theta income per dollar of capital at risk.

Market regime alignment:

- RANGING regime + high IV: butterfly can be considered.
- RANGING regime + moderate IV: condor is standard.
- Any trending regime: neither structure.

---

### The Hybrid: Wide Butterfly

A wide butterfly splits the difference.

Example:

- Short $545 put and $555 call
- Long $535 put and $565 call

This produces:

- More credit than a standard condor
- Less credit than a pure butterfly
- Wider profit zone than the pure butterfly
- Less gamma risk than the pure butterfly

The wide butterfly is useful when you want the butterfly's higher premium but the condor's more forgiving range. In high-IV environments at 21-25 DTE, this structure can provide the best risk-adjusted income.

---

### Combining Both in a Portfolio

Some systematic traders run both structures on the same underlying with different expirations: a 30-DTE condor for range income and a 14-DTE butterfly for immediate theta collection.

This layering creates a complex position with multiple expiration dates and Greek profiles. It is appropriate only after mastering each structure separately.

The sequencing in this academy reflects that discipline: condors before butterflies, butterflies before combinations. Master them in order.`,
  },
  {
    slug: "managing-iron-butterflies-the-high-premium-trade-off",
    title: "Managing Iron Butterflies: The High-Premium Trade-Off",
    sortOrder: 3,
    description: "How to manage iron butterflies with lower profit targets, shorter time stops, tighter monitoring, and realistic expectancy.",
    estimatedMinutes: 36,
    difficultyLevel: 4,
    conceptTags: ["iron-butterfly", "management", "gamma-risk", "expectancy", "profit-target"],
    readingContent: `The iron butterfly's management challenge is the direct consequence of its premium advantage: the same ATM position that collects maximum premium also has maximum gamma, maximum theta sensitivity, and the narrowest profit zone.

A position that earns $690 if the underlying stays flat can lose hundreds in a single afternoon if the underlying moves against you.

Managing an iron butterfly is managing extreme gamma risk in exchange for extreme theta income. The discipline required is higher than for iron condors.

---

### Adjusted Exit Rules

The standard credit spread exit rules apply with modifications.

**Profit target: 25-40% of maximum credit, not 50%.**

The iron condor's 50% profit target is appropriate because gamma risk is manageable enough to hold for more decay. The butterfly's extreme gamma means that holding past 25-35% of maximum credit can enter a zone where one adverse session gives back the gains.

For a butterfly that collected $6.90:

- Close at 25% profit: buy back around $5.18
- Close at 35% profit: buy back around $4.49

This can feel anticlimactic. You collected $690 and may close for $172-$241 of profit. But the risk/reward of holding past this point is often unfavorable.

**Stop loss: 50% of maximum credit lost or a structural break.**

If the butterfly collected $6.90 and the position is now worth $10.00, the net loss is $3.10. That is a serious warning.

At this point, the underlying has likely moved meaningfully toward one wing. The gamma risk of holding is extreme. Take the loss.

**Time stop: close at 10 DTE.**

The butterfly's near-expiration gamma makes the standard 21 DTE stop too early in some cases but too passive if ignored. A practical rule is to close any remaining butterfly at 10 DTE unless it is working strongly and being actively monitored.

---

### Monitoring Intensity

Iron condors can often be checked once daily in normal conditions.

Iron butterflies should be checked at least twice daily:

- Morning: confirm price remains near center and IV is behaving.
- Mid-session or afternoon: check whether intraday movement has shifted risk.

The short strike is always near current price by design. There is no comfortable distance from the short strike. The strategy is inherently reactive.

Set price alerts around +/-1.5% from entry. When an alert fires, reassess P&L, IV, and whether the pin thesis remains intact.

---

### Vega Risk in High-IV Environments

The butterfly is attractive in high IV because the ATM premium is rich. But the vega risk is also large.

If IVR is above 80%, the trade may have strong premium, but another volatility spike can hurt fast.

Practical adjustment: in extremely high-IV environments, consider a wide butterfly instead of a pure ATM butterfly. The slightly lower credit may be worth the reduced ATM vega exposure and wider range.

---

### P&L Reality

Iron butterflies produce high income when they work. They produce medium-sized, abrupt losses when they do not.

Example over 10 butterflies in appropriate conditions:

- 6 winners at $200 average profit = $1,200
- 2 stop-loss closes at $345 average loss = -$690
- 2 time-stop closes at $50 average gain = $100

Net expected income: $610 over 10 butterflies.

This distribution compares favorably to condors only if entry selection is strong and losses are controlled.

High credit does not replace edge. High premium without discipline is just a larger number to give back.

---

### Butterflies in a Systematic Book

The iron butterfly works best as a complement to iron condors rather than a replacement.

Combined approach:

- Iron condors as the primary income strategy at 30-45 DTE.
- Iron butterflies selectively when IV is high and the underlying is genuinely flat at 14-21 DTE.

This combination captures theta income across more market conditions while reserving the high-premium butterfly for its specific edge window.

Module 9 — Calendar and Diagonal Spreads — moves to a fundamentally different structure: buying theta on the longer leg and selling it on the shorter leg, profiting from term structure rather than horizontal range.`,
  },
];

async function getModule() {
  const school = await prisma.academySchool.findUnique({ where: { slug: SCHOOL_SLUG } });
  if (!school) throw new Error("OPTIONS_TRADING school not found. Run prisma/seed-academy.ts first.");

  const module = await prisma.academyModule.findFirst({
    where: { schoolId: school.id, title: MODULE_TITLE },
  });
  if (!module) throw new Error(`${MODULE_TITLE} module not found. Run prisma/seed-academy-s2-options.ts first.`);

  return module;
}

async function keepExistingButterflyLessons(moduleId) {
  const supplemental = [
    ["butterfly-standard", 4],
    ["butterfly-broken-wing", 5],
  ];

  for (const [slug, sortOrder] of supplemental) {
    const row = await prisma.academyLesson.findUnique({ where: { slug } });
    if (!row) continue;

    await prisma.academyLesson.update({
      where: { slug },
      data: { moduleId, sortOrder, isPublished: SHOULD_PUBLISH },
    });
    console.log(`  Kept ${slug} as supplemental lesson at sortOrder ${sortOrder}`);
  }
}

async function main() {
  console.log("Loading S2-M8 Iron Butterflies content...\n");
  const module = await getModule();

  for (const lesson of LESSONS) {
    await prisma.academyLesson.upsert({
      where: { slug: lesson.slug },
      update: {
        moduleId: module.id,
        title: lesson.title,
        description: lesson.description,
        sortOrder: lesson.sortOrder,
        estimatedMinutes: lesson.estimatedMinutes,
        difficultyLevel: lesson.difficultyLevel,
        conceptTags: lesson.conceptTags,
        readingContent: lesson.readingContent,
        isPublished: SHOULD_PUBLISH,
      },
      create: {
        moduleId: module.id,
        slug: lesson.slug,
        title: lesson.title,
        description: lesson.description,
        sortOrder: lesson.sortOrder,
        estimatedMinutes: lesson.estimatedMinutes,
        difficultyLevel: lesson.difficultyLevel,
        conceptTags: lesson.conceptTags,
        readingContent: lesson.readingContent,
        isPublished: SHOULD_PUBLISH,
      },
    });

    console.log(`  Loaded ${lesson.slug}`);
  }

  await keepExistingButterflyLessons(module.id);

  console.log(`\nDone. ${LESSONS.length} core iron butterfly lessons loaded.`);
  console.log(`Published: ${SHOULD_PUBLISH ? "yes" : "no"}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
