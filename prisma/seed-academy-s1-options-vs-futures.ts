/**
 * EdgeFlow Trading Academy™
 * School 1 — Foundations
 * Module 4 ADDENDUM: Options vs Futures — Understanding Both Instruments
 *
 * Inserts 4 new lessons into Module 4 (Introduction to Futures) after the
 * existing 2 lessons (What a Futures Contract Is, Leverage and Margin).
 * These lessons complete the module by drawing a direct, comprehensive
 * comparison between options and futures — so students can make informed
 * decisions about which instrument fits each situation.
 *
 * After this seed runs, Module 4 has 6 lessons total:
 *   1. What a Futures Contract Is (existing)
 *   2. Leverage, Margin, and Why Futures Are Different (existing)
 *   3. Rights vs Obligations: The Core Difference  ← NEW
 *   4. Leverage, Risk, and Capital: How Options and Futures Compare ← NEW
 *   5. Volatility, Time Decay, and the Strategic Toolkit Each Provides ← NEW
 *   6. Tax Treatment, Use Cases, and Choosing the Right Instrument ← NEW
 *
 * node --experimental-strip-types prisma/seed-academy-s1-options-vs-futures.ts
 */
import 'dotenv/config';
import { prisma } from '../src/lib/db/client.ts';

const db = prisma as any;

const SCHOOL_SLUG = 'FOUNDATIONS';
const MODULE_TITLE = 'Introduction to Futures';
const EXISTING_LESSON_COUNT = 2; // lessons already seeded in this module

