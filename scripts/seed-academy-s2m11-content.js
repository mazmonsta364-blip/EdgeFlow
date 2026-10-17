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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S2M11 === "true";
const SCHOOL_SLUG = "OPTIONS_TRADING";
const MODULE_TITLE = "Earnings Strategies";

const LESSONS = [
  {
    slug: "reading-earnings-reports-for-options-traders",
    title: "Reading Earnings Reports for Options Traders",
    sortOrder: 1,
    description: "The earnings report metrics that actually move stocks, and the pre-earnings checklist options traders need before choosing a strategy.",
    estimatedMinutes: 38,
    difficultyLevel: 4,
    conceptTags: ["earnings", "financial-statements", "eps", "guidance", "free-cash-flow", "fundamental-analysis"],
    readingContent: `Earnings announcements are the single largest source of single-day moves in individual stocks. They are also the event around which options traders have the most clearly defined edge opportunities -- and the most clearly defined risk of IV crush destroying profitable positions. Reading earnings reports correctly is the prerequisite for trading them.

---

### What an Earnings Report Contains

A quarterly earnings report, the 10-Q, later formalized in the 10-K for annual filings, is filed with the SEC and released to the public. The release is typically after market close or before market open on the announcement date. The report contains:

**Income statement figures:**
- Revenue, the top line: what the company brought in
- Gross profit and gross margin: efficiency of core operations
- Operating income: profitability from the business itself
- Net income and EPS, earnings per share: the bottom-line number

**Balance sheet snapshot:**
- Cash and equivalents: the company's financial cushion
- Total debt: leverage level
- Working capital: short-term financial health

**Cash flow statement:**
- Operating cash flow: cash the business actually generates
- Free cash flow: operating cash flow minus capital expenditures, the clearest measure of the company's cash generation

**Guidance:** management's forward-looking statements about the next quarter or fiscal year. Revenue guidance, EPS guidance, and margin expectations.

**Conference call:** follows the report. Management explains results and takes analyst questions. Material information is often disclosed here: changes in tone, revised outlooks, commentary on competitive dynamics.

---

### The Numbers That Move Stocks

For options traders, the specific earnings metrics that drive post-announcement price moves are:

**EPS vs. consensus estimate.** The single most important comparison. Analysts publish estimates before earnings. The company reports actual EPS. The gap -- beat or miss -- drives the immediate reaction.

Beat by $0.10 on a $1.00 estimate = 10% surprise. Generally bullish.

Miss by $0.05 on a $1.00 estimate = -5% surprise. Generally bearish.

But raw EPS comparison is not sufficient. The market prices in expected beats. A company that consistently beats by $0.05 will often have that $0.05 beat priced into the options before the report. When the actual beat is $0.05, the stock may not move at all.

**Revenue vs. estimate.** Investors increasingly watch revenue closely because revenue reflects actual business momentum. EPS can be affected by buybacks, tax management, and accounting choices. A revenue miss can trigger sharp declines even when EPS beats.

**Guidance vs. consensus.** This is often the most important driver of post-earnings moves, particularly for growth stocks. If current-quarter EPS beats by $0.10 but the company guides next quarter lower by $0.20, the stock can fall despite the beat. The market prices future expectations, not past results.

**Margin trajectory.** Gross margin expanding quarter-over-quarter signals improving unit economics. Compressing gross margins, even with revenue growth, signal cost pressure or pricing power loss. For high-multiple growth stocks, margin compression is particularly bearish because it threatens the earnings estimates that justify the valuation.

**FCF vs. net income.** Wide divergence between free cash flow and net income can signal accounting aggressiveness. A company reporting strong net income but weak free cash flow is generating paper profits but not cash. That is concerning for long-term sustainability.

---

### Identifying the Highest-Impact Metrics Per Company

Not every metric matters equally for every company. Part of pre-earnings analysis is identifying which metrics are most closely watched for that specific company.

**High-growth SaaS companies:** revenue growth rate and net revenue retention matter most. EPS is often negative. Investors are watching whether the company is growing fast enough to justify its valuation multiple.

**Mature value companies:** EPS and free cash flow yield are primary. Revenue growth is secondary. Investors want to see efficient cash generation, not necessarily rapid top-line growth.

**Consumer companies:** same-store sales growth, comparable sales, or similar volume metrics alongside margin. A retail company that beats EPS through cost cuts but shows declining sales volume is signaling demand problems.

**Technology hardware:** gross margins are critical. Semiconductor companies with declining gross margins are being squeezed on pricing or facing cost increases. Both threaten future EPS growth.

**Banks:** net interest margin and loan growth. Banks earn on the spread between what they pay for deposits and what they charge for loans. NIM expansion is bullish; compression is bearish.

Knowing which metric a company is valued on, and therefore which one the market will react to most strongly, requires sector knowledge. Use the EdgeFlow signal engine's fundamental context alongside your own research when trading earnings on specific companies.

---

### The Pre-Earnings Checklist for Options Traders

Before building any options position around an earnings event:

**1. Confirm the earnings date and time.** Is it after close or before open? This determines which expiration covers the announcement. An option expiring the Friday before a Tuesday after-close announcement does not cover the earnings event.

**2. Check the implied move.** The options market prices in a specific expected move for earnings. Calculate it from the straddle price at the expiration covering earnings. This is the priced-in move. Your strategy needs to account for it.

**3. Identify the key metrics.** What does this company trade on? Revenue growth? Margins? Guidance? Where is the consensus estimate for the key metric?

**4. Review the last 4-8 quarters of actual vs. estimated results.** What is the company's beat/miss history? Companies that consistently beat by a small amount have likely had that behavior priced in. Companies with a history of large surprises have higher earnings uncertainty.

**5. Check institutional positioning.** Are large holders known to be reducing positions before earnings? Dark pool prints showing institutional selling before earnings can signal informed pessimism. This data is available in the Market Movers Intelligence module.

**6. Select the appropriate strategy.** The strategy depends on your earnings view:

- Expecting a large move in either direction: long straddle or strangle
- Expecting the stock to stay within the implied move: short straddle or iron condor
- Expecting a specific directional move larger than the implied move: long call or put spread
- Wanting to collect IV crush premium with defined risk: short straddle or condor with defined wings

The checklist is the professional approach. Entering an earnings options position without completing it is trading on incomplete information.`,
  },
  {
    slug: "implied-move-vs-actual-move-the-earnings-volatility-trade",
    title: "Implied Move vs. Actual Move: The Earnings Volatility Trade",
    sortOrder: 2,
    description: "How to compare the options market's priced-in earnings move against historical realized moves, then decide whether buying or selling volatility has the edge.",
    estimatedMinutes: 42,
    difficultyLevel: 4,
    conceptTags: ["earnings", "implied-move", "actual-move", "iv-crush", "volatility-risk-premium"],
    readingContent: `Every earnings announcement has a priced-in expected move embedded in the options market. This implied move, derived from the straddle price, represents what options buyers are paying for in terms of uncertainty. The relationship between the implied move and the actual move that occurs is the central variable of every earnings options strategy.

---

### Calculating the Implied Move

The implied move for earnings is approximated by the ATM straddle price for the first expiration covering the earnings date.

**Formula:** Implied move is approximately ATM call price + ATM put price at the expiration covering earnings.

If a stock is at $150 and the earnings-covering expiration shows:

- ATM $150 call: $6.20
- ATM $150 put: $6.00
- Straddle price: $12.20

Implied move is approximately +/- $12.20, or +/- 8.1% on a $150 stock.

The market is pricing in a +/- $12.20 move as the one-standard-deviation expected range for the earnings event. About 68% of historical earnings events for this stock might be expected to result in a move within this range, though the market's pricing reflects current uncertainty, not exactly historical distribution.

**The implied move percentage:** $12.20 / $150 = 8.1%.

This percentage is your reference point for the entire earnings trade analysis.

---

### Implied Move vs. Historical Realized Moves

The most important pre-earnings research: how has this stock historically moved on earnings relative to its implied move?

Research the last 8+ quarters of actual earnings moves for the stock. Calculate the average absolute move, regardless of direction, and compare it to what the implied move was in each of those quarters.

**Three patterns emerge:**

**Pattern 1 -- Stock consistently moves less than the implied move.**

If the stock has moved an average of 4.5% over the last 8 quarters but the current implied move is 8.1%, options are systematically overpriced relative to historical realization. Selling premium is favored. The IV crush after earnings typically exceeds the actual move's impact on the options.

This is the earnings analog of the volatility risk premium: selling into earnings when implied moves consistently exceed realized moves has a structural positive expected value. Premium sellers who trade earnings specifically seek this pattern.

**Pattern 2 -- Stock consistently moves more than the implied move.**

If the stock has moved an average of 12% over the last 8 quarters against a current implied move of 8.1%, options are underpriced relative to historical realization. Buying straddles or strangles is favored. The actual move will likely exceed the premium paid.

High-volatility earnings situations, including companies with regulatory decisions, legal outcomes, or highly uncertain revenue patterns, often show this pattern. Biotech companies with FDA decisions are the extreme version: the implied move may be 15%, but the actual move can be 30%+ in either direction.

**Pattern 3 -- Stock moves approximately equal to the implied move.**

The options are priced fairly for the historical distribution. Neither buying nor selling has a clear edge from the historical comparison alone. In this case, directional analysis matters more. If you have a specific view on the outcome, express it directionally rather than with a pure volatility trade.

---

### The IV Crush Mechanism

Options IV rises significantly in the weeks before earnings as uncertainty increases. Then, immediately after the announcement, regardless of whether the stock moved up, down, or sideways, IV collapses because the uncertainty has resolved.

**The magnitude of IV crush:**

Pre-earnings IV on a major stock like AAPL might be 35-40% in the final week before earnings, even though AAPL's typical non-earnings IV is 18-22%.

Post-earnings, IV typically drops back to 18-22% within one day.

For an ATM put held through earnings:

- Pre-earnings: priced for 38% IV at $8.00
- Post-earnings: company misses slightly and stock falls 3%
- Delta gain from 3% stock decline: about +$3.00
- Vega loss from IV dropping from 38% to 20%: about -$4.50
- Net position change: about -$1.50

The option buyer was directionally right, but still lost money because the IV crush exceeded the delta gain from the directional move.

This is why buying options into earnings is difficult even when your directional view is correct. IV crush is the hurdle you must clear before profiting.

**The breakeven move for long straddle holders:** the straddle price. If you paid $12.20 for the straddle, the underlying must move more than $12.20 in either direction for the long straddle to be profitable. The IV crush typically means the straddle loses value from vega even on a significant move, requiring a move larger than $12.20 to overcome the vega loss.

---

### When Buying the Earnings Straddle Makes Sense

Despite the IV crush hurdle, buying earnings straddles has positive expected value when:

**Historical realized moves consistently exceed the implied move.** If the stock moves an average of 14% on earnings and the implied move is 8.1%, the expected profit from buying the straddle is favorable. With a track record of moves consistently exceeding the implied move, buying is mathematically defensible.

**You have a specific high-conviction directional catalyst.** If analyst research, supply chain intelligence, or product adoption data suggests a result that will significantly surprise the consensus, a long call spread or long put spread captures that view with defined risk and lower IV-crush exposure than a naked long call or put.

**The implied move is unusually low relative to historical context.** When IV has been suppressed before a high-uncertainty earnings event, perhaps because the broader market's VIX is low, the implied move may understate the company's historical earnings volatility. These are the cases where long straddles have the clearest edge.

---

### When Selling the Earnings Premium Makes Sense

**Historical realized moves consistently fall short of the implied move.** The most favorable selling scenario: the company has moved an average of 4.5% on earnings for the last 2 years, but the current implied move is 8.1%. You are selling 80%+ more IV than what historically realizes.

**IVR is at extreme levels.** When a stock's IVR is above 90% heading into earnings, the absolute level of IV premium is historically very high. Even if the stock moves significantly, the IV crush from 90th-percentile IV to normal post-earnings IV produces substantial premium decay that benefits sellers.

**You want defined-risk selling.** A short iron condor centered around the current price with wings outside the implied move provides income from IV crush while defining your maximum loss. If the stock moves within the implied move, the condor profits. If it exceeds the implied move, the wings cap your loss.

---

### The Asymmetry of Earnings Risk

One non-obvious property of earnings trades: the risk is asymmetric even when you are delta-neutral.

A short straddle on earnings collects the full premium if the stock stays exactly flat. But the average stock movement around earnings is several percent in either direction, even in boring results. The short straddle profits from moves smaller than the implied move and loses on moves larger.

The distribution of earnings moves is not normal. It has fat tails. A 15% move on earnings happens more frequently than a normal distribution would suggest. These tail events are when short straddle sellers take disproportionate losses relative to the premium they collected.

This is why the iron condor, with defined wings, is typically preferred over the naked short straddle for earnings premium selling, even at the cost of some premium. The wings cap the tail risk that the earnings distribution produces more often than expected.`,
  },
  {
    slug: "building-earnings-options-strategies-straddles-strangles-and-spreads",
    title: "Building Earnings Options Strategies: Straddles, Strangles, and Spreads",
    sortOrder: 3,
    description: "How to structure and manage earnings trades using long straddles, short strangles, directional spreads, and pre-announcement premium collection.",
    estimatedMinutes: 44,
    difficultyLevel: 5,
    conceptTags: ["earnings", "straddle", "strangle", "iron-condor", "directional-spread", "iv-crush"],
    readingContent: `The earnings options strategies covered here are not new structures. They are the same credit spreads, debit spreads, straddles, and condors from prior modules, applied specifically to the earnings event. What is different is the timing, the IV context, and the management approach. Earnings positions live and die in 24-48 hours.

---

### Strategy 1: Long Straddle: Expecting a Large Move

**When:** you believe the stock will move significantly, more than the implied move, but you are uncertain about direction. Or you have high conviction about a large directional move and prefer the straddle to a directional spread because both directions are possible.

**Construction:** buy the ATM call and ATM put at the expiration covering earnings.

**Entry timing:** 1-5 days before earnings. Not too early, because theta decay accumulates. Not the day of, because IV has peaked and you are paying maximum price for the crush.

**The critical number:** the implied move, which is the straddle price. To profit, the stock must move more than this amount in either direction.

**Management:**

- If the stock moves more than the implied move in your direction: close the winning leg for most of the gain; close the losing leg for whatever residual value remains. Do not hold both legs until expiration.
- If the stock moves exactly the implied move: you approximately break even before transaction costs.
- If the stock moves less than the implied move: the position loses. Close both legs immediately after earnings rather than holding for the remaining time value to decay further.

**The fatal mistake:** holding the straddle for days after earnings hoping for a secondary move. The IV has already crushed. The remaining position is now a low-vega, high-theta-cost position with little remaining edge.

---

### Strategy 2: Short Strangle: Expecting a Move Within Implied

**When:** you believe the stock will move less than the implied move, or that IV is significantly overpriced relative to historical realized moves.

**Construction:** sell an OTM call and OTM put at strikes outside the implied move.

Example: stock at $150, implied move +/- $12. Sell the $165 call and $135 put, both outside the +/- $12 range, for the expiration covering earnings.

**The edge:** if the stock moves less than $15 in either direction, you keep the premium. IV crush after earnings benefits both short options regardless of the stock's move.

**Risk:** the short strangle is undefined risk on both sides. If the stock moves $25 or $30, losses are large. This is a naked short position on both sides.

**The conservative version:** use an iron condor instead of a naked strangle. Sell the $165 call and $135 put, buy the $175 call and $125 put as wings. Define your maximum loss. Collect less premium but eliminate the tail risk.

**Management:**

- If the stock stays within the strangle strikes: IV crushes, the position decays rapidly. Close for 50-70% of the credit received on the day after earnings.
- If the stock moves to one of the short strikes: close the threatened side immediately. Do not hold a naked short option through uncertainty after earnings.
- Close the full position within 1-3 days of earnings regardless. The IV crush has occurred; the remaining premium usually does not justify holding.

---

### Strategy 3: Directional Spread: Strong Directional View

**When:** you have a high-conviction view on the direction of the earnings move, not just that it will be large, but specifically which way.

**Construction:** a debit call spread for bullish views or debit put spread for bearish views, using the expiration covering earnings.

Example, bullish: stock at $150, you expect a strong beat. Buy the $155 call and sell the $165 call. Net debit: $3.50.

**The advantage over a naked long call:** the short call at $165 partially offsets the vega exposure. If the stock rises to $158 but IV crushes, the loss from IV crush on the long call is partially offset by the gain from the short call's value falling. The spread is less sensitive to IV crush than the naked option.

**The trade-off:** maximum profit is capped at $165, the short strike. If the stock gaps to $180, you still cap out at $10 per spread, or $1,000, minus the debit.

**Entry:** typically the week before earnings, at 7-14 DTE on the expiration covering the announcement.

**Management:**

- If the move goes in your direction: close when the spread reaches 60-80% of maximum value. Do not hold for the final 20-40% of max profit. Gamma risk near the short strike is high in the final days.
- If the move goes against you: the debit is the maximum loss. Close the position after earnings and redeploy.

---

### Strategy 4: Pre-Earnings Premium Collection

**When:** you want to sell the IV expansion that occurs in the final 2-5 days before earnings without being exposed to the announcement itself.

**Construction:** sell a short-dated credit spread or iron condor at the expiration just before earnings, not the one covering earnings. Close the position before the announcement.

Example: earnings on a Tuesday after close. Sell a Friday-expiring iron condor on the preceding Wednesday. Close Thursday before close.

**The edge:** you are selling the final days of IV expansion before earnings. If the stock stays approximately flat between Wednesday and Thursday, the position decays normally and benefits from any IV compression from profit-taking by other traders.

**The risk:** you must close before the earnings announcement. Any position left open through the announcement is exposed to the full gap risk. This is a management-critical strategy. The time stop, close before announcement, is non-negotiable.

---

### The 24-Hour Rule for Earnings Positions

Earnings options positions are not managed like monthly premium-selling positions. They live in a 24-48 hour window.

**The rule:** all earnings options positions, except pre-announcement premium collection, are evaluated and largely resolved within 24 hours of the announcement. After the announcement:

1. IV crush has occurred, so the primary risk and reward driver is gone
2. The stock has moved, so the directional outcome is largely determined
3. Remaining time premium is thin and decaying rapidly

Hold earnings positions for more than 2-3 days after the announcement only in specific circumstances, such as a directional move that is still developing and a position still accumulating value. The default is: evaluate within 24 hours, close within 48 hours.

---

### Integrating Fundamental Analysis With Options Construction

The earnings strategies above require knowing which strategy matches the fundamental situation. The connection between Module 11's reading material and trade construction is direct:

- Company with a history of revenue beats on strong product demand: directional call spread before earnings
- Company with consistent IV overpricing, where implied move exceeds historical realized: iron condor for IV crush
- Company with high uncertainty, such as regulatory decision, major product launch, or guidance reset: long straddle, sized for a potential 2x implied move
- Dominant company with predictable business, such as utilities or mature consumer staples: pre-earnings IV collection, closed before announcement

The School 2 curriculum has given you the volatility framework. School 1 gave you the financial statement foundation. This module is where they integrate into a complete earnings trade construction process: options mechanics applied to fundamental analysis applied to specific market events. That integration is the professional approach.

Module 12 -- 0DTE Strategies -- is the final options mechanics module before the portfolio management module that closes School 2. 0DTE is the fastest-growing segment of options volume and the highest-risk, highest-reward environment in the options market.`,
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

async function keepExistingEarningsLessons(moduleId) {
  const supplemental = [
    ["earnings-reading-statements-for-trade", 4],
    ["earnings-iv-crush", 5],
    ["earnings-strategy-selection", 6],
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
  console.log("Loading S2-M11 Financial Statements & Earnings Trades content...\n");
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

  await keepExistingEarningsLessons(module.id);

  console.log(`\nDone. ${LESSONS.length} core earnings lessons loaded.`);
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
