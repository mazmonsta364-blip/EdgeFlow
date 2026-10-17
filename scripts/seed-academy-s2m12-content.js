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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S2M12 === "true";
const SCHOOL_SLUG = "OPTIONS_TRADING";
const MODULE_TITLE = "0DTE Trading";

const LESSONS = [
  {
    slug: "0dte-mechanics-and-why-they-are-different-from-all-other-options",
    title: "0DTE Mechanics: Why They Are Different From All Other Options",
    sortOrder: 1,
    description: "Why 0DTE options are almost pure theta/gamma instruments, and why their risk profile is structurally different from every slower options strategy.",
    estimatedMinutes: 38,
    difficultyLevel: 5,
    conceptTags: ["0dte", "gamma", "theta", "intraday-options", "market-structure", "spx"],
    readingContent: `Zero days to expiration options -- 0DTE -- are options that expire at the close of the current trading day. They have existed for decades on quarterly expirations, but their practical availability expanded dramatically in 2022-2023 when the CBOE and other exchanges introduced daily expirations on SPX, SPY, QQQ, and other major instruments.

Today, 0DTE options on SPX alone account for over 50% of total SPX daily options volume. Understanding why they have become dominant, and what makes them mechanically different from every other option, is the foundation for trading them correctly.

---

### The Mechanics of Extreme Theta and Gamma

Every concept from the Greeks module is amplified in 0DTE options. Not slightly -- dramatically.

**Theta:** at 9 hours to expiration, around 9:30 AM, an ATM 0DTE option is losing value at a rate that would represent its entire premium over a single trading day. An ATM SPX 0DTE call at 9:30 AM worth $15.00 must decay to zero by 4:00 PM -- a decay rate of $1.50-$2.00 per hour simply from time passing.

By noon, the same option might be worth $8.00 if SPX has not moved. By 3:00 PM, $3.00. By 3:45 PM, $0.50. The exponential decay in the final hours of a 0DTE option's life is unlike anything else in options markets.

**Gamma:** at the same time theta is extreme, gamma is at its absolute maximum. An ATM 0DTE call at noon might have a gamma of 0.20-0.30, meaning every $5 move in SPX changes the delta by 1.0-1.5 full delta points. A 10-point move in SPX changes the call's delta from 0.50 to 0.70 or 0.30 -- an immediate 40% change in directional sensitivity.

This extreme gamma means 0DTE options can move 100-300% in value within minutes on a market move. A $5.00 0DTE call can be worth $0.50 or $20.00 within a single hour depending on what SPX does. No other financial instrument produces these payoff dynamics in this timeframe.

**Vega:** near zero. With no time remaining, IV changes barely affect 0DTE option prices compared to their theta and gamma behavior. A 5-point rise in VIX that would devastate a 30-DTE position barely moves a 0DTE position's value. 0DTE traders are essentially IV-immune. They are trading gamma and delta almost exclusively.

---

### Why 0DTE Volume Has Exploded

The growth in 0DTE volume reflects several structural developments:

**1. Liquidity has improved dramatically.** As volume has grown, bid-ask spreads have tightened. SPX 0DTE options now trade with spreads comparable to standard monthly options, tight enough to enter and exit efficiently.

**2. Retail access has expanded.** Brokers that previously restricted 0DTE trading for retail accounts have opened access as the strategies have become mainstream.

**3. The payoff profile is unique.** No other options structure provides the combination of known maximum loss for buyers, defined expiration in hours, and 100-300% return potential on large intraday moves. For directional day traders, buying 0DTE options provides the same exposure as futures with defined downside.

**4. Market makers have adapted.** The infrastructure to handle 0DTE's extreme gamma dynamics has developed. Market maker hedging in 0DTE creates significant price impact on the underlying, particularly in the final hour of trading, where gamma exposure can produce self-reinforcing moves.

---

### The 0DTE Market Structure

0DTE options on SPX trade Monday through Friday:

- Monday/Wednesday/Friday: standard weekly expirations
- Tuesday/Thursday: mid-week expirations added in 2022

SPY has daily expirations matching SPX. QQQ has Monday/Wednesday/Friday expirations.

Settlement: SPX 0DTE options use the official closing settlement price of the S&P 500, not the intraday SPX level. SPY 0DTE options settle to the physical SPY ETF price.

**The final hour dynamic:** in the final hour of trading, 3:00-4:00 PM ET, gamma on 0DTE options is at its absolute maximum. Market makers hedging large positions in 0DTE options amplify whatever directional move is occurring. Small underlying moves can trigger cascading delta-hedging flows that amplify the move. This is why the final hour of trading on major expiration days, particularly Fridays, is often more volatile than the preceding hours.

---

### Why 0DTE Is Different: The Summary

Every other options module in this school is about managing positions over days, weeks, or months. The entry decision, the management approach, and the exit rules all operate on multi-day timeframes.

0DTE compresses all of that into hours. You enter, monitor, and exit -- or the option expires -- within a single trading session. The timeframe means:

**There is no holding through a temporary adverse move.** A 30-DTE position can recover from an adverse move over two weeks. A 0DTE position cannot recover if the adverse move continues for two hours.

**There is no theta income from holding.** The position either reaches its profit target within hours or it does not. You cannot wait for theta to rescue a position that is underwater.

**Stops must be pre-defined and fast.** The speed of 0DTE price movement means a stop you execute manually 15 minutes after it triggers may fill significantly worse than a pre-entered automated stop. Pre-entered orders are essential.

**Sizing must be conservative relative to account.** The potential for rapid, large percentage moves in position value means that 0DTE positions should represent a smaller fraction of account capital than equivalent 30-DTE positions. Many systematic 0DTE traders limit total 0DTE exposure to 2-5% of account capital per session.

0DTE is not for beginners. It belongs in a trader's toolkit after mastering the slower-moving structures -- after completing the curriculum up to this point, understanding the Greeks, and having run paper trades through multiple monthly cycles. The module ahead covers specific 0DTE strategies. Read this one twice before proceeding.`,
  },
  {
    slug: "0dte-strategies-for-premium-sellers-and-directional-traders",
    title: "0DTE Strategies for Premium Sellers and Directional Traders",
    sortOrder: 2,
    description: "The two 0DTE playbooks: short-premium range strategies and directional buying strategies, including the EdgeFlow 9-signal stack.",
    estimatedMinutes: 44,
    difficultyLevel: 5,
    conceptTags: ["0dte", "iron-condor", "directional-options", "vwap", "opening-range", "signal-stack"],
    readingContent: `0DTE options support two fundamentally different trading approaches: premium selling, collecting the extreme theta decay, and directional trading, buying options to capture a specific intraday move. Each approach has a specific entry window, a specific risk profile, and specific conditions where it has edge.

---

### 0DTE Premium Selling

**The thesis:** sell ATM or near-ATM options at the open, collect extreme theta decay over the trading session, close before significant market moves develop.

**The edge:** 0DTE options have the highest theta-per-dollar of any options on the market. An ATM SPX 0DTE iron condor entered at 9:45 AM might collect $8.00-$12.00 in total premium on a session where SPX opens at 5,500 and closes within +/- 0.5% of the open. That $8-$12 is collected in 6.5 hours.

The theta decay rate is so extreme that if the underlying stays within +/- 0.3% of the entry price for the first two hours, a significant fraction of the premium has already been earned.

**The strategy: 0DTE Iron Condor**

Enter a short iron condor at 9:45-10:00 AM on SPX, when the opening volatility has settled and you have a read on the session's likely range.

- Short strikes: 0.10-0.15 delta on each side, approximately 0.5-1% OTM from the open
- Long strikes: 10-15 points further OTM on each side
- Total credit target: $3.00-$6.00 per condor, depending on VIX level
- Profit target: 50-70% of credit received
- Hard stop: 2x credit received OR short strike breach
- Time close: close the full position by 3:30 PM regardless of P&L

**The key condition for 0DTE condors:** the session must be a range day, not trending in a clear direction. Trending days destroy 0DTE short premium positions because gamma accelerates the loss as the underlying moves toward and through the short strike.

Reading the session character at the open is critical. Signs of a range day:

- Opening print within 0.3% of prior close
- No major economic data releases or Fed speakers scheduled
- VIX below 20
- No major news overnight that changes the directional picture

Signs of a trend day, when you should not sell 0DTE condors:

- Large gap open, more than 0.5%
- Major economic data released before open: CPI, NFP, FOMC decision
- VIX above 25 or spiking
- Strong directional momentum from overnight futures

**Position sizing for 0DTE condors:**

Maximum exposure per session: 2% of account capital.

On a $100,000 account: $2,000 maximum at risk.

At $8.00 maximum loss per condor: maximum 25 condors.

But this is the maximum. Starting with 5-10 condors per session is appropriate while building 0DTE discipline.

---

### 0DTE Directional Buying

**The thesis:** buy ATM or slightly OTM options in the direction of an expected intraday move. The extreme gamma means that a 1% move in the underlying can produce 200-400% returns on a near-ATM 0DTE option purchased at the right time.

**The edge:** when you have a specific directional catalyst within the session -- a support/resistance break, a VWAP reclaim, a market structure inflection -- 0DTE options provide leveraged directional exposure with defined loss and extreme return potential.

**Why 0DTE options rather than futures for directional plays:**

Futures: exposure to the move with unlimited loss potential beyond the stop. The stop can be gapped through.

0DTE calls/puts: defined maximum loss is the premium. A $5.00 call that goes to zero means a $500 loss per contract. No slippage on the stop. No gap-through risk on defined maximum loss.

**Specific 0DTE directional strategies:**

**The VWAP reclaim:**

- Market opens lower, sells off for the first 30-45 minutes, then begins recovering back toward VWAP
- When price crosses VWAP to the upside with above-average volume: buy 0DTE ATM calls
- Target: 0.5% move above VWAP from entry
- Stop: close if price returns below VWAP
- Expected P&L if thesis plays out: 150-300% on the calls purchased

**The opening range breakout:**

- First 30 minutes of trading establishes an opening range
- When price breaks convincingly above the range high, or below the range low, on volume: buy 0DTE calls or puts
- Target: range width projected above or below the breakout
- Stop: close if price falls back into the opening range

**The mechanical limitation of 0DTE buying:**

Theta works against you even when you are right about direction. An ATM 0DTE call purchased at 10:00 AM must generate directional gains faster than theta is destroying value. If the underlying moves sideways for 2 hours, the call loses 30-40% of its value from theta alone, and your entry advantage is gone.

This is why entry timing is critical for 0DTE buying: enter only when the catalyst is active and the move has begun, not in anticipation of a move. "I think it might break out later" is not a 0DTE buying thesis. "It is breaking out right now" is.

---

### Combining Both Approaches in a Session

Some experienced 0DTE traders use a structured approach:

**Morning, 9:30-10:00 AM:** assess session character. Is this a range day or trend day? Is there economic data? How did overnight futures behave?

**10:00-11:00 AM:** enter the primary 0DTE position based on the session read.

- Range day: enter short condor
- Trend day: wait for a specific entry trigger, then buy directionally

**11:00 AM-2:00 PM:** monitor. Manage the position against the pre-defined stops and targets. No new entries without a specific catalyst.

**2:00-3:30 PM:** decision window. If the condor has reached 50% profit, close and book the gain. If the directional play has run to target, close. If neither is triggered, evaluate whether to hold to 3:30 PM or exit at current P&L.

**3:30 PM:** mandatory close of all 0DTE positions. The final 30 minutes of trading carry extreme gamma risk as positions converge to expiration. The P&L risk in the last 30 minutes does not justify continuing to hold for the remaining theta.

---

### The 9-Signal Stack for 0DTE: EdgeFlow Implementation

The EdgeFlow Options Intelligence terminal includes a 0DTE signal stack -- a set of nine conditions evaluated at the market open that determine whether 0DTE premium-selling conditions are favorable:

1. VIX below 20
2. IVR in the 30-70 range
3. No major scheduled catalysts: Fed, CPI, NFP
4. SPX opening within 0.5% of prior close
5. Overnight futures relatively flat, less than 0.3% move
6. Market breadth positive, with more advancers than decliners at open
7. Put/call ratio not elevated, less than 1.0
8. SPX trading above VWAP at 9:45 AM
9. No unusual dark pool or options flow suggesting institutional directional positioning

When 7+ of 9 signals are green: 0DTE condor conditions are favorable. Enter at 9:45-10:00 AM.

When fewer than 7 are green: the session has elevated risk for 0DTE selling. Either reduce size significantly or wait for directional clarity before entering any 0DTE position.

This signal stack is the systematic version of the qualitative assessment described above. The terminal displays it in real time at the market open.`,
  },
  {
    slug: "0dte-risk-management-the-rules-that-cannot-be-broken",
    title: "0DTE Risk Management: The Rules That Cannot Be Broken",
    sortOrder: 3,
    description: "Six hard rules for surviving 0DTE: predefined exits, no adding to losers, 2% max session risk, 3:30 PM close, catalyst avoidance, and 30-session paper trading.",
    estimatedMinutes: 46,
    difficultyLevel: 5,
    conceptTags: ["0dte", "risk-management", "position-sizing", "mental-edge", "paper-trading", "trade-rules"],
    readingContent: `0DTE risk management is not a suggestion framework. It is a set of rules that, if violated, will produce account-damaging losses with high probability. The speed and gamma magnitude of 0DTE options mean that the error cost of discretionary rule-breaking is several times higher than in any other options strategy.

This lesson states the rules clearly and explains why each one exists.

---

### Rule 1: Define Every Exit Before Entry

Before placing any 0DTE order, define in writing in the Trade Planner:

- Profit target: dollar or percentage
- Stop loss: dollar, percentage, or underlying price trigger
- Maximum time to hold: no later than 3:30 PM

Then enter these as orders in the platform immediately after the opening fill. The stop, especially, must be a pre-entered order, not a mental stop you intend to execute manually.

**Why:** 0DTE options can move 50-100% against you in 10-15 minutes on a market move. If you are not watching the screen at the exact moment the move begins, you will be filling a stop order at a price 20-30% below where you should have exited. Pre-entered conditional orders are the only reliable protection against this.

**The corollary:** if your broker's platform does not support conditional stop orders on options spreads, paper trade until you find a platform that does. 0DTE without automated stops is gambling, not trading.

---

### Rule 2: Never Add to a Losing 0DTE Position

If a 0DTE position is moving against you and is approaching the stop level, do not add more contracts. Adding to a losing position is the single most reliable path to a catastrophic session in 0DTE trading.

The rationale that "the position will recover" is statistically unfounded for 0DTE. A position that has moved 50% against you with 3 hours remaining has little statistical support for recovery within the remaining timeframe. The gamma dynamics mean that the move that hurt you is likely to continue or accelerate, not reverse on short notice.

Adding to a losing 0DTE position doubles your exposure to a continuation of the adverse move. In a fast-trending session, this is the mechanism by which small 0DTE losses become account-threatening events.

**The rule is absolute:** if the position is losing, the only permitted action is to close or hold to the stop. Never add.

---

### Rule 3: 2% Account Maximum Per Session

Total 0DTE exposure, the maximum amount at risk across all 0DTE positions opened in a single session, must not exceed 2% of total account capital.

For a $100,000 account: $2,000 maximum at risk per session.

For a $50,000 account: $1,000 maximum at risk per session.

This cap applies to the total maximum loss of all positions opened that session, not to the premium collected or the notional exposure.

**Why 2% and not higher:** a fully adverse 0DTE session, where a trend day completely breaks through your condor or directional positions reverse immediately, can produce losses at the maximum loss level for every position. At 2% per session, the worst realistic outcome is a 2% account drawdown. Over a month of daily 0DTE trading, a catastrophic week with 5 maximum-loss sessions produces a 10% drawdown. That is painful but recoverable.

At 5% per session, the same catastrophic week produces a 25% drawdown. At 10%, it produces a 50% drawdown. 0DTE's speed makes maximum-loss sessions more likely than they feel in the moment. The 2% cap is the structural protection against the inevitable bad weeks.

---

### Rule 4: Close All Positions by 3:30 PM

No 0DTE position should remain open past 3:30 PM, regardless of its current P&L status.

**For winning positions:** if you have not already taken profit, close at 3:30 PM. The premium remaining between 3:30 and 4:00 PM is not worth the gamma risk of the final 30 minutes.

**For losing positions:** close at 3:30 PM even if the position has not yet hit the stop. In the final 30 minutes, gamma risk is so extreme that a position near the short strike can go from manageable loss to maximum loss in 5-10 minutes. The risk of holding through close is asymmetric: you can only gain the remaining premium, but you can lose the full remaining maximum loss.

**The exception:** a position that is deeply OTM from both sides of a condor may be held to close. If the position is effectively a winner and the underlying is 10+ points from either short strike, the risk of a last-minute catastrophic move is low. But any position where either short strike is within 5 points of the underlying at 3:30 PM must be closed.

---

### Rule 5: No 0DTE on High-Catalyst Days

Do not trade 0DTE options on days with:

- FOMC rate decisions
- CPI or PPI releases
- Non-Farm Payroll reports
- Major geopolitical events with unknown outcomes

On these days, the underlying can move 1.5-3% in minutes after the catalyst release. No 0DTE condor or spread is positioned to survive a 2% instant move. The tail risk on catalyst days is so extreme that the entire session's premium collection is not adequate compensation.

If you have existing 0DTE positions on a day that produces an unexpected catalyst mid-session, close immediately. Do not wait for the stop level. The speed at which unexpected news moves 0DTE positions means that waiting for confirmation wastes critical seconds.

---

### Rule 6: Paper Trade 0DTE for 30 Sessions Before Trading Real Capital

The mechanical discipline required for 0DTE -- the conditional orders, the 3:30 PM close, the session character assessment, the stop adherence -- cannot be developed while simultaneously managing the emotional impact of real P&L swings.

Paper trading 30 complete 0DTE sessions builds the habit structure before real capital is at risk. During those 30 sessions:

- Practice the pre-market session character assessment
- Enter all positions with pre-defined conditional stops
- Enforce the 3:30 PM close even when positions appear likely to improve
- Record the outcome of every session in the journal with specific notes on rule adherence

After 30 sessions, evaluate your rule adherence rate. If you violated Rule 1, 2, or 4 more than twice in 30 sessions, extend the paper trading period. The discipline is the prerequisite, not the capital.

---

### The 0DTE Summary: What Makes It Work and What Kills It

**What makes 0DTE work:**

- Strict position sizing: the 2% rule
- Pre-entered automated stops
- Session character assessment before entry
- Profit-taking at defined targets, not holding for maximum
- The 3:30 PM hard close
- Rule adherence without exception

**What kills 0DTE accounts:**

- Oversizing
- Manual stops that do not get executed in time
- Trading on catalyst days
- Adding to losing positions
- Holding past 3:30 PM hoping for a reversal
- Skipping the session character assessment and entering condors on trend days

0DTE is the fastest-moving, highest-theta-income, highest-gamma-risk environment in options markets. Done correctly, it is a systematic daily income source. Done incorrectly, it is the fastest way to damage an account in options trading.

The six rules above are the entire system. There is nothing else. Master them before trading with real capital.

Module 13 -- Portfolio Management and Hedging -- closes School 2 by stepping back from individual strategies and covering how to manage a complete options portfolio: position sizing across multiple positions, portfolio-level Greek management, hedging approaches, and the metrics that matter when reviewing a book of positions rather than individual trades.`,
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

async function keepExisting0dteLessons(moduleId) {
  const supplemental = [
    ["0dte-mechanics-and-risks", 4],
    ["0dte-strategies", 5],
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
  console.log("Loading S2-M12 0DTE Trading content...\n");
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

  await keepExisting0dteLessons(module.id);

  console.log(`\nDone. ${LESSONS.length} core 0DTE lessons loaded.`);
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
