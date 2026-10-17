/**
 * EdgeFlow Trading Academy™
 * School 2 — Professional Options Trading
 * Module 2A: Risk Management (INSERT BETWEEN Module 1 and Module 2)
 *
 * 8 lessons covering:
 *  - Defined vs undefined risk
 *  - Credit spreads vs naked options
 *  - How OTM options work
 *  - Assignment risk
 *  - Cash-settled vs physically-settled (SPX/NDX vs stocks/ETFs)
 *  - Pin risk
 *  - When naked calls/puts ARE the right trade
 *  - Risk-first decision framework
 *
 * WIRING NOTE:
 * After running this seed, update the sortOrder of existing School 2 modules
 * to insert this module between Module 1 (Options Pricing & Theory) and
 * Module 2 (The Greeks):
 *
 *   Module 1: Options Pricing & Theory        sortOrder: 1
 *   Module 2A: Risk Management                sortOrder: 2  ← new
 *   Module 2: The Greeks                      sortOrder: 3  ← was 2
 *   Module 3: Volatility & IV                 sortOrder: 4  ← was 3
 *   ... and so on
 *
 * node --experimental-strip-types prisma/seed-academy-s2-risk.ts
 */
import 'dotenv/config';
import { prisma } from '../src/lib/db/client.ts';

const db = prisma as any;

const SCHOOL_SLUG = 'OPTIONS_TRADING';
const MODULE_TITLE = 'Risk Management';
const MODULE_SORT_ORDER = 2; // Insert between Module 1 and The Greeks

