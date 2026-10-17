/**
 * EdgeFlow Trading Academy™ — Capstone Seed
 *
 * Adds one capstone lesson to the end of each school.
 * Capstones are the final lesson — they require the student to synthesize
 * everything from the school using the platform tools.
 *
 * Each capstone:
 *   - Has isCapstone: true
 *   - Has multiple required platform actions (not just one)
 *   - Requires completing ALL prior lessons in the school first
 *     (enforced by the completion check: capstone unlocks only when
 *     every other lesson in the school is marked COMPLETED)
 *   - Has no quiz — the platform actions ARE the assessment
 *
 * node --experimental-strip-types prisma/seed-academy-capstones.ts
 */
import 'dotenv/config';
import { prisma } from '../src/lib/db/client.ts';

const db = prisma as any;

const CAPSTONES = [
  // ── School 1: Foundations ──────────────────────────────────────
  {
    school: 'FOUNDATIONS',
    moduleTitle: 'Market Participants & Structure', // last module in School 1
    lesson: {
      slug: 'capstone-foundations',
      title: 'Foundations Capstone: Your First Complete Trade Setup',
      description:
        'You have covered how markets work, what stocks and ETFs are, how options and futures contracts are structured, every order type, and who is on the other side of every trade. In this capstone, you put it together: build a complete, documented trade setup from market context to entry criteria to order type to risk management.',
      estimatedMinutes: 45,
      difficultyLevel: 2,
      isCapstone: true,
      conceptTags: ['synthesis', 'capstone', 'trade-plan', 'market-structure', 'order-types'],
      platformActions: [
        {
          type: 'MARKET_ANALYSIS' as const,
          title: 'Step 1: Write a Market Context Report',
          description:
            'Before the market opens (or using any recent day\'s data), write a brief market context report: which session are we in, what is the current market structure, where is significant volume, and what is the broad market bias? This is your pre-trade context.',
          toolRoute: '/terminal',
          toolContext: { task: 'capstone-market-context', school: 'FOUNDATIONS' },
          requiredForCompletion: true,
          sortOrder: 0,
        },
        {
          type: 'TRADE_PLANNER' as const,
          title: 'Step 2: Build Your First Complete Trade Plan',
          description:
            'Using your market context, identify one setup. In the Trade Planner, document: the underlying, your thesis, entry criteria, the exact order type you will use (and why), your stop placement, and max loss. All six elements required.',
          toolRoute: '/terminal/plan',
          toolContext: { task: 'capstone-first-trade-plan', template: 'foundations-capstone' },
          requiredForCompletion: true,
          sortOrder: 1,
        },
        {
          type: 'AI_COACH_ACTION' as const,
          title: 'Step 3: Have AI Coach Challenge Your Plan',
          description:
            'Share your trade plan with AI Coach. Ask it: "What am I missing? What could go wrong that I have not accounted for? Is my order type appropriate for this setup?" Revise your plan based on the feedback.',
          toolRoute: '/terminal/coach',
          toolContext: { mode: 'plan-review', school: 'FOUNDATIONS', isCapstone: true },
          requiredForCompletion: true,
          sortOrder: 2,
        },
      ],
    },
  },

  // ── School 2: Professional Options Trading ─────────────────────
  {
    school: 'OPTIONS_TRADING',
    moduleTitle: 'Portfolio Management',
    lesson: {
      slug: 'capstone-options-trading',
      title: 'Options Trading Capstone: Build and Manage a Complete Options Portfolio',
      description:
        'This capstone requires you to build a complete multi-position options portfolio using everything from School 2: pricing theory, risk assessment, Greeks awareness, volatility analysis, and portfolio-level management. You will enter three positions, monitor their combined Greek profile, and document management decisions for each.',
      estimatedMinutes: 60,
      difficultyLevel: 4,
      isCapstone: true,
      conceptTags: ['synthesis', 'capstone', 'portfolio', 'greeks', 'risk-management', 'spx', 'iron-condor'],
      platformActions: [
        {
          type: 'OPTIONS_PLANNER' as const,
          title: 'Step 1: Risk-First Strategy Selection',
          description:
            'Before opening any position, complete the risk-first framework: for your proposed positions, document (1) max loss on each, (2) defined or undefined, (3) assignment/pin risk considerations, (4) which underlyings are cash-settled vs physical, and (5) current IVR for each. Then select your three strategies.',
          toolRoute: '/terminal/options',
          toolContext: { task: 'capstone-risk-first', school: 'OPTIONS_TRADING' },
          requiredForCompletion: true,
          sortOrder: 0,
        },
        {
          type: 'OPTIONS_PLANNER' as const,
          title: 'Step 2: Build Three Positions',
          description:
            'Structure three positions in the Options Planner: (1) a 30–45 DTE iron condor on SPX or a broad index ETF, (2) a credit spread on a high-IVR individual stock, and (3) a debit spread or long option on a low-IVR setup where you have directional conviction. Document strikes, expiration, credit/debit, and max loss for each.',
          toolRoute: '/terminal/options',
          toolContext: { task: 'capstone-three-positions', isCapstone: true },
          requiredForCompletion: true,
          sortOrder: 1,
        },
        {
          type: 'AI_COACH_ACTION' as const,
          title: 'Step 3: Portfolio Greek Review',
          description:
            'With all three positions open, ask AI Coach to analyze your aggregate portfolio Greeks: total delta, total theta, total vega. Ask it: "What is my biggest risk in this portfolio? If VIX spikes 30%, what happens? If the market moves 2% against my largest position, what should I consider doing?"',
          toolRoute: '/terminal/coach',
          toolContext: { mode: 'portfolio-greek-review', isCapstone: true },
          requiredForCompletion: true,
          sortOrder: 2,
        },
        {
          type: 'TRADE_PLANNER' as const,
          title: 'Step 4: Management Plan for Each Position',
          description:
            'For each of the three positions, document your management plan: (1) profit target (at what % of max profit do you close?), (2) loss limit (at what % of max loss do you close or adjust?), (3) adjustment trigger (what market condition triggers a roll or modification?), (4) closing date (how many DTE will you not hold past, especially for physically-settled options?).',
          toolRoute: '/terminal/plan',
          toolContext: { task: 'capstone-management-plans', isCapstone: true },
          requiredForCompletion: true,
          sortOrder: 3,
        },
      ],
    },
  },

  // ── School 3: Futures Trading ──────────────────────────────────
  {
    school: 'FUTURES_TRADING',
    moduleTitle: 'Execution & Risk Controls',
    lesson: {
      slug: 'capstone-futures-trading',
      title: 'Futures Trading Capstone: Full Pre-Session Prep and Execution Plan',
      description:
        'The futures capstone requires you to run a complete professional pre-session preparation and then execute (or paper trade) one position with full documentation. You will produce a written market context, identify key levels, define your session rules, and close the day with a full review.',
      estimatedMinutes: 50,
      difficultyLevel: 3,
      isCapstone: true,
      conceptTags: ['synthesis', 'capstone', 'futures', 'pre-session', 'es', 'nq', 'position-sizing'],
      platformActions: [
        {
          type: 'MARKET_ANALYSIS' as const,
          title: 'Step 1: Pre-Session Context (ES and NQ)',
          description:
            'Before the RTH open, write a pre-session report: overnight high/low, VWAP, key levels tested and rejected, ES/NQ correlation or divergence in overnight session, and your bias for the RTH open. Include the economic calendar items that could create volatility.',
          toolRoute: '/terminal',
          toolContext: { task: 'capstone-futures-pre-session', instruments: ['ES', 'NQ'] },
          requiredForCompletion: true,
          sortOrder: 0,
        },
        {
          type: 'MENTAL_EDGE_REVIEW' as const,
          title: 'Step 2: Set Session Rules Before the Open',
          description:
            'In Mental Edge, document your session rules for today: (1) max contracts, (2) max daily loss in dollars, (3) which levels would trigger your stop if broken, (4) any news events where you will stay flat. These must be set before the market opens.',
          toolRoute: '/mental-edge/rules',
          toolContext: { category: 'futures-capstone-session-rules' },
          requiredForCompletion: true,
          sortOrder: 1,
        },
        {
          type: 'PAPER_TRADE' as const,
          title: 'Step 3: Execute One Paper Trade with Full Documentation',
          description:
            'Execute one paper trade on ES or NQ. Before entering: document the setup and entry criteria. After: document the fill, your stop placement, and your profit target. Close the trade according to your plan — do not change the plan after entry. Log the result.',
          toolRoute: '/terminal/paper',
          toolContext: { task: 'capstone-futures-trade', instruments: ['ES', 'NQ', 'MES', 'MNQ'] },
          requiredForCompletion: true,
          sortOrder: 2,
        },
        {
          type: 'AI_COACH_ACTION' as const,
          title: 'Step 4: Post-Session Review',
          description:
            'After the session closes, open AI Coach with your trade log from today. Ask it to evaluate: did you follow your pre-session plan? Was your entry criteria met? Did you manage the trade according to your documented rules? What is the one thing to improve in your next session?',
          toolRoute: '/terminal/coach',
          toolContext: { mode: 'futures-post-session-review', isCapstone: true },
          requiredForCompletion: true,
          sortOrder: 3,
        },
      ],
    },
  },

  // ── School 4: Trade Execution ──────────────────────────────────
  {
    school: 'TRADE_EXECUTION',
    moduleTitle: 'The Review Process',
    lesson: {
      slug: 'capstone-trade-execution',
      title: 'Trade Execution Capstone: 30-Day Process Audit',
      description:
        'This capstone is not a single session — it is a 30-day discipline audit. You document every trade for 30 days using the EdgeFlow journal, score each one on process quality, and at the end produce a comprehensive review: win rate, plan adherence rate, your best and worst process trade (regardless of outcome), and three concrete improvements.',
      estimatedMinutes: 40,
      difficultyLevel: 3,
      isCapstone: true,
      conceptTags: ['synthesis', 'capstone', 'process', 'journal', 'review', 'discipline'],
      platformActions: [
        {
          type: 'TRADE_PLANNER' as const,
          title: 'Step 1: Define Your 30-Day Trading Rules',
          description:
            'Before the 30 days begins, document your complete rule set in the Trade Planner: position sizing formula, entry criteria for each strategy you trade, daily loss limit, what constitutes a plan violation, and your definition of a "good" trade vs a "bad" trade (by process, not outcome).',
          toolRoute: '/terminal/plan',
          toolContext: { task: 'capstone-30day-rules', isCapstone: true },
          requiredForCompletion: true,
          sortOrder: 0,
        },
        {
          type: 'AI_COACH_ACTION' as const,
          title: 'Step 2: 30-Day Mid-Point Review (Day 15)',
          description:
            'At Day 15, open AI Coach with your trade log. Ask it to identify: your current plan adherence rate, your most repeated mistake, and whether your results so far suggest a process edge or randomness. Adjust any rules that the first 15 days revealed as unclear or unworkable.',
          toolRoute: '/terminal/coach',
          toolContext: { mode: 'capstone-midpoint-review', isCapstone: true },
          requiredForCompletion: true,
          sortOrder: 1,
        },
        {
          type: 'AI_COACH_ACTION' as const,
          title: 'Step 3: 30-Day Final Review',
          description:
            'At Day 30, open AI Coach with your complete trade log. Produce a written report: (1) total trades and plan adherence rate, (2) win rate and average win/loss ratio, (3) the trade you are most proud of (by process), (4) the trade you would handle differently, (5) three specific process improvements for the next 30 days. This is your professional trading audit.',
          toolRoute: '/terminal/coach',
          toolContext: { mode: 'capstone-30day-final-review', isCapstone: true },
          requiredForCompletion: true,
          sortOrder: 2,
        },
      ],
    },
  },

  // ── School 5: Mental Edge ──────────────────────────────────────
  {
    school: 'MENTAL_EDGE',
    moduleTitle: 'Performance Reviews',
    lesson: {
      slug: 'capstone-mental-edge',
      title: 'Mental Edge Capstone: Your Personal Trading Psychology Profile',
      description:
        'This capstone is a self-assessment and commitment document. Using everything from School 5, you will identify your three strongest cognitive biases, your highest-risk emotional states, your most reliable discipline triggers, and build a personal mental edge protocol you will use before every trading session.',
      estimatedMinutes: 40,
      difficultyLevel: 3,
      isCapstone: true,
      conceptTags: ['synthesis', 'capstone', 'psychology', 'self-assessment', 'discipline', 'routine'],
      platformActions: [
        {
          type: 'MENTAL_EDGE_REVIEW' as const,
          title: 'Step 1: Your Bias Audit',
          description:
            'In Mental Edge, write a bias audit: for each of the four biases covered (recency, confirmation, loss aversion, gambler\'s fallacy), rate how strongly you experience it (1–5) and give one specific recent example from your own trading. Honesty here is the entire value of the exercise.',
          toolRoute: '/mental-edge/review',
          toolContext: { category: 'capstone-bias-audit' },
          requiredForCompletion: true,
          sortOrder: 0,
        },
        {
          type: 'MENTAL_EDGE_REVIEW' as const,
          title: 'Step 2: Identify Your High-Risk States',
          description:
            'Document in Mental Edge the three emotional or situational states where your trading quality degrades most: after a loss, during a winning streak, before a significant news event, etc. For each, write the early warning signs and the rule you commit to when that state arrives.',
          toolRoute: '/mental-edge/review',
          toolContext: { category: 'capstone-high-risk-states' },
          requiredForCompletion: true,
          sortOrder: 1,
        },
        {
          type: 'MENTAL_EDGE_REVIEW' as const,
          title: 'Step 3: Build Your Personal Mental Edge Protocol',
          description:
            'Write your personal pre-session mental edge checklist in Mental Edge — the 5–10 minute routine you do before every trading session. It should address: physical state, emotional check-in, bias check (which bias is most likely active today given recent results?), and rule confirmation. This document lives in Mental Edge and is reviewed before every session.',
          toolRoute: '/mental-edge/rules',
          toolContext: { category: 'capstone-mental-protocol' },
          requiredForCompletion: true,
          sortOrder: 2,
        },
        {
          type: 'AI_COACH_ACTION' as const,
          title: 'Step 4: AI Coach Accountability Check',
          description:
            'Share your Mental Edge Protocol with AI Coach and ask it: "Based on what I\'ve told you about my trading psychology, what am I likely to forget to apply under pressure? What is the one rule in my protocol that I am most likely to violate?" Use that answer to add a specific circuit breaker to the protocol.',
          toolRoute: '/terminal/coach',
          toolContext: { mode: 'mental-edge-capstone-review', isCapstone: true },
          requiredForCompletion: true,
          sortOrder: 3,
        },
      ],
    },
  },

  // ── School 6: Professional Trader Business ─────────────────────
  {
    school: 'PROFESSIONAL_BUSINESS',
    moduleTitle: 'Risk of Ruin & Long-Term Wealth',
    lesson: {
      slug: 'capstone-professional-business',
      title: 'Professional Business Capstone: Your Trading Business Plan',
      description:
        'This capstone is a complete one-page trading business plan. It covers entity, tax strategy, capital allocation, record-keeping systems, and wealth-building framework. It is a living document — you will update it quarterly. IMPORTANT: This plan is for educational purposes only. Consult a CPA and attorney before implementing any tax or legal strategy.',
      estimatedMinutes: 60,
      difficultyLevel: 3,
      isCapstone: true,
      reviewApproved: false, // must be reviewed by CPA/attorney before publishing
      conceptTags: ['synthesis', 'capstone', 'business-plan', 'tax', 'entity', 'capital-allocation', 'wealth'],
      platformActions: [
        {
          type: 'TAX_WALLET_ACTION' as const,
          title: 'Step 1: Tax Position Review',
          description:
            'In Tax Wallet, review your current year-to-date tax position: estimated liability, Section 1256 positions, any wash sale triggers, and your current reserve balance. Document whether you are on track with quarterly estimated payments.',
          toolRoute: '/tax/wallet',
          toolContext: { task: 'capstone-tax-review', isCapstone: true },
          requiredForCompletion: true,
          sortOrder: 0,
        },
        {
          type: 'TRADE_PLANNER' as const,
          title: 'Step 2: Capital Allocation Framework',
          description:
            'In the Trade Planner, document your capital allocation: what percentage of trading capital is in each strategy, account type (taxable vs IRA vs entity), and time frame. Define your rebalancing rules.',
          toolRoute: '/terminal/plan',
          toolContext: { task: 'capstone-capital-allocation', isCapstone: true },
          requiredForCompletion: true,
          sortOrder: 1,
        },
        {
          type: 'AI_COACH_ACTION' as const,
          title: 'Step 3: Trading Business Plan Review',
          description:
            'Share your capital allocation and tax position summary with AI Coach. Ask it: "Based on what I\'ve described, what are the three biggest financial risks in my current setup as a trader? What should I discuss with a CPA or attorney this year?" Document the output as part of your business plan.',
          toolRoute: '/terminal/coach',
          toolContext: { mode: 'business-plan-review', isCapstone: true },
          requiredForCompletion: true,
          sortOrder: 2,
        },
      ],
    },
  },
];

