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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S1M2 === "true";
const SCHOOL_SLUG = "FOUNDATIONS";
const MODULE_TITLE = "Stocks & ETFs";

const LESSONS = [
  {
    slug: "what-a-stock-actually-is",
    title: "What a Stock Actually Is",
    description: "Stocks as real ownership, common versus preferred shares, dividends, market capitalization, and why the underlying matters for options traders.",
    sortOrder: 1,
    estimatedMinutes: 15,
    difficultyLevel: 1,
    conceptTags: ["stocks", "equity", "ownership", "dividends", "market-cap", "options-underlying"],
    readingContent: `When you buy a share of Apple, you don't receive a certificate, a product, or a promise. You receive a fractional ownership stake in one of the largest companies in human history.

That ownership is real. It has legal standing. It entitles you to things. Most traders never think about what those things are — and understanding them changes how you think about every equity trade.

---

### What Ownership Means

A publicly traded company divides its ownership into shares. Apple currently has roughly 15 billion shares outstanding. If you own 100 shares, you own approximately 0.0000007% of Apple — its assets, its future earnings, and its obligations.

This ownership is proportional and permanent until you sell. The company cannot take your shares away. If Apple's board of directors makes a decision you disagree with, you have legal recourse — because you are a part-owner.

**Shares outstanding** is the total number of shares a company has issued. It matters because it determines your percentage ownership and affects how earnings per share is calculated. When a company does a stock buyback — repurchasing its own shares — shares outstanding decreases, which mathematically increases earnings per share without the company actually earning more.

---

### Common vs. Preferred Stock

Most retail traders buy and sell **common stock**. Common shareholders get:

- Voting rights at shareholder meetings (typically one vote per share)
- Dividends, if the company pays them — but dividends are discretionary, not guaranteed
- A claim on assets if the company liquidates — but only after creditors and preferred shareholders are paid

**Preferred stock** is a different class. Preferred shareholders receive fixed dividends that must be paid before common dividends, and they have priority in liquidation. They typically don't have voting rights. Preferred stock behaves more like a bond than a stock — it's used primarily by income-focused institutional investors and is less relevant to options traders.

When you see a ticker like AAPL in your broker, you're trading common stock unless otherwise specified.

---

### Dividends

A dividend is a cash payment a company makes to shareholders, typically quarterly. It's a distribution of profits — the company earned money, and instead of reinvesting all of it, it returns a portion directly to shareholders.

**Dividend yield** is the annual dividend divided by the share price. A stock trading at $100 that pays $4 per year in dividends has a 4% yield.

For options traders, dividends matter for one specific reason: **ex-dividend date**. When a stock goes ex-dividend, its price typically drops by approximately the dividend amount on that day. If you're holding a call option through an ex-dividend date without accounting for this, the drop can reduce your position's value unexpectedly. Short call holders face early assignment risk around ex-dividend dates.

---

### Market Capitalization

Market cap is the total market value of all a company's outstanding shares.

**Market cap = share price × shares outstanding**

Apple at $175/share with 15 billion shares outstanding has a market cap of roughly $2.6 trillion.

Market cap categories:
- **Mega cap:** $200B+ (Apple, Microsoft, Nvidia, Amazon, Alphabet)
- **Large cap:** $10B–$200B (most S&P 500 members)
- **Mid cap:** $2B–$10B
- **Small cap:** $300M–$2B
- **Micro cap:** Below $300M

These categories matter for options traders because they correlate with liquidity. Mega and large caps have liquid options markets with tight spreads. Mid caps are tradeable but require attention to spread width. Small and micro caps often have options markets too thin for reliable execution — wide spreads, poor fills, and difficulty exiting positions. EdgeFlow's Smart Strike Selector filters for liquidity automatically, but understanding why is important.

---

### What Moves a Stock Price

A stock price is the market's current best estimate of the present value of all future cash flows the company will generate. That sentence is worth rereading.

It means price is forward-looking. The stock doesn't just reflect what the company earned last quarter — it reflects what the market believes the company will earn over the next 5, 10, 20 years, discounted to today's value.

This is why a company can report record profits and its stock drops — if the record profits were already priced in and guidance for the next quarter disappointed, the forward estimate dropped, and so did the stock.

The three primary drivers of stock price movement:

**Earnings:** What the company actually earns relative to what analysts expected. This is the most powerful short-term catalyst. Earnings surprises — positive or negative — create the largest single-day moves in most stocks.

**Guidance:** What management says about the future. Even with strong current earnings, weak forward guidance will drop a stock. Strong guidance with mediocre current earnings can send a stock higher.

**Macro conditions:** Interest rates, inflation, economic growth expectations. When rates rise, the discount rate applied to future earnings increases, which reduces the present value of those earnings — and stock prices fall. This is the mathematical reason why rising rates are generally negative for equities.

---

### Why This Matters for Options Traders

Options derive their value from the underlying stock. Understanding what the stock is — and what moves it — is not optional background knowledge. It is the foundation of every options position you'll ever take.

When you sell a put on Apple, you are taking on the obligation to buy Apple shares at the strike price. That position has a real-world meaning: you are agreeing to own Apple at that price if the market moves against you. If you don't understand what Apple is and what could move it, you are trading blind.

The best options traders understand the underlying first. The option is the vehicle. The underlying is the destination.`,
  },
  {
    slug: "etfs-what-they-are-and-how-they-work",
    title: "ETFs: What They Are and How They Work",
    description: "ETF mechanics, authorized participants, core trading ETFs, ETF options liquidity, and the SPY versus SPX distinction.",
    sortOrder: 2,
    estimatedMinutes: 16,
    difficultyLevel: 1,
    conceptTags: ["etfs", "spy", "qqq", "authorized-participants", "index-options", "section-1256"],
    readingContent: `SPY, QQQ, IWM, GLD, TLT. These tickers appear constantly in trading conversations. They are ETFs — Exchange-Traded Funds — and they are among the most important instruments a professional trader works with.

Understanding what an ETF actually is, how it's constructed, and why its properties are different from an individual stock will change how you use them.

---

### What an ETF Is

An ETF is a fund that holds a collection of assets — stocks, bonds, commodities, or other instruments — and issues shares of itself that trade on an exchange like a stock.

When you buy one share of SPY, you are buying a proportional interest in a fund that holds all 500 companies in the S&P 500, weighted by market capitalization. You get instant diversification across 500 companies in a single transaction.

The key mechanical difference from a mutual fund: ETFs trade intraday. A mutual fund's price is set once per day at the close. An ETF's price changes continuously during market hours, just like a stock. You can buy SPY at 10:15 AM and sell it at 2:45 PM the same day.

---

### How ETF Pricing Stays Accurate: Authorized Participants

An ETF's share price stays closely aligned with the value of its underlying holdings through a mechanism involving large institutional players called **authorized participants (APs)**.

If SPY's market price drifts above the value of its underlying holdings (a premium), an AP can create new SPY shares by delivering the underlying basket of stocks to the fund, then selling those SPY shares into the market at the elevated price — locking in a profit and pushing the price back down.

If SPY trades below its underlying value (a discount), an AP redeems SPY shares for the underlying basket, buying SPY cheap in the process — again profiting, and pushing the price back up.

This arbitrage mechanism keeps ETF prices extremely close to their net asset value under normal market conditions. For liquid ETFs like SPY and QQQ, the discount or premium is typically less than 0.01%. During market stress events — March 2020, for example — some ETFs briefly traded at larger discounts as the mechanism struggled to keep up with rapid selling.

---

### The ETFs You'll Trade Most

**SPY — SPDR S&P 500 ETF Trust**
Tracks the S&P 500. Most liquid ETF in the world. Options market is extremely deep — tight spreads, excellent liquidity across all strikes and expirations. The go-to instrument for broad market index exposure and premium-selling strategies.

**QQQ — Invesco Nasdaq-100 ETF**
Tracks the Nasdaq-100. Heavily weighted toward technology. More volatile than SPY. Options market is nearly as liquid. Used when you want amplified exposure to tech sector moves.

**IWM — iShares Russell 2000 ETF**
Tracks the Russell 2000 small-cap index. Less liquid than SPY/QQQ but still has a solid options market. Used for small-cap exposure and as a risk appetite indicator.

**GLD — SPDR Gold Shares**
Tracks gold prices by holding physical gold in vaults. Used for commodity exposure, hedging, and as a safe-haven play during equity stress.

**TLT — iShares 20+ Year Treasury Bond ETF**
Tracks long-duration US Treasury bonds. Price moves inversely to long-term interest rates. When rates rise, TLT falls; when rates fall, TLT rises. Used for bond market exposure and as a hedge against equity drawdowns.

**XLK, XLF, XLE, XLV (SPDR Sector ETFs)**
Each sector ETF tracks a specific S&P 500 sector. XLK is technology, XLF is financials, XLE is energy, XLV is healthcare. Used to express sector-specific views without single-stock risk.

---

### Why Options Traders Use ETFs

ETFs solve several problems that individual stocks create:

**No earnings risk.** Individual stocks have quarterly earnings reports that can move the stock 10–20% overnight. ETF prices don't gap like that because the gain or loss of one company is diluted across hundreds. Selling premium on SPY doesn't carry earnings gap risk the way selling premium on a single stock does.

**Defined, trackable behavior.** SPY's behavior is driven by macro factors — Fed policy, economic data, market sentiment — that are more forecastable than the idiosyncratic risks of individual companies. A lawsuit, a product failure, a CEO scandal can crater a stock. None of those events affect SPY materially.

**Liquidity.** SPY and QQQ have options markets that are orders of magnitude more liquid than most individual stocks. The bid-ask spread on an SPY at-the-money option is often $0.01–$0.02. The same contract on a mid-cap stock might be $0.30 wide. That difference is real money across hundreds of trades.

**Index option tax treatment.** SPX options (the S&P 500 index — not SPY) and RUT options qualify for Section 1256 treatment: 60% long-term / 40% short-term capital gains regardless of holding period. SPY options don't get this treatment. This is why professional premium sellers often prefer SPX over SPY for tax efficiency — covered in full in School 6.

---

### ETF vs. Index Options: A Practical Distinction

SPY and SPX both track the S&P 500, but they're different instruments:

**SPY** is an ETF. Options on SPY are American-style — they can be exercised at any time before expiration. SPY options can result in assignment (being forced to buy or sell SPY shares). Standard capital gains tax treatment.

**SPX** is the S&P 500 index itself. SPX options are European-style — they can only be exercised at expiration. SPX options are cash-settled — no shares change hands, only cash. Section 1256 tax treatment (60/40). Larger notional value — one SPX contract covers roughly 10x the notional of one SPY contract.

For most new traders, SPY is the starting point — smaller position sizes, familiar ETF format, no cash-settlement complexity. As position size grows and tax efficiency matters more, SPX becomes the preferred vehicle for index premium selling.

---

### The One Thing to Remember

An ETF is not a stock. It doesn't have earnings. It doesn't have a CEO who can make a bad decision that craters its price overnight. It doesn't have a product that can fail.

It is a vehicle for accessing broad, liquid, trackable market exposure.

That's exactly what makes it the foundation of most professional options strategies. When you're learning to sell premium for the first time, you'll do it on SPY. When you're learning iron condors, you'll start on SPY. The instrument is predictable enough that you can focus on learning the strategy, not managing unexpected single-stock events.`,
  },
  {
    slug: "reading-a-company-income-statement-and-balance-sheet",
    title: "Reading a Company: Income Statement and Balance Sheet",
    description: "The core financial statement language traders need before reading earnings reports or trading company-specific options.",
    sortOrder: 3,
    estimatedMinutes: 18,
    difficultyLevel: 1,
    conceptTags: ["fundamentals", "income-statement", "balance-sheet", "eps", "pe-ratio", "earnings"],
    readingContent: `You don't need to be an accountant to trade stocks and options well. But you need to know enough about financial statements to understand what moves a stock, why earnings matter, and how to assess whether a company is healthy or fragile.

This lesson covers the foundational layer. School 2 goes deeper into financial statement analysis for earnings trades. School 6 applies these concepts to your own trading business. This is the starting point.

---

### The Income Statement

The income statement — also called the profit and loss statement, or P&L — shows what a company earned over a period of time, typically a quarter or a year.

**Revenue (top line):** The total money the company brought in from selling its products or services. Revenue is reported before any costs are deducted. "Top-line growth" means revenue is growing.

**Cost of goods sold (COGS):** The direct costs of producing what the company sells. For a manufacturer, this is materials and labor. For a software company, it might be server costs and support.

**Gross profit:** Revenue minus COGS. This tells you how efficiently the company converts revenue into profit before overhead.

**Operating expenses:** Costs not directly tied to production — R&D, sales and marketing, general and administrative costs. These are the costs of running the business beyond making the product.

**Operating income (EBIT):** Gross profit minus operating expenses. Earnings Before Interest and Taxes. This is what the core business generates.

**Net income (bottom line):** What's left after interest payments, taxes, and everything else. Net income is what gets divided by shares outstanding to calculate earnings per share (EPS).

**Earnings per share (EPS):** Net income divided by shares outstanding. This is the number analysts forecast and the number companies report against those forecasts. The gap between reported EPS and expected EPS is what moves stocks on earnings day.

---

### What Traders Actually Watch

You won't analyze every line of an income statement before every trade. What you will watch:

**EPS vs. estimate.** When a company reports, the headline is always "beat" or "miss." Beat by $0.10 on $1.00 expected = strong result. Miss by $0.05 = stock likely falls regardless of the absolute number.

**Revenue vs. estimate.** You can beat EPS but miss revenue — and the market often punishes revenue misses more than EPS beats can compensate for. Revenue shows whether the underlying business is growing.

**Guidance.** Management's forward-looking statements about the next quarter or year. Stocks trade on future expectations. Weak guidance after a strong quarter will often drop the stock. Strong guidance after a weak quarter can rescue it.

**Margins.** Gross margin and operating margin tell you whether the company is becoming more or less efficient. Expanding margins are bullish. Compressing margins — even with revenue growth — are a warning sign.

---

### The Balance Sheet

The balance sheet is a snapshot of what the company owns, what it owes, and what's left for shareholders — at a single point in time.

**Assets:** Everything the company owns or controls that has economic value.
- *Current assets:* Cash, accounts receivable, inventory — things that will convert to cash within a year.
- *Long-term assets:* Property, equipment, patents, goodwill — things that provide value over multiple years.

**Liabilities:** Everything the company owes.
- *Current liabilities:* Accounts payable, short-term debt — obligations due within a year.
- *Long-term liabilities:* Long-term debt, lease obligations — obligations due beyond a year.

**Shareholders' equity:** Assets minus liabilities. What would be left for shareholders if the company paid off all its debts. Also called book value.

The fundamental accounting equation: **Assets = Liabilities + Shareholders' Equity**

---

### The Metrics That Matter Most for Traders

**Debt-to-equity ratio:** Total liabilities divided by shareholders' equity. A high ratio means the company has taken on significant debt relative to its equity base. High debt amplifies both gains and losses — it's fine in good times, dangerous in bad times. A company with high debt is more vulnerable to rising interest rates.

**Cash position:** How much cash the company holds. Cash-rich companies have optionality — they can weather downturns, buy back stock, make acquisitions. Cash-poor companies may need to issue new shares (diluting existing shareholders) or take on debt to fund operations.

**Free cash flow:** Not on the balance sheet directly, but derived from the statements. Free cash flow is cash generated by operations minus capital expenditures. It's the cash the business actually produces, before financing decisions. Many analysts consider FCF more honest than net income because it's harder to manipulate with accounting choices.

---

### Price-to-Earnings: The Core Valuation Multiple

The P/E ratio is the most-used valuation metric in equity markets.

**P/E = Share price / Earnings per share**

If a stock trades at $100 and earned $5 per share over the last year, its P/E is 20. That means investors are paying $20 for every $1 of annual earnings.

What's a "good" P/E? It depends entirely on context:

- The S&P 500 historically trades at 15–18x earnings in normal conditions
- High-growth technology companies often trade at 30–50x or higher
- Mature, slow-growth companies might trade at 10–12x
- A company with a P/E of 5 might look cheap — or it might be pricing in that the business is declining

**Forward P/E** uses expected earnings for the next 12 months instead of the past 12. This is what the market actually prices — future expectations, not past results.

For options traders, the P/E context matters most around earnings. A high-P/E growth stock has priced in significant future growth. If it misses that expectation, the multiple can compress rapidly — the stock falls not just because earnings missed but because the premium valuation evaporates.

---

### This Is the Foundation

This lesson is the introductory layer. You now know enough to:

- Read an earnings report headline and understand what it means
- Identify whether a company is in solid financial shape or fragile
- Understand why a stock moves on earnings day even when the numbers "look good"
- Apply basic valuation context before trading options on a company

School 2 builds on this significantly — financial statement analysis for earnings trades goes into gross margin expansion, FCF yield, operating leverage, and how to read the 10-Q and 10-K for options trade context. School 6 returns to it from the business perspective for your own trading entity.

For now: know the income statement, know the balance sheet, know EPS and P/E. That's the foundation everything else in fundamental analysis is built on.`,
  },
];

async function main() {
  console.log("Loading School 1 Module 2 lesson content...\n");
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
    console.log('Lessons remain unpublished. Re-run with ACADEMY_PUBLISH_S1M2="true" when ready to show them.');
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
