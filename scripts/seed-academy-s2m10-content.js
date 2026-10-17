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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S2M10 === "true";
const SCHOOL_SLUG = "OPTIONS_TRADING";
const MODULE_TITLE = "Ratio Spreads & Broken Wing Butterflies";

const LESSONS = [
  {
    slug: "ratio-spreads-construction-and-the-asymmetric-risk-profile",
    title: "Ratio Spreads: Construction and the Asymmetric Risk Profile",
    sortOrder: 1,
    description: "How 1x2 ratio spreads create high-premium asymmetric payoff profiles, including the undefined risk that makes them advanced trades.",
    estimatedMinutes: 38,
    difficultyLevel: 5,
    conceptTags: ["ratio-spread", "undefined-risk", "asymmetric-risk", "premium-selling", "advanced-strategies"],
    readingContent: `A ratio spread sells more options than it buys at a different strike. The most common form: buy one option and sell two options at a further OTM strike. The result is a position that collects a net credit or costs a small debit, profits over a range of outcomes, but has undefined risk on one side if the underlying moves far enough in the wrong direction.

Ratio spreads are advanced structures. They belong in a trader's toolkit after mastering single spreads -- not before.

---

### The 1x2 Put Ratio Spread

The most common ratio spread for premium sellers. Used when you have a neutral-to-bullish view and want to collect substantial premium with a wide profit zone, while accepting unlimited risk to the downside.

**Construction (SPY at $550, 30 DTE):**
- Buy 1 SPY $540 put for $3.50
- Sell 2 SPY $525 puts for $1.80 each ($3.60 total)
- Net credit: $0.10 ($10 per ratio spread)

**P&L zones at expiration:**

**Zone 1 -- SPY above $540:** all three options expire worthless. Keep the $0.10 credit. Maximum profit in this zone: $10.

**Zone 2 -- SPY between $525 and $540:** the long $540 put has intrinsic value; the two short $525 puts are still OTM. The position gains value as SPY falls from $540 toward $525. Maximum profit occurs when SPY is exactly at $525: the $540 put has $15 of intrinsic value ($1,500 per contract), minus the $10 credit received. Net profit: $1,510 at the $525 level. This is the sweet spot.

**Zone 3 -- SPY below $525:** both short puts are in the money. The single long put and two short puts mean the position loses dollar-for-dollar as SPY falls below $525. At $510, the two short $525 puts each have $15 intrinsic value ($3,000 total), against the long $540 put with $30 intrinsic value. Net loss: $3,000 - $3,000 - $10 credit = approximately breakeven at $510. Below $510, the position loses $1 per point per contract -- **unbounded downside**.

**Breakeven below $525:** $510, roughly. Below $510, losses accumulate. In a severe market decline, losses can be large.

**The defining risk:** the 1x2 ratio spread has unlimited risk to the downside because you are net short one put below $525. This is undefined risk -- the same category as a naked short put, but offset by the long put above.

---

### The 1x2 Call Ratio Spread

The bearish equivalent. Buy one OTM call, sell two further OTM calls.

**Construction:**
- Buy 1 SPY $560 call for $2.80
- Sell 2 SPY $575 calls for $1.40 each ($2.80 total)
- Net credit: $0.00, entered for even or slight credit/debit depending on fills

Maximum profit occurs at $575 at expiration. Undefined risk exists above $575 because you are net short one call above that level with no cap on how high the underlying can rise.

Call ratio spreads are less commonly used by equity options traders because equities have a natural upside ceiling that is psychological rather than mathematical. The unlimited upside risk is real and can be severe in momentum markets.

---

### The Greeks of a Ratio Spread

**Delta:** at entry on the 1x2 put ratio spread, approximately neutral to slightly positive. You are long one put, which has negative delta, and short two puts, which have positive delta combined. As the underlying falls, the net delta becomes more negative -- the position accumulates short delta as it moves toward and through the short strikes.

**Theta:** positive. Two short options collect more theta than the one long option pays. The ratio spread earns more daily theta than a standard single spread at comparable strikes.

**Gamma:** negative, significantly so near the short strikes at expiration. The double short at $525 means gamma risk is elevated in that zone.

**Vega:** negative. Two short options create double the vega exposure from the short side, partially offset by the single long option. The ratio spread is net short vega.

---

### Why Trade a Ratio Spread Instead of a Credit Spread?

The ratio spread collects similar or more premium than a credit spread with no additional upfront capital for the long wing protection, because the extra short options replace the cost of the long wing.

**Credit spread advantage:** defined maximum loss, no undefined risk.

**Ratio spread advantage:** more premium collected, or similar premium with no capital tied up in the long wing, a larger profit zone, and no maximum loss on the favorable side.

**The trade-off is explicit:** undefined risk on the short side, in exchange for more premium and more profit scenarios.

Use ratio spreads only when:

- Your directional bias strongly favors one side: the side with defined risk
- Your account can withstand the potential loss from a large adverse move
- You have active stop-loss discipline and will not hold through a major adverse move without closing
- IVR is elevated, making the extra short premium meaningful

Never use ratio spreads as a set-and-forget income strategy. The undefined risk requires active management.`,
  },
  {
    slug: "broken-wing-butterflies-skewing-the-butterfly-for-directional-bias",
    title: "Broken Wing Butterflies: Skewing the Butterfly for Directional Bias",
    sortOrder: 2,
    description: "How broken wing butterflies use asymmetric wing widths to create directional premium structures with defined risk.",
    estimatedMinutes: 40,
    difficultyLevel: 5,
    conceptTags: ["broken-wing-butterfly", "bwb", "asymmetric-risk", "defined-risk", "directional-bias"],
    readingContent: `A broken wing butterfly (BWB) is a modified butterfly spread where one wing is wider than the other. Unlike a standard iron butterfly with symmetric wings, the BWB creates an asymmetric risk profile -- unlimited risk or very large defined risk on one side, while collecting a credit or requiring minimal debit on the other.

The BWB is the elegant middle ground between the iron butterfly, which is symmetric with maximum premium and symmetric risk, and the ratio spread, which is asymmetric with maximum premium and undefined risk on one side. It provides the asymmetric profit profile of the ratio spread within a defined-risk structure.

---

### The Construction

**Broken Wing Put Butterfly (bullish lean):**

Standard butterfly on SPY at $550:

- Buy 1 $560 put
- Sell 2 $550 puts
- Buy 1 $540 put

Symmetric: 10-point wings on each side.

Broken wing version -- widen the lower wing:

- Buy 1 $560 put for $5.20
- Sell 2 $550 puts for $3.80 each ($7.60 total)
- Buy 1 $535 put for $1.60, lower wing widened to 15 points instead of 10
- Net credit: $7.60 - $5.20 - $1.60 = **$0.80 credit** ($80 per butterfly)

**The asymmetry this creates:**

Upper wing between $550 and $560: standard 10 points wide. Maximum loss if SPY rises above $560: $10 - $0.80 credit = $9.20.

Lower wing between $535 and $550: 15 points wide. Maximum loss if SPY falls below $535: $15 - the offset from the upper wing structure - $0.80 credit.

Let's map the actual P&L zones:

**SPY above $560:** both $560 and $550 puts are OTM, and the $535 put is OTM. Full credit of $0.80 is kept. Profit: $80. Defined.

**SPY between $550 and $560:** the long $560 put gains value; the two short $550 puts are OTM; the $535 put is OTM. Position gains value as SPY falls from $560 to $550. Maximum profit occurs near $550.

**SPY between $535 and $550:** both short $550 puts are now in the money. The long $560 put's intrinsic value grows but is partially offset by two short $550 puts. This is still a profitable zone at first, then declines toward breakeven.

**SPY below $535:** the long $535 put begins to offset the short $550 put losses. Below $535, the position loses the difference between the wider lower wing, 15 points, and the upper wing, 10 points: $5 x $100 = $500 per butterfly. With the $0.80 credit, net maximum loss is $500 - $80 = $420 per butterfly.

---

### Why the Broken Wing Creates Asymmetric Risk

In a standard iron butterfly, both wings are equal, so maximum loss is the same above and below. When you widen one wing:

- The wider wing collects more premium because the outer long option is further OTM and costs less
- The maximum loss on the wider side increases
- The maximum loss on the narrow side stays the same or decreases

The net effect: you collect a credit at entry, or pay a smaller debit, with a lower maximum loss on one side and higher loss potential on the other. That is the directional lean.

**A bullish-lean BWB:** wider lower wing. You believe the underlying is more likely to stay flat or rise than fall sharply. The larger loss is on the downside, the direction you are less concerned about; you are nearly free on the upside.

**A bearish-lean BWB:** wider upper wing. Larger loss exists above, which you accept because you expect the market to stay flat or decline; near-free or profitable to the downside.

---

### The BWB as a Near-Zero-Cost Income Play

One of the BWB's most powerful applications: entering for zero or near-zero debit, or a small credit, while maintaining a meaningful profit zone.

Because widening one wing collects additional premium, it is often possible to construct a BWB that:

- Costs nothing to enter, or opens for a small credit
- Has a profit zone of 20-30 points on the favorable side
- Has a defined maximum loss of $300-$500 on the unfavorable side
- Has zero risk on the opposite outer wing

"Enter for free, risk $400, profit $500-$800 in the profit zone." This is the BWB's appeal. It is the closest thing in options trading to a free asymmetric bet -- you pay nothing, or collect a small credit, to have a large defined-risk profit opportunity.

The risk is not literally zero. The unfavorable wing can lose $400. The profit zone also requires the underlying to stay in a specific range. But the structure makes the breakeven on the favorable side nearly costless, which is mathematically elegant.

---

### Key Greek Profile of the BWB

**Delta:** asymmetric at entry. A bullish-lean BWB has positive net delta and benefits from the underlying staying flat or rising.

**Theta:** positive, like all butterfly structures. Time works in your favor.

**Gamma:** negative on the short-strike side, with different magnitude on each wing due to the asymmetry.

**Vega:** negative. IV compression helps; IV spikes hurt, especially on the wider-wing side.

The BWB's Greek profile sits between the iron butterfly and a credit spread -- more premium than a spread, less gamma risk than a pure butterfly, with deliberate directional tilt.`,
  },
  {
    slug: "when-to-use-ratio-spreads-and-broken-wing-butterflies",
    title: "When to Use Ratio Spreads and Broken Wing Butterflies",
    sortOrder: 3,
    description: "A decision framework for deploying ratio spreads and BWBs only when their asymmetric profiles actually fit the trade.",
    estimatedMinutes: 42,
    difficultyLevel: 5,
    conceptTags: ["ratio-spread", "broken-wing-butterfly", "decision-framework", "position-sizing", "advanced-strategies"],
    readingContent: `Ratio spreads and broken wing butterflies are not replacements for credit spreads, condors, or butterflies. They are additions to the toolkit for specific situations where the asymmetric risk profile provides a meaningful advantage over symmetric structures.

This lesson defines those situations precisely -- and equally importantly, defines when not to use them.

---

### When Ratio Spreads Are Appropriate

**1. High-conviction directional lean within a premium-selling framework.**

The 1x2 put ratio spread works best when you have both a range-bound thesis, earning theta, and a directional lean: the underlying is more likely to stay flat or rise than fall sharply. The extra premium from the second short put compensates for the undefined downside risk, and the directional conviction means that risk is acceptable.

Example: SPX is consolidating after a 10% rally, VIX is elevated, the trend is up, and no major catalysts are approaching. Entering a 1x2 put ratio spread collects substantial premium with the maximum profit zone aligned with your expectation -- flat to higher -- and the undefined downside risk is mitigated by the strong upward trend context.

**2. After a volatility spike where IV is highly elevated on one side.**

When put skew is extreme, OTM put IV is dramatically elevated relative to ATM IV and OTM call IV. The 1x2 put ratio spread benefits from:

- Elevated premium on the two short OTM puts, because you are selling the expensive skew
- Normal or lower IV on the one long OTM put, because you are buying less expensive protection

Entering a ratio spread specifically to sell into an overpriced skew, when the underlying has recently sold off and put premiums are temporarily elevated, captures the skew premium directly.

**3. When spreads are too thin to be worth the overhead.**

In low-IV environments, single credit spreads produce very little premium -- sometimes only $0.30-$0.50 on a 5-point spread. The overhead of monitoring, managing, and closing a position for $30 per contract is not worth it. A ratio spread in the same environment can collect $1.00-$1.50 by selling two OTM options instead of one, making the position worth running.

---

### When Ratio Spreads Are Inappropriate

**1. In trending markets against the direction of the ratio spread.**

A 1x2 put ratio spread in a TRENDING_DOWN regime is dangerous. The undefined downside risk aligns directly with the expected market direction. This is the scenario where ratio spreads produce large, rapid losses.

**2. Before catalysts that could produce large moves in either direction.**

A ratio spread before earnings, a Fed meeting with uncertain outcomes, or a geopolitical event with unknown resolution is inappropriate. The undefined risk side can be breached rapidly by the catalyst move.

**3. In undercapitalized accounts.**

The undefined risk of a ratio spread requires sufficient capital to withstand potential losses that exceed any reasonable stop-loss assumption. If a 3-sigma adverse move on the underlying would produce a loss that materially impairs your account, the position is too large for your capital base.

**The simple test:** can you absorb a 5% adverse move in the underlying without the ratio spread loss exceeding 3-5% of your account? If not, do not use ratio spreads at this position size.

---

### When Broken Wing Butterflies Are Appropriate

**1. When you want directional income at near-zero cost.**

The BWB's primary appeal is entering a position with meaningful profit potential for zero or negative cost, meaning a small credit. In a market environment where you have a directional lean but do not want to pay for a debit spread, the BWB provides asymmetric exposure for free -- accepting the defined maximum loss on the unfavorable wing as the cost.

**2. As an adjustment to a challenged iron condor.**

When one wing of an iron condor is threatened, adding a BWB on the unchallenged side can rebalance the position while collecting additional premium. The BWB on the call side, if the put side is threatened, provides income that partially offsets the put-side loss and restores some neutrality.

**3. In high-IVR environments where standard butterfly premiums are attractive.**

In very high-IV environments, butterfly structures generally collect more premium. The BWB in these conditions collects a credit at entry, or minimal debit, with a wide profit zone -- combining the high-IV premium advantage with the asymmetric risk profile.

**4. To replace expensive debit structures.**

A trader who wants bullish exposure but finds ATM or near-ATM call debit spreads expensive can use a put BWB to create a near-zero-cost bullish position, collecting premium on the downside risk that compensates for the upside exposure.

---

### When Broken Wing Butterflies Are Inappropriate

**1. When you cannot actively monitor and manage the position.**

The BWB's maximum loss on the unfavorable wing requires active management. If the underlying approaches the maximum loss zone, you need to close promptly. Do not enter BWBs around times when you will be unable to monitor markets.

**2. When the directional lean is weak or absent.**

A symmetric iron butterfly is better than a BWB when you have no directional preference. The BWB's asymmetric loss on one wing is accepted in exchange for the favorable credit/debit structure -- but if you are equally uncertain about direction, that exchange does not make sense. Use a standard butterfly for pure range income.

**3. As a first-contact advanced structure.**

BWBs require understanding of butterfly mechanics, Greek asymmetry, and active management discipline that comes from running standard butterflies and condors through full cycles. Do not start with BWBs. Build up: credit spreads -> iron condors -> iron butterflies -> broken wing butterflies.

---

### Integrating These Structures into a Trading Plan

The full toolkit for a systematic options trader:

**Core income, monthly and systematic:** credit spreads and iron condors at 30-45 DTE in high-IVR environments.

**Enhanced income, selective:** iron butterflies at 14-21 DTE when the underlying is genuinely flat and IVR is high.

**Asymmetric income, opportunistic:** ratio spreads when directional lean is strong and skew is elevated. BWBs when near-zero-cost entry is available with a meaningful profit zone.

**Structural positions, ongoing:** PMCC diagonals for capital-efficient stock substitute income.

Each structure earns its place in the book based on market conditions, not on preference or novelty. The trader who masters all of them and deploys each in its appropriate environment has a genuinely diversified options income strategy -- one that earns across different regimes rather than depending on a single market condition remaining favorable.

Module 11 -- Financial Statements for Earnings Trades -- shifts from pure options mechanics to the fundamental analysis layer that underlies stock-specific options strategies. It is where School 2's options knowledge meets the foundational company analysis introduced in School 1, applied directly to earnings trade construction.`,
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

async function keepExistingRatioLesson(moduleId) {
  const row = await prisma.academyLesson.findUnique({ where: { slug: "ratio-spread" } });
  if (!row) return;

  await prisma.academyLesson.update({
    where: { slug: "ratio-spread" },
    data: { moduleId, sortOrder: 4, isPublished: SHOULD_PUBLISH },
  });
  console.log("  Kept ratio-spread as supplemental lesson at sortOrder 4");
}

async function main() {
  console.log("Loading S2-M10 Ratio Spreads & Broken Wing Butterflies content...\n");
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

  await keepExistingRatioLesson(module.id);

  console.log(`\nDone. ${LESSONS.length} core ratio/BWB lessons loaded.`);
  console.log(`Published: ${SHOULD_PUBLISH ? "yes" : "no"}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