async function main() {
  console.log('Seeding Academy capstones...\n');

  let total = 0;

  for (const cap of CAPSTONES) {
    const school = await db.academySchool.findUnique({ where: { slug: cap.school as any } });
    if (!school) { console.warn(`  ! School ${cap.school} not found`); continue; }

    const mod = await db.academyModule.findFirst({
      where: { schoolId: school.id, title: cap.moduleTitle },
    });
    if (!mod) { console.warn(`  ! Module "${cap.moduleTitle}" not found in ${cap.school}`); continue; }

    // Get the current max sortOrder in this module
    const lastLesson = await db.academyLesson.findFirst({
      where: { moduleId: mod.id },
      orderBy: { sortOrder: 'desc' },
    });
    const nextSortOrder = (lastLesson?.sortOrder ?? 0) + 1;

    const l = cap.lesson;
    const lesson = await db.academyLesson.upsert({
      where: { slug: l.slug },
      update: {
        title: l.title,
        description: l.description,
        estimatedMinutes: l.estimatedMinutes,
        difficultyLevel: l.difficultyLevel,
        conceptTags: l.conceptTags,
        isCapstone: true,
        reviewApproved: (l as any).reviewApproved ?? true,
        sortOrder: nextSortOrder,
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
        isCapstone: true,
        reviewApproved: (l as any).reviewApproved ?? true,
        sortOrder: nextSortOrder,
        isPublished: false,
      },
    });

    // Platform actions
    for (const a of l.platformActions) {
      const actionId = `${lesson.id}-cap-${a.sortOrder}`;
      await db.lessonPlatformAction.upsert({
        where: { id: actionId },
        update: { ...a, toolContext: a.toolContext as object },
        create: { id: actionId, lessonId: lesson.id, ...a, toolContext: a.toolContext as object },
      });
    }

    console.log(`  ✓ ${school.title} → ${l.title}`);
    total++;
  }

  console.log(`\n${total} capstones seeded`);
  console.log('Note: School 6 capstone has reviewApproved: false — do not publish until CPA/attorney review.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());