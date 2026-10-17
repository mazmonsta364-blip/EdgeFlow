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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S2M9 === "true";
const SCHOOL_SLUG = "OPTIONS_TRADING";
const MODULE_TITLE = "Calendar & Diagonal Spreads";

const LESSONS = [
  {
    slug: "calendar-spreads-construction-and-the-term-structure-trade",
    title: "Calendar Spreads: Construction and the Term Structure Trade",
    sortOrder: 1,
    description: "Calendar spreads as theta-differential and term-structure trades using two options at the same strike with different expirations.",
    estimatedMinutes: 34,
    difficultyLevel: 4,
    conceptTags: ["calendar-spread", "term-structure", "theta-differential", "positive-vega", "time-spread"],
    readingContent: `A calendar spread uses two options of the same type at the same strike but with different expiration dates. You sell the near-dated option and buy the further-dated option. The position profits primarily from the near-dated option decaying faster than the far-dated option — a trade on differential theta rates across the term structure.

---

### The Construction

Using SPY at $550, a 30-day calendar spread:

- Sell the $550 call expiring in 14 days: $3.20
- Buy the $550 call expiring in 45 days: $5.60

Net debit: $2.40, or $240 per spread.

This is a debit position. Unlike credit spreads, the calendar requires an upfront cost. The profit comes from the passage of time and from the near-dated option decaying faster than the far-dated option.

Why the near-dated option decays faster: theta is non-linear and higher for shorter-dated options at the same strike. The 14-DTE $550 call might lose approximately $0.25 per day. The 45-DTE $550 call might lose approximately $0.09 per day. The differential, $0.16 per day, is approximate daily theta income net of the debit.

Over 14 days, the calendar can earn about 14 x $0.16 = $2.24 in differential theta, nearly covering the $2.40 debit paid, if price and IV cooperate.

---

### P&L Profile at Near Expiration

Unlike single-expiration spreads, the calendar's P&L is not defined at one expiration. At the moment the short option expires, you are left with the long option, and its value depends on where the underlying is and what IV is at that moment.

**Maximum profit scenario:** underlying is near the short strike at near expiration. The short call expires worthless or cheaply. The long 45-DTE call is still at the money and retains significant extrinsic value. The calendar captured differential theta and still holds a valuable long option.

**Upper loss scenario:** underlying rises far above the strike. The short call becomes expensive. The long call appreciates too, but the short near-dated option's higher gamma can hurt the position.

**Lower loss scenario:** underlying falls far below the strike. The short call expires worthless, but the long call loses value as it moves OTM.

The calendar has a tent-shaped P&L profile: peak profit near the short strike, declining on both sides as the underlying moves away.

---

### The Term Structure Trade

Calendar spreads are primarily bets on the term structure of volatility, not pure direction.

Two environments matter:

**Backwardation or flat term structure.**

If the 14-DTE option has IV of 28% and the 45-DTE option has IV of 22%, you are selling high IV and buying lower IV. When the near-term event resolves and IV normalizes, the short option you sold can lose value faster than the longer-dated option you own. This is ideal.

**Normal contango.**

In normal upward-sloping term structures, near-term IV may be lower than far-term IV. The calendar earns primarily from theta differential. The trade can still work, but term structure is not adding the same tailwind.

---

### What Calendars Are Not

Calendars are not the same as covered calls. The far-dated long option changes the structure completely.

Calendars are not strongly bullish or bearish. They are neutral, volatility-oriented strategies that require price to stay near the strike.

Calendars are not income strategies in the same sense as credit spreads. Credit spread income is defined at entry. Calendar income depends on where the underlying is at near expiration and what IV does.

---

### Key Greeks

**Delta:** approximately zero at entry for an ATM calendar. As the underlying moves, delta shifts.

**Theta:** positive near the strike because the near-dated short decays faster than the far-dated long.

**Gamma:** negative because the short near-dated option has more gamma than the far-dated long.

**Vega:** positive. This is the distinguishing Greek. The far-dated long option has more vega than the near-dated short. Calendars benefit from IV rising, opposite to credit spreads, condors, and butterflies.

This positive vega profile makes calendars useful when IV is low or when you expect IV to be stable or rise.`,
  },
  {
    slug: "diagonal-spreads-the-poor-mans-covered-call",
    title: "Diagonal Spreads: The Poor Man's Covered Call",
    sortOrder: 2,
    description: "Diagonal spreads and PMCCs as capital-efficient stock substitutes that sell shorter-dated premium against a longer-dated long option.",
    estimatedMinutes: 36,
    difficultyLevel: 4,
    conceptTags: ["diagonal-spread", "pmcc", "poor-mans-covered-call", "leaps", "capital-efficiency"],
    readingContent: `A diagonal spread combines two features of calendars and vertical spreads: different expirations and different strikes. You buy a longer-dated option, often deeper ITM, and sell a shorter-dated option at a higher strike for calls or lower strike for puts.

The most common form is the diagonal call spread, often called the Poor Man's Covered Call (PMCC). It uses a deep ITM long-dated call as a stock substitute, then systematically sells near-dated OTM calls against it to collect premium.

---

### PMCC Construction

Traditional covered call:

- Own 100 shares of SPY at $550
- Capital required: $55,000
- Sell a 30-DTE $560 call for $2.50

Poor Man's Covered Call:

- Buy one SPY $520 call expiring 90 days out for $35.00
- Sell one SPY $560 call expiring 30 days from now for $2.50
- Net debit: $32.50, or $3,250 per position

Capital deployed: $3,250 instead of $55,000.

The deep ITM 90-DTE call may have a delta around 0.85. It behaves like owning roughly 85 shares of SPY, but costs a fraction of buying 100 shares.

The 30-DTE short call collects income against that long exposure.

---

### P&L Scenarios

**Underlying stays flat or rises modestly.**

The short call expires worthless. You keep the credit. The long call remains valuable. You sell another call next cycle.

**Underlying rises above the short call.**

The short call becomes ITM. You either roll it higher/out, close it, or close the entire diagonal. The long call also gains value, offsetting some or all of the short-call loss.

**Underlying falls sharply.**

The short call expires worthless, but the long call loses value from delta exposure. The short-call premium only partially offsets the long-call loss.

This mirrors the risk of a covered call in a falling market.

---

### Why PMCC Instead of Covered Call

**Capital efficiency.** The diagonal uses a fraction of the capital required for 100 shares.

**Defined maximum loss.** The maximum loss is the debit paid for the long option net of short premium activity. A traditional covered call can lose nearly the full stock value in an extreme scenario.

**Leverage flexibility.** The long call delta can be adjusted by strike. Higher delta behaves more like stock and costs more. Lower delta costs less but tracks stock less accurately.

---

### The Calculation Most PMCC Traders Miss

The short calls you sell must collect more premium over time than the long call loses in extrinsic value.

Example:

- Long call costs $35.00
- Intrinsic value is $30.00
- Extrinsic value is $5.00
- Time to expiration: 90 days

That $5.00 of extrinsic value will decay if nothing else changes.

If you sell three monthly calls at $2.00 each, total collected = $6.00. That covers the $5.00 long-call extrinsic decay and leaves $1.00 before directional changes.

If you only collect $1.00 per month, total collected = $3.00. You did not cover the long call's extrinsic decay.

Many PMCC traders ignore this math. They count short-call income but forget the long call is also decaying.

---

### Strike and Expiration Guidelines

**Long leg:**

- 60-120 DTE minimum, often longer for true PMCCs
- Delta around 0.75-0.90
- Deep ITM
- Low extrinsic value relative to intrinsic value

**Short leg:**

- 21-35 DTE
- OTM by one to three strikes
- Common delta around 0.25-0.35
- Strike above the long call's breakeven when possible

When the long call reaches roughly 30 DTE, roll it out to a new longer-dated contract or close the structure. Do not keep using a near-expiration long option as if it were stock.

---

### Put Diagonals

The put diagonal is the bearish equivalent: long a further-dated put, short a nearer-dated put at a different strike.

It is less common because put skew makes long puts more expensive, but it can be useful for bearish defined-risk exposure with recurring short-premium collection.

The logic is the same: own the longer-dated exposure, sell nearer-dated premium, and make sure the short-premium program actually offsets the long option's decay.`,
  },
  {
    slug: "managing-calendars-and-diagonals-through-the-near-expiration",
    title: "Managing Calendars and Diagonals Through the Near Expiration",
    sortOrder: 3,
    description: "How to roll short legs, handle near expiration, adjust strikes, and decide when calendars and diagonals should be closed.",
    estimatedMinutes: 38,
    difficultyLevel: 4,
    conceptTags: ["calendar-spread", "diagonal-spread", "rolling", "near-expiration", "pmcc"],
    readingContent: `Calendar and diagonal spreads require management decisions at specific inflection points that do not exist in single-expiration strategies. The near expiration is the primary decision point.

When the short option approaches expiration, you must decide whether to close, roll, let it expire, or reposition the structure.

---

### The Near Expiration Decision

When the short option approaches expiration, there are three main choices.

**Option A: Let the short expire and hold the long.**

If the short option expires worthless, you keep the full near-dated premium. You now own the far-dated option outright until you sell a new short option.

**Option B: Roll the short to the next expiration.**

Close the near-dated short option and sell a new short option in the next expiration. This maintains the income-generating structure.

**Option C: Close the full spread.**

Close both legs and take the current net profit or loss.

The default for ongoing calendar and diagonal strategies is usually Option B: roll the short.

---

### How to Roll the Short Option

A roll should be entered as a single spread order when possible:

- Buy to close the expiring short option
- Sell to open the new short option

For a calendar:

- Buy back the 7-DTE $550 short call for $0.15
- Sell the 35-DTE $550 call for $2.40
- Net credit on the roll: $2.25

For a diagonal:

If SPY rose from $550 to $558, the next short call may need to move from $560 to $565. Rolling mechanically to the same strike ignores current market context.

The roll should answer:

- Which expiration am I selling next?
- Which strike fits current price and thesis?
- Does the credit justify continuing?
- Is the long option still serving its purpose?

---

### Strike Adjustment on Rolls

Calendar spreads usually roll the same strike because the thesis is price staying near that strike.

PMCCs and diagonals roll based on current price:

- If price rose, roll the short call up and out.
- If price stayed flat, roll similar strike.
- If price fell, consider whether the long call is still appropriate.

Do not roll mechanically. Roll based on the current structure.

---

### When to Close the Full Position

Close the full calendar or diagonal when:

1. The underlying moves far from the strike and the thesis is invalid.
2. IV collapses in the back-month option, damaging the long leg.
3. The short option becomes dangerous near expiration.
4. The long option has less than about 30 DTE remaining.

Calendars and diagonals are not meant to be held mindlessly. The edge exists only while the term-structure and strike thesis remain valid.

---

### Profit Targets and Stops

Calendar spreads often target 50% of the net debit paid as profit.

Example: if the calendar costs $2.40, consider closing when it gains about $1.20 and is worth $3.60.

Stop loss: close if the spread loses about 50% of the debit paid.

For PMCCs, track:

- Short-call premium collected
- Long-call unrealized P&L
- Remaining extrinsic value in the long call
- Whether the short-call program is exceeding long-call decay

---

### Monitoring

Calendars require monitoring of distance from the strike.

Daily:

- Is the underlying within the useful zone near the short strike?
- Has IV moved favorably or unfavorably?
- Is the short option approaching expiration?
- Does rolling still make sense?

At 7 DTE on the short option, make the roll-or-close decision. Do not drift into expiration accidentally.

---

### Place in the Complete Options Book

Calendars and diagonals add something the prior structures lacked: positive vega and term-structure exposure.

They are useful when:

- IV is low
- You want positive vega
- Term structure offers an edge
- You want capital-efficient stock-like exposure

They are usually not the primary engine of a premium-selling book. They are structural complements to credit spreads, condors, and butterflies.

Module 10 covers Ratio Spreads and Broken Wing Butterflies: advanced asymmetric structures for traders who want more than binary directional bets or pure range income.`,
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

async function keepExistingCalendarLessons(moduleId) {
  const supplemental = [
    ["calendar-spread-mechanics", 4],
    ["diagonal-spread", 5],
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
  console.log("Loading S2-M9 Calendar & Diagonal Spreads content...\n");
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

  await keepExistingCalendarLessons(module.id);

  console.log(`\nDone. ${LESSONS.length} core calendar/diagonal lessons loaded.`);
  console.log(`Published: ${SHOULD_PUBLISH ? "yes" : "no"}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