const NEW_LESSONS = [
  // ------------------------------------------------------------------
  // Lesson 3: Rights vs Obligations — The Core Difference
  // ------------------------------------------------------------------
  {
    slug: 'options-vs-futures-rights-vs-obligations',
    title: 'Rights vs Obligations: The Core Difference Between Options and Futures',
    description:
      'An options contract gives the buyer a right but not an obligation. A futures contract creates an obligation on both sides. That single distinction explains almost every other difference between the two instruments — from how you size positions to what happens if you do nothing at expiration.',
    estimatedMinutes: 22,
    difficultyLevel: 2,
    conceptTags: [
      'options-vs-futures', 'options-basics', 'futures-basics',
      'rights', 'obligations', 'comparison', 'instrument-selection',
    ],
    platformActions: [
      {
        type: 'AI_COACH_ACTION' as const,
        title: 'Ask AI Coach to Walk Through an Expiration Scenario for Each',
        description:
          'Ask AI Coach: "If I hold a call option and a long futures contract on the same underlying and both are in the money at expiration — walk me through exactly what happens to each position. What are my choices? What happens if I do nothing?" This makes the rights vs obligations distinction concrete.',
        toolRoute: '/terminal/coach',
        toolContext: { mode: 'education', topic: 'options-vs-futures-expiration' },
        requiredForCompletion: true,
      },
    ],
    quiz: [
      {
        question: 'The buyer of a call option has:',
        options: [
          'A: The obligation to buy shares at the strike price if the seller demands it',
          'B: The right, but not the obligation, to buy shares at the strike price before expiration',
          'C: An obligation identical to a long futures contract',
          'D: No exposure to the underlying asset at all',
        ],
        correctId: 'B',
        explanation:
          'Options give buyers a right — they can choose to exercise or let the option expire worthless. This is the defining difference from futures.',
      },
      {
        question: 'The buyer of a futures contract has:',
        options: [
          'A: The right to decide at expiration whether to accept delivery',
          'B: An obligation to buy the underlying at the agreed price at contract expiration',
          'C: The same limited-loss profile as a long call option',
          'D: No obligation until the contract approaches expiration',
        ],
        correctId: 'B',
        explanation:
          'Futures are obligations on both sides. The long is obligated to buy; the short is obligated to sell. Most traders close before expiration to avoid physical delivery, but the obligation exists regardless.',
      },
      {
        question:
          'A trader holds an out-of-the-money call option at expiration. A trader holds a loss-making futures contract at expiration. What is the key difference in outcome?',
        options: [
          'A: Both result in the same loss equal to the price move',
          'B: The option buyer loses only the premium paid; the futures trader loses the full marked-to-market loss, which can far exceed any premium',
          'C: The futures loss is capped at the initial margin deposit',
          'D: There is no difference — both instruments have the same expiration behavior',
        ],
        correctId: 'B',
        explanation:
          'An OTM option expires worthless — maximum loss is the premium paid. A futures position that moves against you is marked to market daily and can accumulate losses far exceeding the initial margin deposit.',
      },
    ],
  },

  // ------------------------------------------------------------------
  // Lesson 4: Leverage, Risk, and Capital Compared
  // ------------------------------------------------------------------
  {
    slug: 'options-vs-futures-leverage-and-risk',
    title: 'Leverage, Risk, and Capital: How Options and Futures Compare',
    description:
      'Both options and futures are leveraged instruments, but the nature of that leverage is completely different. An options buyer risks only the premium — a fixed, known amount. A futures trader controls a large notional value with a small margin deposit and can lose multiples of that deposit. Understanding this distinction is essential before choosing which instrument to trade.',
    estimatedMinutes: 25,
    difficultyLevel: 2,
    conceptTags: [
      'options-vs-futures', 'leverage', 'risk-management', 'capital-efficiency',
      'margin', 'premium', 'position-sizing', 'comparison',
    ],
    platformActions: [
      {
        type: 'TRADE_PLANNER' as const,
        title: 'Calculate Capital at Risk: Options Premium vs Futures Notional',
        description:
          'In the Trade Planner, calculate side by side: (1) the cost of buying one ATM SPY call with 30 DTE — this is your total risk. (2) The initial margin required for one MES futures contract and the dollar loss from a 1% adverse move. Compare the two. Which one allows you to size according to your risk budget more precisely?',
        toolRoute: '/terminal/plan',
        toolContext: { task: 'options-vs-futures-capital-comparison', exercise: true },
        requiredForCompletion: true,
      },
    ],
    quiz: [
      {
        question:
          'SPY is at $550. An ATM call option costs $3.50 ($350 per contract). One MES futures contract has a notional value of $27,500 (550 × $50) and requires $1,500 margin. A 5% adverse move in SPY would cost approximately:',
        options: [
          'A: The same dollar amount for both positions',
          'B: $350 for the option buyer (max loss is the premium); $1,375 for the MES holder (5% × $27,500)',
          'C: $350 for the option; $1,500 for futures (limited to initial margin)',
          'D: Both positions lose only the premium paid',
        ],
        correctId: 'B',
        explanation:
          'The option buyer\'s loss is capped at the premium ($350). The futures holder\'s loss is the actual price move on the full notional — 5% of $27,500 = $1,375, which exceeds the initial margin, triggering a margin call.',
      },
      {
        question: 'Which statement about capital efficiency is most accurate?',
        options: [
          'A: Futures are always more capital-efficient than options',
          'B: Options are always more capital-efficient than futures',
          'C: Options allow precise risk budgeting (the premium is the maximum loss); futures provide higher leverage but with unlimited downside — neither is universally superior',
          'D: Both instruments require the same capital for equivalent exposure',
        ],
        correctId: 'C',
        explanation:
          'Each instrument has different risk/capital characteristics suited to different strategies. Options let you know your exact max loss before entry. Futures provide greater leverage but require active risk management because losses can grow without bound.',
      },
      {
        question: 'A trader has a $20,000 account and wants to risk no more than $200 on a directional trade on the S&P 500. Which approach fits within this risk budget?',
        options: [
          'A: One ES futures contract (too large — a 1-point move = $50 loss, a 5-point move = $250)',
          'B: One full-size SPX option contract at a premium of $2.00 ($200) — risk is exactly the premium',
          'C: A: and B: are equally appropriate',
          'D: Neither instrument can express a $200 risk on the S&P 500',
        ],
        correctId: 'B',
        explanation:
          'Buying one SPX option at $2.00 costs $200 — that is the exact max loss. One ES contract has a minimum tick of $12.50, and even a 4-point stop would risk $200, but the market can gap past stops. Options are more precise for small defined-risk expressions on large indices.',
      },
    ],
  },

  // ------------------------------------------------------------------
  // Lesson 5: Volatility, Time Decay, and the Strategic Toolkit
  // ------------------------------------------------------------------
  {
    slug: 'options-vs-futures-volatility-and-decay',
    title: 'Volatility, Time Decay, and the Strategic Toolkit Each Provides',
    description:
      'Options have implied volatility as a pricing input and lose extrinsic value every day through theta decay. Futures have neither — they track the underlying directly with no time decay and no volatility premium to sell or buy. This creates two completely different strategic toolkits. Understanding which toolkit a situation calls for is one of the most important decisions a professional trader makes.',
    estimatedMinutes: 28,
    difficultyLevel: 3,
    conceptTags: [
      'options-vs-futures', 'implied-volatility', 'theta', 'time-decay',
      'strategy-selection', 'premium-selling', 'directional-trading', 'comparison',
    ],
    platformActions: [
      {
        type: 'OPTIONS_PLANNER' as const,
        title: 'Compare: IV Rank on an Index vs a Futures Contract',
        description:
          'In the Options Planner, look up the current IVR for SPY options and note the current theta on an ATM 30-DTE call. Now consider: a long MES futures contract on the same index has no theta and no IV — it simply tracks the index. Write down: in what market conditions would the theta decay on the option be a cost worth paying? In what conditions would the futures contract be the cleaner trade?',
        toolRoute: '/terminal/options',
        toolContext: { task: 'iv-vs-futures-comparison', mode: 'education' },
        requiredForCompletion: true,
      },
    ],
    quiz: [
      {
        question:
          'A trader wants to profit from a large upward move in the S&P 500 over the next 2 days and is not concerned about paying a premium. Which instrument is most appropriate?',
        options: [
          'A: A 30-DTE ATM call option on SPX — more premium to pay for more time',
          'B: A long MES or ES futures contract — direct, no-decay exposure to the move',
          'C: Selling a put spread — benefits from downward moves',
          'D: A calendar spread — benefits from time passing, not price moves',
        ],
        correctId: 'B',
        explanation:
          'For pure, short-duration directional exposure, futures are the cleaner instrument. You get direct index exposure with no theta working against you, no IV to buy into, and immediate P&L from the move.',
      },
      {
        question:
          'Implied volatility (IVR) on SPX is at 85 — historically very elevated. Which instrument provides a direct way to profit from IV falling back to normal?',
        options: [
          'A: A long ES futures contract',
          'B: Selling an SPX credit spread or iron condor — short vega benefits from IV contraction',
          'C: A short ES futures contract',
          'D: A long futures contract with a tight stop',
        ],
        correctId: 'B',
        explanation:
          'Futures have no volatility component — they cannot express a view on IV. Only options positions with short vega profit directly from IV contraction. This is the core edge of premium-selling strategies that has no equivalent in futures.',
      },
      {
        question: 'Theta decay on a long option position means:',
        options: [
          'A: The option gains value every day as expiration approaches',
          'B: The option loses extrinsic value every day, all else equal — time is working against the buyer',
          'C: The futures equivalent position also loses value each day',
          'D: Theta only applies to out-of-the-money options',
        ],
        correctId: 'B',
        explanation:
          'Theta is the daily cost of holding a long option. A long call that costs $3.00 with 30 DTE loses roughly $0.10/day in time value. A long futures contract has no equivalent decay — it holds its value regardless of time passing.',
      },
      {
        question:
          'A trader wants to express a neutral-to-bullish view on the market with defined risk and the ability to profit from time passing without a directional move. This is best expressed with:',
        options: [
          'A: A long futures contract with a stop',
          'B: A bull put spread on SPX — collects premium that decays over time, profits if market stays above the short strike',
          'C: A short futures contract',
          'D: A futures calendar spread',
        ],
        correctId: 'B',
        explanation:
          'This is the options-only toolkit. There is no futures equivalent to a premium-selling position that profits from time passing without a move. This is why options traders who understand volatility and theta often find more consistent income-generating strategies than pure directional futures traders.',
      },
    ],
  },

  // ------------------------------------------------------------------
  // Lesson 6: Tax Treatment, Use Cases, and Choosing the Right Instrument
  // ------------------------------------------------------------------
  {
    slug: 'options-vs-futures-tax-and-use-cases',
    title: 'Tax Treatment, Use Cases, and Choosing the Right Instrument',
    description:
      'Options and futures are taxed differently, suited for different strategies, and attract different types of traders for good reasons. This lesson covers the Section 1256 advantage for futures and index options, the situations where each instrument is clearly superior, and the decision framework for choosing between them — trade by trade and strategy by strategy.',
    estimatedMinutes: 25,
    difficultyLevel: 3,
    conceptTags: [
      'options-vs-futures', 'tax', 'section-1256', 'use-cases',
      'instrument-selection', 'decision-framework', 'hedging', 'comparison',
    ],
    platformActions: [
      {
        type: 'AI_COACH_ACTION' as const,
        title: 'Ask AI Coach: Which Instrument Fits Each Scenario?',
        description:
          'Give AI Coach three trading scenarios and ask it to recommend options or futures for each, with reasoning: (1) "I want to hedge my stock portfolio against a 10% decline over the next 3 months." (2) "I want to trade the S&P 500 intraday and get in and out quickly." (3) "I want to collect premium when volatility is high and profit from the market staying rangebound." Evaluate whether you agree with each recommendation.',
        toolRoute: '/terminal/coach',
        toolContext: { mode: 'education', topic: 'options-vs-futures-scenarios' },
        requiredForCompletion: true,
      },
    ],
    quiz: [
      {
        question:
          'ES futures and SPX options are both Section 1256 contracts. The tax advantage this provides is:',
        options: [
          'A: All gains are tax-free',
          'B: 60% of gains are taxed at the long-term rate and 40% at the short-term rate, regardless of holding period',
          'C: Losses cannot be deducted',
          'D: Tax is deferred until the position is closed',
        ],
        correctId: 'B',
        explanation:
          'The 60/40 rule applies to all Section 1256 contracts — futures and broad-based index options including SPX, NDX, and RUT. For a trader in the 37% ordinary income bracket, this reduces the effective rate on trading gains significantly compared to standard short-term capital gains.',
      },
      {
        question:
          'SPY options (ETF options) are NOT Section 1256 contracts. Gains from short-term SPY option trades held under a year are taxed as:',
        options: [
          'A: Long-term capital gains at 20%',
          'B: Ordinary income at your marginal rate (60/40 does not apply)',
          'C: Tax-free because they are exchange-listed derivatives',
          'D: At the same 60/40 blended rate as SPX options',
        ],
        correctId: 'B',
        explanation:
          'SPY options are physically settled ETF options — not Section 1256 contracts. Short-term gains are taxed at your ordinary income rate. This is one reason premium sellers often prefer SPX over SPY for tax efficiency alongside the assignment and pin risk advantages.',
      },
      {
        question: 'You want to hedge a $500,000 equity portfolio against a market decline. Which is the more efficient instrument?',
        options: [
          'A: Buying 909 SPY put options (roughly 100 shares each) to cover $500K',
          'B: Shorting 3–4 ES futures contracts (each ~$275,000 notional) to hedge portfolio delta to near zero in one or two trades',
          'C: Selling covered calls on each individual stock',
          'D: Both instruments are equally efficient for this use case',
        ],
        correctId: 'B',
        explanation:
          'Futures are far more capital-efficient for large portfolio hedges. Shorting 3–4 ES contracts covers roughly $825,000–1,100,000 notional, which can hedge $500K of equity exposure in one trade with minimal premium cost. Buying SPY puts to cover the same portfolio would require many contracts and significant premium outlay.',
      },
      {
        question: 'Futures are most clearly the better choice when:',
        options: [
          'A: You want to profit from elevated implied volatility without taking a directional view',
          'B: You want pure directional intraday exposure to index moves with no theta drag, tight bid-ask spreads, and 24-hour market access',
          'C: You want to define your maximum loss precisely before entry',
          'D: You want to earn income from selling premium in a rangebound market',
        ],
        correctId: 'B',
        explanation:
          'Futures excel at pure directional trading: they track the underlying directly, have extremely tight spreads on liquid instruments like ES and NQ, trade nearly 24 hours, and have no time decay working against you. Options excel at volatility-based strategies, defined-risk structures, and income generation from premium.',
      },
      {
        question:
          'A complete picture: which trader is most likely to use BOTH options and futures in their practice?',
        options: [
          'A: A day trader who only scalps index moves',
          'B: A professional trader who uses futures for intraday directional trades and options for income, hedging, and earnings plays',
          'C: A long-term investor who holds stocks for years',
          'D: A trader who only sells cash-secured puts',
        ],
        correctId: 'B',
        explanation:
          'Most professional traders use both: futures for direct, low-cost directional exposure (especially intraday), and options for income strategies, defined-risk positions, earnings plays, and portfolio hedging. The instruments complement each other — knowing both gives you a complete toolkit.',
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Seed runner
// ---------------------------------------------------------------------------

async function main() {
  console.log('Seeding Options vs Futures comparison lessons...\n');

  const school = await db.academySchool.findUnique({
    where: { slug: SCHOOL_SLUG },
  });
  if (!school) throw new Error('Foundations school not found. Run seed-academy.ts first.');

  const mod = await db.academyModule.findFirst({
    where: { schoolId: school.id, title: MODULE_TITLE },
  });
  if (!mod) throw new Error(`Module "${MODULE_TITLE}" not found.`);

  let totalLessons = 0;
  let totalActions = 0;
  let totalQuestions = 0;

  for (let li = 0; li < NEW_LESSONS.length; li++) {
    const l = NEW_LESSONS[li];
    const sortOrder = EXISTING_LESSON_COUNT + li + 1;

    const lesson = await db.academyLesson.upsert({
      where: { slug: l.slug },
      update: {
        title: l.title,
        description: l.description,
        estimatedMinutes: l.estimatedMinutes,
        difficultyLevel: l.difficultyLevel,
        conceptTags: l.conceptTags,
        sortOrder,
        isPublished: false,
      },
      create: {
        moduleId: mod.id,
        slug: l.slug,
        title: l.title,
        description: l.description,
        estimatedMinutes: l.estimatedMinutes,
        difficultyLevel: l.difficultyLevel,
        conceptTags: l.conceptTags,
        sortOrder,
        isPublished: false,
      },
    });

    // Platform actions
    for (let ai = 0; ai < l.platformActions.length; ai++) {
      const a = l.platformActions[ai];
      await db.lessonPlatformAction.upsert({
        where: { id: `${lesson.id}-action-${ai}` },
        update: { ...a, toolContext: a.toolContext as object, sortOrder: ai },
        create: {
          id: `${lesson.id}-action-${ai}`,
          lessonId: lesson.id,
          ...a,
          toolContext: a.toolContext as object,
          sortOrder: ai,
        },
      });
      totalActions++;
    }

    // Quiz questions
    for (let qi = 0; qi < l.quiz.length; qi++) {
      const q = l.quiz[qi];
      const options = q.options.map((o: string) => ({
        id: o.split(':')[0].trim(),
        text: o.split(':')[1].trim(),
      }));
      await db.quizQuestion.upsert({
        where: { id: `${lesson.id}-q-${qi}` },
        update: {
          question: q.question,
          options,
          correctIds: [q.correctId],
          explanation: q.explanation ?? null,
          sortOrder: qi,
        },
        create: {
          id: `${lesson.id}-q-${qi}`,
          lessonId: lesson.id,
          question: q.question,
          options,
          correctIds: [q.correctId],
          explanation: q.explanation ?? null,
          sortOrder: qi,
          points: 1,
        },
      });
      totalQuestions++;
    }

    console.log(`  ✓ [${sortOrder}] ${l.title}`);
    totalLessons++;
  }

  // Verify final lesson count in this module
  const finalCount = await db.academyLesson.count({
    where: { moduleId: mod.id },
  });

  console.log(`\nModule: "${MODULE_TITLE}"`);
  console.log(`  Lessons total: ${finalCount} (${EXISTING_LESSON_COUNT} existing + ${totalLessons} new)`);
  console.log(`  Platform actions added: ${totalActions}`);
  console.log(`  Quiz questions added: ${totalQuestions}`);

  console.log(`\nModule 4 now covers:`);
  console.log(`  1. What a Futures Contract Is`);
  console.log(`  2. Leverage, Margin, and Why Futures Are Different`);
  console.log(`  3. Rights vs Obligations: The Core Difference ← new`);
  console.log(`  4. Leverage, Risk, and Capital: How Options and Futures Compare ← new`);
  console.log(`  5. Volatility, Time Decay, and the Strategic Toolkit Each Provides ← new`);
  console.log(`  6. Tax Treatment, Use Cases, and Choosing the Right Instrument ← new`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
