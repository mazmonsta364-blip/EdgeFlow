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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S2M6 === "true";
const SCHOOL_SLUG = "OPTIONS_TRADING";
const MODULE_TITLE = "Debit Spreads";

const LESSONS = [
  {
    slug: "debit-spreads-construction-and-mechanics",
    title: "Debit Spreads: Construction and Mechanics",
    sortOrder: 1,
    description: "Debit spread construction, P&L zones, Greek profile, capital requirements, and the trade-off versus buying an outright option.",
    estimatedMinutes: 28,
    difficultyLevel: 3,
    conceptTags: ["debit-spread", "bull-call-spread", "bear-put-spread", "defined-risk", "directional-trading"],
    readingContent: `A debit spread is the mirror image of a credit spread. Where a credit spread sells the closer-to-the-money option and buys the further option to collect a net credit, a debit spread buys the closer-to-the-money option and sells the further option to reduce the net cost. The result is a defined-risk directional position that costs less than an outright long option.

---

### The Two Types of Debit Spreads

**Bull Call Spread**

Used when you have a bullish directional view and expect the underlying to rise to or above a target level.

- Buy a call, often at or near the money
- Sell a call at a higher strike in the same expiration
- Net: pay a debit

Example: SPY at $550. Buy the $550 call for $5.00, sell the $565 call for $2.00. Net debit: $3.00 ($300 per spread).

Maximum profit: $12.00 per spread ($15 spread width - $3.00 debit) = $1,200.

Maximum loss: $3.00 per spread ($300), the debit paid.

Breakeven: $553, the long strike plus debit paid.

The spread profits if SPY is above $553 at expiration. Maximum profit is achieved if SPY closes at or above $565.

**Bear Put Spread**

Used when you have a bearish directional view and expect the underlying to fall to or below a target level.

- Buy a put, often at or near the money
- Sell a put at a lower strike in the same expiration
- Net: pay a debit

Example: SPY at $550. Buy the $550 put for $4.80, sell the $535 put for $1.80. Net debit: $3.00 ($300 per spread).

Maximum profit: $12.00 per spread ($15 width - $3.00 debit) = $1,200.

Maximum loss: $3.00 per spread.

Breakeven: $547, the long strike minus debit paid.

---

### The P&L Structure at Expiration

Like credit spreads, debit spreads have three zones.

**Zone 1 — Maximum profit:** underlying closes beyond the short strike in the favorable direction. Both options are fully in the money. You receive the full spread width minus the debit paid.

**Zone 2 — Partial profit:** underlying is between the long and short strike at expiration. The long option has intrinsic value but less than the spread width. Partial profit sits between zero and maximum.

**Zone 3 — Maximum loss:** underlying closes on the wrong side of the long strike. Both options expire worthless or the long option has minimal value. Maximum loss = debit paid.

**Breakeven:** long strike plus or minus debit paid. Add the debit for call spreads. Subtract it for put spreads.

---

### The Greek Profile of a Debit Spread

Debit spreads have opposite Greeks to credit spreads, which makes intuitive sense because they are constructed in reverse.

**Delta:** positive for bull call spreads and negative for bear put spreads. Smaller than a naked long option because the short option partially offsets.

**Theta:** negative. You are paying time decay daily. The long option's theta exceeds the short option's theta, resulting in a net daily cost from time passing.

**Gamma:** positive. The long option's gamma exceeds the short option's gamma. Large moves in your favor accelerate gains; large moves against you accelerate losses, though losses are capped at the debit paid.

**Vega:** positive. Rising IV benefits you. The long option's vega exceeds the short option's vega, resulting in net positive vega.

The debit spread is fundamentally different from the credit spread. It profits from directional movement and IV expansion while paying the cost of theta daily. Credit spreads profit from time passing and IV stability while earning theta daily.

---

### Capital Required and Return Profile

The debit spread requires no margin beyond the premium paid. The maximum loss is defined upfront as the debit.

For the bull call spread above:

- Debit: $3.00
- Max profit: $12.00
- Capital at risk: $300 per contract
- Maximum return: $1,200 per contract, a 400% return on risk

Return on risk = (Spread width - Debit) / Debit

For a 10-point spread bought for $2.50, return on risk = $7.50 / $2.50 = 300%.

For a 10-point spread bought for $4.00, return on risk = $6.00 / $4.00 = 150%.

The cheaper the spread relative to its width, the better the return on risk. Cheaper debit spreads usually mean the short strike is closer to the money, which also means maximum profit requires a smaller move.

---

### Debit Spread vs. Outright Long Option

The debit spread costs less than the equivalent outright long option. The $550 call costs $5.00; the $550/$565 call spread costs $3.00. The spread saves $2.00 per contract.

The trade-off is capped profit. If SPY rallies to $600, the naked call profits far more; the spread caps at $12.

That trade-off makes sense when you have a specific price target. If you believe SPY will reach $565 but not dramatically beyond, the spread is more capital-efficient. You are not paying for profit above $565 that you do not expect to capture.

When you do not have a specific price target and simply believe the move may be large, the outright long option may be more appropriate despite the higher cost.`,
  },
  {
    slug: "when-debit-spreads-beat-buying-outright-options",
    title: "When Debit Spreads Beat Buying Outright Options",
    sortOrder: 2,
    description: "A four-factor decision framework for choosing debit spreads versus outright long calls or puts.",
    estimatedMinutes: 30,
    difficultyLevel: 3,
    conceptTags: ["debit-spread", "long-options", "iv-rank", "cost-ratio", "directional-trading"],
    readingContent: `The decision between a debit spread and an outright long option is one of the most common choices a directional options trader faces. Getting it right matters because choosing incorrectly can turn a correct directional view into a losing trade.

---

### The Core Trade-Off

A debit spread costs less than an outright option. In exchange for the lower cost, maximum profit is capped at the spread width minus the debit.

**Outright long call:** higher cost, unlimited upside, full vega exposure.

**Debit spread:** lower cost, capped upside, reduced vega exposure.

Neither is universally superior. The choice depends on four factors: price target, IV environment, cost ratio, and expected move size.

---

### Factor 1: Specific Price Target

If your analysis produces a specific price target, the debit spread is usually superior.

Example: SPY will reach $575 in the next 30 days based on the current breakout and momentum.

In that case, you only need exposure up to the target. The outright long option also pays for profit above your target. That extra optionality costs money, but it has no expected value if your thesis is only to $575.

The debit spread strips out the excess optionality. You pay only for the move you expect.

Practical version: if the short strike is at or near your price target, the spread is often the better structure.

---

### Factor 2: IV Environment

**High IV:** options are expensive. An outright long option carries substantial vega risk. If you are right about direction but IV compresses after entry, the vega loss can overwhelm the delta gain.

In high-IV environments, the debit spread reduces vega exposure because you are long vega on the purchased leg but short vega on the sold leg. Net vega is still positive, but smaller.

Rule: in high-IV environments, favor debit spreads over outright options for directional plays.

**Low IV:** options are cheap. The outright option becomes more attractive because the vega risk is smaller and IV expansion can help. The spread's cost savings are less important when the option is already cheap.

Rule: in low-IV environments, outright calls or puts can be preferred when the thesis is large and directional.

---

### Factor 3: Cost Ratio

Cost ratio = Debit / Spread width

A 10-point spread at $2.00 debit has a 20% cost ratio.

A 10-point spread at $5.00 debit has a 50% cost ratio.

Target range: below 35%. Above 40%, the spread is becoming expensive relative to its potential. If the spread costs so much that the cap is not meaningfully improving efficiency, consider the outright option.

How to get a favorable cost ratio:

- Sell the short strike closer to the money
- Use a wider spread
- Avoid buying debit spreads when IV is extremely elevated unless the short leg offsets enough of the cost

---

### Factor 4: The Move You Need

An outright long call breakeven is strike plus premium.

A bull call debit spread breakeven is long strike plus net debit.

Because the debit spread costs less, it often has a lower breakeven.

Example: SPY at $550.

- Outright $550 call costs $5.00: breakeven = $555
- $550/$565 call spread costs $3.00: breakeven = $553

If SPY reaches $555 at expiration, the outright call breaks even. The debit spread is profitable.

This lower breakeven is one of the strongest arguments for debit spreads. They often require a smaller move to make money.

---

### Decision Matrix

| Condition | Debit Spread | Outright Option |
| --- | --- | --- |
| Specific price target | Preferred | Less optimal |
| High IV | Preferred | Vega risk elevated |
| Low IV | Smaller benefit | Can be preferred |
| Large expected move | Capped upside is a cost | Preferred |
| Modest expected move | Preferred | Often overpaying |
| Cost ratio below 30% | Strong preference | Less needed |
| Cost ratio above 45% | Less compelling | Consider |

The default for most directional trades in standard market conditions is the debit spread. The outright option is reserved for high-conviction large-move scenarios in low-IV environments where full upside and full vega exposure are worth paying for.`,
  },
  {
    slug: "managing-debit-spreads-entries-targets-and-exits",
    title: "Managing Debit Spreads: Entries, Targets, and Exits",
    sortOrder: 3,
    description: "How to time debit spread entries, set profit targets, use stop losses, and manage theta when time works against the position.",
    estimatedMinutes: 32,
    difficultyLevel: 3,
    conceptTags: ["debit-spread", "position-management", "theta-decay", "profit-targets", "entries"],
    readingContent: `Debit spreads require different management logic than credit spreads. The debit spread is paying theta daily, so time is working against you. That difference shapes every decision from entry timing to exit targets.

---

### Entry Timing

Because theta decays the debit spread daily, timing matters.

**Entry rule 1: Have a specific catalyst or timeframe.**

Buying a debit spread and watching it decay for weeks while waiting for the market to move is the most common debit spread mistake. Every day costs money. Enter when you have a specific reason to expect movement: a breakout, a catalyst, a trend acceleration point, or a defined technical level.

**Entry rule 2: Do not enter too early.**

A 45-DTE debit spread gives the thesis time, but it also includes more extrinsic value. If the underlying does not move in the first two weeks, you paid theta without receiving directional gain.

For near-term directional plays, 14-21 DTE can be more capital-efficient. For longer-horizon trend plays, 30-45 DTE gives more time.

**Entry rule 3: Enter after confirmation, not anticipation.**

Buying a spread because you think a breakout is coming means you may pay the debit and then watch the breakout fail. Enter after the breakout confirms: the level is cleared, volume supports the move, and the thesis is active.

---

### Profit Targets

Debit spreads can justify higher profit targets than credit spreads because they are long gamma and defined debit positions.

**Minimum target: 50% of maximum profit.**

If maximum profit is $700 per spread, closing at $350 profit is a clean minimum target.

**Optimal target: 75-100% of maximum profit.**

If your thesis has played out and the underlying is near or beyond the short strike with time remaining, holding for a larger percentage of max profit can make sense.

The exception: if the underlying moved rapidly and the spread is already worth 75%+ of max profit, close. The move happened. The reward has been captured. Waiting for the last dollars can turn a successful directional trade into a reversal loss.

Practical rule:

- 75%+ of maximum profit: close immediately
- 50-75% with 7+ DTE and thesis intact: hold, but monitor
- 50%+ with less than 7 DTE: close

---

### Stop Losses

The maximum loss is the debit paid, but you do not need to let the position decay to zero.

Stop rule: consider closing if the debit spread loses 50% of its value.

If entered at $3.00, close near $1.50 if the thesis has failed.

This stop is softer than a credit spread stop because debit spreads are directional thesis trades. Ask:

**Has the reason I entered changed?**

If the technical setup failed, close. If the underlying pulled back but the structure remains intact, holding may be reasonable.

---

### Time Stop

Close debit spreads with 7 DTE remaining if less than 50% of maximum profit has been reached.

At 7 DTE, remaining extrinsic value is small and theta decay is steep. If the underlying has not moved toward the target, the probability of reaching max profit is low.

Take the remaining value rather than holding for the final few days.

---

### Complete Example

Position: $550/$565 bull call spread on SPY, 21 DTE, paid $3.00 debit.

Thesis: SPY breaks above $553 resistance and trends toward $563 within three weeks.

Entry: after SPY closes above $553 on above-average volume.

Profit target: close around $6.50-$7.50 if SPY reaches the target zone. Hold closer to max profit only if price remains strong and time remains.

Stop loss: close if the spread falls to $1.50 and SPY reverses below the breakout level.

Time stop: close at 7 DTE if the move has not developed.

Debit spreads are not the primary income engine of a premium-selling book. They are the directional expression tool: defined risk, lower breakeven, capped upside, and paid theta. Use them when you have a specific view that the underlying will move to a target within a timeframe.

The next module — Iron Condors — is the full expression of the credit spread framework applied to a range-bound market thesis.`,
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

async function keepExistingSpecificSpreadLessons(moduleId) {
  const supplemental = [
    ["debit-spreads-bull-call", 4],
    ["debit-spreads-bear-put", 5],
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
  console.log("Loading S2-M6 Debit Spreads content...\n");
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

  await keepExistingSpecificSpreadLessons(module.id);

  console.log(`\nDone. ${LESSONS.length} core debit spread lessons loaded.`);
  console.log(`Published: ${SHOULD_PUBLISH ? "yes" : "no"}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
