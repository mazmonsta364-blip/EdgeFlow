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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S2M13 === "true";
const SCHOOL_SLUG = "OPTIONS_TRADING";
const MODULE_TITLE = "Portfolio Management";

const LESSONS = [
  {
    slug: "managing-a-book-of-options-positions-portfolio-greeks-and-correlation",
    title: "Managing a Book of Options Positions: Portfolio Greeks and Correlation",
    sortOrder: 1,
    description: "How to manage options positions as a book: portfolio Greeks, hidden correlation, aggregate risk caps, and regime-based posture.",
    estimatedMinutes: 42,
    difficultyLevel: 5,
    conceptTags: ["portfolio-management", "portfolio-greeks", "correlation", "position-sizing", "market-regime"],
    readingContent: `A single credit spread is a position. A collection of credit spreads, iron condors, diagonals, and 0DTE trades is a book. Managing a book is categorically different from managing individual positions. The interactions between positions, the correlation of their risks, and the aggregate Greek exposure create dynamics that do not exist when looking at any single trade in isolation.

---

### The Portfolio Greek Framework

When you have multiple positions open simultaneously, your risk is not the sum of each position's individual maximum loss. It is the sum of each position's Greek sensitivities, which interact with each other and with market movements.

**Portfolio delta** is the first concern. If you have:

- A bull put spread on SPY: +0.25 delta per contract
- A bull put spread on QQQ: +0.20 delta per contract
- A PMCC diagonal on AAPL: +0.65 delta per position

Total portfolio delta: approximately +1.10. You are carrying meaningful positive directional exposure across these three positions simultaneously. A 2% market decline affects all three positions adversely, and they are correlated. SPY, QQQ, and AAPL all move together in a broad market sell-off.

**Portfolio theta** is your daily income. Sum the theta of every position:

- SPY bull put spread: +$12/day per contract
- QQQ bull put spread: +$8/day per contract
- AAPL PMCC: +$5/day per position

Total portfolio theta: +$25/day. This is your expected daily income from time passing alone, assuming no significant moves.

**Portfolio vega** is your IV sensitivity. In a portfolio of all credit spreads and condors, net vega is negative. A VIX spike hurts the whole book simultaneously. Understanding the magnitude of that exposure is critical for aggregate position sizing.

**The target profile:** at any given time, your full portfolio should have:

- Net delta: within +/- 0.30 per $10,000 of capital, or +/- 3.0 on a $100,000 account
- Net theta: between $150-$400/day per $100,000 of capital
- Net vega: no worse than -$150 per 1-point VIX rise per $100,000 of capital
- No single underlying exceeding 25% of total portfolio risk capital

---

### Correlation: The Risk That Is Not Obvious

The most dangerous form of portfolio risk is hidden correlation. Two positions that appear diversified can become highly correlated during market stress.

**Example:** you run an iron condor on SPY, a bull put spread on QQQ, and a bull put spread on the XLK technology sector ETF. These three positions appear diversified: different underlyings, different strikes, different expirations.

In a normal market, they behave somewhat independently. SPY moves 0.5%, QQQ moves 0.7%, XLK moves 0.8%. Their correlation is moderate.

In a market sell-off driven by technology weakness: SPY down 2%, QQQ down 3.5%, XLK down 4%. Suddenly all three positions are simultaneously under pressure. The correlation spiked from 0.6 to 0.95 in a stress event, which is exactly when the correlation assumption matters most.

**The practical rule:** treat all US large-cap index-correlated positions as a single risk pool in stress scenario analysis. SPY, QQQ, IWM, XLK, QQQ puts, SPX condors: in a 3%+ market move, they all move together. Size their combined exposure as if it is one position on the S&P 500.

**Genuine diversification** in an options portfolio comes from:

- Commodity exposure: GLD, CL, GC, low correlation to equity indices
- Fixed income: TLT, often negatively correlated to equities in flight-to-safety events
- Volatility products: VIX-linked strategies can offset equity positions
- International equity: lower correlation to US equity in some regimes

A portfolio with 60% equity index exposure and 40% divided between commodities, fixed income, and volatility products has genuinely different risk characteristics than a portfolio that is 100% equity-correlated.

---

### Position Sizing at the Portfolio Level

Individual position sizing, such as 2-3% maximum loss per position, addresses single-position risk. Portfolio-level sizing addresses aggregate risk.

**The 20% aggregate rule:** the total maximum loss across all open positions should not exceed 20% of account capital. If positions are correlated, as most equity index positions are, apply the correlation adjustment: treat correlated positions as having 80-100% of their individual risk adding together.

**Practical calculation for a $100,000 account:**

- Maximum per-position loss: 2% x $100,000 = $2,000
- Maximum aggregate loss: 20% x $100,000 = $20,000
- Maximum positions at full size: 10 positions
- If positions are highly correlated: reduce to 6-7 to maintain genuine $20,000 aggregate cap

**The stress-test rule:** before adding any new position, run a mental stress test.

"If the S&P 500 fell 5% right now, what would happen to my full portfolio?"

Calculate the delta loss on all positions: 5% SPX move x sum of all position deltas. If the answer is more than 8-10% of account capital, the portfolio is overleveraged for a moderate stress event.

---

### Managing the Book Through Market Regimes

The portfolio requires different configurations in different market regimes, not just individual position adjustments.

**TRENDING_UP regime:** reduce overall portfolio delta to nearer zero. In a bull trend, adding positive delta positions such as bull put spreads is tempting but creates correlation clustering. Shift more weight toward 0DTE condors, which are daily income without accumulated directional risk, and reduce the number of multi-week credit spreads open simultaneously.

**TRENDING_DOWN regime:** reduce or eliminate short put positions. The bear trend means the structural directional risk of bull put spreads is aligned with the most adverse scenario. Shift to bear call spreads, reduce total portfolio size, and increase cash reserves.

**RANGING regime:** full deployment of iron condors and credit spreads is appropriate. This is the regime the book is designed for. Run at near-full position count.

**HIGH_VOLATILITY regime:** reduce position count to 30-50% of normal. Widen strikes significantly by using lower-delta short strikes. The premium appears attractive but the gamma risk is elevated. Overcrowding the book in a high-volatility environment creates aggregate risk that exceeds the apparent income opportunity.

The EdgeFlow regime classification, displayed in the Market Snapshot panel, is the primary signal for portfolio-level posture decisions. Review it at the start of each trading week and adjust the book configuration accordingly.`,
  },
  {
    slug: "hedging-an-options-portfolio-the-tools-and-when-to-use-them",
    title: "Hedging an Options Portfolio: The Tools and When to Use Them",
    sortOrder: 2,
    description: "A practical hedge toolkit: long puts, VIX calls, futures delta hedges, and calendars, including when each tool fits the book's risk.",
    estimatedMinutes: 40,
    difficultyLevel: 5,
    conceptTags: ["portfolio-management", "hedging", "long-puts", "vix-calls", "futures", "calendar-spreads"],
    readingContent: `A fully deployed premium-selling book is net short gamma and net short vega. In a severe market sell-off, the book's losses accelerate from gamma and the losses are amplified by rising IV increasing the value of the short options. Hedging addresses this specific vulnerability by adding positions that gain value when the book loses value, smoothing the aggregate P&L curve without eliminating the income-generating potential.

---

### Why Hedge at All

Some systematic traders do not hedge. Their approach: size positions conservatively enough that the worst realistic scenario produces a drawdown they can withstand, collect the long-run edge, and accept the drawdown as the cost of the strategy.

This is a valid approach for well-capitalized traders with genuine risk tolerance and the emotional discipline to hold their process through a 15-20% drawdown month. For most traders, including those who say they can handle it until they experience it, explicit hedges provide several benefits:

**Psychological capital.** A hedge that limits the worst-case drawdown allows the trader to continue executing the income strategy through adverse markets rather than abandoning it at the worst possible time.

**Mathematical expectation.** The cost of a hedge reduces the expected income of the book. But if the hedge prevents account-destroying losses that would otherwise cause the trader to stop trading or take on excessive recovery risk, the hedge's expected value is positive even when its direct P&L is negative.

**Regulatory and account constraints.** Portfolio margin accounts have specific Greek exposure limits that can trigger margin calls in high-volatility environments. A hedge reduces portfolio Greek exposure and provides buffer against margin call risk.

---

### Hedge Tool 1: Long SPX/SPY Puts

The most straightforward hedge for a net long equity delta book.

**Construction:** buy OTM SPX puts at a 0.10-0.15 delta strike, at 60-90 DTE, sized to offset 40-60% of the portfolio's positive delta.

**Cost:** the put premium paid. This is a direct cost against the portfolio's theta income. In low-IVR environments, puts are cheap relative to their protection value. In high-IVR environments, when you most want protection, puts are expensive. The cost of hedging rises precisely when protection is most needed.

**The rolling hedge:** rather than buying a single large put, roll a rolling put position: always maintaining 60-DTE OTM puts, rolling them forward when they reach 30 DTE. This creates a continuous protection program at a defined monthly cost.

The cost of the rolling put hedge as a percentage of income: approximately 10-20% of the monthly theta income from the book. For a book generating $2,000/month in theta income, the hedge costs approximately $200-$400/month. The question is whether the protection provided by the hedge is worth that cost. For most traders managing a serious income book, it is.

---

### Hedge Tool 2: Long VIX Calls

VIX calls gain value when volatility spikes, precisely when a premium-selling book's short vega exposure is being hurt. They are a direct hedge against the vega risk of a short gamma book.

**Construction:** buy OTM VIX calls at a 0.15-0.20 delta strike with 30-60 DTE. VIX options settle to the VIX futures price, not the spot VIX, so account for this when sizing.

**The correlation:** in significant market sell-offs, VIX typically spikes 5-15 points from its baseline. A VIX call with a 0.15 delta that costs $0.80 can be worth $5-$15 when VIX moves from 18 to 30. That is a 6-19x return on the hedge investment that offsets significant losses in the short vega portfolio.

**The carry cost:** VIX options have negative carry in normal markets. They decay from theta while VIX remains calm. In a quiet market, VIX calls expire worthless. This cost must be budgeted as a percentage of the income book's returns.

**Sizing:** the hedge should offset approximately 50% of the portfolio's vega loss at a 10-point VIX spike. If portfolio vega loss at +10 VIX is $5,000, the VIX calls should be sized to gain $2,500-$3,000 on the same move.

---

### Hedge Tool 3: Futures Short as Delta Hedge

When the portfolio's net delta drifts significantly positive from accumulated bull put spreads or PMCC positions, shorting ES or MES futures can neutralize the delta cheaply.

**The advantages of futures as delta hedge:**

- No premium cost, because futures have no theta
- Large notional coverage per contract
- Immediate execution and nearly 24-hour availability

**The trade-off:** the short futures position caps upside from a market rally. The delta hedge that protects against a decline also reduces gains from a rise. For a dedicated income trader who does not need directional upside, this is acceptable. For a trader running some long positions alongside the income book, the uncapped upside of the long positions may be more valuable than the delta protection.

**Application:** if portfolio delta drifts to +5.0 and the target is +/- 1.5, short 3-4 MES contracts to reduce delta by approximately 3.5. Monitor and adjust as market moves change the portfolio's delta.

---

### Hedge Tool 4: Calendar Spreads as Vega Hedges

A calendar spread is net long vega. Adding a calendar spread to a portfolio of condors and credit spreads, which are all net short vega, partially offsets the portfolio's vega exposure.

**Construction:** enter a calendar spread at a strike approximately equal to the portfolio's primary risk center, often ATM or slightly OTM. The long-dated leg collects vega; the short-dated leg reduces the net cost.

**The benefit:** the calendar earns theta income while being long vega. It is a natural hedge that partially offsets short vega risk without requiring the pure cost of long puts or VIX calls.

**Limitation:** calendar spreads have their own management requirements and directional sensitivities. A full calendar position on SPX requires the monitoring overhead of any other multi-leg spread. Adding calendars as a vega hedge works well for traders who are already comfortable running calendar positions.

---

### Choosing Your Hedge Approach

The right hedge depends on what risk you are most concerned about:

| Primary Risk | Preferred Hedge |
|---|---|
| Large directional decline | Long OTM puts on SPX/SPY |
| Volatility spike | Long VIX calls |
| Delta drift | Short MES futures |
| Vega exposure | Calendar spreads |
| All of the above | Rolling put program + VIX calls at 10-15% of income |

The hedge program does not need to cover all risks perfectly. It needs to make the worst realistic scenario survivable. An unhedged premium book in a 2020-style March event can lose 50-80% in a single month. The same book with a rolling put program and VIX calls in place might lose 20-30%. Painful, but recoverable. That difference is the entire value of the hedge program.`,
  },
  {
    slug: "performance-review-metrics-and-how-to-improve-your-edge-over-time",
    title: "Performance Review Metrics and How to Improve Your Edge Over Time",
    sortOrder: 3,
    description: "The metrics and monthly review loop that turn strategy knowledge into a continuously improving trading process.",
    estimatedMinutes: 42,
    difficultyLevel: 4,
    conceptTags: ["portfolio-management", "performance-review", "expected-value", "win-rate", "drawdown", "trading-process"],
    readingContent: `The options strategies covered across School 2 have statistical edge in specific conditions. That edge is not guaranteed and not constant. It degrades without review, erodes when applied outside appropriate conditions, and improves when systematic analysis identifies what is working and what is not. Performance review is the mechanism that converts a set of strategies into a continuously improving trading system.

---

### The Core Performance Metrics

**1. Win rate by strategy.**

Track wins and losses separately for each strategy type: bull put spreads, bear call spreads, iron condors, iron butterflies, 0DTE condors, and so on.

A win rate significantly below the delta-implied probability, such as winning 55% on a strategy with 70% theoretical win rate, signals either bad market timing, poor strike selection, or execution discipline issues. Identify which.

A win rate significantly above theoretical probability suggests your setup selection is adding genuine alpha. You are picking trades with better-than-random conditions. Identify why and replicate it.

**2. Average win vs. average loss.**

For a strategy to be profitable, the relationship between average win size and average loss size must align with the win rate.

For a bull put spread with 70% win rate:

Expected P&L per trade = (0.70 x avg win) - (0.30 x avg loss)

If average win is $120 and average loss is $380: Expected = (0.70 x $120) - (0.30 x $380) = $84 - $114 = -$30. Negative expected value despite a 70% win rate.

Why this happens: holding losers past the stop and cutting winners early. The classic behavioral pattern inverts the win/loss ratio to produce negative expected value from a theoretically positive strategy.

**3. Maximum drawdown and drawdown duration.**

The maximum peak-to-trough loss in equity over any rolling period. This is the metric that tells you whether the strategy is survivable in adverse conditions.

Target: maximum drawdown under 15% on the premium-selling book, excluding hedges. If a hedge program is in place, target under 10%.

Drawdown duration matters as much as magnitude. A 15% drawdown recovered in 3 weeks is very different from a 15% drawdown that takes 6 months to recover. Long drawdown durations typically indicate a structural flaw in the strategy or a regime mismatch that was not corrected quickly enough.

**4. Theta-to-risk ratio.**

Monthly theta income earned as a percentage of total capital at risk. This measures capital efficiency of the income strategy.

Target: 1.5-3% monthly theta income on total capital deployed in the income book. A $50,000 income book should generate $750-$1,500/month in expected theta income. Below 1% suggests the book is too conservatively positioned. Above 3.5% suggests the book is too aggressively positioned.

**5. IVR at trade entry.**

Track the IVR at entry for every position. After 50+ trades, calculate average IVR at entry for winning trades vs. losing trades.

If winning trades were entered at IVR 55+ and losing trades at IVR 32 on average, the data confirms what the theory suggests: higher-IVR entries have better outcomes. This finding, derived from your own trading data, should reinforce entering only above IVR 40 and avoiding low-IVR entries.

---

### Monthly Review Protocol

At the end of each month, before opening any new positions for the next month:

**1. Calculate monthly net P&L.** What did the book earn, net of all losses, commissions, and hedge costs?

**2. Compare to expected theta income.** If expected theta was $2,000 and actual net P&L was $800, identify where the gap came from. Were stops violated? Were positions held past 21 DTE? Were condors entered on trend days?

**3. Review every losing trade.** For each position that hit its stop or produced a loss, answer:

- Was this a trade that followed all rules but had an adverse outcome? Acceptable. The expected loss rate means some losses occur even with perfect execution.
- Was this a trade where a rule was violated? Not acceptable. Identify which rule and why it was violated.

**4. Identify the month's best performing strategy and regime alignment.** Which strategy performed best? Was it in the right regime? Can you identify the specific market conditions that made it work?

**5. Adjust position count or sizing for next month based on regime forecast.** If the regime is shifting to trending, reduce condor count. If IVR is entering a favorable range, increase position size slightly. Make these adjustments based on analysis, not on wanting to recover from a bad month.

---

### The Improvement Loop

Trading edge is not static. It improves or degrades based on what you do with information. The improvement loop has four stages:

**Stage 1 - Execute.** Trade the strategy according to the rules. Complete journal entries for every position.

**Stage 2 - Measure.** Track the core metrics after every 20-30 trades. Do not evaluate after 5 trades. The sample size is insufficient to draw conclusions.

**Stage 3 - Analyze.** When metrics diverge from theoretical expectations, find the cause. Is the win rate below expected? Check whether entries are happening in appropriate regimes. Is average loss exceeding average win? Check stop adherence and position closing discipline.

**Stage 4 - Adjust.** Make one specific, testable adjustment to the strategy. Change one parameter at a time. If you change strike delta and expiration range simultaneously, you cannot determine which change improved results. Examples of valid adjustments: raise the minimum IVR threshold from 30 to 45; tighten the 0DTE condor strikes from 0.15 delta to 0.12; move the profit target from 50% to 45% of credit.

Run the adjusted strategy for another 30 trades. Measure again. If the metric improved, keep the adjustment. If it did not, revert.

This is the scientific method applied to trading. It is slow: 30 trades at 2 per week is 15 weeks of data. But it produces genuine, measurable improvement rather than random changes driven by recent performance frustration.

---

### School 2 Complete: What You Now Know

School 2 has covered the complete professional options trading curriculum:

**Options pricing, Module 1:** Black-Scholes, intrinsic vs. extrinsic, what moves prices.

**Risk management, Module 2:** defined vs. undefined risk, probability, assignment, settlement, pin risk, the risk-first framework.

**The Greeks in full, Module 3:** delta, gamma, theta, vega, rho, mathematically and practically.

**Implied volatility and the surface, Module 4:** IV mechanics, the risk premium, the skew, the term structure.

**Every major strategy, Modules 5-12:** credit spreads, debit spreads, iron condors, iron butterflies, calendars, diagonals, ratio spreads, broken wing butterflies, earnings strategies, 0DTE.

**Portfolio management, Module 13:** book-level Greek management, correlation, hedging, performance metrics, the improvement loop.

A student who has read, understood, and practiced every module in School 2 has the options education that most professional traders acquire over years of expensive, trial-and-error learning.

School 3 -- Futures Trading -- applies the same systematic approach to futures: ES, NQ, CL, and GC contracts, session analysis, futures-specific risk management, and the integration of futures into a complete trading portfolio alongside options positions.`,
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

async function keepExistingPortfolioLessons(moduleId) {
  const supplemental = [
    ["portfolio-position-sizing", 4],
    ["portfolio-hedging", 5],
    ["portfolio-review-and-adjustment", 6],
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
  console.log("Loading S2-M13 Portfolio Management content...\n");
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

  await keepExistingPortfolioLessons(module.id);

  console.log(`\nDone. ${LESSONS.length} core portfolio lessons loaded.`);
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
