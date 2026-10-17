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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S1M5 === "true";
const SCHOOL_SLUG = "FOUNDATIONS";
const MODULE_TITLE = "Market Participants";
const FALLBACK_MODULE_TITLE = "Market Participants & Structure";

const LESSONS = [
  {
    slug: "institutional-traders-and-how-they-move-markets",
    title: "Institutional Traders and How They Move Markets",
    description: "How institutions work large orders, how their footprints appear in price and volume, and how EdgeFlow surfaces institutional activity.",
    sortOrder: 1,
    estimatedMinutes: 18,
    difficultyLevel: 2,
    conceptTags: ["institutions", "dark-pools", "options-flow", "congress-trades", "form-4", "market-movers"],
    readingContent: `The majority of market volume on any given day is not driven by retail traders. It is driven by institutions — pension funds, mutual funds, insurance companies, hedge funds, sovereign wealth funds, and endowments. Understanding how they operate, why they move the way they do, and how to read their footprints in price and volume is one of the most useful skills a retail trader can develop.

---

### The Scale Problem

A pension fund managing $500 billion has a fundamentally different problem than a retail trader managing $100,000.

The retail trader can buy 10 contracts of SPY calls and be filled in milliseconds with no market impact. The pension fund that decides to increase its equity allocation by 2% needs to deploy $10 billion. Buying $10 billion of SPY in a single order would move the market dramatically against itself — every participant watching the tape would front-run the order, driving the price up before the fund is done buying.

This scale problem shapes everything about how institutional capital moves.

**Institutions work orders over time.** A decision to buy $10 billion of equity exposure might be executed over two weeks, in dozens of smaller tranches, using algorithms designed to minimize market impact. The buy might be invisible on a daily chart — each day's purchase is too small to show up as unusual volume. But over two weeks, the accumulation builds a support level that appears on the chart as a reliable floor.

This is why **volume analysis matters at key levels.** When you see SPY approach a level that has held multiple times, and each approach is accompanied by a spike in volume, you may be watching institutional accumulation — institutions stepping in to buy the dip at a price they've determined is attractive.

---

### How Institutions Make Decisions

Institutions don't trade on the same signals retail traders use. Their process is typically:

**Top-down macro analysis:** What is the global economic outlook? Where are we in the interest rate cycle? Is earnings growth accelerating or decelerating? What is the appropriate equity allocation given this environment?

**Sector and factor tilts:** Given the macro view, which sectors are likely to outperform? Should the portfolio overweight value or growth, large cap or small cap, domestic or international?

**Stock selection:** Within the preferred sectors and factors, which individual companies have the best risk-adjusted return prospects based on fundamental analysis?

**Position sizing and risk management:** How much to buy, over what time period, with what stop-loss criteria?

This process moves slowly. Macro views don't change overnight. A pension fund that decides to underweight technology and overweight energy doesn't execute that rotation in a day — it might take weeks or months to gradually shift the portfolio.

**The implication for retail traders:** institutional positioning changes slowly enough that the trend it creates is often visible and tradeable. Identifying the direction of institutional flow — using tools like the Market Movers intelligence dashboard in EdgeFlow — gives you the context to trade with the big money rather than against it.

---

### Reading Institutional Footprints

Institutions cannot hide entirely. Their activity shows up in several ways:

**Volume spikes at key levels.** When price approaches a level that has acted as support and volume spikes to 2–3× the 20-day average, that's often institutional buying. They're absorbing supply at a price they've determined is attractive.

**Dark pool prints.** As covered in Module 1, roughly 40% of US equity volume executes in dark pools. Large dark pool prints at specific price levels indicate institutional positioning. EdgeFlow's Market Movers dashboard tracks dark pool activity and flags unusually large prints.

**Options flow.** When an institution wants leveraged exposure or wants to hedge a large equity portfolio, they use options — often in large size. Unusual options flow (large premium, unusual strike/expiration combinations) is frequently institutional in origin. The EdgeFlow options flow tracker is built specifically to surface this.

**Congress and Form 4 filings.** Legally required disclosures — Congressional trade reports and insider Form 4 filings — reveal what specific informed participants are doing with their own money. These lag the actual trade by days or weeks but represent some of the highest-quality signals available.

---

### Hedge Funds: The Fast Money

Hedge funds operate differently from long-only institutions. They are less constrained — they can go long or short, use leverage, trade derivatives, and move in and out of positions quickly.

The most relevant hedge fund strategies for a retail trader to understand:

**Trend following (CTA funds):** These systematic funds buy assets that have been rising and sell assets that have been falling. They hold positions for weeks to months. When CTA funds are heavily long, they create sustained buying that supports trends. When they start covering, the selling can be abrupt. Watching for CTA positioning in reports like the COT (Commitment of Traders) gives context on whether systematic money is supporting or about to exit a trend.

**Long/short equity:** These funds go long stocks they expect to outperform and short stocks they expect to underperform. Their positioning affects individual stock price action more than index prices.

**Global macro:** These funds take large positions in currencies, commodities, rates, and equity indices based on macroeconomic views. When a large macro fund takes a view on the Fed, that view can move markets. Their activity often shows up in the options market — large unusual positions on index products.

**Understanding hedge fund behavior:** hedge funds are not uniformly smart money. They are disciplined, well-resourced, and fast-moving — but they are wrong, they get squeezed, and they are forced to cover losing positions. When a crowded hedge fund trade unwinds — all the funds holding the same position selling simultaneously — the move can be violent and fast.

---

### What This Means for Your Trading

You are a retail trader operating alongside these institutions. This is not a disadvantage — it's a context. The key principles:

**Trade with institutional flow, not against it.** If the market is showing signs of sustained institutional buying (rising price, accumulation volume, bullish options flow), that trend is more likely to continue than reverse. Your edge comes from identifying the direction of institutional capital and positioning with it.

**Respect size.** When you see a level that has held multiple times with high volume, you're likely looking at a price where institutions have made a commitment. Shorting into that level is fighting the big money. Trading with it — buying near support, sizing correctly — is using institutional positioning as a backstop.

**Don't overreact to institutional noise.** Large institutions rebalance portfolios at quarter-end, month-end, and year-end. These mechanical flows create price moves that don't reflect fundamental views — they're just position management. End-of-month and end-of-quarter price action is often distorted by this rebalancing and reverses quickly.`,
  },
  {
    slug: "market-makers-and-the-liquidity-they-provide",
    title: "Market Makers and the Liquidity They Provide",
    description: "Market maker mechanics, delta hedging, gamma exposure, flip zones, expiration pinning, and why liquidity quality matters.",
    sortOrder: 2,
    estimatedMinutes: 20,
    difficultyLevel: 2,
    conceptTags: ["market-makers", "liquidity", "delta-hedging", "gex", "gamma-exposure", "pin-risk"],
    readingContent: `Every time you buy or sell an option and get filled in seconds, a market maker made that possible. Market makers are the infrastructure of liquid markets — without them, you'd wait indefinitely for a natural counterparty who happened to want the exact opposite of what you want, at the same moment.

Understanding what market makers do, how they make money, and how their behavior affects prices gives you a significant edge over traders who treat liquidity as a given.

---

### What a Market Maker Does

A market maker's job is to stand ready to buy and sell a security at any time, posting continuous two-sided quotes — a bid price and an ask price — and profiting from the spread between them.

When you submit a limit order to buy an SPY call at $3.10 and it fills instantly, you probably didn't buy from another retail trader who happened to want to sell at exactly $3.10 at exactly that moment. You bought from a market maker who posted the ask and was willing to take the short side of your trade.

The market maker is now short one call. Their risk is that the call moves against their short position. To manage that risk, they immediately hedge — typically by buying shares of the underlying (delta hedging) to offset the directional exposure of the short option.

**The market maker's profit:** the bid-ask spread. They buy at the bid, sell at the ask, and capture the difference. On a $0.05 spread on thousands of contracts per day, this adds up to significant income — even after hedging costs.

---

### Delta Hedging and Its Market Impact

Delta hedging by market makers has a direct, observable effect on underlying stock prices. This is the concept behind Gamma Exposure (GEX) — one of the most important ideas in modern options market structure.

When a market maker sells a call to a retail buyer, the market maker is short that call. The call has a positive delta (say, 0.40). To be delta-neutral, the market maker must buy 40 shares of the underlying (or equivalent) for every call they've sold.

As the underlying rises, the call's delta increases (gamma effect). The market maker must buy more shares to stay delta-neutral. This buying supports the price — market maker hedging creates momentum.

As the underlying falls, the call's delta decreases. The market maker sells shares. This selling adds pressure — market maker hedging creates downward momentum.

**The critical implication:** when retail traders are heavily buying calls at specific strikes, market makers who sold those calls are forced to buy the underlying as price rises — amplifying the move. This is the mechanics behind options-driven market squeezes. It's also why tracking where large open interest is concentrated can tell you something about where price amplification is likely.

---

### Gamma Exposure (GEX)

GEX is a measure of how much delta hedging market makers will need to do in aggregate as the underlying moves. It's calculated from the open interest and delta/gamma of all outstanding options positions.

**Positive GEX:** Market makers are net short gamma. As the underlying rises, they buy. As it falls, they sell. This amplifies moves in both directions — the market tends to trend and make larger moves.

**Negative GEX:** Market makers are net long gamma. As the underlying rises, they sell. As it falls, they buy. This dampens moves — the market tends to mean-revert and oscillate within a range.

Understanding the GEX regime at any given time tells you something about the likely character of price movement: trending or mean-reverting, amplified or dampened. EdgeFlow's GEX Intelligence Suite (available in EdgeFlow Labs) tracks this in real time.

**GEX flip zones** are price levels where aggregate gamma exposure changes sign — from positive to negative or vice versa. These are mechanically significant levels where market maker hedging behavior reverses. Price often pauses at or near flip zones and can act as both support and resistance.

---

### Market Maker Behavior Around Expiration

Options expiration — particularly monthly and quarterly expirations — creates concentrated market maker hedging activity that affects underlying prices in predictable ways.

**Max pain:** The strike price at which the maximum number of option contracts expire worthless — the price where the most buyers lose money and the most sellers profit. Because market makers are typically net short options (they've sold premium to buyers), max pain aligns with the level where their short positions are most profitable. Price sometimes gravitates toward max pain as expiration approaches — not because of manipulation, but because the hedging flows from market makers create that gravitational pull.

**Pin risk:** When a large number of options are concentrated at a specific strike near expiration, the underlying can "pin" to that strike as market makers hedge their exposure aggressively. The underlying sits near the strike for hours as hedging flows balance at that level.

**Expiration week volatility:** As options expire, the gamma of near-expiration options becomes extreme. Market makers holding large short gamma positions in near-expiration options hedge aggressively, amplifying intraday moves. This is one reason expiration week — especially the last few days of monthly options expiration — often sees higher-than-average volatility.

---

### What You Can Take From This

**Trade liquid markets.** The more active the market maker participation, the tighter your spreads and the better your fills. Liquid instruments (SPY, QQQ, SPX, major large caps) have deep market maker coverage. Illiquid instruments have thin coverage, wide spreads, and poor price discovery.

**Pay attention to where open interest is concentrated.** Large open interest at specific strikes creates market maker hedging flows that affect the underlying's price behavior. These are not random levels — they're mechanically significant.

**Understand that market makers are not your adversary.** They provide liquidity you rely on. Their profit (the spread) is the cost of immediate execution. Accept it on liquid instruments, avoid it on illiquid ones.

**Watch GEX context before entering a position.** Knowing whether the current GEX regime is positive or negative tells you whether the market is likely to trend (amplified moves) or mean-revert (dampened moves). This context should inform whether you're biased toward directional positions or range-bound premium selling.`,
  },
  {
    slug: "algorithmic-trading-and-what-it-means-for-retail-traders",
    title: "Algorithmic Trading and What It Means for Retail Traders",
    description: "How HFT, execution algos, systematic strategies, VWAP, and options-market automation shape the environment retail traders operate in.",
    sortOrder: 3,
    estimatedMinutes: 18,
    difficultyLevel: 2,
    conceptTags: ["algorithmic-trading", "hft", "vwap", "market-structure", "execution-algorithms"],
    readingContent: `Algorithmic trading — automated execution of orders based on mathematical rules — accounts for the majority of daily volume on US equity and options exchanges. As a retail trader, you are operating in a market predominantly shaped by algorithms. Understanding what they do, why they do it, and how to work with them rather than against them is foundational market literacy.

---

### What Algorithms Actually Do

"Algorithm" is a broad term that covers strategies operating on very different timescales and with very different objectives. The major categories:

**High-frequency trading (HFT):** Operating on microsecond timescales, HFT algorithms compete for tiny price edges across millions of trades per day. Their primary activities include market making (providing liquidity, capturing the spread), statistical arbitrage (exploiting tiny price discrepancies between correlated instruments), and latency arbitrage (being faster than everyone else to react to new information). HFT firms are not your adversary in most contexts — they mostly trade against each other and against institutional order flow, not against individual retail orders.

**Execution algorithms:** Used by institutions to execute large orders without excessive market impact. TWAP (Time-Weighted Average Price) breaks an order into equal pieces over a time period. VWAP (Volume-Weighted Average Price) executes in proportion to market volume throughout the day. These algorithms are designed to be invisible — their purpose is specifically to avoid moving the market.

**Systematic/quantitative strategies:** Rules-based trading strategies operating on timeframes of minutes to months. Trend-following CTAs, mean-reversion funds, machine learning-based strategies. These are the algorithms that create and sustain market patterns because they run the same logic every time the same conditions appear.

**Retail execution algorithms:** Increasingly, retail platforms offer algorithmic tools — trailing stops, conditional orders, bracket orders. These are simple relative to institutional algorithms but fall in the same category conceptually.

---

### Why Certain Patterns Repeat

The consistency of technical analysis patterns is not magic — it's a product of algorithmic behavior.

When support levels hold, it's partly because algorithms are programmed to buy at support. When resistance breaks on high volume, it triggers algorithmic trend-following entries. When RSI reaches oversold levels, mean-reversion algorithms buy. When moving averages cross, trend-following algorithms initiate positions.

This creates a self-reinforcing dynamic: the patterns work partly because enough algorithms are programmed to react to them. A support level that has held multiple times accumulates more algorithm attention with each touch. The fourth test of support has more algorithmic buying than the first.

**The practical implication:** technical levels work because they work — algorithmic reaction creates the very price behavior that makes the level appear significant. Understanding this doesn't undermine technical analysis. It explains it.

---

### VWAP: The Most Important Intraday Level

Volume-Weighted Average Price (VWAP) is the average price of every transaction during the trading day, weighted by volume. It resets each day at the open.

VWAP is the benchmark that institutional execution algorithms use. An institution trying to buy $1 billion of equity exposure over the course of a day is measured against VWAP — did they buy above or below the day's average price? A portfolio manager's execution is evaluated on VWAP performance.

Because institutions target VWAP, VWAP becomes a self-fulfilling price magnet:
- When price is below VWAP, institutions buying to the VWAP benchmark provide a floor
- When price is above VWAP, institutions selling to the benchmark create resistance
- Price frequently oscillates around VWAP during the trading day, snapping back to it after deviations

**The trading application:** In trending days, VWAP acts as dynamic support (in uptrends) or resistance (in downtrends) — price retests it and continues in the trend direction. In ranging days, price oscillates around VWAP without sustained directional movement. Identifying which environment you're in is one of the first decisions of every trading day.

---

### Algorithms and Options Markets

Algorithmic activity in options markets is less visible but equally significant.

**Automated market making:** The majority of option quotes you see on your screen are generated algorithmically. Market makers use algorithms to continuously calculate fair value based on the underlying price, IV surface, time to expiration, and other factors, and update their quotes in microseconds as conditions change.

**Volatility surface arbitrage:** Sophisticated algorithms monitor the entire options surface — all strikes and expirations simultaneously — for pricing inconsistencies. When an option appears mispriced relative to its theoretical value, algorithms buy or sell immediately, correcting the mispricing. This is why truly cheap options in liquid markets are rare — algorithms find and correct mispricings faster than any human.

**Options flow detection:** Some algorithms are specifically designed to detect unusual options activity — large orders, unusual strike/expiration combinations, elevated volume relative to open interest — and front-run anticipated institutional activity. This is one reason large options orders are often broken into smaller pieces, the same way institutional equity orders are.

---

### How to Work With Algorithms, Not Against Them

**Use levels that algorithms use.** VWAP, previous day high/low, overnight high/low (ONH/ONL), round numbers, prior significant highs and lows — these are the levels that algorithmic systems are programmed to react to. Trading from these levels means algorithmic buying or selling is working with your trade, not against it.

**Understand momentum algorithms.** When a breakout occurs above a key level with strong volume, trend-following algorithms are entering simultaneously. This creates follow-through. When a breakout fails — price breaks above a level and immediately reverses — it often means the momentum algorithms were front-run and are now stopping out, accelerating the reversal.

**Don't fight algorithmic mean-reversion in ranging markets.** In low-volatility, ranging conditions, mean-reversion algorithms dominate. Every push to the top of the range gets sold; every push to the bottom gets bought. Trying to run with trend-following trades in a range will result in getting cut up. Recognize the range, sell the top, buy the bottom.

**Your edge is time horizon and patience.** Algorithms that operate on microseconds to minutes are not competing with a retail trader holding a 30-DTE credit spread. Your edge comes from analysis quality, discipline, position sizing, and the patience to let trades develop — things that algorithms optimized for high-frequency execution don't do.

---

### A Realistic View

Algorithmic trading has made markets more efficient and liquid than at any point in history. Bid-ask spreads have compressed dramatically over the past 20 years. Price discovery is faster and more accurate. Execution quality for retail traders has improved.

The trade-off: edge is harder to sustain in a market this efficient. Strategies that worked when markets were less efficient — pure chart pattern trading, basic technical signals — have been arbitraged away at short timeframes. The retail trader's advantage must come from elsewhere: longer time horizons, qualitative analysis, discipline and risk management, or strategies that algorithms can't easily replicate (like premium selling calibrated to market regime).

School 4 covers how to construct and execute the kind of trade plan that generates sustainable edge in this environment. What you're building in Foundations is the contextual understanding that makes that plan coherent.`,
  },
];

