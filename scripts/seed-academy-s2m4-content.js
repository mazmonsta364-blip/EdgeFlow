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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S2M4 === "true";
const SCHOOL_SLUG = "OPTIONS_TRADING";
const MODULE_TITLE = "Volatility & IV";

const LESSONS = [
  {
    slug: "implied-volatility-what-it-is-and-how-its-calculated",
    title: "Implied Volatility: What It Is and How It's Calculated",
    sortOrder: 1,
    description: "IV as a market-implied uncertainty price, calculated by inverting an options model from the actual traded option price.",
    estimatedMinutes: 26,
    difficultyLevel: 3,
    conceptTags: ["volatility", "implied-volatility", "black-scholes", "vix", "iv-rank"],
    readingContent: `Implied volatility is the single most important concept in options trading. It is simultaneously a pricing input, a market sentiment indicator, a trading signal, and a risk measure. Every advanced strategy in this school is built around reading IV correctly and positioning accordingly.

---

### The Inversion Problem

In the Black-Scholes model covered in Module 1, volatility is one of the inputs used to calculate an option's fair value. But in practice, we do not know the correct volatility. It is a forecast of an uncertain future. Every other input is observable: the current price, the strike, the time to expiration, and the risk-free rate. Volatility must be estimated.

Implied volatility solves this by inverting the process. Instead of plugging in a volatility estimate to get an option price, we plug in the option's actual market price and solve for the volatility that makes the model output equal that price.

Market price of option -> Black-Scholes inverted -> **Implied Volatility**

The IV that results is the market's consensus estimate of future volatility, embedded in the option's price. It is called implied because it is implied by what traders are actually paying for options, not calculated from historical data.

The critical insight: implied volatility is not a prediction of what volatility will be. It is a measure of what options buyers and sellers collectively agree to price in. When options are expensive, IV is high, not because volatility will definitely be high, but because participants are willing to pay for that protection or speculation.

---

### IV in Absolute Terms

IV is expressed as an annualized percentage. A 20% IV means:

- The market expects the underlying to move approximately +/-20% over the next year, one standard deviation
- Over one month: approximately +/-20% x sqrt(30/365) = +/-5.8%
- Over one day: approximately +/-20% x sqrt(1/252) = +/-1.26%

**The daily expected move formula:** Underlying Price x IV / sqrt(252)

For SPY at $550 with 18% IV:

Daily expected move = $550 x 0.18 / sqrt(252) = $550 x 0.18 / 15.87 = **$6.24**

The market is pricing in an average daily move of approximately +/-$6.24. Days with larger moves than this contribute to realized volatility being higher than implied; days with smaller moves contribute to realized volatility being lower.

---

### IV vs. VIX

The VIX is the CBOE's Volatility Index. It measures the implied volatility of the S&P 500 over the next 30 days, derived from SPX options prices. It is quoted in percentage points and represents annualized expected volatility.

VIX = 20 means SPX options are priced for approximately 20% annualized volatility, or about +/-1.26% per day on the S&P 500.

The VIX is the aggregate, market-wide IV measure for the S&P 500. Individual stocks and ETFs have their own IV levels that may differ substantially. A calm VIX of 14 can coexist with individual stock IVs of 30%, 50%, or higher around earnings events.

The relationship:

- High VIX above 25: market stress, expensive options broadly
- Low VIX below 15: market complacency, cheap options broadly
- Rising VIX: increasing uncertainty
- Falling VIX: decreasing uncertainty

For options traders, VIX context is essential but not sufficient. Your specific underlying's IV, not the VIX, determines whether the options you are trading are cheap or expensive.

---

### IV Percentile vs. IV Rank

Two measures are commonly used to contextualize current IV.

**IV Percentile** is the percentage of days over the past year where IV was lower than today's level. If IV has been below today's level on 75% of trading days in the past year, IV percentile is 75.

**IV Rank** measures where current IV sits within its 52-week high-low range.

IVR = (Current IV - 52-week low) / (52-week high - 52-week low) x 100

If the 52-week IV range is 14% to 40% and current IV is 32%:

IVR = (32 - 14) / (40 - 14) x 100 = **69**

Both measures contextualize whether IV is elevated or suppressed relative to recent history. They can give different readings. A stock with one extreme IV spike in the past year may show a low IVR even when current IV is elevated compared to most days.

EdgeFlow displays IVR by default in the Market Snapshot and Options Planner. The signal engine uses IVR as a quality filter for premium-selling signals. Signals generated at IVR above 50 score higher than identical technical setups at low IVR.

---

### What Drives IV Up and Down

IV rises when uncertainty increases: approaching earnings, macro events, geopolitical developments, and market stress.

IV falls when uncertainty resolves: after earnings, after Federal Reserve meetings, after any anticipated catalyst has passed.

IV also mean-reverts. IV has a long-run average for any given underlying, and periods of elevated IV tend to normalize back toward that average over time. For most large-cap stocks and indices, the mean-reversion tendency is reliable enough to be a component of the premium-selling edge: sell high IV and wait for it to revert.

There is also seasonality. IV tends to be suppressed in calm summer markets and elevated in historically volatile fall periods. This pattern is not reliable enough to trade mechanically, but it provides useful context for when to be more or less aggressive with premium selling.`,
  },
  {
    slug: "volatility-historical-vs-implied",
    title: "Historical vs. Implied Volatility and the Volatility Risk Premium",
    sortOrder: 2,
    description: "Historical volatility measures realized movement; implied volatility prices expected movement. The spread between them is the core premium-selling edge.",
    estimatedMinutes: 28,
    difficultyLevel: 3,
    conceptTags: ["volatility", "historical-volatility", "implied-volatility", "volatility-risk-premium", "iv-hv-spread"],
    readingContent: `The volatility risk premium is the most important structural edge in options markets. It is the consistent tendency for implied volatility to exceed realized volatility over time, meaning options are, on average, more expensive than they should be based on actual subsequent price movement.

Understanding this premium, what it is, why it exists, and how to capture it, is the intellectual foundation of systematic premium selling.

---

### Historical Volatility

Historical volatility, also called realized volatility or HV, measures how much the underlying actually moved over a specific past period.

The standard calculation is the annualized standard deviation of daily returns over a lookback window, typically 20, 30, or 60 days.

If SPY moved an average of +/-0.8% per day over the past 30 days, its 30-day realized volatility is approximately 0.8% x sqrt(252), or about 12.7% annualized.

HV is backward-looking. It tells you what happened. It does not predict what will happen.

---

### The Premium: IV Minus HV

Implied volatility represents what the market expects. Historical volatility represents what actually happened. The difference between them, IV minus subsequent realized volatility, is the volatility risk premium.

Historically, across multiple studies of the S&P 500:

- Implied volatility, as measured by VIX, has averaged approximately 19-20% over long periods
- Realized volatility has averaged approximately 15-17% over the same periods
- The premium has averaged roughly 2-5 volatility points

This means options have historically been priced as if markets would be more volatile than they actually were. Buyers of protection consistently overpaid. Sellers of options consistently collected more premium than the actual volatility warranted.

---

### Why the Premium Exists

**Demand for protection.** Institutional investors buy puts to hedge equity portfolios. This structural demand for downside protection keeps put IV elevated above realized volatility. Buyers are willing to pay above fair value for protection.

**Uncertainty premium.** Future volatility is unknown. The market prices in a premium for that uncertainty, just as any insurance product charges more than its expected payout value. Buyers of options are paying for certainty. Sellers collect for accepting uncertainty.

**Behavioral factors.** Traders often overweight tail risk. They fear large losses more than the probabilities warrant. This elevated fear creates demand for OTM puts at prices above actuarial fair value.

---

### Capturing the Volatility Risk Premium

The volatility risk premium is the structural reason systematic premium selling has worked historically. By consistently selling options at elevated IV and closing when IV mean-reverts or at expiration, sellers capture the spread between implied and realized volatility.

The mechanism:

- Sell option at IV = 22%
- Market moves as if realized volatility = 16%
- Options were priced for 22% movement
- Actual movement only warranted 16% premium
- The excess 6 volatility points were collected premium that was not earned back by adverse moves

This premium is not guaranteed on any single trade. It is a statistical tendency that manifests over many trades. Individual trades can and do lose when realized volatility exceeds implied, as happens in market corrections and panic events.

The premium disappears or reverses in crisis scenarios like 2008 or March 2020, where realized volatility dramatically exceeded implied for extended periods. Short vega positions built without proper risk management can be devastated in these environments.

The practical implication: the volatility risk premium is an edge, not a guarantee.

Capturing it requires:

- Selling at elevated IV, often IVR above 50
- Defined risk structures that survive periods of elevated realized volatility
- Position sizing conservative enough to survive drawdowns
- Systematic execution instead of discretionary holding through losses

---

### IV vs. HV in Trade Selection

Reading the relationship between current IV and recent HV gives you a real-time read on whether options are rich or cheap.

**IV significantly above HV, IV/HV ratio greater than 1.2:** options are expensive relative to recent realized movement. Favorable for selling. The implied move priced into options exceeds what the underlying has recently done.

**IV roughly equal to HV:** neutral. Options are approximately fairly priced based on recent behavior.

**IV significantly below HV, IV/HV ratio below 0.8:** options are cheap relative to recent movement. Unfavorable for selling. The market is pricing in calm while the underlying has been volatile.

EdgeFlow's signal engine includes this IV/HV relationship in its scoring. Premium-selling signals with IV substantially above recent HV score higher because the edge is more compelling when the premium exceeds recent realized volatility by a meaningful margin.

---

### The Reversion Trade

One pure expression of the volatility risk premium is the IV reversion trade: selling options specifically when IV is elevated and likely to mean-revert, then closing when IV has normalized.

The setup:

- IV spikes above its historical average due to earnings, a macro event, or a fear spike
- You sell premium at the elevated IV
- IV mean-reverts over the following weeks
- Your position benefits from both theta decay and IV compression

This is the double-tailwind trade. Theta and vega both work in your favor. The option loses value as time passes and loses value again as IV falls.

The risk is that IV spikes further instead of reverting. Elevated uncertainty becomes more elevated uncertainty. This is why crisis environments require reduced size and defined risk even when IV appears compelling.`,
  },
  {
    slug: "volatility-skew",
    title: "The Volatility Skew: Why OTM Puts Cost More",
    sortOrder: 3,
    description: "Why puts usually trade at higher IV than equivalent calls, how the 1987 crash shaped the skew, and how skew affects strategy selection.",
    estimatedMinutes: 28,
    difficultyLevel: 3,
    conceptTags: ["volatility", "skew", "put-skew", "volatility-smile", "bull-put-spread"],
    readingContent: `If Black-Scholes were a perfect model and markets were perfectly efficient, every option on the same underlying with the same expiration would have the same implied volatility. Reality looks nothing like this. OTM puts trade at higher IV than ATM options, which often trade at higher IV than OTM calls. This systematic pattern is the volatility skew, and understanding it is essential for any serious options trader.

---

### What the Skew Looks Like

Plot implied volatility on the vertical axis against strike price on the horizontal axis for a single expiration. The result for equity indices like SPY or SPX usually looks like a downward-sloping curve:

- Deep OTM puts: highest IV
- Near-the-money puts: elevated IV
- ATM options: baseline IV
- Near-the-money calls: slightly lower IV
- Deep OTM calls: lower IV

The curve slopes downward from left to right. Put strikes have progressively higher IV as they move further below the current price.

This is called put skew or negative skew. It is characteristic of equity and equity index options and has been consistently present since the 1987 market crash.

---

### Why the Skew Exists

**The 1987 crash and institutional memory.**

Before October 1987, implied volatility was relatively flat across strikes for equity options. The crash, a 22% single-day decline in the Dow Jones, revealed that markets could fall far more than the normal distribution assumed.

After the crash, options markets began pricing in the possibility of large, sudden downside moves. OTM puts became more expensive because participants recognized their genuine value as crash protection.

The skew has remained elevated ever since. It is a permanent feature of equity options markets, not a temporary anomaly.

**Structural demand for downside protection.**

Institutional portfolio managers must manage downside risk. They buy OTM puts to hedge equity portfolios against large declines. This consistent institutional demand keeps OTM put prices elevated above what a flat volatility model would predict.

The demand is structural. These institutions are not always trading a view. Often they are managing mandated risk limits.

**Fat-tailed reality.**

Equity markets have fat tails. Extreme moves happen more frequently than a normal distribution predicts. The market prices actual crash behavior into OTM puts.

**Supply imbalance.**

There is more natural demand for OTM puts than there is supply from risk-tolerant sellers willing to take the other side. When demand exceeds supply, prices rise. That excess price appears as elevated IV.

---

### Measuring Skew

The skew is commonly measured by comparing the IV of OTM puts to the IV of OTM calls at the same delta.

**25-delta skew = IV of 25-delta put - IV of 25-delta call**

A 25-delta skew of +8 means the 25-delta put has 8 volatility points more IV than the 25-delta call.

A steeper skew indicates:

- More fear in the market
- Greater demand for downside protection
- Higher tail-risk pricing

A flat or shallow skew indicates:

- Less fear
- Reduced demand for protection
- Lower tail-risk pricing

The skew is a real-time fear gauge. Sometimes it is more informative than the VIX because it measures the specific premium on downside protection rather than overall volatility.

---

### How Skew Affects Strategy Selection

**Bull put spreads benefit from the skew.** When you sell a 0.25 delta put, you are selling elevated skew premium. When you buy the further OTM put as your hedge, you buy lower premium farther down the curve. This difference can create an additional structural edge.

The wider the skew, the more attractive a bull put spread can become relative to a bear call spread at equivalent deltas. Bull put spreads often have a premium advantage that bear call spreads lack precisely because of the skew.

**Bear call spreads are slightly disadvantaged by normal equity skew.** You are selling the 0.25 delta call at lower IV and buying the farther OTM call at still-lower IV. The call side often offers less premium for comparable distance.

**Iron condors collect skew premium on the put side.** The short put benefits from elevated skew. The short call benefits from call-side premium. The overall iron condor often reflects put-weighted skew premium.

**Risk reversals express a skew view.** Buying a call and selling a put at comparable deltas creates a position that can profit if skew flattens. This is typically an institutional structure used to express macro views on crash-risk pricing.

---

### Skew During Market Stress

During stress events, skew steepens dramatically. OTM put IV can spike far above ATM IV because demand for protection surges.

This steepening is informative:

- Rising skew before a large price move can signal institutional hedging
- Extreme skew can indicate fear is near a peak
- Rapid skew collapse after an event can be favorable for short put spreads

EdgeFlow monitors skew as a context variable. When skew is extreme, the edge for selling OTM puts may be higher than normal, but the underlying market risk causing that skew is also higher. This tension is exactly why regime context matters alongside skew measurement.`,
  },
  {
    slug: "the-volatility-term-structure-and-how-to-read-it",
    title: "The Volatility Term Structure and How to Read It",
    sortOrder: 4,
    description: "How IV varies across expiration dates and how that curve informs calendars, diagonals, credit spreads, and 0DTE trades.",
    estimatedMinutes: 28,
    difficultyLevel: 3,
    conceptTags: ["volatility", "term-structure", "contango", "backwardation", "calendar-spreads"],
    readingContent: `The volatility surface has two dimensions: the strike dimension, covered by skew, and the time dimension. The term structure of volatility describes how implied volatility varies across different expiration dates for the same underlying. Reading it correctly determines which expiration is optimal for any given strategy.

---

### What the Term Structure Shows

Plot implied volatility on the vertical axis against expiration date on the horizontal axis, using ATM options for each expiration. The result is the volatility term structure.

In normal, calm market conditions, the term structure is upward-sloping, also called contango:

- Near-term expirations: lower IV
- Medium-term expirations: moderate IV
- Longer-term expirations: higher IV

This upward slope reflects the intuition that more time means more uncertainty. Over six months, more unexpected events can occur than over seven days. Longer-dated options command a premium for that additional uncertainty.

In stressed markets, the term structure can invert, which is called backwardation:

- Near-term expirations: very high IV
- Medium-term expirations: lower IV
- Longer-term expirations: lower IV

Inversion happens when a specific near-term event or crisis makes the immediate future more uncertain than the distant future. The market expects high volatility now, with uncertainty normalizing later.

---

### Reading the VIX Futures Term Structure

The VIX futures market gives a direct read on the volatility term structure for S&P 500 volatility.

**VIX spot** is the current 30-day implied volatility of SPX options.

**VIX futures** are contracts that settle to the VIX at future dates.

When VIX futures are higher than VIX spot, the market expects volatility to rise or requires a premium to hold volatility exposure into the future. When spot VIX is above futures, the curve is inverted and the market expects current stress to resolve.

The practical read:

- Steep contango: complacent market, volatility expected to remain low or rise gradually
- Flat term structure: uncertainty about volatility direction
- Backwardation: stress event, near-term volatility elevated, market expects resolution

Backwardation can create opportunities for short-dated premium selling, but only if the trade can survive the event that caused the inversion.

---

### Calendar Spreads and Term Structure

Calendar spreads sell a near-dated option and buy a further-dated option at the same or similar strike.

In contango, the further-dated option often has higher IV than the near-dated option. You are buying higher-IV options and selling lower-IV options. That is not ideal from an IV relationship standpoint, but the trade can still work because the near-dated option decays faster.

In backwardation or a flat term structure, the near-dated option can have higher IV than the further-dated option. Now the calendar has a better volatility relationship: you are selling high IV in the front month and buying lower IV in the back month.

The ideal calendar entry often occurs when the near-term option is rich because of event premium, but the longer-dated option carries more stable value.

The question is not simply whether the front month is expensive. The question is why it is expensive and whether the position can survive the event that premium is pricing.

---

### Selecting the Right Expiration

Term structure directly informs expiration selection.

**Credit spreads and iron condors:** the 30-45 DTE entry zone is both a theta decision and a term structure decision. It captures meaningful premium while avoiding the most dangerous near-expiration gamma zone.

**Long options:** near-dated options may be cheaper but decay faster. Further-dated options cost more but provide more time and more vega exposure.

**Diagonal spreads:** sell near-dated premium and buy further-dated exposure. The term structure determines whether the volatility relationship helps or hurts the trade.

**0DTE options:** near-term IV may be low in calm contango markets or high in backwardated stress markets. Either way, 0DTE has a separate gamma profile. The expiration choice changes the product.

---

### The Complete Volatility Surface

Combining skew and term structure produces the full volatility surface: how the market prices uncertainty across both strikes and expirations.

Professional volatility traders trade the surface itself. They buy IV at one strike and expiration and sell it at another. They are not always making a directional bet on the underlying. They are trading mispricing in the shape of volatility.

For systematic premium sellers, the surface provides:

- Strike selection guidance: sell into elevated skew and buy hedges where skew is lower
- Expiration selection guidance: sell in the optimal DTE range given the current curve
- Entry timing signals: when skew and term structure both favor the strategy, the edge compounds

After this module, you have the full conceptual toolkit that the strategy modules build on: pricing, risk, Greeks, IV, skew, and term structure.

The credit spread module is next. Every element of what you have learned — IV selection, delta probability, theta collection, defined risk, and skew premium — comes together in the structure of a well-executed credit spread.`,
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

async function moveExistingVixLesson(moduleId) {
  const vix = await prisma.academyLesson.findUnique({ where: { slug: "volatility-vix" } });
  if (!vix) return;

  await prisma.academyLesson.update({
    where: { slug: "volatility-vix" },
    data: {
      moduleId,
      sortOrder: 5,
      title: "The VIX: Fear Gauge and Hedging Tool",
      isPublished: SHOULD_PUBLISH,
    },
  });
  console.log("  Kept volatility-vix as supplemental lesson at sortOrder 5");
}

async function main() {
  console.log("Loading S2-M4 Implied Volatility & Surface content...\n");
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

  await moveExistingVixLesson(module.id);

  console.log(`\nDone. ${LESSONS.length} core volatility lessons loaded.`);
  console.log(`Published: ${SHOULD_PUBLISH ? "yes" : "no"}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
