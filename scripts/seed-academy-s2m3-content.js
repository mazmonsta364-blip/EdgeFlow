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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S2M3 === "true";

const LESSONS = [
  {
    slug: "greeks-delta",
    title: "Delta in Depth: Directional Exposure, Probability, and Portfolio Delta",
    sortOrder: 1,
    readingContent: `Delta is the most immediately observable Greek. Every time the underlying moves, delta is the primary driver of how much your position changes in value. Understanding it completely — not just as a number on the chain, but as a dynamic, shifting measure of exposure — is the foundation of position construction.

---

### Delta as Directional Exposure

Delta measures how much an option's price changes for each $1 move in the underlying, all else equal.

A call option with delta 0.40 gains roughly $0.40 when the underlying rises $1 and loses roughly $0.40 when it falls $1.

A put option with delta -0.35 gains roughly $0.35 when the underlying falls $1 and loses roughly $0.35 when it rises $1. Put deltas are negative because puts move opposite to the stock.

**Delta ranges by moneyness:**

- Deep ITM call: delta approaches +1.00 — moves nearly dollar-for-dollar with the stock
- ATM call: delta is near +0.50
- OTM call: delta sits between 0 and 0.50, approaching zero as the strike moves further OTM
- Deep ITM put: delta approaches -1.00
- ATM put: delta is near -0.50
- OTM put: delta sits between 0 and -0.50

**Total position delta is additive.** If you hold:

- Long 1 call with delta +0.40: position delta = +0.40
- Short 1 put with delta -0.30: as a short put, position delta = +0.30
- Combined delta: +0.70

This is the concept of **delta equivalence**: your entire options portfolio can be expressed as an equivalent share position. A portfolio with net delta of +500 moves approximately the same as holding 500 shares of the underlying.

---

### Delta as Probability

Delta also approximates the probability that an option expires in the money. A 0.30 delta call has roughly a 30% probability of finishing ITM. A 0.20 delta put has roughly a 20% probability of finishing ITM.

This approximation is not perfect, but it is practical. The deeper point is that strike selection is probability selection. When you choose a strike, you are not just choosing a price level — you are choosing the probability profile of the trade.

**The implication for premium sellers:**

- Selling a 0.30 delta option: approximately 70% probability of max profit
- Selling a 0.20 delta option: approximately 80% probability of max profit
- Selling a 0.10 delta option: approximately 90% probability of max profit

Higher win rate comes at the cost of lower premium per trade. The optimal balance is usually not the highest possible win rate. It is the point where the premium collected, distance from the money, liquidity, gamma exposure, and market regime all justify the risk.

The EdgeFlow framework typically looks for short options around 0.20–0.35 delta when selling premium. That zone gives meaningful credit without putting the short strike directly in the highest-gamma zone.

---

### Delta Is Not Static

Delta changes as the underlying moves and as time passes. This change in delta is measured by gamma, covered in the next lesson, but the practical point belongs here: the delta you enter with is not necessarily the delta you manage later.

As the underlying rises toward an OTM call's strike, the call's delta increases. A 0.25 delta call becomes a 0.35 delta call, then a 0.45 delta call as the underlying approaches the strike. The position gains more directional exposure as it moves.

As expiration approaches, delta polarizes. ITM options move toward 1.00 or -1.00. OTM options move toward 0.00. A 0.40 delta call with 5 DTE can move far more rapidly toward 1.00 or 0.00 than the same call with 30 DTE.

For short-option sellers, this is the danger. A short 0.25 delta option can become a 0.40, then 0.55 delta exposure as price moves against the position. What began as a high-probability income trade becomes a large directional risk.

---

### Delta Hedging and Delta Neutrality

Professional traders often construct delta-neutral portfolios: positions where net delta is close to zero. The goal is to isolate other Greek exposures without taking a strong directional view.

Example: you sell an ATM straddle. The short call and short put have roughly equal and opposite deltas. Net delta begins near zero. The position is not directionally bullish or bearish at entry. It profits from theta decay and IV compression if the underlying does not move too far.

As the underlying moves, the straddle's delta shifts away from zero. To maintain neutrality, a professional market maker might buy or sell shares to bring delta back toward zero. That process is delta hedging.

Most retail premium sellers do not need to hedge continuously. But understanding delta hedging explains why a position with strong theta income can still lose money: the underlying moved enough that directional exposure overwhelmed the decay collected.

---

### Practical Delta Management

In the EdgeFlow terminal, net position delta should be treated as a live measure of exposure, not a decorative statistic.

For directional traders, net delta is your market view. Positive delta means you benefit from markets rising. Negative delta means you benefit from markets falling.

For neutral income traders, delta drift is the warning sign. A position that started near neutral may accumulate large directional exposure as the underlying approaches the short strike. At that point, the question is no longer "Is this a good income trade?" The question is "Do I accept this directional exposure?"

**Working rule:** for neutral premium-selling strategies, try to keep net portfolio delta within roughly ±0.30 per $10,000 of capital unless you are intentionally taking a directional view. Beyond that, the portfolio is no longer meaningfully neutral. It is carrying a directional bet that should be acknowledged and managed deliberately.`,
  },
  {
    slug: "greeks-gamma",
    title: "Gamma in Depth: The Acceleration of Risk",
    sortOrder: 2,
    readingContent: `Gamma is the Greek that professionals respect most and beginners understand least. It is the rate of change of delta. In practical terms, gamma tells you how quickly your position's risk profile changes as the market moves.

For sellers, gamma is risk. For buyers, gamma is leverage. For everyone, ignoring it is expensive.

---

### What Gamma Measures

Gamma measures how much an option's delta changes for each $1 move in the underlying.

A call option with delta 0.40 and gamma 0.03 becomes approximately 0.43 delta if the underlying rises $1. If the underlying rises another $1, delta becomes approximately 0.46. Each dollar move adds more directional exposure.

That compounding effect is why gamma matters. A small position in a high-gamma option can become a large directional exposure quickly.

Illustrative gamma levels:

- 30-DTE ATM option: gamma may be 0.02–0.03
- 7-DTE ATM option: gamma may be 0.06–0.08
- 1-DTE ATM option: gamma may be 0.20+

Same underlying, similar strike, radically different behavior. Gamma accelerates as expiration approaches.

---

### Gamma Across Strikes

Gamma is highest at-the-money and falls as strikes move deeper ITM or further OTM.

If SPY is at $550:

- $550 strike: highest gamma
- $545 or $555 strike: still meaningful gamma
- $530 or $570 strike: lower gamma
- Far OTM strikes: very low gamma until price moves toward them

The danger is that gamma grows as price moves toward the strike. A short option that was comfortably OTM can become a high-gamma position if the underlying approaches it. That is when losses start accelerating.

This is why short ATM options near expiration are dangerous. A short 0DTE ATM straddle can move from nearly delta-neutral to a large directional exposure in minutes.

---

### Long Gamma vs. Short Gamma

**Long gamma** comes from buying options. Your delta changes in the direction that helps you. If you own a call and the underlying rises, the call's delta increases. The position gains more exposure as it works.

**Short gamma** comes from selling options. Your delta changes in the direction that hurts you. If you sell a put and the underlying falls, your position becomes increasingly long delta into a falling market. Losses accelerate as the move continues.

This is the fundamental risk of premium selling. Theta income compensates you for carrying short gamma, but if realized market movement is large enough, gamma losses can overwhelm the theta collected.

---

### The Theta-Gamma Trade-Off

Theta and gamma are locked together.

Long gamma costs theta. Buying options gives you convexity, but time decay works against you every day. If the underlying does not move enough, the position bleeds.

Short gamma earns theta. Selling options collects time decay, but the position becomes vulnerable to large moves. If the market stays quiet, the seller wins. If the market moves violently, gamma dominates.

The break-even idea is simple: how much can the underlying move before gamma losses exceed theta income?

If an option generates $0.10/day in theta but the gamma profile creates a $0.30 loss on a typical daily move, the theta is not sufficient compensation. If realized movement is smaller than implied movement, short-gamma strategies work. If realized movement is larger, they fail.

This is why volatility regime matters. Selling premium is not just "collect theta." It is a bet that the market will move less than the options are pricing.

---

### Managing Gamma Risk

**Trade further from ATM.** The 0.20–0.30 delta strikes usually have less gamma than ATM strikes while still offering enough premium to matter.

**Respect DTE.** Gamma risk accelerates in the final 14–21 days. This is why many premium-selling frameworks exit around 21 DTE instead of trying to collect every last dollar.

**Use spreads.** A credit spread caps the damage and offsets some Greek exposure. The long option does not eliminate risk, but it defines it.

**Treat 0DTE as a separate product.** Zero-DTE options are not just "shorter-term options." They are a different risk environment because gamma is extreme. A move that would be manageable at 30 DTE can be catastrophic at 0DTE.

The EdgeFlow Aggressive tier allows 0DTE only under stricter conditions for this reason. Gamma is not background noise. It is the central risk.`,
  },
  {
    slug: "greeks-theta",
    title: "Theta in Depth: Time Decay as Income and Cost",
    sortOrder: 3,
    readingContent: `Theta is the Greek that makes systematic premium selling possible. It is the daily erosion of an option's extrinsic value — the passage of time converted into dollars.

For buyers, theta is cost. For sellers, theta is income. For both, it is never optional.

---

### What Theta Measures

Theta is usually expressed as the dollar amount an option loses per day, all else equal.

A long option with theta of -$0.09 loses about $0.09 per day from time decay if the underlying price and implied volatility do not change.

A short option with the same theta exposure earns that decay. The buyer pays time. The seller collects time.

Theta applies over weekends too. Markets may be closed, but options still move closer to expiration. Some of that weekend decay is priced before the close, but the principle remains: time passes whether the chart moves or not.

---

### Theta Is Not Linear

Theta decay accelerates as expiration approaches.

Illustrative ATM option theta:

- 60 DTE: slow decay
- 45 DTE: decay begins to matter
- 30 DTE: meaningful daily theta
- 21 DTE: theta is stronger, but gamma is rising
- 14 DTE: decay accelerates
- 7 DTE: decay is fast
- 1 DTE: decay is extreme

This curve explains why the final week looks tempting to premium sellers. The theta is large. But the same expiration zone also carries the highest gamma. The income is higher because the risk is higher.

---

### Theta Across Strikes

Theta is concentrated near the ATM strike because ATM options contain the most extrinsic value.

Deep ITM options contain mostly intrinsic value. Deep OTM options contain little premium. ATM options sit at the point of maximum uncertainty, which means maximum extrinsic value and maximum theta decay.

The premium seller's problem is that the highest theta zone is also the highest gamma zone. Selling ATM options creates more income but far more risk. Selling far OTM options creates less risk but may collect too little premium to justify the trade.

This is why many high-probability income strategies live around the 0.20–0.35 delta zone: enough theta to matter, but not directly in the highest-gamma center.

---

### The 30/45 Entry and 50%/21 DTE Exit Framework

The common 30–45 DTE entry window exists because theta decay is meaningful there while gamma is still manageable. You are not waiting so long that the trade has no income, and you are not entering so close to expiration that gamma dominates from the start.

The 50% profit target exists because the risk-reward changes after a position has already worked. If you sell a spread for $2.00 and can buy it back for $1.00, you have captured half the available profit. Holding for the remaining $1.00 usually requires staying in the trade closer to expiration, where gamma risk increases.

The 21 DTE exit rule exists because the remaining theta after that point is no longer as attractive relative to the gamma risk. You may collect more by holding, but you are paid to accept a much sharper risk curve.

These are not magic rules. They are practical responses to the shape of the theta and gamma curves.

---

### Theta Across Strategies

**Long option:** negative theta. You need movement, volatility expansion, or both.

**Short naked option:** high positive theta, undefined risk.

**Credit spread:** positive theta, defined risk, lower net theta than a naked short because the long leg offsets some decay.

**Iron condor:** positive theta on both sides, but requires the underlying to remain inside the profitable range.

**Calendar spread:** often positive theta because the short front-month option decays faster than the long back-month option.

Every strategy has a theta profile. The question is not whether theta is good or bad. The question is what risk you are accepting in exchange for that theta.

---

### Net Portfolio Theta

In the EdgeFlow terminal, net portfolio theta is the expected daily contribution from time decay if price and volatility stay unchanged.

A portfolio with +$200/day theta is theoretically earning $200 per day from decay. But that number only matters in context. If the portfolio is also carrying extreme negative gamma or extreme negative vega, the theta is compensation for meaningful risk.

Professional traders do not chase theta in isolation. They ask:

- How much gamma risk am I carrying to earn this theta?
- How much vega risk am I carrying?
- How correlated are the positions producing the theta?
- Can one market move erase weeks of collected decay?

Theta is the income engine. Gamma and vega are the risks that can take the income back.`,
  },
  {
    slug: "greeks-vega",
    title: "Vega in Depth: Trading Volatility Itself",
    sortOrder: 4,
    readingContent: `Vega is the Greek that separates options trading from ordinary directional trading. Stocks and futures let you trade price. Options let you trade volatility.

Understanding vega means understanding that an option can gain or lose value even when the underlying barely moves.

---

### What Vega Measures

Vega measures how much an option's price changes for each 1 percentage point change in implied volatility.

An option with vega of 0.25 gains about $0.25 if IV rises by 1 point. If IV rises from 18% to 22%, that option gains about $1.00 from vega alone.

This works in both directions. If IV falls by 4 points, the option loses about $1.00 from vega alone.

That is why an options position can behave differently from the underlying. You can be directionally correct and still lose money if implied volatility falls enough. You can be directionally flat and still profit if you are short options and IV compresses.

---

### Where Vega Lives

Vega is highest in longer-dated options and lower in very short-dated options.

An ATM option with 90 DTE usually has far more vega than the same strike with 7 DTE. This is intuitive: a longer-dated option has more future uncertainty embedded in it, so changes in implied volatility matter more.

Vega is also highest near the money. Deep ITM and far OTM options have less extrinsic value and therefore less sensitivity to changes in implied volatility.

---

### Long Vega vs. Short Vega

**Long vega** means you benefit when implied volatility rises. Buying options creates long vega.

Long vega makes sense when:

- IV is historically low
- A volatility expansion is likely
- You want protection against a volatility spike
- You expect a large move and options are not already overpriced

**Short vega** means you benefit when implied volatility falls. Selling options creates short vega.

Short vega makes sense when:

- IV is historically elevated
- A catalyst is about to resolve
- You expect volatility to mean-revert lower
- The premium collected compensates for the risk

This is why EdgeFlow's Market Snapshot and IV Rank context matter. A strategy that is structurally correct can still be poor if it is entered in the wrong volatility regime.

---

### IV Crush

IV crush is the rapid fall in implied volatility after uncertainty resolves. Earnings are the cleanest example.

Before earnings, the market does not know what the company will report. Implied volatility rises because traders are willing to pay for exposure to the potential move.

After earnings, the uncertainty is gone. Even if the stock moves, the market no longer needs to price the unknown event. IV collapses.

This is how a trader can be right and still lose:

- Buy a 14-DTE ATM call for $8.00 before earnings
- Stock rises after the report
- Delta adds $2.50 of value
- But IV falls sharply
- Vega removes $4.50 of value
- Net result: the option loses about $2.00 despite the bullish move

The stock went the right way. The option still lost because the trader bought volatility too expensively.

This is one of the most important practical lessons in options trading: direction is not enough. You must also understand the volatility price you are paying.

---

### Expected Move

Implied volatility can be converted into an expected move:

Expected move ≈ Underlying price × IV × square root of DTE / 365

For SPY at $550, IV at 18%, and 30 DTE:

$550 × 0.18 × sqrt(30/365) ≈ $28

That means the options market is roughly pricing a one-standard-deviation move of about $28 over that expiration window.

For premium sellers, this helps frame strike selection. If your short strike sits outside the expected move, you are selling beyond what the market sees as the central probability range. That does not eliminate risk, but it gives context.

---

### IV Rank

IV Rank compares current implied volatility to its own one-year range.

IVR = (Current IV − 52-week IV low) / (52-week IV high − 52-week IV low)

An IVR of 80 means current IV is near the high end of its recent range. Premium is expensive relative to that underlying's own history.

Working framework:

- IVR 0–20: low IV, avoid selling premium unless there is a specific reason
- IVR 20–50: moderate IV, neutral environment
- IVR 50–70: elevated IV, favorable for selling premium
- IVR 70–100: high IV, strong premium-selling conditions if liquidity and risk profile are acceptable

The EdgeFlow signal engine uses this context because premium-selling setups deserve more weight when implied volatility is elevated and mean reversion is plausible.

---

### Vega Across Strategies

Iron condors are generally short vega. You are short nearer strikes and long farther strikes, so the short options usually dominate the vega profile. If IV falls, the condor benefits.

Calendar spreads are often long vega. You are long the farther-dated option, which has more vega, and short the nearer-dated option, which has less. If IV rises, the calendar can benefit.

Long calls and puts are long vega. Credit spreads, short strangles, and iron condors are usually short vega.

The practical takeaway: do not choose a strategy without first asking what volatility exposure it creates. A good strategy in the wrong volatility environment becomes a bad trade.`,
  },
  {
    slug: "greeks-putting-together",
    title: "Rho and Managing Greeks as a Portfolio",
    sortOrder: 5,
    readingContent: `Rho is the fifth Greek — the least important for most short-dated retail options trading, but still part of the complete framework. More importantly, this lesson brings the Greeks together as a portfolio system.

The goal is not to memorize Greek definitions. The goal is to understand what your whole book is exposed to.

---

### Rho: Interest Rate Sensitivity

Rho measures how much an option's price changes for each 1 percentage point change in interest rates.

Calls generally have positive rho. Higher rates increase call values.

Puts generally have negative rho. Higher rates decrease put values.

For short-dated options, rho is usually small. A 30-DTE option may barely move when rates shift. For LEAPS and long-dated diagonals, rho matters more because the option has far more time value and more sensitivity to financing assumptions.

For most of the trades in School 2 — credit spreads, iron condors, short premium, and 0DTE structures — rho is background context rather than a daily management variable.

But if you trade LEAPS, long-term diagonals, or rate-sensitive underlyings, know whether your book benefits from rates rising or falling.

---

### Portfolio Greeks

Every options position has delta, gamma, theta, and vega. Your portfolio Greeks are the sum of those exposures across all positions.

**Net delta** tells you directional exposure. A portfolio with +200 delta behaves roughly like owning 200 shares of the underlying exposure. Positive delta benefits from markets rising; negative delta benefits from markets falling.

**Net gamma** tells you how quickly that delta changes. Negative gamma means your position becomes more exposed as the market moves against you. Positive gamma means your exposure accelerates in your favor when the market moves.

**Net theta** tells you expected daily decay contribution. Positive theta means time passing helps. Negative theta means time passing hurts.

**Net vega** tells you sensitivity to implied volatility. Negative vega benefits from IV falling. Positive vega benefits from IV rising.

The mistake beginners make is managing each trade in isolation. Professionals manage the combined book.

---

### Target Profile for a Neutral Income Portfolio

A systematic premium-selling portfolio usually wants:

**Net delta near zero.** Not perfectly flat, but not accidentally directional. For a $100,000 account, a net delta range around ±50 is a reasonable neutral target.

**Modestly negative gamma.** Premium selling creates short gamma. The goal is not to eliminate it completely. The goal is to keep it sized so that a normal adverse move does not create a portfolio-level drawdown.

**Meaningfully positive theta.** This is the income engine. For a $100,000 account, a target of roughly $200–$400/day in theta may be reasonable for an active premium-selling book, depending on volatility and risk tolerance.

**Modestly negative vega.** Short premium is usually short vega. You benefit from IV falling but lose if IV spikes. The goal is to avoid a vega exposure so large that one volatility expansion damages the account.

These numbers are not promises or recommendations. They are working targets that help students think in portfolio terms instead of isolated trade terms.

---

### Correlation Matters

Portfolio Greeks are not always as diversified as they appear.

If you have a bull put spread on SPY, another on QQQ, and another on AAPL, you might think you have three separate positions. In a market selloff, all three may lose together because they are highly correlated.

Greeks aggregate through correlation. SPY and QQQ are not independent exposures. AAPL is a major index component and often moves with the same technology factor.

The practical rule: when stress testing, assume correlated positions move together.

Diversifying across truly different underlyings — index options, volatility products, commodities, rates, and single names with different drivers — can reduce portfolio risk. But diversification is real only when the exposures do not all fail in the same scenario.

---

### Rebalancing Greeks

Your Greek profile drifts every day.

Delta drifts as the market trends. A portfolio that began neutral can become bullish or bearish as short strikes are approached.

Gamma rises as expiration approaches. This is why the 21 DTE rule matters. It systematically removes positions before gamma dominates.

Theta changes as positions move away from or toward the money. A high-theta book can become low-theta if the market moves and options lose extrinsic value.

Vega changes as IV changes. A portfolio that was acceptably short vega in calm conditions can become dangerous if volatility expands.

This is why a serious trader checks portfolio Greeks before adding new positions. Adding a new iron condor to a portfolio already loaded with negative vega may look reasonable in isolation and reckless in context.

---

### The EdgeFlow Workflow

The EdgeFlow terminal displays position-level and portfolio-level Greeks so you can answer the most important questions before placing a trade:

- What is my current net delta?
- Am I already too short gamma?
- Is my theta target appropriate for my account size?
- How much would I lose if IV rose sharply?
- Are my positions correlated?

Before opening a new trade, compare the proposed position to the existing book. If it improves the portfolio profile or fits within your risk limits, it may belong. If it concentrates a risk you already have too much of, pass.

Every strategy module that follows is a Greek expression. A credit spread expresses directional probability, defined risk, positive theta, and short vega. An iron condor expresses range confidence, positive theta, negative gamma, and negative vega. A calendar expresses time spread, long vega, and controlled directional exposure.

You now have the language to understand what those strategies are really doing.`,
  },
];

async function main() {
  console.log("Loading S2-M3 Greeks content...\n");

  for (const lesson of LESSONS) {
    const updated = await prisma.academyLesson.updateMany({
      where: { slug: lesson.slug },
      data: {
        title: lesson.title,
        sortOrder: lesson.sortOrder,
        readingContent: lesson.readingContent,
        isPublished: SHOULD_PUBLISH,
      },
    });

    if (updated.count === 0) {
      throw new Error(`Lesson not found: ${lesson.slug}. Run prisma/seed-academy-s2-options.ts first.`);
    }

    console.log(`  Loaded ${lesson.slug}`);
  }

  console.log(`\nDone. ${LESSONS.length} Greeks lessons loaded.`);
  console.log(`Published: ${SHOULD_PUBLISH ? "yes" : "no"}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