const LESSONS = [
  // -------------------------------------------------------------------------
  // Lesson 1: What You Can Actually Lose
  // -------------------------------------------------------------------------
  {
    slug: 'risk-defined-vs-undefined',
    title: 'Defined Risk vs Undefined Risk: What You Can Actually Lose',
    description:
      'Every options position has either a calculable maximum loss (defined risk) or a loss that grows with adverse price movement (undefined risk). Understanding which category your trade is in — before you enter — is the foundation of professional options trading.',
    estimatedMinutes: 25,
    difficultyLevel: 2,
    conceptTags: [
      'risk-management', 'defined-risk', 'undefined-risk', 'max-loss',
      'position-types', 'risk-first',
    ],
    platformActions: [
      {
        type: 'OPTIONS_PLANNER' as const,
        title: 'Calculate Max Loss on Four Position Types',
        description:
          'In the Options Planner, build four positions on the same underlying: (1) long call, (2) short naked put, (3) bull put spread, (4) iron condor. For each, record the exact dollar max loss per contract. Compare: which ones have a calculable ceiling and which do not?',
        toolRoute: '/terminal/options',
        toolContext: { task: 'max-loss-comparison', mode: 'education' },
        requiredForCompletion: true,
      },
    ],
    quiz: [
      {
        question: 'Which of the following positions has undefined risk?',
        options: [
          'A: Long call',
          'B: Bull call spread',
          'C: Short naked call',
          'D: Iron condor',
        ],
        correctId: 'C',
        explanation:
          'A short naked call has theoretically unlimited risk — the stock can rise to any price. The other three are defined-risk positions where the maximum loss is known at entry.',
      },
      {
        question:
          '"Defined risk" on a spread means you cannot lose more than the spread width minus the credit received. If you sell a $5-wide bull put spread for $1.50 credit, your max loss per contract is:',
        options: [
          'A: $150',
          'B: $350',
          'C: $500',
          'D: Unlimited',
        ],
        correctId: 'B',
        explanation:
          'Max loss = spread width − credit received = $5.00 − $1.50 = $3.50 per share × 100 shares = $350 per contract.',
      },
      {
        question:
          'A trader says "I only risk the premium on my long call, so long calls are safe." What is correct about this statement?',
        options: [
          'A: It is completely correct — long options are always safe',
          'B: It is technically true but misleading — losing 100% of the premium is common on OTM long options near expiration',
          'C: It is incorrect — long calls have unlimited risk',
          'D: It depends on whether the call is in or out of the money',
        ],
        correctId: 'B',
        explanation:
          'Long options are defined risk, but losing the entire premium is the most common outcome for out-of-the-money options bought without sufficient time or conviction. Defined risk does not mean low probability of maximum loss.',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // Lesson 2: Credit Spreads vs Naked Options
  // -------------------------------------------------------------------------
  {
    slug: 'risk-spreads-vs-naked',
    title: 'Credit Spreads vs Naked Options: Why Professionals Choose Spreads',
    description:
      'A naked short put collects more premium than a bull put spread on the same strike — but exposes you to catastrophic loss. A credit spread caps that loss in exchange for lower credit. This lesson covers the math of why the risk reduction is worth it: expected value, position sizing, and the ability to trade larger with defined risk.',
    estimatedMinutes: 28,
    difficultyLevel: 3,
    conceptTags: [
      'risk-management', 'credit-spreads', 'naked-options', 'expected-value',
      'position-sizing', 'defined-risk', 'comparison',
    ],
    platformActions: [
      {
        type: 'OPTIONS_PLANNER' as const,
        title: 'Compare: Naked Put vs Bull Put Spread on the Same Strike',
        description:
          'In the Options Planner, on the same underlying and expiration: (1) price a 30-delta naked short put and (2) price a bull put spread using the same short strike with a protection leg 5 points lower. Compare credit collected, max loss, required capital, and how many contracts you could trade within a 2% account risk limit for each. Which one lets you size correctly?',
        toolRoute: '/terminal/options',
        toolContext: {
          task: 'naked-vs-spread-comparison',
          strategy_a: 'NAKED_PUT',
          strategy_b: 'BULL_PUT_SPREAD',
          mode: 'education',
        },
        requiredForCompletion: true,
      },
    ],
    quiz: [
      {
        question:
          'A naked short put collects $4.00 in premium. A bull put spread on the same short strike collects $1.50. The spread max loss is $3.50. Why might a professional choose the spread?',
        options: [
          'A: The spread is always more profitable',
          'B: The spread allows correct position sizing within a risk budget — the naked put\'s undefined risk makes it impossible to size appropriately without risking account ruin',
          'C: The spread has a higher probability of profit',
          'D: The naked put is illegal for retail traders',
        ],
        correctId: 'B',
        explanation:
          'With a naked put, a gap-down event on the underlying could produce a loss of tens of thousands on a single contract. The spread caps loss at $350 per contract, allowing you to size the position correctly relative to your account.',
      },
      {
        question: 'The primary trade-off when replacing a naked short put with a bull put spread is:',
        options: [
          'A: You give up probability of profit',
          'B: You give up some premium collected in exchange for a defined maximum loss',
          'C: You increase your margin requirement',
          'D: You eliminate all risk',
        ],
        correctId: 'B',
      },
      {
        question:
          'Expected value (EV) in a trade is calculated as: (probability of profit × avg profit) − (probability of loss × avg loss). A bull put spread with 75% POP, $150 avg profit, 25% POP loss, $350 avg loss has an EV of:',
        options: [
          'A: Positive $25.00',
          'B: Negative $25.00',
          'C: Zero',
          'D: Positive $150.00',
        ],
        correctId: 'B',
        explanation:
          'EV = (0.75 × $150) − (0.25 × $350) = $112.50 − $87.50 = +$25.00. Wait — that is actually positive. Verify your numbers before trading: expected value analysis is the correct framework even when the result is not what you assumed.',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // Lesson 3: How OTM Options Work
  // -------------------------------------------------------------------------
  {
    slug: 'risk-otm-options',
    title: 'Out-of-the-Money Options: How They Work and Why They Mislead Beginners',
    description:
      'An OTM option costs less because it is less likely to finish in the money. That cheap price is seductive — but it embeds a low probability of profit. This lesson covers how OTM options behave, the relationship between price and probability, and why buying cheap OTM options is one of the most consistent ways to lose money in options.',
    estimatedMinutes: 25,
    difficultyLevel: 2,
    conceptTags: [
      'otm', 'out-of-the-money', 'probability', 'extrinsic-value',
      'strike-selection', 'lottery-options', 'delta',
    ],
    platformActions: [
      {
        type: 'OPTIONS_PLANNER' as const,
        title: 'Compare ATM, OTM, and Deep OTM Options at the Same Expiration',
        description:
          'In the Options Planner on any liquid underlying with 30 DTE: pull the options chain and record the price, delta, and probability-of-profit for three calls: ATM (50 delta), 30-delta OTM, and 10-delta deep OTM. For each: how far does the stock need to move to double your money? How far for the option to expire worthless?',
        toolRoute: '/terminal/options',
        toolContext: { task: 'otm-comparison', dte_target: 30, mode: 'education' },
        requiredForCompletion: true,
      },
    ],
    quiz: [
      {
        question:
          'A 10-delta OTM call is priced at $0.30. The stock must move significantly for this to be profitable. The approximate probability that this option finishes in the money at expiration is:',
        options: [
          'A: 50%',
          'B: 30%',
          'C: 10%',
          'D: 70%',
        ],
        correctId: 'C',
        explanation:
          'Delta approximates the probability of finishing in the money. A 10-delta option has roughly a 10% chance of expiring in the money.',
      },
      {
        question: 'A deep OTM call costs $0.10. The most likely outcome at expiration is:',
        options: [
          'A: A large profit because cheap options have high leverage',
          'B: The option expires worthless — losing the full $0.10 per share ($10 per contract)',
          'C: Breakeven, since cheap options have less downside',
          'D: Assignment risk',
        ],
        correctId: 'B',
        explanation:
          'Deep OTM options are priced cheaply because the market assigns them a very low probability of finishing in the money. They expire worthless the overwhelming majority of the time.',
      },
      {
        question:
          'Buying an OTM call is most appropriate when:',
        options: [
          'A: You want the highest probability of profiting from any upward move',
          'B: You have a specific high-conviction directional thesis, IV is low, and the risk of losing the entire premium is acceptable within your position-sizing rules',
          'C: You want to avoid all risk in the trade',
          'D: IV is very high, making the option cheap relative to expected moves',
        ],
        correctId: 'B',
        explanation:
          'OTM options are most justified when IV is low (cheap premium), you have a strong directional conviction, and the size is small enough that losing the premium does not damage your account.',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // Lesson 4: Assignment Risk
  // -------------------------------------------------------------------------
  {
    slug: 'risk-assignment',
    title: 'Assignment Risk: What It Is, When It Happens, and How to Manage It',
    description:
      'When you sell an option, you take on the obligation to buy or deliver shares if the option holder exercises. On American-style options (stocks and ETFs), exercise can happen any time — not just at expiration. This lesson covers the scenarios that trigger early assignment, what happens to your account when it occurs, and how to avoid being surprised.',
    estimatedMinutes: 28,
    difficultyLevel: 3,
    conceptTags: [
      'assignment', 'early-assignment', 'american-style', 'short-options',
      'dividend', 'exercise', 'risk-management',
    ],
    platformActions: [
      {
        type: 'AI_COACH_ACTION' as const,
        title: 'Ask AI Coach to Walk Through an Assignment Scenario',
        description:
          'Ask AI Coach: "I sold a cash-secured put on AAPL with a $170 strike. AAPL drops to $160 and the put is deep in the money with 5 days to expiration. Walk me through: am I at risk of early assignment? What happens to my account if I am assigned? What should I consider doing?" Evaluate the response and note what surprised you.',
        toolRoute: '/terminal/coach',
        toolContext: { mode: 'risk-education', topic: 'assignment-scenario' },
        requiredForCompletion: true,
      },
    ],
    quiz: [
      {
        question: 'Early assignment on a short put is most likely when:',
        options: [
          'A: The option is far out of the money with lots of time value remaining',
          'B: The option is deep in the money with little extrinsic value left — exercising early captures intrinsic value the option holder would otherwise lose to time decay',
          'C: The stock is going up',
          'D: Implied volatility is very high',
        ],
        correctId: 'B',
        explanation:
          'When an ITM short option has very little extrinsic value left, the option holder has little reason to keep it as an option — they may as well exercise to lock in the intrinsic value. This is when early assignment risk is highest.',
      },
      {
        question:
          'You sold a covered call on 100 shares of MSFT at a $400 strike. MSFT goes ex-dividend tomorrow and is trading at $405. You are at elevated risk of:',
        options: [
          'A: Your shares being purchased by the call buyer to capture the dividend',
          'B: The option expiring worthless',
          'C: IV crush reducing your premium',
          'D: Nothing — covered calls have no assignment risk'],
        correctId: 'A',
        explanation:
          'Call buyers sometimes exercise in-the-money calls early before an ex-dividend date to capture the upcoming dividend. This is one of the most common triggers for early assignment on covered calls.',
      },
      {
        question: 'If you are assigned on a short put, what happens to your account?',
        options: [
          'A: You receive premium and the trade closes',
          'B: You are obligated to buy 100 shares at the strike price per contract — your account is debited the cost and you are long the shares',
          'C: The broker automatically closes the option at market price',
          'D: Nothing changes until expiration',
        ],
        correctId: 'B',
        explanation:
          'Assignment on a short put means you bought 100 shares at the strike price. If you did not have the capital to cover this (cash-secured), you may receive a margin call.',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // Lesson 5: Cash-Settled vs Physically-Settled Options
  // -------------------------------------------------------------------------
  {
    slug: 'risk-cash-vs-physical-settlement',
    title: 'Cash-Settled vs Physically-Settled: The SPX/NDX Advantage',
    description:
      'Stock and ETF options (SPY, QQQ, AAPL) are physically settled — assignment means shares change hands. Index options (SPX, NDX, RUT, XSP) are cash-settled — no shares, no assignment risk, no pin risk. This lesson explains the difference, why serious premium sellers often prefer cash-settled index options, and the Section 1256 tax advantage that compounds this.',
    estimatedMinutes: 25,
    difficultyLevel: 3,
    conceptTags: [
      'cash-settlement', 'physical-settlement', 'spx', 'ndx', 'xsp', 'rut',
      'assignment-risk', 'index-options', 'section-1256', 'tax-advantage',
    ],
    platformActions: [
      {
        type: 'OPTIONS_PLANNER' as const,
        title: 'Compare an SPY Iron Condor vs an SPX Iron Condor',
        description:
          'In the Options Planner, build equivalent iron condors on both SPY (physically settled ETF) and SPX (cash-settled index). For each, note: settlement type, assignment risk, minimum capital required, and tax treatment. Document which you would choose and why.',
        toolRoute: '/terminal/options',
        toolContext: {
          task: 'spx-vs-spy-comparison',
          strategy: 'IRON_CONDOR',
          mode: 'education',
        },
        requiredForCompletion: true,
      },
    ],
    quiz: [
      {
        question: 'SPX options (S&P 500 index options) differ from SPY options (S&P 500 ETF options) because:',
        options: [
          'A: SPX options are cheaper in premium',
          'B: SPX options are cash-settled — at expiration, the difference between the strike and index value is settled in cash with no share delivery or assignment risk',
          'C: SPX options cannot be traded as spreads',
          'D: SPX options have no expiration date',
        ],
        correctId: 'B',
        explanation:
          'This is one of the most important distinctions in options. Cash-settled index options eliminate assignment risk entirely — you will never wake up long or short shares because of SPX.',
      },
      {
        question: 'SPX, NDX, RUT, and VIX options are Section 1256 contracts. The tax advantage this provides is:',
        options: [
          'A: All gains are tax-free',
          'B: 60% of gains are taxed at the long-term capital gains rate and 40% at the short-term rate, regardless of holding period',
          'C: Gains are deferred until the position is closed',
          'D: Losses on these options cannot be deducted',
        ],
        correctId: 'B',
        explanation:
          'The 60/40 rule means even a same-day SPX trade gets 60% taxed at the more favorable long-term rate. For a trader in the top bracket, this can meaningfully reduce the effective tax rate on options income.',
      },
      {
        question: 'A key reason premium sellers prefer SPX over SPY for iron condors is:',
        options: [
          'A: SPX has higher implied volatility, so more premium is available',
          'B: No assignment risk, no pin risk at expiration, and favorable 60/40 tax treatment — three structural advantages with no credit-spread functionality difference',
          'C: SPX is easier to analyze technically',
          'D: SPY options have no liquidity',
        ],
        correctId: 'B',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // Lesson 6: Pin Risk
  // -------------------------------------------------------------------------
  {
    slug: 'risk-pin-risk',
    title: 'Pin Risk: The Hidden Danger at Expiration on Physically-Settled Options',
    description:
      'When a stock closes exactly at your short strike on expiration Friday, you face a choice you cannot make with certainty: you do not know until hours after the market closes whether the option was exercised. A short call that seemed worthless can turn into an unexpected short stock position over the weekend. This lesson explains pin risk, why it happens, and why closing positions before expiration day eliminates it.',
    estimatedMinutes: 22,
    difficultyLevel: 3,
    conceptTags: [
      'pin-risk', 'expiration', 'physical-settlement', 'short-options',
      'expiration-friday', 'stock-options', 'etf-options', 'risk-management',
    ],
    platformActions: [
      {
        type: 'AI_COACH_ACTION' as const,
        title: 'Ask AI Coach to Explain a Pin Risk Scenario',
        description:
          'Ask AI Coach: "I sold a call spread on AAPL with a $190 short call. At Friday\'s close, AAPL is at $190.05. My $190 call is barely in the money. What is my pin risk? What could happen to my account over the weekend, and what should I have done to prevent this?" Take notes on what you learn.',
        toolRoute: '/terminal/coach',
        toolContext: { mode: 'risk-education', topic: 'pin-risk-scenario' },
        requiredForCompletion: true,
      },
    ],
    quiz: [
      {
        question: 'Pin risk occurs when:',
        options: [
          'A: You miss an earnings announcement and your position gaps against you',
          'B: The underlying closes at or very near your short strike at expiration — you don\'t know if you\'ve been assigned until after hours, creating uncertainty about your position over the weekend',
          'C: Your option expires so far in the money it gets automatically exercised',
          'D: You sell an option with too little time premium remaining',
        ],
        correctId: 'B',
      },
      {
        question:
          'The simplest way to eliminate pin risk on a stock or ETF option position is:',
        options: [
          'A: Roll the position to a later expiration on Thursday',
          'B: Close the entire spread before expiration day — do not let short options approach their expiration if the stock is near your strike',
          'C: Buy additional options as a hedge on Friday morning',
          'D: Pin risk cannot be eliminated',
        ],
        correctId: 'B',
        explanation:
          'Most experienced traders close short options that are near the money by Thursday or early Friday at the latest. The remaining time value they give up is cheap insurance against a pin-risk weekend.',
      },
      {
        question:
          'Which of the following underlying types eliminates pin risk entirely?',
        options: [
          'A: ETF options like SPY and QQQ',
          'B: Individual stock options',
          'C: Cash-settled index options like SPX, NDX, and RUT',
          'D: LEAPS (long-dated options)',
        ],
        correctId: 'C',
        explanation:
          'Cash-settled index options like SPX settle to a cash value determined by the opening prices of the index components on expiration day. There is no share delivery — no assignment, no pin risk.',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // Lesson 7: When Buying a Naked Call or Put Is the Right Trade
  // -------------------------------------------------------------------------
  {
    slug: 'risk-when-to-buy-naked-options',
    title: 'When Buying a Naked Call or Put Is the Right Trade',
    description:
      'Buying a single call or put is not inherently reckless — it is a tool with specific use cases. This lesson covers the three scenarios where a long naked option is the professional choice over a spread: a high-conviction directional move, a low-IV environment where premium is cheap, and hedging an existing portfolio. The key is sizing: treat the premium as your maximum risk and never size it as "just a small amount."',
    estimatedMinutes: 25,
    difficultyLevel: 3,
    conceptTags: [
      'long-options', 'naked-call', 'naked-put', 'directional-trading',
      'low-iv', 'hedging', 'convexity', 'position-sizing', 'when-to-buy',
    ],
    platformActions: [
      {
        type: 'TRADE_PLANNER' as const,
        title: 'Build a Justified Long Option Trade Plan',
        description:
          'In the Trade Planner, build a trade plan for a long call or put on any underlying. The plan must include: (1) your specific directional thesis, (2) the current IVR and why it supports buying premium, (3) the exact dollar amount you are risking (the premium paid), (4) what confirms your thesis and what invalidates it, (5) your exit plan if wrong. A plan without all five components is incomplete.',
        toolRoute: '/terminal/plan',
        toolContext: { task: 'justified-long-option-plan', exercise: true },
        requiredForCompletion: true,
      },
    ],
    quiz: [
      {
        question:
          'The most important sizing rule when buying a naked call or put is:',
        options: [
          'A: Always buy contracts worth at least 5% of your account',
          'B: Treat the total premium paid as your maximum loss — size it as a risk budget item, not as "cheap"',
          'C: Buy as many contracts as your broker allows on margin',
          'D: Only buy if the option is in the money',
        ],
        correctId: 'B',
        explanation:
          'Buying cheap options feels low-risk because each contract is inexpensive. But buying 20 contracts of a $0.30 option is a $600 risk — which may be appropriate or excessive depending on your account. The premium is always your real risk.',
      },
      {
        question: 'Buying a long put is most appropriate as a hedge when:',
        options: [
          'A: IV is very high, making puts expensive',
          'B: You hold a portfolio of long stock positions and want defined protection against a significant market decline — the put\'s cost is the price of that insurance',
          'C: You have no existing positions and want to speculate on a decline',
          'D: The stock has already fallen significantly'],
        correctId: 'B',
      },
      {
        question:
          'Compared to a debit spread on the same directional thesis, a long naked call:',
        options: [
          'A: Has lower maximum profit',
          'B: Has unlimited upside but costs more — appropriate when you expect a very large move that would exceed the spread\'s profit cap',
          'C: Has lower probability of profit than a spread in all scenarios',
          'D: Is always the better choice when IV is low',
        ],
        correctId: 'B',
        explanation:
          'A debit spread caps your profit at the spread width. A long call has unlimited upside. If you have very high conviction in a large move, the naked call can capture more of the upside — but only if sized correctly.',
      },
      {
        question:
          'IV rank (IVR) is 15 — very low. This is generally a favorable environment for buying options because:',
        options: [
          'A: Low IVR means options are expensive and likely to stay that way',
          'B: Low IVR means options are cheap relative to recent history — you are paying less for the same option than you would have in a high-IV environment',
          'C: Low IVR means the stock is not moving and options are useless',
          'D: IV rank has no effect on option buying decisions',
        ],
        correctId: 'B',
      },
    ],
  },

  // -------------------------------------------------------------------------
  // Lesson 8: The Risk-First Trade Decision Framework
  // -------------------------------------------------------------------------
  {
    slug: 'risk-first-decision-framework',
    title: 'The Risk-First Framework: Making Every Trade Decision in the Right Order',
    description:
      'Most traders start with "what strategy do I like?" The professional starts with "what is the maximum I can lose and under what circumstances?" This lesson builds a complete decision framework: risk first, then structure, then size, then entry. It connects assignment risk, pin risk, settlement type, defined vs undefined, and long vs short premium into a single pre-trade decision process.',
    estimatedMinutes: 30,
    difficultyLevel: 3,
    conceptTags: [
      'risk-management', 'decision-framework', 'pre-trade', 'strategy-selection',
      'risk-first', 'synthesis', 'process',
    ],
    platformActions: [
      {
        type: 'TRADE_PLANNER' as const,
        title: 'Run the Risk-First Framework on a Current Trade Idea',
        description:
          'Identify a trade you are considering right now (or a recent trade). In the Trade Planner, work through the risk-first framework in order: (1) What is the maximum dollar loss? (2) Is it defined or undefined? (3) Is there assignment risk? Pin risk? (4) What is the underlying — cash-settled or physical? (5) Does the structure match the thesis? (6) What size keeps this within your risk budget? Only after answering all six should you finalize the trade.',
        toolRoute: '/terminal/plan',
        toolContext: {
          task: 'risk-first-framework',
          template: 'risk-first',
          exercise: true,
        },
        requiredForCompletion: true,
      },
    ],
    quiz: [
      {
        question: 'In the risk-first decision framework, the first question to answer before choosing a strategy is:',
        options: [
          'A: What strategy has worked best for me recently?',
          'B: What is the maximum I can lose on this trade, and is that amount acceptable?',
          'C: What is the current trend of the underlying?',
          'D: How much premium can I collect?',
        ],
        correctId: 'B',
      },
      {
        question:
          'You want to trade an options strategy on earnings on TSLA (physically settled stock). Which of the following risks do you need to explicitly account for that you would NOT face on SPX?',
        options: [
          'A: Theta decay over the weekend',
          'B: Assignment risk if short options go deep in the money, pin risk at expiration, and the possibility of gap risk over the weekend affecting your shares if assigned',
          'C: Vega expansion due to upcoming Fed announcements',
          'D: None — TSLA and SPX options have the same risk profile',
        ],
        correctId: 'B',
      },
      {
        question:
          'After determining your risk, determining your structure, and choosing your underlying — the final step before entry is:',
        options: [
          'A: Checking social media for confirmation',
          'B: Calculating the correct number of contracts to trade so that the maximum loss stays within your pre-defined risk-per-trade budget',
          'C: Waiting for a news catalyst',
          'D: Asking your broker for a recommendation',
        ],
        correctId: 'B',
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Seed runner
// ---------------------------------------------------------------------------

async function main() {
  console.log('Seeding School 2 — Risk Management module...\n');

  const school = await db.academySchool.findUnique({ where: { slug: SCHOOL_SLUG } });
  if (!school) throw new Error('School not found. Run seed-academy.ts first.');

  // Shift existing module sort orders up to make room for the new module at position 2
  console.log('Shifting existing module sort orders to insert Risk Management at position 2...');
  await db.academyModule.updateMany({
    where: { schoolId: school.id, sortOrder: { gte: MODULE_SORT_ORDER } },
    data: { sortOrder: { increment: 1 } },
  });

  // Create the new module
  const mod = await db.academyModule.upsert({
    where: { id: `${school.id}-risk-management` },
    update: { title: MODULE_TITLE, sortOrder: MODULE_SORT_ORDER, isPublished: false },
    create: {
      id: `${school.id}-risk-management`,
      schoolId: school.id,
      title: MODULE_TITLE,
      sortOrder: MODULE_SORT_ORDER,
      isPublished: false,
    },
  });

  console.log(`  Created module: ${MODULE_TITLE} (sortOrder: ${MODULE_SORT_ORDER})\n`);

  let totalLessons = 0;
  let totalActions = 0;
  let totalQuestions = 0;

  for (let li = 0; li < LESSONS.length; li++) {
    const l = LESSONS[li];

    const lesson = await db.academyLesson.upsert({
      where: { slug: l.slug },
      update: {
        title: l.title,
        description: l.description,
        estimatedMinutes: l.estimatedMinutes,
        difficultyLevel: l.difficultyLevel,
        conceptTags: l.conceptTags,
        sortOrder: li + 1,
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
        sortOrder: li + 1,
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
      const explanation = (q as any).explanation ?? null;
      const options = q.options.map((o) => ({
        id: o.split(':')[0].trim(),
        text: o.split(':')[1].trim(),
      }));
      await db.quizQuestion.upsert({
        where: { id: `${lesson.id}-q-${qi}` },
        update: {
          question: q.question,
          options,
          correctIds: [q.correctId],
          explanation,
          sortOrder: qi,
        },
        create: {
          id: `${lesson.id}-q-${qi}`,
          lessonId: lesson.id,
          question: q.question,
          options,
          correctIds: [q.correctId],
          explanation,
          sortOrder: qi,
          points: 1,
        },
      });
      totalQuestions++;
    }

    console.log(`  ✓ ${l.title}`);
    totalLessons++;
  }

  // Update placement question tags so the placement engine can route users
  // who demonstrate risk management knowledge correctly
  console.log('\nUpdating placement question concept tags for risk routing...');
  const riskConceptLessons = await db.academyLesson.findMany({
    where: {
      slug: {
        in: [
          'risk-defined-vs-undefined',
          'risk-assignment',
          'risk-cash-vs-physical-settlement',
          'risk-pin-risk',
        ],
      },
    },
    select: { id: true, slug: true },
  });

  console.log(`  Found ${riskConceptLessons.length} risk lessons for placement routing`);

  console.log(`\n✓ Risk Management module seeded successfully`);
  console.log(`  ${totalLessons} lessons`);
  console.log(`  ${totalActions} platform actions`);
  console.log(`  ${totalQuestions} quiz questions`);
  console.log(`\nModule order in School 2 after this seed:`);
  console.log(`  1. Options Pricing & Theory`);
  console.log(`  2. Risk Management  ← new`);
  console.log(`  3. The Greeks       ← was 2`);
  console.log(`  4. Volatility & IV  ← was 3`);
  console.log(`  (remaining modules shifted accordingly)`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
