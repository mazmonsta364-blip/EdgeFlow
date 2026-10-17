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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S2M5 === "true";
const SCHOOL_SLUG = "OPTIONS_TRADING";
const MODULE_TITLE = "Credit Spreads";

const LESSONS = [
  {
    slug: "credit-spreads-construction-and-mechanics",
    title: "Credit Spreads: Construction and Mechanics",
    sortOrder: 1,
    description: "The two core credit spread structures, their P&L zones, Greek profile, margin behavior, and why defined-risk spreads are the foundational premium-selling strategy.",
    estimatedMinutes: 32,
    difficultyLevel: 3,
    conceptTags: ["credit-spread", "bull-put-spread", "bear-call-spread", "defined-risk", "premium-selling"],
    readingContent: `A credit spread is a two-leg options position where you sell one option and buy another option of the same type (both calls or both puts) on the same underlying, with the same expiration, at different strikes. The net result is a credit received — cash flows into your account when the trade opens.

This single structure — simple in construction, sophisticated in application — is the foundational premium-selling strategy. Every more complex strategy in this school (iron condors, butterflies, ratio spreads) is built from credit spread components.

---

### The Two Types of Credit Spreads

**Bull Put Spread (Put Credit Spread)**

Constructed when you have a neutral-to-bullish view or expect the underlying to stay above a specific level.

- Sell an OTM put (collect premium)
- Buy a further OTM put at a lower strike (pay premium, cap your risk)
- Net: receive a credit

Example: SPY at $550. Sell the $530 put for $2.00, buy the $520 put for $0.80. Net credit: $1.20 ($120 per spread).

The spread profits if SPY stays above $530 at expiration. Maximum profit: $120 (the credit received). Maximum loss: $880 (spread width $10 x $100 - $120 credit).

**Bear Call Spread (Call Credit Spread)**

Constructed when you have a neutral-to-bearish view or expect the underlying to stay below a specific level.

- Sell an OTM call (collect premium)
- Buy a further OTM call at a higher strike (pay premium, cap your risk)
- Net: receive a credit

Example: SPY at $550. Sell the $575 call for $1.50, buy the $585 call for $0.60. Net credit: $0.90 ($90 per spread).

The spread profits if SPY stays below $575 at expiration. Maximum profit: $90. Maximum loss: $910.

---

### The P&L Structure at Expiration

The credit spread has three zones at expiration.

**Zone 1 — Maximum profit:** underlying closes beyond the short strike in the favorable direction. Both options expire worthless. You keep the entire credit received. For a bull put spread, this is any close above the short put strike.

**Zone 2 — Partial profit:** underlying is between the short and long strike at expiration. The spread has some intrinsic value at expiration, but less than the credit received. You keep part of the credit.

**Zone 3 — Maximum loss:** underlying closes beyond the long strike in the adverse direction. The spread is fully in the money. Maximum loss = spread width - credit received. For a 10-point bull put spread that collected $1.20, maximum loss = $8.80 per spread.

**Breakeven:** short strike plus or minus credit received.

- Bull put spread: breakeven = short put strike - credit received = $530 - $1.20 = $528.80
- Bear call spread: breakeven = short call strike + credit received = $575 + $0.90 = $575.90

---

### The Greek Profile of a Credit Spread

**Delta:** positive for bull put spreads, negative for bear call spreads. The delta is smaller in magnitude than a naked short option at the same short strike because the long option provides partial delta offset.

**Theta:** positive. You are collecting time decay daily, net of the long option's theta. Smaller than a naked short option, but still positive income.

**Gamma:** negative. You are net short gamma. As the underlying moves toward your short strike, the spread accumulates directional risk. Less gamma than a naked short option, but still present.

**Vega:** negative. You are net short vega. Rising IV hurts the position; falling IV helps. The long option partially offsets, but net vega is negative because the short option has higher vega than the long.

The defining advantage over naked options: the long option caps maximum loss, reduces gamma and vega risk, and reduces capital requirements at the cost of reduced theta income.

---

### Why Spreads Instead of Naked Options

This comparison was covered in the Risk Management module. The key points for credit spread construction:

**Capital efficiency:** a 10-point bull put spread requires $1,000 of margin, regardless of the underlying price. A naked put on SPY at $550 requires far more margin. The spread allows you to run multiple positions with the same capital allocation.

**Defined risk in stress scenarios:** in a severe market decline, the long put in a bull put spread caps your loss at the spread width. A naked put in the same scenario has losses that continue to grow.

**Scalability:** because each spread uses defined, predictable capital, you can run multiple spread positions simultaneously with proper diversification.

---

### Entering the Credit Spread

Always enter both legs simultaneously as a single spread order. Never leg into a spread individually.

If you sell the short put first and the market moves before you buy the long put, you have an unintended naked short option position. Spread orders fill both legs simultaneously, eliminating leg risk.

For pricing, enter at the net mid price. Work the order down in small increments if you do not fill in 30-60 seconds. On liquid instruments like SPY, SPX, and QQQ, fills near the mid are common during regular hours.

---

### Margin and Capital Allocation

The margin requirement for a credit spread equals the spread width minus the credit received: your maximum potential loss.

For the bull put spread above:

- Width: $10
- Credit: $1.20
- Maximum loss: $8.80 per spread

Capital allocation rule: size each credit spread so that maximum loss represents no more than 2-3% of account capital.

For a $50,000 account, 2% risk is $1,000. At $880 maximum loss per spread, one contract fits inside the rule. Two contracts would exceed it.`,
  },
  {
    slug: "strike-and-expiration-selection-for-credit-spreads",
    title: "Strike and Expiration Selection for Credit Spreads",
    sortOrder: 2,
    description: "How to choose credit spread strikes and expirations using delta, IVR, spread width, credit quality, and the expected move.",
    estimatedMinutes: 34,
    difficultyLevel: 3,
    conceptTags: ["credit-spread", "strike-selection", "expiration-selection", "delta", "expected-move", "trade-planner"],
    readingContent: `The strike and expiration you select for a credit spread determine your probability of profit, your credit received, your maximum loss, and your gamma risk profile. These choices are not arbitrary — they follow directly from the delta probability framework and the theta acceleration curve established in prior modules.

---

### Strike Selection: The Delta Framework

The short strike delta is the primary driver of trade characteristics. Use the delta to select strikes rather than choosing by premium amount or arbitrary distance from the current price.

**What different short strike deltas produce:**

| Short Delta | Approx. POP | Net Credit | Gamma Risk |
| --- | --- | --- | --- |
| 0.10 | ~90% | Low | Very low |
| 0.20 | ~80% | Moderate | Low |
| 0.30 | ~70% | Good | Moderate |
| 0.40 | ~60% | High | Elevated |

**The EdgeFlow tiers:**

- Conservative: 0.20-0.30 delta short strike
- Balanced: 0.30-0.40 delta short strike
- Aggressive: 0.40-0.50 delta short strike

For new credit spread traders, start at the Conservative tier. The win rate is approximately 75-80%, the premium is meaningful but not so high that it tempts you to take on excess risk, and the gamma profile is manageable.

Avoid deep OTM spreads except in specific high-IV circumstances. A 90% win rate sounds compelling until a few maximum losses on thin-premium spreads erase months of income.

---

### The Width of the Spread

The spread width affects capital efficiency and P&L ratio.

**Narrow spread:**

- Lower maximum loss
- Lower credit collected
- Easier for small accounts
- More sensitive to commissions and bid/ask impact

**Wide spread:**

- Higher maximum loss
- Higher credit collected
- More margin per contract
- Requires stricter sizing

The standard approach for SPY and SPX: use 5-10 point spreads for precise risk management, and wider spreads only when IV is high enough and the credit justifies the capital.

The rule: the credit received should generally be at least 25-30% of the spread width. A 10-point spread collecting only $0.80 does not provide enough cushion relative to maximum loss.

---

### Expiration Selection

The optimal entry range for credit spreads is often 21-45 DTE, with 30-35 DTE as the sweet spot.

Why not shorter?

- Higher gamma risk per dollar of premium
- Less time to recover if the underlying initially moves adversely
- More daily monitoring required

Why not longer?

- Theta decay is slower
- More exposure to large moves over a longer window
- Capital is tied up longer

The 30-35 DTE zone provides meaningful theta, manageable gamma, and a practical monthly income cycle.

---

### The Complete Selection Process

**Step 1:** Check IVR. If IVR is below 20%, premium-selling conditions are poor. Above 30%, proceed. Above 50%, conditions are favorable. Above 70%, strongly favorable.

**Step 2:** Identify the 30-35 DTE expiration. On SPX or SPY, this is typically the weekly or monthly expiration closest to that window.

**Step 3:** Select the short strike using delta. For a bull put spread, find the put with delta closest to 0.25, or 0.20 for Conservative tier.

**Step 4:** Select the long strike. Go 5-10 points further OTM, then confirm the net credit is strong enough relative to spread width.

**Step 5:** Confirm the position fits your capital allocation rule.

**Step 6:** Enter as a single spread order at the net mid price.

The Smart Strike Selector in the EdgeFlow Options Planner completes these steps automatically based on your selected tier. Use it to verify your manual selection, and when they differ, understand why.

---

### The Expected Move as a Sanity Check

Before entering any credit spread, compare the short strike to the expected move.

Expected move = Underlying x IV x sqrt(DTE / 365)

SPY at $550, IV = 18%, 30 DTE:

Expected move = $550 x 0.18 x sqrt(30 / 365) = about +/-$28.30

Short put strike at $530:

$550 - $530 = $20 below current price. The expected move is +/-$28.30. Your short strike is inside the expected one-standard-deviation move.

This is acceptable. The 0.25 delta strike will often be inside the expected move. But you should know that this is a deliberate choice for more premium, not an oversight.

For Conservative tier, the short strike is more often near or outside the expected move. That is the trade-off: lower premium for higher probability.`,
  },
  {
    slug: "managing-credit-spreads-through-expiration",
    title: "Managing Credit Spreads Through Expiration",
    sortOrder: 3,
    description: "The three exit rules, daily monitoring checklist, scenario responses, and monthly cycling process for systematic spread management.",
    estimatedMinutes: 34,
    difficultyLevel: 3,
    conceptTags: ["credit-spread", "position-management", "profit-target", "stop-loss", "expiration-cycle"],
    readingContent: `Entering a credit spread is straightforward. Managing it through the life of the trade — making the right decisions at each inflection point — is where the discipline that separates profitable from unprofitable premium sellers lives.

This lesson covers the management rules from entry to close, including the decision framework for every scenario you will encounter.

---

### The Three Exit Rules

Every credit spread should have three exits defined before the position opens.

**Exit Rule 1 — Profit target: close at 50% of maximum credit.**

If you collected $1.50, close the spread when it can be bought back for $0.75.

Why 50% and not hold for the full credit?

Because the remaining 50% of income requires holding through more time and more gamma risk. Capturing 50% of credit and redeploying capital often produces better annualized returns with lower risk than holding each position to expiration.

Set this as a GTC buy-to-close order immediately after the opening fill.

**Exit Rule 2 — Stop loss: close at 2x the credit received.**

If you collected $1.50, close the spread if it is worth $3.00. Some traders prefer a tighter 1.5x stop.

The stop loss converts the strategy from "high win rate but occasional catastrophic loss" into a controlled expectancy model.

Without a stop, a few maximum losses can erase many winning trades. With a stop, losses remain inside the planned distribution.

**Exit Rule 3 — Time stop: close at 21 DTE.**

If neither profit target nor stop loss has been hit by 21 DTE, close the position.

At 21 DTE, gamma has increased substantially. The remaining premium usually does not compensate for the accelerating risk in the final weeks.

---

### What to Watch Daily

**Current spread value vs. exits.** The spread value should generally decline as time passes and IV normalizes. If it rises, investigate why.

**Delta of the position.** A bull put spread that was +0.25 delta at entry may become +0.50 delta if the underlying falls toward the short put. That means the position is now carrying more directional risk.

**DTE remaining.** Track the countdown. Set alerts at 21 DTE and again inside the final 10 DTE if you are still in the trade.

**Underlying price relative to strikes.** The short strike is the key level. Know how far price is from it.

---

### Scenarios and Responses

**Scenario A: Position hits 50% profit before 21 DTE.**

Close. Log the trade. Look for the next high-quality setup. This is the ideal outcome. Treat it as routine.

**Scenario B: Spread value rises to 2x credit.**

Close immediately. Do not hope for a reversal. The loss is planned. The strategy edge shows over many trades, not one trade.

**Scenario C: 21 DTE arrives and the position is partially profitable.**

Close and redeploy. Do not extend the trade because it feels close.

**Scenario D: Underlying rapidly moves toward the short strike before the stop hits.**

Evaluate whether conditions changed. If the move is catalyst-driven or invalidates the original thesis, consider closing early at a smaller loss.

This is management before the stop, not moving the stop.

---

### The 21-Day Calendar

For a systematic premium-selling book, the monthly cycle works like this:

**Day 1-3 of the month:** open positions at 30-35 DTE. Review market conditions, IVR, and strikes.

**Days 4-14:** positions work through the early theta decay period. Monitor but avoid over-adjusting.

**Days 15-21:** many positions approach 50% profit. Close winners. Review remaining positions against the 21 DTE time stop.

**Days 22-28:** close aging positions and open the next cycle.

This cadence produces a repeatable monthly process. The Trade Journal tracks monthly P&L, win rate, average credit, and average days held so the system can be evaluated over time.`,
  },
  {
    slug: "adjusting-and-rolling-credit-spreads",
    title: "Adjusting and Rolling Credit Spreads",
    sortOrder: 4,
    description: "How to roll credit spreads, when rolling is legitimate risk management, and when it is just avoiding a planned loss.",
    estimatedMinutes: 36,
    difficultyLevel: 4,
    conceptTags: ["credit-spread", "adjustments", "rolling", "defense", "risk-management"],
    readingContent: `A well-disciplined premium seller closes losing positions at the stop loss and moves on. But there are situations — specific, defined circumstances — where adjusting or rolling a position is more appropriate than closing it outright.

Understanding when rolling makes sense and when it is a rationalization for not following your plan is one of the most important judgment calls in options management.

---

### Rolling: The Mechanics

A roll is a simultaneous close of the current position and open of a new position at a different strike, expiration, or both.

**Rolling out in time:** close the current spread and open a new spread at the same strikes but a later expiration. This extends the duration of the trade and typically collects additional credit.

**Rolling down for a bull put spread:** close the current spread and open a new spread at lower strikes. This moves the short strike farther from current price.

**Rolling out and down:** move to a later expiration and lower strikes. This is the most common adjustment for a bull put spread that is losing money.

---

### When Rolling Makes Sense

**Condition 1: You can roll for even or a credit, and the position stays within risk limits.**

If the spread has moved against you but has not hit the stop, and you can move farther away without increasing total risk beyond your rules, rolling may make sense.

This roll only makes sense if:

- The new position fits your capital allocation
- You genuinely believe the underlying will stabilize or recover
- The roll does not simply postpone an inevitable full loss

**Condition 2: The position is near 21 DTE with modest unrealized losses, but not at the stop.**

Rather than accepting the time stop at a loss, rolling to the next expiration may be reasonable if you can do it for a credit or even money. The new expiration should give meaningful time, not just recreate the same problem.

---

### When Rolling Is a Mistake

Rolling is a mistake when the position has already hit or exceeded the stop loss. The stop exists for a reason. Rolling after the stop is not adjustment; it is doubling down.

Rolling is also a mistake when you can only roll for a debit that increases total risk beyond your position limit.

The most common misuse is psychological: rolling to avoid accepting a loss. The trade is losing. Rolling creates the feeling of doing something and delays the accounting of the loss. But the loss already happened economically.

The discipline test:

**If I did not already have this position, would I enter the new position today?**

If the answer is no, do not roll.

---

### The Credit Received vs. Risk Taken Analysis

Before rolling, calculate the new position's total economics.

Starting position:

- $530/$520 bull put spread
- $1.20 credit
- Maximum loss $8.80

Current situation:

- Spread worth $2.50
- Unrealized loss $1.30

Proposed roll:

- Close for $2.50
- Open $510/$500 bull put spread at 30 DTE for $1.50 credit

Total economics:

- Original credit: $1.20
- Loss on close: $2.50
- New credit: $1.50
- Net: $0.20 credit overall
- New maximum loss: $8.50
- Total maximum risk: $1.30 realized loss + $8.50 new max loss = $9.80

Compare that to simply closing the original for a $1.30 loss. The roll adds $8.50 of new maximum risk to recover $0.20 net credit.

The honest roll analysis often shows that rolling adds more risk than it recovers in credit. This does not mean rolling is never appropriate. It means the decision requires rigor, not hope.

---

### Practical Rules for Spreads

1. Enter at 30-35 DTE.
2. Use a 0.20-0.30 delta short strike for Conservative/Balanced tier.
3. Set a GTC profit target at 50% of credit.
4. Set a stop at roughly 2x credit received.
5. Close at 21 DTE if neither exit has triggered.
6. Review positions daily for delta drift and strike proximity.
7. Roll only if the new position is attractive on its own.
8. Never remove a stop loss to avoid a loss.

These rules, followed consistently across many trades, produce the statistical edge that the volatility risk premium promises.

Credit spreads are the foundation. Everything ahead — iron condors, butterflies, calendars, and more complex structures — is built on this foundation. Master the spread first. Then the more complex structures become natural extensions rather than new disciplines.`,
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
    ["credit-spreads-bull-put", 5],
    ["credit-spreads-bear-call", 6],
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
  console.log("Loading S2-M5 Credit Spreads content...\n");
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

  console.log(`\nDone. ${LESSONS.length} core credit spread lessons loaded.`);
  console.log(`Published: ${SHOULD_PUBLISH ? "yes" : "no"}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
