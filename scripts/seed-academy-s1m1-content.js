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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S1M1 === "true";
const SCHOOL_SLUG = "FOUNDATIONS";
const MODULE_TITLE = "How Markets Work";

const LESSONS = [
  {
    slug: "what-is-a-financial-market",
    title: "What Is a Financial Market",
    description: "What markets are, why they exist, who participates in them, and how sessions, liquidity, and price discovery shape every trade.",
    sortOrder: 1,
    estimatedMinutes: 15,
    difficultyLevel: 1,
    conceptTags: ["markets", "asset-classes", "price-discovery", "liquidity", "market-participants", "sessions"],
    readingContent: `A financial market is a system where buyers and sellers exchange assets at agreed-upon prices.

That simple sentence contains everything that matters. Every trade has two sides — when you buy, someone else is selling, and one of you is right. The price is not arbitrary: it's the precise point where buyer and seller agree, and the moment they do, that price becomes the reference point for every other participant watching.

---

### The Four Major Asset Classes

Everything you trade lives in one of four categories.

**Equities** are stocks and ETFs — fractional ownership stakes in companies. SPY, for example, holds all 500 companies in the S&P 500 in a single tradeable instrument.

**Fixed income** includes bonds and Treasuries. Bonds are loans — when the US government issues a 10-year Treasury, it's borrowing from whoever buys it and paying interest for 10 years. The bond market is larger than the stock market. When traders watch "the 10-year yield," they're watching the cost of money for everything else.

**Commodities** are physical goods: oil, gold, natural gas, wheat, copper. They trade in futures markets and connect the financial world to the physical world.

**Derivatives** — options and futures — derive their value from an underlying asset. An option on Apple derives its value from Apple's stock price. A futures contract on crude oil derives from crude oil prices. Derivatives are the most powerful instruments available to retail traders and the focus of the advanced schools in this academy.

---

### Why Markets Exist

Markets exist for two reasons: price discovery and liquidity.

**Price discovery:** the market's job is to find the fair price of something. Every trade is a vote — the buyer says "this is worth at least this much," the seller says "this is worth no more than this much." Millions of these votes produce the best available estimate of what something is worth.

**Liquidity:** markets allow participants to convert assets into cash quickly. Without markets, conversions are slow and expensive. With markets, they happen in milliseconds. When you sell premium in the options market, you are providing liquidity to someone who needs it.

---

### The Three Market Sessions

**Pre-market (4:00 AM – 9:30 AM ET):** Lower volume, wider spreads, higher volatility around earnings releases and economic data. Prices can move dramatically on thin volume and the moves don't always hold into the regular session.

**Regular trading hours (9:30 AM – 4:00 PM ET):** Full liquidity, institutional participation, tight bid-ask spreads. The first 30 minutes after the open and the final hour (3:00–4:00 PM) are typically the highest-volume periods of the day. This is when you execute.

**After-hours (4:00 PM – 8:00 PM ET):** Thin volume, wide spreads. Earnings reports often release after close, causing dramatic stock moves in this session. Options do not trade after hours.

Futures markets trade nearly 24 hours a day on the CME Globex system — covered in full in School 3.

---

### Market Participants

**Institutions** — pension funds, mutual funds, insurance companies, sovereign wealth funds — manage trillions of dollars and must deploy capital continuously. Large orders are broken into smaller pieces executed over days or weeks to avoid moving the market against themselves.

**Market makers** stand ready to buy from and sell to all participants at all times, profiting from the bid-ask spread. They are the reason you can execute an options trade in milliseconds during regular hours rather than waiting for a natural counterparty.

**Hedge funds** are sophisticated private funds using leverage, derivatives, and complex strategies. They move quickly and are well resourced.

**Retail traders** — you — are a growing and increasingly significant participant class. Retail participation has grown substantially since 2020.

**Algorithmic traders** execute on mathematical rules and account for the majority of daily volume on most exchanges. The consistency of certain market behaviors exists because the programs that create them run the same logic every time.

---

Every time you look at a chart, you are reading the aggregate record of every decision made by every participant. Your job is not to predict the future — it's to read what the market is telling you about what participants are doing, and position yourself where the odds favor you.

That is what this academy teaches you to do.`,
  },
  {
    slug: "how-orders-move",
    title: "How Orders Move — From Your Screen to the Exchange",
    description: "How broker routing, market makers, matching engines, spreads, slippage, and dark pools shape execution quality.",
    sortOrder: 2,
    estimatedMinutes: 14,
    difficultyLevel: 1,
    conceptTags: ["markets", "orders", "execution", "bid-ask-spread", "slippage", "dark-pools"],
    readingContent: `When you press buy, a chain of events fires in milliseconds. Understanding
it makes you a more precise executor for the rest of your career.

---

### The Order Lifecycle

**Your broker receives the order** and checks buying power and compliance.

**The broker routes the order** to an exchange. Most brokers use payment for
order flow (PFOF) arrangements — market makers pay brokers to receive retail
order flow, subsidizing commission-free trading. Understanding this doesn't
change your strategy, but it's worth knowing your order doesn't always go
directly to the best price.

**The matching engine** at the exchange processes your order against the
order book — a real-time record of all outstanding bids (buy orders) and
asks (sell orders). Market orders fill immediately at the best available
price. Limit orders join the queue at your specified price and wait.

**Execution and confirmation** arrive in milliseconds for liquid instruments
during regular hours.

---

### Order Types

**Market order** — executes immediately at the best available price.
Guarantees execution, not price. Never use market orders on options.

**Limit order** — executes at your specified price or better. Guarantees
price, not execution. This is the correct default for all options trades.

**Stop order** — becomes a market order when a price threshold is hit.
Used for stop-losses. Risk: in fast markets, the fill can be far from the
stop price (slippage).

**Stop-limit order** — becomes a limit order when the stop price is hit.
Prevents slippage risk but may not fill at all if the market moves through
your limit too quickly.

**Trailing stop** — adjusts automatically as price moves in your favor.
Used to lock in profits while staying in a trend.

---

### The Bid-Ask Spread

The **bid** is the highest price a buyer will pay. The **ask** is the lowest
price a seller will accept. The **spread** is the difference — and it is a
cost you pay every time you trade.

On SPY ATM options, the spread is often $0.01–$0.02 during regular hours.
On low-volume names, it can be $0.50 or more. A $0.10 spread on a $3.00
option is a 3.3% deficit before the market has moved at all.

**Rule:** trade liquid instruments with tight spreads — under $0.10 on
options priced under $5.00. EdgeFlow's Smart Strike Selector flags wide
spreads automatically.

---

### Slippage

Slippage is the gap between your expected fill price and your actual fill.
It occurs because markets move while your order is in transit.

Minimize it by using limit orders, trading during regular hours, and avoiding
the first 5 minutes after the open.

---

### Dark Pools

About 40% of US equity volume executes in dark pools — private venues where
large institutional orders execute without showing on the public order book.
This is why the public order book doesn't tell the complete story. EdgeFlow's
Market Movers module tracks dark pool prints to surface institutional
positioning that otherwise remains invisible until after execution.

---

### In Practice

Use limit orders on options — always. Trade during regular hours. Understand
that someone took the other side of your trade. Your edge comes from your
analysis, discipline, and process — not from fighting the mechanics of order
execution.`,
  },
  {
    slug: "reading-a-chart",
    title: "Reading a Chart — Price, Volume, and What They Tell You",
    description: "How candles, timeframes, support and resistance, volume, and trend combine into a complete chart read.",
    sortOrder: 3,
    estimatedMinutes: 16,
    difficultyLevel: 1,
    conceptTags: ["charts", "candlesticks", "volume", "support-resistance", "trend", "technical-analysis"],
    readingContent: `A chart is a compressed record of every decision made in a market over a
period of time. Learning to read one is not learning to predict the future —
it's learning to read the present: what is happening and what it suggests
about the balance of buyers and sellers.

---

### The Candlestick

Each candle contains four data points: **open**, **high**, **low**, and
**close**. The body is the rectangle between open and close. The wicks are
the thin lines extending to the high and low.

A green candle means price closed higher than it opened — buyers won. A red
candle means sellers won. The size of the body reflects conviction. A large
green body means buyers pushed hard and held their gains; a small body
(doji) signals indecision. Long wicks signal rejection — sellers appeared
at the high, buyers appeared at the low.

---

### Timeframes

Each timeframe shows a different resolution of the same market.

Intraday (1-minute, 5-minute, 15-minute, 1-hour) is used for day trading
and execution timing. The daily chart — one candle per trading day — is the
most important for identifying trends and major structure. Weekly and monthly
are used for large-scale context.

**The EdgeFlow approach:** establish the daily trend first, then the 4-hour
or 1-hour for structure, then the 15-minute for entry timing. Always trade
in the direction of the higher timeframe unless there is a specific reason
not to.

---

### Support and Resistance

**Support** is a price level where buying has historically stopped declines.
**Resistance** is where selling has historically stopped rallies.

These levels work because of market memory. When price bounced hard at a
level last month, participants remember. When it approaches again, they make
decisions based on what happened before.

Identify levels by looking for repeated touches — price reached a level,
reversed, and came back. Previous highs and lows become future support and
resistance. Round numbers attract attention from both humans and algorithms.

**Key concept:** when support breaks, it typically becomes resistance on the
way back up. This flip is one of the most reliable patterns in technical
analysis.

---

### Volume

Price tells you what happened. Volume tells you how many people participated.

High volume on a move signals conviction — it is likely significant. Low
volume on a rally signals weakness — fewer participants are joining. Volume
spikes at key levels often reveal institutional activity: heavy buying at
support (accumulation) or heavy selling at resistance (distribution).

**Rule:** never take a technical level seriously without checking volume.
A breakout on low volume is not a real breakout.

---

### Trend

**Uptrend:** higher highs and higher lows. Buyers are in control.
**Downtrend:** lower highs and lower lows. Sellers are in control.
**Ranging:** price moves horizontally between support and resistance. Neither
side has control.

Trends exist because institutional capital moves slowly. A pension fund
buying a position does so over weeks or months. That sustained buying
creates uptrends. This is why trading with the trend works.

---

### The Complete Chart Read — In Order

1. **Daily timeframe first.** What is the major trend?
2. **Identify key levels.** Where is significant support and resistance?
3. **Read the recent candles.** What story are they telling?
4. **Check volume.** Does it confirm the price action?
5. **Zoom in.** Use the 1-hour or 15-minute to time your entry.

This sequence is the foundation every lesson in School 4 is built on.
The EdgeFlow trade plan begins with exactly this analysis.`,
  },
  {
    slug: "market-indices-sp500-nasdaq-dow",
    title: "Market Indices — The S&P 500, Nasdaq, and Dow",
    description: "How the major indices work, what each one represents, and how index context shapes every trade decision.",
    sortOrder: 4,
    estimatedMinutes: 14,
    difficultyLevel: 1,
    conceptTags: ["indices", "spx", "spy", "qqq", "dow", "russell-2000", "vix", "market-context"],
    readingContent: `When traders say "the market is up today," they're referring to an index.
Understanding indices is foundational — every options strategy is
contextualized by what the major indices are doing.

An index is a mathematical construct tracking a group of securities. It's
not directly tradeable, but ETFs and futures that track it are, and they're
among the most liquid instruments in the world.

---

### The S&P 500

Tracks the 500 largest US companies by market capitalization. It is
**market-cap weighted** — Apple and Microsoft, with their massive market caps,
have far more influence than a $50B company. When large-cap tech moves,
the S&P 500 moves with it.

The S&P 500 is the primary US equity benchmark. Institutions measure
performance against it.

**Tradeable versions:** SPY (ETF, most liquid in the world by volume) and
SPX (index options — cash-settled, Section 1256 tax treatment).

---

### The Nasdaq-100

Tracks the 100 largest non-financial Nasdaq-listed companies. Heavily
concentrated in technology — Apple, Microsoft, Nvidia, Amazon, Meta,
Alphabet, and Tesla dominate. More volatile than the S&P 500. Outperforms
when growth and risk appetite are high; underperforms when rates rise and
investors rotate to value.

**Tradeable versions:** QQQ (ETF) and NQ (futures contract, CME Globex).

---

### The Dow Jones Industrial Average

Tracks 30 large-cap companies selected by committee. It is **price-weighted**:
the company with the highest share price has the most index influence,
regardless of market cap — an unusual quirk that makes the Dow less useful
for actual market analysis than the S&P 500. Watch it for headline sentiment;
use S&P 500 for trading context.

---

### The Russell 2000

Tracks the 2,000 smallest companies in the Russell 3000 — the primary
small-cap benchmark. When the Russell outperforms large caps, institutional
risk appetite is high. When it underperforms, institutions are rotating to
safety.

**Tradeable versions:** IWM (ETF) and RUT (index options, cash-settled,
Section 1256).

---

### The VIX

The CBOE Volatility Index measures the implied volatility of S&P 500 options
over the next 30 days. It reflects collective market expectations of future
volatility.

**VIX levels:**
- Below 15: complacency, cheap options
- 15–25: normal
- 25–35: elevated stress, wider spreads, opportunities for disciplined premium sellers
- Above 35: fear event, market dislocation

VIX and SPY move inversely. When SPY falls sharply, VIX typically spikes.
Watch for divergences — SPY rallying while VIX rises signals stress beneath
the surface.

---

### Indices in Your Trading

**Broad market trend:** align your directional bias with the S&P 500 trend.

**Sector rotation:** Nasdaq outperforming signals growth/tech flow;
Russell outperforming signals small-cap risk appetite.

**VIX level:** determines your strategy. Low IV = options cheap, consider
buying. High IV = premium elevated, consider selling. School 2 covers this
in full.

**Correlation risk:** in sharp S&P 500 sell-offs, individual stocks move
with the index regardless of their own fundamentals.

The EdgeFlow terminal's Market Snapshot panel shows VIX level, IVR
percentile, and the SPY/QQQ/IWM relationship in real time — the context
you need before every trade.`,
  },
];

async function main() {
  console.log("Loading School 1 Module 1 lesson content...\n");
  console.log(`Publish updated lessons: ${SHOULD_PUBLISH ? "yes" : "no"}\n`);

  const school = await prisma.academySchool.findUnique({ where: { slug: SCHOOL_SLUG } });
  if (!school) throw new Error("FOUNDATIONS school not found. Run prisma/seed-academy.ts first.");

  const module = await prisma.academyModule.findFirst({
    where: { schoolId: school.id, title: MODULE_TITLE },
  });
  if (!module) throw new Error(`Module "${MODULE_TITLE}" not found. Run prisma/seed-academy.ts first.`);

  let updated = 0;

  for (const lesson of LESSONS) {
    await prisma.academyLesson.upsert({
      where: { slug: lesson.slug },
      update: {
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
    console.log('Lessons remain unpublished. Re-run with ACADEMY_PUBLISH_S1M1="true" when ready to show them.');
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
