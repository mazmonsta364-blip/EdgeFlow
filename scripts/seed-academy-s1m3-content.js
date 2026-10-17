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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S1M3 === "true";
const SCHOOL_SLUG = "FOUNDATIONS";
const MODULE_TITLE = "Introduction to Options";

const LESSONS = [
  {
    slug: "order-types-in-practice",
    title: "Order Types in Practice",
    description: "Practical execution discipline for options traders: limit orders, stops, fill quality, bracket orders, and the EdgeFlow trade execution sequence.",
    sortOrder: 1,
    estimatedMinutes: 16,
    difficultyLevel: 1,
    conceptTags: ["options", "orders", "execution", "limit-orders", "slippage", "trade-planner"],
    platformActions: [
      {
        type: "TRADE_PLANNER",
        title: "Practice the Options Execution Sequence",
        description: "Open the Trade Planner and build a practice options trade. Confirm the setup, choose a structure, check spread width, enter a limit price, and define exit orders.",
        toolRoute: "/terminal/plan",
        toolContext: { exercise: true, task: "options-execution-sequence", mode: "education" },
        requiredForCompletion: true,
      },
    ],
    readingContent: `Module 1 introduced the major order types. This lesson makes them practical — when to use each one, what can go wrong, and the specific rules that professional options traders follow for execution.

The difference between a good trade idea poorly executed and a good trade idea well executed is often just order type discipline.

---

### The Non-Negotiable Rule for Options

Before anything else: **never use a market order on options.**

This is not a preference. It's a rule that will save you money repeatedly over your trading career.

Options markets — even on liquid instruments like SPY — have wider bid-ask spreads than the underlying stock. An ATM SPY option might have a $0.01 spread during peak liquidity at midday. That same option at 9:32 AM might have a $0.15 spread. A market order fills at the ask when buying and at the bid when selling. In a $0.15 spread, that's $15 per contract you're leaving behind immediately.

On less liquid instruments, the spread can be $0.30, $0.50, or more. A market order on a $2.00 option with a $0.40 spread means you're buying at $2.20 or selling at $1.80 — a 20% immediate deficit.

**Always use limit orders on options. Price at the midpoint and adjust.**

---

### Limit Orders: Mid, Bid, and Ask Strategy

When you enter an options trade with a limit order, you need to choose your price. The standard approach:

**Start at the midpoint.** The midpoint is (bid + ask) / 2. On a bid of $2.00 / ask of $2.20, the mid is $2.10. Place your limit at $2.10. On liquid instruments during regular hours, you will often get filled at or near the mid.

**If you don't fill in 30–60 seconds, adjust.** Move toward the natural (the side you need to pay or receive). Buying: move from $2.10 toward $2.20. Selling: move from $2.10 toward $2.00. Move in $0.01–$0.05 increments.

**How far to move depends on urgency.** If you need to enter before a catalyst, you may pay closer to the natural. If you're not in a hurry, you can work the mid patiently — especially on multi-leg spreads where the combined edge of getting a good fill compounds.

**On multi-leg spreads (credit spreads, iron condors):** always enter as a single spread order, not as individual legs. Entering legs separately exposes you to leg risk — the first leg fills and the second moves against you while you're trying to fill it. Every broker platform that supports options spreads allows you to enter a two-leg or four-leg spread as a single order.

---

### Stop Orders on Options: Why You Usually Don't Use Them

On stocks, stop orders are a standard risk management tool. On options, they're dangerous for several reasons.

**Bid-ask spread amplifies stop behavior.** When a stock drops and triggers your stop on an option, the option's bid may have already collapsed well beyond the price that triggered your stop. You submit a market order (because that's what stop orders become) into a wide, stressed bid-ask spread. The fill is often far worse than intended.

**Time decay and IV changes move option prices independently of the underlying.** Your option's value can decline enough to trigger your stop even if the underlying stock barely moves — because IV dropped or theta eroded the position overnight.

**Alternative approach for options exits:** use the underlying price as your stop reference, not the option price. Define your stop as "if the underlying reaches X, I close the position manually or with a conditional order." This keeps your stop logic tied to the actual market driver rather than the noisy derivative price.

EdgeFlow's trade plan includes a defined stop level on the underlying for every options position — that's the correct place to track your risk.

---

### Good Till Cancelled vs. Day Orders

**Day order:** cancels automatically at market close if unfilled. This is the correct default for most options entries — if you didn't get your price today, reassess tomorrow with fresh market context.

**Good till cancelled (GTC):** remains active until you cancel it or it fills. Useful for exit orders — if you're targeting a specific profit level and want the order to sit working without daily re-entry. Be aware that GTC orders can fill under unexpected conditions if the market moves dramatically overnight or through a gap.

**Immediate or cancel (IOC):** fills whatever quantity is available immediately and cancels the rest. Rarely used by retail traders but available on most platforms.

---

### Reading a Fill Confirmation

When your order fills, your broker sends a fill confirmation. The key elements:

**Fill price:** The actual price you received. Compare to your limit — you should have received your limit price or better. If you submitted a limit to buy at $2.10 and filled at $2.08, that's price improvement.

**Quantity:** Number of contracts filled. On multi-leg spreads, all legs should fill simultaneously as a single transaction.

**Commission:** What you paid. For most retail options brokers, this is $0.50–$0.65 per contract per leg. A two-leg spread costs $1.00–$1.30 total in commissions. Track this — commissions are a real cost that compound over hundreds of trades.

**Time of fill:** When the execution happened. If you see a fill time of 9:31 AM on a volatile open, note that the fill quality may have been affected by wide spreads during the opening minutes.

---

### Bracket Orders and OCO Orders

A **bracket order** enters a position and simultaneously places both a profit target and a stop loss. When either one fills, the other cancels automatically. This is how disciplined traders manage exits without needing to monitor every position constantly.

An **OCO (one-cancels-other) order** is a pair of orders where filling one automatically cancels the other. It's the mechanism behind the bracket — a limit order at your profit target and a stop order at your loss limit, linked so only one can execute.

For options positions with defined targets, bracket orders are the professional approach. You enter the trade, set your exit conditions immediately, and let the position work. This removes emotion from the exit decision — the order is already in place before you're watching the P&L fluctuate.

---

### The Execution Sequence for Every Options Trade

This is the pattern. Follow it on every trade.

1. **Confirm the setup is valid.** Signal score, market context, alignment.
2. **Select the instrument and structure.** Underlying, expiration, strikes.
3. **Check the bid-ask spread.** If it's wider than 10% of the option's mid price, consider a more liquid strike or waiting for tighter conditions.
4. **Enter as a limit order at the mid.** Single spread order for multi-leg positions.
5. **Set exit orders immediately.** Profit target and stop loss as a bracket or OCO.
6. **Record the trade** in EdgeFlow's journal before the day ends.

The EdgeFlow terminal walks you through this sequence in the Trade Planner — the platform action for this lesson will take you through a practice run of the full execution flow.`,
  },
  {
    slug: "reading-the-options-chain",
    title: "Reading the Options Chain",
    description: "A full walkthrough of the option chain: bid, ask, mid, last, volume, open interest, IV, delta, theta, gamma, vega, expirations, and strikes.",
    sortOrder: 2,
    estimatedMinutes: 18,
    difficultyLevel: 1,
    conceptTags: ["options", "options-chain", "bid-ask", "open-interest", "implied-volatility", "greeks"],
    platformActions: [
      {
        type: "OPTIONS_PLANNER",
        title: "Read a Live SPY or QQQ Options Chain",
        description: "Open the Options Planner, pull up SPY or QQQ, identify the ATM strike, read the bid-ask spread, and note delta and implied volatility.",
        toolRoute: "/terminal/options",
        toolContext: { ticker: "SPY", task: "read-live-options-chain", mode: "education" },
        requiredForCompletion: true,
      },
    ],
    readingContent: `The options chain is the interface between you and every option available on a given underlying. If you've seen one before and found it overwhelming — the rows of numbers, the columns you didn't recognize — this lesson is what you needed first.

By the end of this lesson you will be able to open any options chain, read every column with confidence, and understand the relationship between what you see and the trade you're about to place.

---

### What the Options Chain Shows You

An options chain displays every available option for a single underlying security, organized by expiration date and strike price. For a stock like SPY, there may be thousands of individual options listed — calls and puts, across dozens of expirations, at hundreds of strikes.

The chain is organized into two sides: **calls on the left** (or top, depending on the platform), **puts on the right** (or bottom). The strikes run down the center. At-the-money (ATM) is where the strike price is closest to the current stock price. Strikes above the current price are out-of-the-money (OTM) for calls and in-the-money (ITM) for puts. Strikes below the current price are OTM for puts and ITM for calls.

---

### The Key Columns

**Bid:** The highest price a buyer is currently willing to pay for this option. If you're selling, this is the price you'll receive if you hit the bid.

**Ask:** The lowest price a seller is currently willing to accept. If you're buying, this is the price you pay if you lift the ask.

**Mid (or Mark):** (Bid + Ask) / 2. The midpoint. This is your target fill price. A well-placed limit order should fill near the mid during normal conditions.

**Last:** The price of the most recent trade on this option. Less useful than bid/ask for execution — last trade may have happened an hour ago. Always trade from bid/ask, not last.

**Volume:** The number of contracts traded today. High volume on a specific strike is meaningful — it indicates active interest at that level. Very low volume (under 10 contracts) on a strike is a warning about liquidity.

**Open Interest (OI):** The total number of contracts currently outstanding — open positions not yet closed or expired. Higher open interest means more market participants have committed capital at that strike. Open interest builds over days and weeks; volume resets each day. For options traders, open interest above 100 at a strike is a minimum liquidity threshold. Above 500 is comfortable. Above 1,000 is liquid.

**Implied Volatility (IV):** The market's expectation of future volatility embedded in this option's price. Expressed as an annualized percentage. A 30% IV means the market is pricing in moves of approximately ±30% annually, or about ±1.9% per day. IV is the most important number on the chain for premium sellers — it determines whether options are expensive or cheap relative to history. School 2 covers IV in full depth.

**Delta (Δ):** How much the option's price changes for each $1 move in the underlying. A delta of 0.40 means the option gains approximately $0.40 for each $1 the stock rises (for a call). Delta also approximates the probability that the option will expire in the money — a 0.30 delta option has roughly a 30% chance of being ITM at expiration. This is the key metric for strike selection.

**Theta (θ):** How much value the option loses per day from time decay, all else equal. Expressed as a negative number for long options. A theta of -0.05 means the option loses approximately $0.05 per day. For option sellers, theta is income — your position gains $0.05 per day as the option decays.

**Gamma (Γ):** The rate of change of delta. How much delta changes for each $1 move in the underlying. High gamma means delta is changing rapidly — the position's risk profile is shifting with every price move. Near-the-money options close to expiration have the highest gamma. This is why 0DTE options are high-risk — gamma is extreme.

**Vega (ν):** How much the option's price changes for each 1% change in implied volatility. A vega of 0.10 means the option gains $0.10 for each 1% rise in IV. For premium sellers, vega is a risk — if IV rises after you sell, your short options are worth more, which is a loss.

---

### Selecting an Expiration

The options chain is grouped by expiration date. Click on an expiration to see all the strikes available for that date.

**Weekly expirations (0–7 DTE):** Highest gamma risk, fastest time decay. Used for short-term directional trades and income strategies on weekly cycles. SPY and QQQ have Monday/Wednesday/Friday expirations in addition to standard Friday expirations.

**Monthly expirations (30–45 DTE):** The standard range for premium-selling strategies. Enough time for the position to work, enough theta decay to collect. The third Friday of each month is the standard monthly expiration.

**LEAPS (180+ DTE):** Long-term options used as stock replacements or long-term hedges. Decay slowly. High vega — very sensitive to IV changes.

The EdgeFlow signal engine's recommended DTE range is 3–14 days depending on tier (Conservative: 7–14, Balanced: 3–7, Aggressive: 0–3). These ranges are not arbitrary — they balance theta decay rate against gamma risk at different market regimes.

---

### Selecting a Strike

Once you've chosen an expiration, you need to choose a strike. The strike determines your probability of profit, your maximum gain, and your maximum loss.

**At-the-money (ATM):** Strike closest to the current stock price. Highest delta (≈0.50), highest premium, highest gamma. Maximum sensitivity to price movement. Used when you have a strong directional view or when volatility makes ATM premiums unusually attractive.

**Out-of-the-money (OTM):** For calls, strikes above the current price. For puts, strikes below. Lower delta, lower premium, higher probability of expiring worthless (for sellers). OTM options are what most premium sellers use — selling the 0.30 delta put or the 0.20 delta call, collecting premium with a statistical edge from the probability of expiry worthless.

**In-the-money (ITM):** For calls, strikes below the current price. For puts, strikes above. High delta (>0.50), high premium, behaves more like the underlying stock. Used for stock replacement strategies or when you want high delta sensitivity.

**The practical rule:** Delta tells you strike probability at a glance. A 0.30 delta call has roughly a 30% chance of being in the money at expiration — meaning there's a 70% chance it expires worthless. For sellers, that's a 70% statistical win rate before any edge from strategy or market read.

---

### The Chain in the EdgeFlow Terminal

The EdgeFlow terminal's Options Planner displays the chain with all of the above columns, plus:

- **IVR (IV Rank):** How current IV compares to its 52-week range. 80 IVR means IV is in the 80th percentile of its range — historically elevated, favorable for sellers.
- **Spread width:** Pre-calculated for the strategy you're building. Select your short strike and the terminal shows the full spread cost and max profit automatically.
- **Smart Strike Selector:** Recommends the optimal strike for Conservative, Balanced, and Aggressive tier based on the current signal and market context.

Open the Options Planner now and find SPY or QQQ in the chain. Identify the ATM strike, note the bid-ask spread, read the delta and IV. That's the platform action for this lesson — read a live chain before you continue.`,
  },
  {
    slug: "your-first-look-at-the-greeks",
    title: "Your First Look at the Greeks",
    description: "A practical primer on delta, theta, gamma, and vega so Foundations students can read position risk before School 2 goes deep.",
    sortOrder: 3,
    estimatedMinutes: 18,
    difficultyLevel: 1,
    conceptTags: ["options", "greeks", "delta", "theta", "gamma", "vega", "risk"],
    platformActions: [],
    readingContent: `The Greeks are the risk measures of an options position. They tell you how your position's value will change as the market moves — before it moves. They are the language that every professional options trader thinks in.

This lesson gives you a working understanding of Delta and Theta — the two Greeks you will use constantly from your very first trade. School 2 covers all five Greeks in full mathematical depth. Start here, understand the fundamentals, then go deep.

---

### Why the Greeks Exist

An option's price is not static. It changes as:
- The underlying stock price moves
- Time passes
- Implied volatility changes
- Interest rates change

Without a framework for measuring these sensitivities, you're trading blind. The Greeks are that framework. Each Greek measures one specific dimension of an option's price sensitivity.

---

### Delta: Your Position's Relationship to Price Movement

Delta measures how much an option's price changes for each $1 move in the underlying stock.

A call option with a delta of 0.40 gains approximately $0.40 in value for every $1 the stock rises. It loses approximately $0.40 for every $1 the stock falls.

A put option with a delta of -0.35 gains approximately $0.35 in value for every $1 the stock falls. It loses approximately $0.35 for every $1 the stock rises. (Put deltas are negative because puts move opposite to the stock.)

**Delta as probability.** Delta also approximates the probability that an option will expire in the money at expiration. A 0.30 delta call has roughly a 30% probability of being in the money at expiration — meaning approximately a 70% probability it expires worthless. This is the fundamental reason premium sellers sell OTM options: the math of probability is on their side.

**Delta ranges by moneyness:**
- Deep ITM options: delta approaches 1.0 (calls) or -1.0 (puts) — they move nearly dollar-for-dollar with the stock
- ATM options: delta ≈ 0.50 (calls) or -0.50 (puts)
- OTM options: delta below 0.50, approaching 0 as strikes move further OTM

**Portfolio delta.** When you have multiple positions, their deltas add. A portfolio with a +0.80 delta on one position and a -0.30 delta on another has a net delta of +0.50 — it behaves as if you own a half-share equivalent of the underlying. This is how hedging works: take a position with negative delta to offset positive delta in your portfolio.

**EdgeFlow terminology:** when a signal shows high alignment score, part of what's being measured is whether the position's delta direction aligns with the market regime. Trading a positive delta position in a bearish market regime reduces your statistical edge — the alignment score penalizes this.

---

### Theta: Time Is Either Working For You or Against You

Theta measures how much an option's value decreases each day from time decay, all else equal.

A long call with a theta of -0.08 loses approximately $0.08 per day — $8 per contract — purely from the passage of time. If the stock doesn't move, your position is losing money every single day.

A short call with a theta of +0.08 gains approximately $0.08 per day. Every day that passes without the stock moving dramatically, you collect that decay.

This is the fundamental economic logic of premium selling: **option buyers pay theta, option sellers collect it.**

**How theta changes over time.** Theta is not linear. An option with 30 days to expiration loses value slowly at first and then accelerates dramatically in the final 2 weeks. This is why:
- Premium sellers favor the 30–45 DTE range to enter: theta decay is beginning to accelerate but there's still enough premium to collect
- Premium sellers close positions at 50% profit or 21 DTE: by 21 DTE, gamma risk increases faster than theta income grows, making the remaining premium not worth the risk of holding

**Theta and IV interact.** High implied volatility makes options expensive — more premium, more theta. Low implied volatility makes options cheap — less premium, less theta. This is why premium sellers wait for elevated IV environments: the income from theta is higher, and IV tends to mean-revert downward, providing a double benefit (theta income + vega gain from IV compression).

---

### Gamma: The Greek You Need to Respect

Gamma is the rate of change of delta. It tells you how fast delta is changing as the underlying moves.

You don't need to calculate gamma precisely in Foundations. But you need to understand its implications:

**Near-the-money options near expiration have extremely high gamma.** A 0DTE ATM option might have a delta of 0.50 at 10 AM. By 1 PM, if the stock has moved $2, that delta might be 0.80 or 0.20 — it jumped dramatically. Gamma is why 0DTE options are high-risk: small moves in the underlying create large, rapid changes in the option's value and behavior.

**Gamma is risk for sellers, opportunity for buyers.** As a premium seller, you are short gamma — your position gets more dangerous as the underlying moves. Managing gamma exposure is why disciplined premium sellers set strict stop levels and close positions before expiration.

**The practical rule for Foundations:** if you're new to options, avoid 0DTE or 1DTE positions until you've completed School 2 and understand gamma risk fully. Start with 7–14 DTE (Conservative tier in the Smart Strike Selector) where gamma is more manageable.

---

### Vega: IV Moves Your Position Even When the Stock Doesn't

Vega measures how much an option's value changes for each 1% change in implied volatility.

A long option with a vega of 0.15 gains $0.15 for every 1% rise in IV. A short option with a vega of -0.15 loses $0.15 for every 1% rise in IV.

The key insight: **IV can change your position's value significantly without the stock moving at all.** If you sell an option when IV is 40% and IV drops to 30% the next day (even if the stock is flat), your short option is now worth less — which is a profit for you.

Conversely, if you sell when IV is 20% and IV spikes to 35% on a market shock, your short option has gained value — that's a loss. This is vega risk.

**The strategic implication:** sell options when IV is high (elevated IVR — IV Rank above 50%), so IV is likely to mean-revert downward, giving you both theta and vega working in your favor. Avoid selling options in low-IV environments where the premium is thin and a spike in IV would immediately hurt your position.

The EdgeFlow terminal shows IVR in the Market Snapshot panel and on every signal. An IVR above 50% is the baseline threshold for favorable selling conditions. Above 70% is strongly favorable.

---

### Reading Your Position's Greeks in the Terminal

When you have an active options position in EdgeFlow, the terminal displays your position's live Greeks. Here's how to read them at a glance:

**Net delta:** Your total directional exposure. Positive = bullish (profits if the market rises). Negative = bearish. Near zero = market-neutral.

**Net theta:** Your daily time decay income (positive = you're collecting, negative = you're paying).

**Net vega:** Your IV exposure. Negative vega means a spike in IV hurts your position.

**Gamma:** Your acceleration risk. High gamma on a near-expiration position means your delta is changing rapidly with each tick.

The goal for most premium-selling strategies: **positive theta, negative vega, small absolute delta** (close to market-neutral). That profile means time is working for you, IV mean-reversion benefits you, and you're not taking a strong directional bet.

---

### What Comes Next

This is the introduction. You now understand what the Greeks mean conceptually — well enough to read a position's risk profile and understand the language of the lessons ahead.

School 2 builds on this completely. Each Greek gets its own dedicated module: how it's calculated, how it changes with market conditions, how to use it in strategy construction, and how to manage Greek exposure across a full portfolio. The mathematical depth you'll have after School 2 is what separates a trader who understands options from one who just uses them.

For now: know that delta is your directional exposure, theta is your daily income or cost, gamma is your acceleration risk, and vega is your IV exposure. Keep those four in your head as you read the chain and enter your first trades.`,
  },
];

