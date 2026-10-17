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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S2M1 === "true";
const SCHOOL_SLUG = "OPTIONS_TRADING";
const MODULE_TITLE = "Options Pricing & Theory";

const LESSONS = [
  {
    slug: "how-options-are-priced-the-black-scholes-model",
    title: "How Options Are Priced: The Black-Scholes Model",
    description: "The Black-Scholes model in plain language: pricing inputs, intuition, model failures, and why those failures explain real market opportunities.",
    sortOrder: 1,
    estimatedMinutes: 24,
    difficultyLevel: 2,
    conceptTags: ["options-pricing", "black-scholes", "implied-volatility", "volatility-skew", "pricing-model"],
    platformActions: [],
    readingContent: `In 1973, Fischer Black and Myron Scholes published a formula that changed financial markets permanently. The Black-Scholes model provided, for the first time, a mathematically rigorous way to calculate the fair value of an options contract. Before it, options pricing was largely intuitive. After it, options became tradeable at scale.

You don't need to calculate Black-Scholes by hand. You do need to understand what it says, what its inputs mean, and — critically — where it breaks down. Because the places it breaks down are exactly where trading opportunities live.

---

### What Black-Scholes Calculates

The model takes five inputs and produces one output: the theoretical fair value of an option.

**The five inputs:**

**1. Current stock price (S)**
Where the underlying is trading right now. A higher stock price means calls are worth more and puts are worth less, all else equal.

**2. Strike price (K)**
The price at which the option can be exercised. A call with a strike below the current stock price is in the money and has intrinsic value. A call with a strike above the current price is out of the money and has only extrinsic value.

**3. Time to expiration (T)**
Expressed in years. An option with 30 days to expiration has T = 30/365 ≈ 0.082. More time means more opportunity for the underlying to move — more time value, higher option price. As T approaches zero, extrinsic value evaporates.

**4. Risk-free interest rate (r)**
The return available on a riskless investment — typically the short-term Treasury rate. Its effect on option pricing is relatively small for short-duration options but becomes meaningful for longer-dated options (LEAPS). Higher rates slightly increase call values and decrease put values.

**5. Implied volatility (σ — sigma)**
This is the most important input. Volatility is the market's estimate of how much the underlying will move over the life of the option, expressed as an annualized standard deviation. A 20% IV on a $100 stock means the market expects a roughly ±20% move over the next year — or approximately ±1.26% per day.

Critically, volatility is not observed directly. In the Black-Scholes formula, it's the one input that must be estimated. Every other input is known with certainty. This estimation problem is where implied volatility comes from — and where trading edge lives.

---

### The Black-Scholes Intuition

Without the formula itself, here is what Black-Scholes is saying:

An option's value equals the probability-weighted expected value of its payoff at expiration. A call option pays off if the stock is above the strike at expiration. The higher the stock price, the higher the strike, and the more volatile the stock, the more uncertain that outcome — and therefore the more the option is worth.

More formally: Black-Scholes treats stock price movement as a random walk with a constant drift and constant volatility. It calculates the expected payoff of the option under that assumption, discounted back to today.

The model has an elegant result: two of the key intermediate calculations (called N(d1) and N(d2) in the formula) represent:
- N(d2): the probability the option expires in the money — which approximates the option's delta
- N(d1): a delta-adjusted probability used to calculate the expected stock price conditional on the option being in the money

This is why delta ≈ probability of expiring in the money. It falls directly out of the Black-Scholes mathematics.

---

### Where Black-Scholes Breaks Down

The model makes assumptions that are demonstrably false in real markets. Understanding these failures is not academic — it directly explains observable market phenomena.

**Assumption: Volatility is constant.**
Reality: Volatility changes continuously. It spikes during market stress and compresses during calm. This failure means the model systematically misprices options in different volatility regimes — which is why implied volatility exists as a separate, traded concept rather than just a fixed input.

**Assumption: Returns are normally distributed.**
Reality: Stock returns have "fat tails" — extreme moves happen far more frequently than a normal distribution predicts. This mispricing manifests as the volatility skew: OTM puts are priced with higher implied volatility than ATM options because the market prices in crash risk that Black-Scholes doesn't capture.

**Assumption: No jumps in price.**
Reality: Stocks gap overnight, around earnings, around macro events. Black-Scholes assumes continuous price movement. This is why options immediately before earnings trade at elevated IV — the market is pricing in the jump risk that the model doesn't accommodate.

**Assumption: Markets are perfectly liquid and frictionless.**
Reality: Bid-ask spreads exist, transaction costs exist, large orders move markets. The model assumes away all of this.

---

### What This Means for You

Black-Scholes is a baseline, not a truth. Real options prices deviate from Black-Scholes fair value in systematic, predictable ways — and those deviations are where traders find edge.

When implied volatility is significantly above its historical average, options are "expensive" relative to what Black-Scholes would suggest given actual historical volatility. Selling those options captures the premium between implied and realized volatility — the fundamental edge of systematic premium selling.

When the volatility skew is steep — OTM puts priced much higher than OTM calls relative to their Black-Scholes values — the market is pricing in significant tail risk. Strategies that sell into that skew (put credit spreads, risk reversals) capture excess premium.

Understanding the model's inputs, its outputs, and its failures gives you the conceptual foundation for every volatility strategy in this school. Every lesson from here builds directly on this foundation.`,
  },
  {
    slug: "intrinsic-value-and-extrinsic-value",
    title: "Intrinsic Value and Extrinsic Value",
    description: "How every option price decomposes into intrinsic value and extrinsic value, and why time, IV, ATM uncertainty, and IV crush matter.",
    sortOrder: 2,
    estimatedMinutes: 22,
    difficultyLevel: 2,
    conceptTags: ["options-pricing", "intrinsic-value", "extrinsic-value", "theta", "iv-crush"],
    platformActions: [],
    readingContent: `Every option's price is made up of exactly two components: intrinsic value and extrinsic value. Understanding the distinction between them — what creates each, what destroys each, and how they interact — is foundational to every strategy in this school.

Option price = Intrinsic value + Extrinsic value

That equation is simple. The implications are not.

---

### Intrinsic Value

Intrinsic value is the immediate exercise value of an option — what you would receive if you exercised the option right now.

**For a call option:** intrinsic value = MAX(0, stock price − strike price)

If SPY is at $555 and you hold a $540 call, the intrinsic value is $555 − $540 = $15. If you exercised right now, you'd buy SPY at $540 and could immediately sell it at $555 — a $15 gain.

If SPY is at $530 and you hold a $540 call, the intrinsic value is MAX(0, $530 − $540) = $0. Exercising would mean buying SPY at $540 when the market price is $530 — no rational person does that.

**For a put option:** intrinsic value = MAX(0, strike price − stock price)

A $560 put when SPY is at $540 has $20 of intrinsic value. A $520 put when SPY is at $540 has $0 of intrinsic value.

**The rule:** only in-the-money options have intrinsic value. Out-of-the-money options have zero intrinsic value by definition.

Intrinsic value cannot be negative. An option always has intrinsic value of at least zero — you simply don't exercise it if it would cost you money.

---

### Extrinsic Value

Extrinsic value — also called time value or premium — is everything in the option's price beyond intrinsic value.

Extrinsic value = Option price − Intrinsic value

If that $540 call on SPY (with SPY at $555) costs $18.50, then:
- Intrinsic value: $15.00
- Extrinsic value: $18.50 − $15.00 = $3.50

That $3.50 of extrinsic value represents what buyers are willing to pay above and beyond the immediate exercise value — compensation for the uncertainty about what might happen between now and expiration.

**For OTM options:** the entire premium is extrinsic value. A $575 call on SPY (with SPY at $555) has zero intrinsic value. If it costs $4.20, that $4.20 is pure extrinsic value — a bet that SPY will rise above $575 before expiration.

---

### What Creates Extrinsic Value

Two factors drive extrinsic value:

**Time.** More time to expiration means more uncertainty about where the underlying will be at expiration — more opportunity for the option to move into the money (for OTM options) or further into the money (for ITM options). More time = more extrinsic value.

A 30-DTE ATM SPY call has far more extrinsic value than a 3-DTE ATM call. The 30-DTE call has more time for SPY to move — and that optionality has value.

**Implied volatility.** Higher IV means the market expects larger moves in the underlying. If the expected move is larger, the probability that an OTM option reaches the strike before expiration is higher — it's worth more. Higher IV = more extrinsic value.

This is the direct relationship: implied volatility and extrinsic value move together. When IV doubles, extrinsic value roughly doubles (for ATM options). When IV collapses after an earnings event, extrinsic value collapses with it — even if the stock moved in your favor.

---

### What Destroys Extrinsic Value

**Time passing.** Every day, some of the option's extrinsic value evaporates — this is theta decay. The rate of decay accelerates as expiration approaches. An ATM option with 30 DTE loses perhaps $0.08/day in extrinsic value. The same option at 7 DTE might lose $0.20/day. At 1 DTE, it might lose $0.60/day.

By expiration, all extrinsic value is gone. Every option expires with exactly its intrinsic value — no more, no less.

**IV declining.** When implied volatility falls, extrinsic value falls with it. This is the vega effect. A portfolio of long options gets hurt by IV declining even if the underlying doesn't move adversely. A portfolio of short options benefits — the premium you sold is now worth less, and you can buy it back cheaper.

This is the IV crush phenomenon that options traders experience around earnings. Before the earnings announcement, IV is elevated — extrinsic value is high. After the announcement, uncertainty is resolved, IV collapses, and extrinsic value is destroyed rapidly. A trader who bought options hoping for a big move might be right about the direction but still lose money because the IV crush destroyed more extrinsic value than the move gained.

---

### The At-the-Money Option: Maximum Extrinsic Value

ATM options have the highest extrinsic value of any strike. Here's why.

The extrinsic value of an option reflects the probability that the option's value changes from its current intrinsic value before expiration. For a deep ITM option (say, a call with a strike $50 below the current price), the option is very likely to remain in the money at expiration — there's not much uncertainty left. The market doesn't pay much extrinsic premium for certainty.

For a deep OTM option (strike $50 above the current price), the option is very unlikely to reach the strike — the probability is low, so the extrinsic value is low.

For the ATM option, uncertainty is at its maximum. The outcome is closest to 50/50 — the underlying could finish above or below the strike. Maximum uncertainty = maximum extrinsic value.

This is why ATM options are the most sensitive to changes in implied volatility. They have the most extrinsic value to gain or lose as IV changes. Deep ITM options (high intrinsic, low extrinsic) barely move when IV changes. Deep OTM options (low extrinsic to begin with) also move less in dollar terms. The ATM option is where IV changes have the largest dollar impact.

---

### Practical Applications

**Premium sellers target extrinsic value.** When you sell an OTM put credit spread, you are selling extrinsic value. Your maximum gain is the premium received — the extrinsic value that decays away. Your risk is that the underlying moves enough that the option develops intrinsic value and your short position is worth more than you collected.

**IV crush is extrinsic value collapse.** When you buy a straddle before earnings hoping for a big move, you are buying extrinsic value. The IV crush after earnings destroys extrinsic value rapidly. For the straddle to be profitable, the move in the underlying must exceed the extrinsic value that was destroyed — the "expected move" built into the option price.

**Deep ITM options behave like stock.** A call option that is $50 ITM with 5 DTE has almost no extrinsic value left. Its price moves almost dollar-for-dollar with the underlying — it has behaved essentially like a stock position for the duration you held it.

Intrinsic and extrinsic value are the lens through which every options strategy is analyzed. Every position you'll build in this school is ultimately a bet about which component will change, in which direction, and by how much.`,
  },
  {
    slug: "what-actually-moves-an-options-price",
    title: "What Actually Moves an Option's Price",
    description: "A practical P&L attribution framework for option price movement: delta, gamma, vega, theta, rho, and how they interact in real positions.",
    sortOrder: 3,
    estimatedMinutes: 24,
    difficultyLevel: 2,
    conceptTags: ["options-pricing", "greeks", "delta", "gamma", "theta", "vega", "pnl-attribution"],
    platformActions: [
      {
        type: "OPTIONS_PLANNER",
        title: "Observe Option Price Drivers in a Live Chain",
        description: "Open the Options Planner for SPY or QQQ. Watch an ATM option and note how its price responds to underlying movement, IV movement, theta, and changing Greeks before advancing.",
        toolRoute: "/terminal/options",
        toolContext: { ticker: "SPY", task: "observe-option-price-drivers", mode: "education" },
        requiredForCompletion: true,
      },
    ],
    readingContent: `An option's price changes continuously during the trading day. The underlying moves. Time passes. Implied volatility shifts. Interest rates drift. Each of these changes affects the option's price by a different amount, in a different direction, at a different rate.

The Greeks — introduced in School 1 and covered in depth in Module 3 — measure each of these sensitivities precisely. This lesson gives you the practical picture: what actually happens to your option's price as market conditions change, and how to anticipate it before you're in a live position.

---

### The Four Drivers, Ranked by Importance

**1. Underlying price movement (Delta)**
The single most immediate driver of an option's price in real time. When SPY moves $1, your option's price changes by approximately its delta.

A 0.40 delta call gains $0.40 when SPY rises $1. An ATM 0.50 delta call gains $0.50. A 0.20 delta OTM call gains $0.20.

But delta is not static — it changes as the underlying moves (that's gamma). A 0.40 delta call on SPY at $550 might have a delta of 0.55 when SPY reaches $555, because the option moved closer to at-the-money. This gamma effect accelerates as options approach expiration and as they approach at-the-money.

**What this means for your position:** if you're long a 0.40 delta call and SPY rises $5, your option doesn't gain exactly $2.00. It gains approximately $2.00 plus some additional amount from the delta expansion — gamma working in your favor. If you're short a 0.40 delta put and SPY falls $5, your loss is approximately $2.00 plus additional from the delta expansion — gamma working against you.

**2. Implied volatility (Vega)**
The second most powerful driver, particularly for longer-dated options. Every 1% change in IV changes the option's price by its vega.

A 30-DTE ATM SPY call with a vega of 0.25 gains $0.25 for every 1% rise in IV. If IV rises from 18% to 22% (a 4% increase), that call gains approximately $1.00 from the vega effect alone — even if SPY hasn't moved at all.

This is why options prices can move dramatically without the underlying moving: IV is changing. During market stress events, VIX spikes, IV across all options rises, and long option positions gain value from vega even while the underlying drops — this is the asymmetric payoff of buying puts as portfolio protection.

The vega effect is larger for longer-dated options (more time for volatility to matter) and smaller for very short-dated options approaching expiration (less time left, less sensitivity to IV).

**3. Time decay (Theta)**
A constant, relentless erosion of extrinsic value. Every day that passes, your long option loses some of its value — even if nothing else changes.

For a 30-DTE ATM SPY call with a theta of -$0.08/day:
- Day 1: worth $3.50
- Day 7: approximately $3.00 (7 × $0.08 = $0.56 of decay, roughly)
- Day 14: approximately $2.30
- Day 21: approximately $1.20
- Day 28: approximately $0.20

The final week's decay is disproportionately large because theta accelerates as expiration approaches.

For short options positions, theta is income. A sold put with theta of +$0.08/day earns $0.08 per day in time value — $1.68 over 21 days — purely from time passing.

**4. Interest rates (Rho)**
The least significant driver for most retail options trades. Higher interest rates increase call values and decrease put values, because higher rates increase the cost of carry for the underlying. For short-dated options (under 60 DTE), rho is negligible. For LEAPS (180+ DTE), rho can be meaningful — a 1% rate change on a 2-year LEAP can move the price noticeably.

In practice, unless you're trading very long-dated options, you can largely ignore rho in your daily trading decisions.

---

### The Real-Time P&L Attribution

When your option's price changes during the trading day, the total change is the sum of all four effects happening simultaneously:

**Daily P&L change ≈ (Delta × ΔUnderlying) + (½ × Gamma × ΔUnderlying²) + (Theta × ΔTime) + (Vega × ΔIV)**

In practice, you're watching this in real time through the terminal. But understanding the attribution helps you diagnose why your position is behaving as it is.

**Example — You're long a 30-DTE SPY call:**

SPY opens up $3. IV is flat. One day has passed.

- Delta effect: +$3 × 0.40 delta = +$1.20 (SPY moved in your favor)
- Gamma effect: approximately +$0.12 (delta expanded as SPY rose, accelerating the gain)
- Theta effect: -$0.08 (one day of time decay)
- Vega effect: $0.00 (IV unchanged)

Net: approximately +$1.24

That's a good day — the directional move more than offset the time decay.

**Example — Same position, but SPY is flat and IV drops 3%:**

- Delta effect: $0.00 (no move in underlying)
- Gamma effect: $0.00
- Theta effect: -$0.08
- Vega effect: -$0.75 (3% drop × $0.25 vega)

Net: approximately -$0.83

That's a losing day even though you were "right" that SPY wouldn't fall. IV worked against your long option position.

---

### The Interplay Between Delta and Gamma Near Expiration

As expiration approaches, the relationship between delta and gamma becomes increasingly important — and increasingly dangerous for short options positions.

A 7-DTE ATM option has high gamma. Its delta can swing from 0.30 to 0.70 within a single day if the underlying makes a significant move. A short position in that option can go from mildly losing to severely losing in hours.

A 45-DTE ATM option has lower gamma. Delta changes more slowly. A $5 move in the underlying shifts delta from 0.50 to perhaps 0.58 — a manageable change.

This is the mechanics behind why the EdgeFlow signal engine's Conservative tier targets 7–14 DTE and Aggressive tier targets 0–3 DTE. The gamma risk at 0–3 DTE is extreme — positions can move dramatically in hours. Conservative tier traders are not exposed to that acceleration risk.

---

### Putting It Together: Reading a Position Before Entry

Before entering any options position, you should be able to answer:

1. **If the underlying moves $5 against me, how much do I lose?** (Delta × $5, adjusted for gamma)
2. **If IV rises 5% against me, how much do I lose?** (Vega × 5)
3. **How much does time decay earn or cost me per day?** (Theta)
4. **What is the worst realistic scenario in the next 5 trading days?** (Combine all three adverse moves)

The Trade Planner in EdgeFlow shows your position's Greeks and calculates these scenarios automatically. But the ability to estimate them mentally — without looking at a screen — is what separates traders who understand their positions from traders who are surprised by what their positions do.

The next two lessons in this module cover volatility pricing in depth and the concept of the volatility surface. Before moving forward, spend time in the Options Planner looking at a live SPY or QQQ chain: observe how the ATM option's price changes tick by tick, and watch how theta and vega interact in real time. That direct observation is irreplaceable.`,
  },
];

async function getOrCreateModule() {
  const school = await prisma.academySchool.findUnique({ where: { slug: SCHOOL_SLUG } });
  if (!school) throw new Error("OPTIONS_TRADING school not found. Run prisma/seed-academy.ts first.");

  const existing = await prisma.academyModule.findFirst({
    where: { schoolId: school.id, title: MODULE_TITLE },
  });
  if (existing) return existing;

  return prisma.academyModule.create({
    data: {
      schoolId: school.id,
      title: MODULE_TITLE,
      description: "Options pricing foundations: Black-Scholes intuition, intrinsic versus extrinsic value, and practical option price drivers.",
      sortOrder: 1,
      isPublished: SHOULD_PUBLISH,
    },
  });
}

async function main() {
  console.log("Loading School 2 Module 1 lesson content...\n");
  console.log(`Publish updated lessons: ${SHOULD_PUBLISH ? "yes" : "no"}\n`);

  const module = await getOrCreateModule();
  let updated = 0;
  let actions = 0;

  for (const lesson of LESSONS) {
    const row = await prisma.academyLesson.upsert({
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
    console.log('Lessons remain unpublished. Re-run with ACADEMY_PUBLISH_S2M1="true" when ready to show them.');
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
