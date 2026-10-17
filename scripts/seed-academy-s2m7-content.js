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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S2M7 === "true";
const SCHOOL_SLUG = "OPTIONS_TRADING";
const MODULE_TITLE = "Iron Condors";

const LESSONS = [
  {
    slug: "iron-condors-construction-and-the-range-bound-thesis",
    title: "Iron Condors: Construction and the Range-Bound Thesis",
    sortOrder: 1,
    description: "How an iron condor combines a bull put spread and bear call spread to express a range-bound income thesis.",
    estimatedMinutes: 36,
    difficultyLevel: 3,
    conceptTags: ["iron-condor", "range-bound", "credit-spread", "market-neutral", "premium-selling"],
    readingContent: `An iron condor is a four-leg options position that profits when the underlying stays within a defined price range through expiration. It combines a bull put spread below the current price and a bear call spread above the current price on the same underlying and expiration, collecting premium on both sides simultaneously.

The iron condor is the natural expression of a market-neutral income thesis:

**I do not know which direction the market will move, but I believe it will stay within a range.**

---

### The Four Legs

Using SPY at $550, 30 DTE, targeting a range of $520-$580:

**Put side: bull put spread, lower wing**

- Sell the $530 put for $1.80
- Buy the $520 put for $0.70
- Net credit from put side: $1.10

**Call side: bear call spread, upper wing**

- Sell the $570 call for $1.50
- Buy the $580 call for $0.60
- Net credit from call side: $0.90

Total iron condor credit: $2.00, or $200 per condor.

---

### P&L Zones at Expiration

An iron condor has five distinct zones at expiration.

**Zone 1 — Maximum profit:** underlying closes between the two short strikes, $530-$570. All four options expire worthless. You keep the entire $2.00 credit. This is the range-bound scenario the position was designed for.

**Zone 2 — Partial profit, upper:** underlying closes between the short call and long call, $570-$580. The call spread has intrinsic value, reducing your net credit. The position remains profitable if the call spread value is less than the total credit.

**Zone 3 — Partial profit, lower:** underlying closes between the short put and long put, $530-$520. The put spread has intrinsic value. The position remains profitable if the put spread value is less than the total credit.

**Zone 4 — Maximum loss, upper:** underlying closes above the long call. The call spread is fully in the money. Maximum loss on that side is spread width minus total condor credit.

**Zone 5 — Maximum loss, lower:** underlying closes below the long put. The put spread is fully in the money. Maximum loss is the same if both wings have the same width.

Maximum loss = spread width - total credit.

With 10-point wings and $2.00 total credit:

Maximum loss = $10.00 - $2.00 = $8.00, or $800 per condor.

Breakevens:

- Lower breakeven = short put strike - total credit = $530 - $2.00 = $528
- Upper breakeven = short call strike + total credit = $570 + $2.00 = $572

---

### The Greek Profile

**Delta:** approximately neutral at entry. The short put has positive delta; the short call has negative delta. They partially offset. As the underlying moves toward either wing, net delta shifts against you.

**Theta:** positive. You collect daily time decay on both short options, net of the two long options. The theta is larger than a single credit spread because there are two premium sources.

**Gamma:** negative. The position accelerates against you as the underlying moves toward either short strike.

**Vega:** negative. Rising IV hurts both wings. Falling IV helps both wings.

This Greek profile is the defining feature of market-neutral income trading. The position earns from time passing and IV remaining stable or falling. It loses from large moves in either direction or IV spikes.

---

### The Range-Bound Thesis

The iron condor is not a bet that the market will be exactly flat. It is a bet that the market will remain within a defined range, usually set at one or more standard deviations from current price.

The thesis is most valid when:

- IV is elevated
- The market is ranging
- Major support and resistance are visible
- No major catalyst sits inside the expiration window
- The expected move fits comfortably inside or near your short strikes

The iron condor is not appropriate when:

- The underlying is in a strong trend
- A major catalyst is approaching
- VIX or underlying IV is too low to justify the risk
- You have a strong directional view
- Liquidity is poor

Most condor losses come from using the structure in the wrong environment. A condor is not a magic income machine. It is a range-bound volatility trade.`,
  },
  {
    slug: "iron-condor-strike-selection-and-credit-optimization",
    title: "Iron Condor Strike Selection and Credit Optimization",
    sortOrder: 2,
    description: "How to choose short strikes, wing width, symmetric versus asymmetric condors, and expected-move placement.",
    estimatedMinutes: 36,
    difficultyLevel: 4,
    conceptTags: ["iron-condor", "strike-selection", "credit-optimization", "expected-move", "asymmetric-condor"],
    readingContent: `Strike selection for an iron condor involves choosing four strikes across two spreads. Each choice affects probability of profit, credit collected, range width, and capital required.

The goal is not to maximize premium at the expense of probability, and not to maximize probability at the expense of meaningful income. The goal is to optimize the structure for the current market environment.

---

### Selecting the Short Strikes

The two short strikes define the profit range. The distance between the short put and short call is the range the underlying must stay within for maximum profit.

Standard approach: both short strikes at the same delta.

Using 0.20 delta for both short strikes:

- Short put: about 20% probability of being ITM at expiration
- Short call: about 20% probability of being ITM at expiration
- Approximate probability of maximum profit: 1 - 0.20 - 0.20 = 60%

Using 0.25 delta for both:

- Approximate probability of maximum profit: 50%
- Higher credit, lower probability

Using 0.30 delta for both:

- Approximate probability of maximum profit: 40%
- Highest credit, lowest probability in the standard range

---

### The Asymmetric Condor

An asymmetric condor adjusts one side's delta based on market skew or directional regime.

In a bullish market regime, the short put can be placed at lower delta while the short call is placed at higher delta. This gives more downside room and collects more call-side premium.

In a bearish or high-VIX regime, the inverse may be appropriate: more room on the call side, more premium on the put side.

Skewing the condor is a directional tilt within a market-neutral structure. Use it deliberately based on regime context, not arbitrarily.

Systematic traders who always use symmetric condors often ignore the actual market environment. Symmetry is clean, but markets are not always symmetrical.

---

### Selecting the Long Strikes

The long strikes determine maximum loss and capital requirement.

**Narrow wings:**

- Lower maximum loss
- Lower credit
- Higher return on capital
- Better for tight capital allocation

**Wide wings:**

- Higher maximum loss
- Higher credit
- More room for the short strike to be challenged before maximum loss
- Better when IV is high enough to justify the wider risk

Credit-to-width rule: total credit should be at least 25% of wing width.

A 10-point condor collecting only $0.80 total credit is too thin. You are risking $9.20 to collect $0.80. Even with a high win rate, the structure may not be attractive.

---

### Centering the Condor

A condor can be centered at current price or offset based on directional lean.

**Centered:** equal distance between current price and each short strike. Best for genuinely neutral, ranging markets.

**Offset upward:** short call closer, short put farther away. This creates a mild bearish lean.

**Offset downward:** short put closer, short call farther away. This creates a mild bullish lean.

For pure market-neutral income, centering is standard. Offset condors introduce directional bias and should be used only when there is a reason.

---

### Optimizing for IV

**High IV:** use lower-delta short strikes, often 0.15-0.20. The higher premium makes wider ranges economically viable.

**Moderate IV:** use 0.20-0.25 delta short strikes. This is the bread-and-butter condor environment.

**Low IV:** either tighten the range or skip the condor. Thin premium makes the strategy less attractive.

Low-IV condors are dangerous because the trader often moves short strikes too close just to collect enough credit.

---

### Expected Move Baseline

Before finalizing strikes, compare your short strikes to the expected move.

Expected move = Underlying x IV x sqrt(DTE / 365)

SPY at $550, IV 18%, 30 DTE:

Expected move = about +/-$28.30

Expected range: $521.70-$578.30

If short strikes are $530 and $570, both are inside the expected move. You collect more premium but accept a higher probability of being tested.

If short strikes are $520 and $580, they sit near or outside the expected move. You collect less premium but get a wider probability range.

Neither is automatically right or wrong. It is a deliberate trade-off between premium and probability.

EdgeFlow's signal engine should show the expected move, the condor range, and whether the short strikes are inside or outside the one-standard-deviation range.`,
  },
  {
    slug: "managing-iron-condors-through-expiration",
    title: "Managing Iron Condors Through Expiration",
    sortOrder: 3,
    description: "How to manage two wings simultaneously, use profit targets, stop threatened wings, and let the opposite wing offset losses.",
    estimatedMinutes: 38,
    difficultyLevel: 4,
    conceptTags: ["iron-condor", "management", "tested-wing", "gamma-risk", "profit-target"],
    readingContent: `Managing an iron condor is managing two credit spreads simultaneously. The credit spread management rules apply to each wing, with one critical addition: the wings interact.

A loss on one wing can be partially offset by the credit from the other. Aggressive management of one side can unbalance the position's original neutrality.

---

### Exit Rule 1: Close at 50% of Total Credit

If you collected $2.00, close the full condor when it can be bought back for $1.00.

Set this as a GTC buy-to-close order immediately after entry.

At 50% of credit, you have captured the majority of the clean income while avoiding the highest-gamma period near expiration.

You can close individual wings, but for systematic traders, closing the full condor at 50% overall credit is simpler and more consistent.

---

### Exit Rule 2: Stop the Threatened Wing

When one wing is challenged, manage that wing like a standalone credit spread.

If the put side is threatened:

- Put-side credit was $1.10
- Stop trigger is 2x credit = spread value near $2.20
- Close the put spread if that level is reached
- Leave the call spread working if it remains safe

The remaining call-side credit partially offsets the put-side loss.

Example:

- Put side loss: -$1.10
- Call side profit if held to expiration: +$0.90
- Net full-condor outcome: -$0.20

That is the structural benefit of the iron condor over a standalone credit spread. The opposite wing can fund part of the loss.

---

### Exit Rule 3: Close at 21 DTE

At 21 DTE, gamma has increased on both sides. The remaining premium usually does not compensate for the risk.

Close the full condor at 21 DTE. If one wing was already stopped earlier, close the remaining wing at 21 DTE.

---

### Monitoring Both Wings

Daily monitoring should include:

- Distance from price to short put
- Distance from price to short call
- Net delta of the full condor
- Individual wing values versus stops
- Total condor value versus profit target
- DTE remaining
- IV change since entry
- Whether regime is still range-bound

The short strikes are the pressure points. The long strikes are the disaster boundaries.

---

### The Gamma Risk Concentration Problem

Iron condors can be hurt by whipsaw.

In a volatile session, SPY may threaten the put side in the morning and the call side in the afternoon. Neither side finishes breached, but both sides may expand in value intraday because gamma and IV respond to the movement.

Managing whipsaw risk:

- Enter only in genuinely ranging markets
- Use lower delta short strikes when intraday volatility is high
- Avoid condors when regime is unclear
- Do not size the condor as if both sides cannot hurt

The fact that only one side can finish at maximum loss does not mean only one side can create stress during the trade.

---

### Complete Management Checklist

At entry:

- GTC close order at 50% of total credit
- Wing-level stop levels noted
- 21 DTE time stop noted
- Short strike distances recorded

Daily:

- Check distance from both short strikes
- Check total condor value
- Check individual wing values
- Check market regime
- Check IV movement

At stop trigger:

- Close the threatened wing
- Decide whether to leave or close the opposite wing
- Log the partial close

At 21 DTE:

- Close any remaining open wings
- Log the complete trade

This checklist is the operational discipline that makes iron condors a strategy instead of a hope-based income trade.`,
  },
  {
    slug: "iron-condor-adjustments-when-one-side-is-threatened",
    title: "Iron Condor Adjustments: When One Side Is Threatened",
    sortOrder: 4,
    description: "When to do nothing, when to close the threatened wing, when to roll, and when adjustment becomes disguised loss avoidance.",
    estimatedMinutes: 38,
    difficultyLevel: 4,
    conceptTags: ["iron-condor", "adjustments", "rolling", "defense", "risk-management"],
    readingContent: `Iron condor adjustments are one of the most debated topics among systematic income traders.

Some traders never adjust. They take the stop and move on. Others adjust every threatened position, extending and restructuring instead of accepting losses.

The truth is between those extremes. Adjustments are appropriate in specific circumstances and counterproductive in others.

---

### Default Rule: Do Not Adjust

The default response to a threatened iron condor wing is:

Close the threatened wing at the stop, leave the opposite wing working if appropriate, and journal the trade.

This is not defeatist. It is risk management.

The stop exists because the position has moved against you enough that holding introduces more risk than the remaining reward justifies.

Before any adjustment, ask:

**If I had no existing position, would I enter the new position I am adjusting into?**

If the answer is no, close the losing side and do not adjust.

---

### Adjustment 1: Roll the Threatened Wing Further OTM

Use when:

- The threatened wing has not hit the stop yet
- The move appears temporary
- The market regime remains range-bound
- You can roll for a small debit, even, or credit
- The new short strike is meaningfully safer

Do not use when:

- The stop has already been hit
- The roll costs too much
- The new short strike is still inside likely movement
- The regime has shifted from ranging to trending

Rolling should improve the risk/reward. It should not simply buy emotional relief.

---

### Adjustment 2: Close the Untested Side

If the underlying rallies toward the call side, the put side may be nearly worthless. Closing the put side locks most of that side's profit and removes tail risk.

Use when:

- The untested side is cheap to close
- You want to simplify the position
- You no longer need the open wing

Do not use when:

- The untested side still has meaningful credit left
- You need its remaining credit to offset the tested side
- Closing it leaves the position less balanced than intended

This is cleanup, not a rescue.

---

### Adjustment 3: Roll the Untested Side Toward Price

If one side is threatened, the opposite side may be far away and nearly worthless. You can roll the untested side closer to collect additional credit.

Example: SPY rallies toward the call side. The put side is far OTM. You close the old put spread and sell a new put spread closer to price.

This adds credit but narrows the range.

Use when:

- DTE is still sufficient
- IV remains elevated
- The market has stabilized
- You accept that you are adding new risk

Do not use when:

- The market is trending strongly
- The new wing would be too close
- You are only trying to offset a loss mechanically

---

### Adjustment 4: Add a Balancing Spread

If the condor has become strongly directional, you may add a new spread to rebalance delta.

This is advanced and should be rare. It increases position complexity and can increase total risk.

Use only if the added spread is attractive as a standalone trade and fits capital limits.

If you would not open the added spread by itself, do not add it as an adjustment.

---

### Adjustment Hierarchy

When one wing is threatened, use this hierarchy:

1. No action if the stop has not triggered and regime remains range-bound.
2. Close the threatened wing if the stop triggers or regime changes.
3. Close the full condor if the thesis is broken.
4. Roll the threatened wing only if the new trade is valid on its own.
5. Roll the untested side only when it improves the total structure without adding unacceptable risk.

The goal of adjustment is not to turn every loser into a winner. The goal is to manage risk in specific circumstances where an adjustment genuinely improves the position.

In most cases, the original plan is the right response. Adjustments are the exception.

Module 8 covers Iron Butterflies: the tighter, higher-premium cousin of the iron condor. The butterfly concentrates the profit zone around the ATM strike, accepting a narrower range in exchange for higher credit-to-width efficiency.`,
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

async function keepExistingCondorLessons(moduleId) {
  const supplemental = [
    ["iron-condor-mechanics", 5],
    ["iron-condor-management", 6],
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
  console.log("Loading S2-M7 Iron Condors content...\n");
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

  await keepExistingCondorLessons(module.id);

  console.log(`\nDone. ${LESSONS.length} core iron condor lessons loaded.`);
  console.log(`Published: ${SHOULD_PUBLISH ? "yes" : "no"}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