async function main() {
  console.log("Loading School 1 Module 3 lesson content...\n");
  console.log(`Publish updated lessons: ${SHOULD_PUBLISH ? "yes" : "no"}\n`);

  const school = await prisma.academySchool.findUnique({ where: { slug: SCHOOL_SLUG } });
  if (!school) throw new Error("FOUNDATIONS school not found. Run prisma/seed-academy.ts first.");

  const module = await prisma.academyModule.findFirst({
    where: { schoolId: school.id, title: MODULE_TITLE },
  });
  if (!module) throw new Error(`Module "${MODULE_TITLE}" not found. Run prisma/seed-academy.ts first.`);

  let updated = 0;
  let actions = 0;

  for (const lesson of LESSONS) {
    const row = await prisma.academyLesson.upsert({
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

    for (let index = 0; index < lesson.platformActions.length; index++) {
      const action = lesson.platformActions[index];
      await prisma.lessonPlatformAction.upsert({
        where: { id: `${row.id}-content-action-${index}` },
        update: {
          type: action.type,
          title: action.title,
          description: action.description,
          toolRoute: action.toolRoute,
          toolContext: action.toolContext,
          requiredForCompletion: action.requiredForCompletion,
          sortOrder: index,
        },
        create: {
          id: `${row.id}-content-action-${index}`,
          lessonId: row.id,
          type: action.type,
          title: action.title,
          description: action.description,
          toolRoute: action.toolRoute,
          toolContext: action.toolContext,
          requiredForCompletion: action.requiredForCompletion,
          sortOrder: index,
        },
      });
      actions++;
    }

    console.log(`  OK ${lesson.slug}`);
    updated++;
  }

  console.log(`\nUpdated ${updated} lesson body record(s).`);
  console.log(`Upserted ${actions} platform action(s).`);
  if (!SHOULD_PUBLISH) {
    console.log('Lessons remain unpublished. Re-run with ACADEMY_PUBLISH_S1M3="true" when ready to show them.');
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