async function getOrCreateModule() {
  const school = await prisma.academySchool.findUnique({ where: { slug: SCHOOL_SLUG } });
  if (!school) throw new Error("FOUNDATIONS school not found. Run prisma/seed-academy.ts first.");

  const existing = await prisma.academyModule.findFirst({
    where: { schoolId: school.id, OR: [{ title: MODULE_TITLE }, { title: FALLBACK_MODULE_TITLE }] },
  });
  if (existing) return existing;

  return prisma.academyModule.create({
    data: {
      schoolId: school.id,
      title: MODULE_TITLE,
      description: "Institutions, market makers, algorithmic traders, and the market-structure forces retail traders need to understand.",
      sortOrder: 5,
      isPublished: SHOULD_PUBLISH,
    },
  });
}

async function main() {
  console.log("Loading School 1 Module 5 lesson content...\n");
  console.log(`Publish updated lessons: ${SHOULD_PUBLISH ? "yes" : "no"}\n`);

  const module = await getOrCreateModule();
  let updated = 0;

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
    console.log(`  OK ${lesson.slug}`);
    updated++;
  }

  console.log(`\nUpdated ${updated} lesson body record(s).`);
  if (!SHOULD_PUBLISH) {
    console.log('Lessons remain unpublished. Re-run with ACADEMY_PUBLISH_S1M5="true" when ready to show them.');
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
