/**
 * EdgeFlow Trading Academy™ — Curriculum Seed
 *
 * Seeds the six schools, their modules, and the placement test questions.
 * Lessons are seeded separately (they include video URLs once Montage is live).
 * Platform actions are defined per-lesson in their own seed pass.
 *
 * Run: node --experimental-strip-types prisma/seed-academy.ts
 *
 * Idempotent: upsert on slug/id, safe to run multiple times.
 */
import 'dotenv/config';
import { prisma } from '../src/lib/db/client.ts';

const db = prisma as any;

// ---------------------------------------------------------------------------
// Schools + Modules
// ---------------------------------------------------------------------------

const SCHOOLS = [
  {
    slug: 'FOUNDATIONS' as const,
    title: 'Foundations',
    tagline: 'Understand markets before you trade them.',
    description:
      'Everything you need to know about how financial markets work — stocks, ETFs, options, futures, order types, participants, and market structure. The base every advanced concept builds on.',
    sortOrder: 1,
    colorToken: 'school-foundations',
    iconName: 'BookOpen',
    modules: [
      { title: 'How Markets Work', sortOrder: 1 },
      { title: 'Stocks & ETFs', sortOrder: 2 },
      { title: 'Introduction to Options', sortOrder: 3 },
      { title: 'Introduction to Futures', sortOrder: 4 },
      { title: 'Order Types & Execution', sortOrder: 5 },
      { title: 'Market Participants & Structure', sortOrder: 6 },
    ],
  },
  {
    slug: 'OPTIONS_TRADING' as const,
    title: 'Professional Options Trading',
    tagline: 'The flagship school. Master the full options toolkit.',
    description:
      'From pricing and the Greeks to advanced multi-leg strategies. Iron condors, butterflies, calendars, ratio spreads, broken wing butterflies, 0DTE, earnings plays, and portfolio management — built for traders serious about options.',
    sortOrder: 2,
    colorToken: 'school-options',
    iconName: 'TrendingUp',
    modules: [
      { title: 'Options Pricing & Theory', sortOrder: 1 },
      { title: 'The Greeks', sortOrder: 2 },
      { title: 'Volatility & IV', sortOrder: 3 },
      { title: 'Debit Spreads', sortOrder: 4 },
      { title: 'Credit Spreads', sortOrder: 5 },
      { title: 'Iron Condors', sortOrder: 6 },
      { title: 'Butterflies', sortOrder: 7 },
      { title: 'Calendar & Diagonal Spreads', sortOrder: 8 },
      { title: 'Ratio Spreads & Broken Wing Butterflies', sortOrder: 9 },
      { title: '0DTE Trading', sortOrder: 10 },
      { title: 'Earnings Strategies', sortOrder: 11 },
      { title: 'Portfolio Management', sortOrder: 12 },
    ],
  },
  {
    slug: 'FUTURES_TRADING' as const,
    title: 'Futures Trading',
    tagline: 'ES, NQ, CL, GC — trade the big contracts.',
    description:
      'Futures mechanics, contract specs, margin, session analysis, and execution for the major instruments. Position sizing for leveraged markets and the discipline it requires.',
    sortOrder: 3,
    colorToken: 'school-futures',
    iconName: 'BarChart2',
    modules: [
      { title: 'Futures Mechanics & Contracts', sortOrder: 1 },
      { title: 'ES & NQ — Index Futures', sortOrder: 2 },
      { title: 'CL & GC — Commodities', sortOrder: 3 },
      { title: 'Position Sizing & Margin', sortOrder: 4 },
      { title: 'Session Analysis', sortOrder: 5 },
      { title: 'Execution & Risk Controls', sortOrder: 6 },
    ],
  },
  {
    slug: 'TRADE_EXECUTION' as const,
    title: 'Trade Execution',
    tagline: 'A plan before every trade. A review after every session.',
    description:
      'The EdgeFlow workflow: trade planning with AI Coach, risk controls, position sizing, the journal, and the review process. How to use the platform to trade with discipline every day.',
    sortOrder: 4,
    colorToken: 'school-execution',
    iconName: 'Crosshair',
    modules: [
      { title: 'Building a Trade Plan', sortOrder: 1 },
      { title: 'Using AI Coach', sortOrder: 2 },
      { title: 'Trade Scoring', sortOrder: 3 },
      { title: 'Risk Controls & Position Sizing', sortOrder: 4 },
      { title: 'The Journal Workflow', sortOrder: 5 },
      { title: 'The Review Process', sortOrder: 6 },
    ],
  },
  {
    slug: 'MENTAL_EDGE' as const,
    title: 'Mental Edge',
    tagline: 'Your edge is only as sharp as your discipline.',
    description:
      'Discipline, decision making, cognitive biases, emotional control, confidence calibration, routines, recovering from losing streaks, and performance reviews. The psychological foundation of consistent trading.',
    sortOrder: 5,
    colorToken: 'school-mental',
    iconName: 'Brain',
    modules: [
      { title: 'Discipline & Consistency', sortOrder: 1 },
      { title: 'Decision Making Under Pressure', sortOrder: 2 },
      { title: 'Cognitive Biases in Trading', sortOrder: 3 },
      { title: 'Emotional Control', sortOrder: 4 },
      { title: 'Confidence Calibration', sortOrder: 5 },
      { title: 'Routines & Preparation', sortOrder: 6 },
      { title: 'Recovery After Losses', sortOrder: 7 },
      { title: 'Performance Reviews', sortOrder: 8 },
    ],
  },
  {
    slug: 'PROFESSIONAL_BUSINESS' as const,
    title: 'Professional Trader Business',
    tagline: 'Trade like a professional. Run it like a business.',
    description:
      'Record keeping, tax fundamentals, entity structures, capital allocation, banking, credit, retirement planning, risk of ruin, and long-term wealth building. The bridge into EdgeFlow Financial.',
    sortOrder: 6,
    colorToken: 'school-business',
    iconName: 'Briefcase',
    modules: [
      { title: 'Record Keeping & Reporting', sortOrder: 1 },
      { title: 'Tax Fundamentals for Traders', sortOrder: 2 },
      { title: 'Entity Structures', sortOrder: 3 },
      { title: 'Capital Allocation', sortOrder: 4 },
      { title: 'Banking & Credit', sortOrder: 5 },
      { title: 'Retirement Planning', sortOrder: 6 },
      { title: 'Risk of Ruin & Long-Term Wealth', sortOrder: 7 },
    ],
  },
];

// ---------------------------------------------------------------------------
// Placement questions — 5 per school, weighted
// ---------------------------------------------------------------------------

const PLACEMENT_QUESTIONS = [
  // FOUNDATIONS
  { schoolSlug: 'FOUNDATIONS', weight: 1, question: 'What does "open interest" represent in an options contract?', options: [{ id: 'A', text: 'The number of contracts traded today' }, { id: 'B', text: 'The total number of outstanding contracts' }, { id: 'C', text: 'The difference between bid and ask price' }, { id: 'D', text: 'The premium paid for the option' }], correctId: 'B', explanation: 'Open interest is the total number of outstanding (unclosed) contracts for an option.' },
  { schoolSlug: 'FOUNDATIONS', weight: 1, question: 'A market order guarantees:', options: [{ id: 'A', text: 'Execution at the exact price you specify' }, { id: 'B', text: 'Execution at or better than your price' }, { id: 'C', text: 'Execution, but not price' }, { id: 'D', text: 'Nothing — it may not execute' }], correctId: 'C', explanation: 'Market orders guarantee execution but not price — you get the current best available price.' },
  { schoolSlug: 'FOUNDATIONS', weight: 2, question: 'What is the difference between a stock and an ETF?', options: [{ id: 'A', text: 'ETFs can only be bought, not sold short' }, { id: 'B', text: 'ETFs are baskets of securities traded on an exchange; stocks represent one company' }, { id: 'C', text: 'Stocks trade 24 hours; ETFs do not' }, { id: 'D', text: 'ETFs have no options available on them' }], correctId: 'B' },
  { schoolSlug: 'FOUNDATIONS', weight: 2, question: 'Which market session typically sees the highest volume for US equities?', options: [{ id: 'A', text: 'Pre-market (4am–9:30am ET)' }, { id: 'B', text: 'The first and last 30 minutes of the regular session' }, { id: 'C', text: 'Midday (12pm–2pm ET)' }, { id: 'D', text: 'After-hours (4pm–8pm ET)' }], correctId: 'B', explanation: 'Volume concentrates at the open and close of the regular session.' },
  { schoolSlug: 'FOUNDATIONS', weight: 1, question: 'A fill-or-kill (FOK) order:', options: [{ id: 'A', text: 'Executes over multiple sessions if needed' }, { id: 'B', text: 'Cancels at end of day if not filled' }, { id: 'C', text: 'Must be filled immediately in its entirety or cancelled' }, { id: 'D', text: 'Fills the available quantity and cancels the rest' }], correctId: 'C' },

  // OPTIONS_TRADING
  { schoolSlug: 'OPTIONS_TRADING', weight: 2, question: 'An iron condor profits when:', options: [{ id: 'A', text: 'The underlying makes a large move in either direction' }, { id: 'B', text: 'The underlying stays within the short strike range at expiration' }, { id: 'C', text: 'Implied volatility increases sharply' }, { id: 'D', text: 'The underlying moves above the call strike' }], correctId: 'B' },
  { schoolSlug: 'OPTIONS_TRADING', weight: 2, question: 'Theta represents:', options: [{ id: 'A', text: 'The rate of change of an option price relative to changes in the underlying' }, { id: 'B', text: 'The rate at which an option loses value per day, all else equal' }, { id: 'C', text: 'The sensitivity of delta to changes in the underlying' }, { id: 'D', text: 'The change in option price for a 1% move in implied volatility' }], correctId: 'B', explanation: 'Theta is time decay — how much premium an option loses per calendar day.' },
  { schoolSlug: 'OPTIONS_TRADING', weight: 3, question: 'A broken wing butterfly (BWB) call debit spread differs from a standard butterfly because:', options: [{ id: 'A', text: 'It uses puts instead of calls' }, { id: 'B', text: 'The wings are unequal, creating a directional bias and potential credit' }, { id: 'C', text: 'It requires four legs instead of three' }, { id: 'D', text: 'It has unlimited upside potential' }], correctId: 'B' },
  { schoolSlug: 'OPTIONS_TRADING', weight: 2, question: 'When IV rank (IVR) is above 50, selling premium is generally preferred because:', options: [{ id: 'A', text: 'Options are cheap and likely to increase in value' }, { id: 'B', text: 'Options are expensive relative to their recent history and likely to contract' }, { id: 'C', text: 'The underlying is trending strongly' }, { id: 'D', text: 'Delta is high, providing more leverage' }], correctId: 'B', explanation: 'High IVR means options are expensive versus recent history. Selling expensive premium and waiting for IV contraction is a core edge.' },
  { schoolSlug: 'OPTIONS_TRADING', weight: 3, question: 'A calendar spread profits primarily from:', options: [{ id: 'A', text: 'A large move in the underlying' }, { id: 'B', text: 'The front-month decaying faster than the back-month near the short strike' }, { id: 'C', text: 'An increase in the underlying price above the strike' }, { id: 'D', text: 'Reduced implied volatility in the back month' }], correctId: 'B' },

  // FUTURES_TRADING
  { schoolSlug: 'FUTURES_TRADING', weight: 2, question: 'The ES futures contract represents:', options: [{ id: 'A', text: '100 shares of the S&P 500 ETF (SPY)' }, { id: 'B', text: '$50 times the S&P 500 index' }, { id: 'C', text: '$25 times the S&P 500 index' }, { id: 'D', text: 'One unit of the S&P 500 index at face value' }], correctId: 'B', explanation: 'One ES contract = $50 × the S&P 500 index value. MES (micro) = $5 × the index.' },
  { schoolSlug: 'FUTURES_TRADING', weight: 2, question: 'Initial margin in futures trading is:', options: [{ id: 'A', text: 'The full contract value you must deposit' }, { id: 'B', text: 'A good faith deposit required to open a position' }, { id: 'C', text: 'The maximum loss you can incur' }, { id: 'D', text: 'Equal to the daily price limit' }], correctId: 'B' },
  { schoolSlug: 'FUTURES_TRADING', weight: 1, question: 'The main futures session for US equity index futures (ES/NQ) runs:', options: [{ id: 'A', text: '9:30am–4:00pm ET only' }, { id: 'B', text: '24 hours a day, 5 days a week with a brief daily break' }, { id: 'C', text: '8:00am–5:00pm ET' }, { id: 'D', text: '6:00pm–5:00pm ET (next day) Sunday–Friday' }], correctId: 'D' },
  { schoolSlug: 'FUTURES_TRADING', weight: 2, question: 'A "rollover" in futures refers to:', options: [{ id: 'A', text: 'Losing money on a position' }, { id: 'B', text: 'Closing a near-term contract and opening the next expiration to maintain exposure' }, { id: 'C', text: 'Converting a futures position to a stock position' }, { id: 'D', text: 'The daily settlement process' }], correctId: 'B' },
  { schoolSlug: 'FUTURES_TRADING', weight: 1, question: 'On the NQ, each point is worth:', options: [{ id: 'A', text: '$50' }, { id: 'B', text: '$20' }, { id: 'C', text: '$100' }, { id: 'D', text: '$5' }], correctId: 'B', explanation: 'NQ = $20/point. ES = $50/point. MNQ = $2/point. MES = $5/point.' },

  // TRADE_EXECUTION
  { schoolSlug: 'TRADE_EXECUTION', weight: 2, question: 'Before entering a trade, a trade plan should include:', options: [{ id: 'A', text: 'Entry price only' }, { id: 'B', text: 'Entry, max loss, profit target, and adjustment trigger' }, { id: 'C', text: 'Your opinion on market direction' }, { id: 'D', text: 'The news event you are trading around' }], correctId: 'B' },
  { schoolSlug: 'TRADE_EXECUTION', weight: 2, question: 'Position sizing should be based primarily on:', options: [{ id: 'A', text: 'Your confidence in the trade' }, { id: 'B', text: 'How much you want to make' }, { id: 'C', text: 'Your maximum acceptable loss on the trade as a percent of account' }, { id: 'D', text: 'The current market trend' }], correctId: 'C', explanation: 'Risk-first sizing: decide how much you are willing to lose, then size accordingly.' },
  { schoolSlug: 'TRADE_EXECUTION', weight: 1, question: 'A trade journal is most useful when:', options: [{ id: 'A', text: 'You only record winning trades' }, { id: 'B', text: 'You record outcomes without noting your reasoning' }, { id: 'C', text: 'You record entry rationale, emotions, and what you would do differently' }, { id: 'D', text: 'You use it as a P&L tracker only' }], correctId: 'C' },
  { schoolSlug: 'TRADE_EXECUTION', weight: 2, question: 'A trade score in EdgeFlow measures:', options: [{ id: 'A', text: 'Profit or loss on the trade' }, { id: 'B', text: 'Process quality — did you follow your plan regardless of outcome' }, { id: 'C', text: 'How fast you executed' }, { id: 'D', text: 'How much you risked relative to the market' }], correctId: 'B', explanation: 'EdgeFlow scores process, not outcome. A losing trade with perfect execution scores well; a winning trade built on impulse scores poorly.' },
  { schoolSlug: 'TRADE_EXECUTION', weight: 1, question: 'The best time to adjust a position that is moving against you is:', options: [{ id: 'A', text: 'When you feel most anxious about it' }, { id: 'B', text: 'At a pre-defined trigger you set before you entered' }, { id: 'C', text: 'When it has already hit max loss' }, { id: 'D', text: 'When the market is closed' }], correctId: 'B' },

  // MENTAL_EDGE
  { schoolSlug: 'MENTAL_EDGE', weight: 2, question: 'Revenge trading most commonly follows:', options: [{ id: 'A', text: 'A winning session' }, { id: 'B', text: 'A loss, where the goal is to recover the lost money quickly' }, { id: 'C', text: 'Extended periods of flat performance' }, { id: 'D', text: 'Reading negative news about the market' }], correctId: 'B' },
  { schoolSlug: 'MENTAL_EDGE', weight: 2, question: 'Recency bias in trading causes traders to:', options: [{ id: 'A', text: 'Underreact to new information' }, { id: 'B', text: 'Weight recent events too heavily when making decisions' }, { id: 'C', text: 'Always follow the trend' }, { id: 'D', text: 'Hold losing trades too long' }], correctId: 'B', explanation: 'Recency bias: after a losing streak you expect more losses; after a winning streak you underestimate risk.' },
  { schoolSlug: 'MENTAL_EDGE', weight: 1, question: 'A pre-market routine is most valuable because:', options: [{ id: 'A', text: 'It guarantees a profitable session' }, { id: 'B', text: 'It puts you in a consistent mental state before the market opens' }, { id: 'C', text: 'It lets you check social media for trade ideas' }, { id: 'D', text: 'It helps you predict market direction' }], correctId: 'B' },
  { schoolSlug: 'MENTAL_EDGE', weight: 2, question: 'Overconfidence in trading typically peaks:', options: [{ id: 'A', text: 'After a long losing streak' }, { id: 'B', text: 'During extended winning runs' }, { id: 'C', text: 'When volatility is very high' }, { id: 'D', text: 'When you first start trading' }], correctId: 'B', explanation: 'Winning streaks breed overconfidence. The market has not rewarded skill — it has rewarded a favorable environment. Those feel identical from inside the trade.' },
  { schoolSlug: 'MENTAL_EDGE', weight: 1, question: 'The correct response to three consecutive losing trades in a session is:', options: [{ id: 'A', text: 'Increase size to recover losses faster' }, { id: 'B', text: 'Switch to a different strategy' }, { id: 'C', text: 'Step away and follow your session stop rule' }, { id: 'D', text: 'Hold your next trade longer to give it room' }], correctId: 'C' },

  // PROFESSIONAL_BUSINESS
  { schoolSlug: 'PROFESSIONAL_BUSINESS', weight: 2, question: 'For US traders, Section 1256 contracts (futures, broad-based index options) are taxed under the 60/40 rule, meaning:', options: [{ id: 'A', text: '60% of gains are short-term and 40% are long-term' }, { id: 'B', text: '60% of gains are taxed as long-term and 40% as short-term regardless of holding period' }, { id: 'C', text: 'You pay 60% of gains to federal tax and 40% to state' }, { id: 'D', text: 'You can defer 40% of gains to the following tax year' }], correctId: 'B' },
  { schoolSlug: 'PROFESSIONAL_BUSINESS', weight: 2, question: 'A wash sale occurs when:', options: [{ id: 'A', text: 'You trade the same security more than 10 times in a day' }, { id: 'B', text: 'You sell a security at a loss and buy the same or substantially identical security within 30 days before or after the sale' }, { id: 'C', text: 'You buy a security and sell it within the same day' }, { id: 'D', text: 'You realize a gain and immediately reinvest it' }], correctId: 'B' },
  { schoolSlug: 'PROFESSIONAL_BUSINESS', weight: 1, question: 'An LLC taxed as a partnership offers traders:', options: [{ id: 'A', text: 'Zero tax on all trading gains' }, { id: 'B', text: 'Pass-through taxation and liability protection' }, { id: 'C', text: 'The ability to avoid self-employment tax on all income' }, { id: 'D', text: 'Corporate tax rates on trading gains' }], correctId: 'B' },
  { schoolSlug: 'PROFESSIONAL_BUSINESS', weight: 2, question: 'Risk of ruin increases most rapidly when:', options: [{ id: 'A', text: 'You diversify across many strategies' }, { id: 'B', text: 'Position size is too large relative to account equity and the win rate drops' }, { id: 'C', text: 'You reduce trading frequency' }, { id: 'D', text: 'You trade only liquid instruments' }], correctId: 'B', explanation: 'Risk of ruin is a function of win rate, average win/loss ratio, and position size. Oversizing on a strategy in a drawdown is the most common path to ruin.' },
  { schoolSlug: 'PROFESSIONAL_BUSINESS', weight: 1, question: 'Trader tax status (TTS) in the US primarily benefits traders by:', options: [{ id: 'A', text: 'Eliminating all capital gains taxes' }, { id: 'B', text: 'Allowing business expense deductions and potential Section 475 mark-to-market election' }, { id: 'C', text: 'Removing the wash sale rule from all securities' }, { id: 'D', text: 'Automatically qualifying you for an LLC deduction' }], correctId: 'B' },
];

// ---------------------------------------------------------------------------
// Seed runner
// ---------------------------------------------------------------------------

async function main() {
  console.log('Seeding EdgeFlow Trading Academy™...');

  // Schools + modules
  for (const school of SCHOOLS) {
    const { modules, ...schoolData } = school;
    const schoolRecord = await db.academySchool.upsert({
      where: { slug: schoolData.slug },
      update: { ...schoolData, isPublished: false },
      create: { ...schoolData, isPublished: false },
    });

    for (const mod of modules) {
      await db.academyModule.upsert({
        where: {
          // Composite uniqueness: school + title (no unique constraint on title alone)
          // Using a generated stable ID pattern:
          id: `${schoolRecord.id}-mod-${mod.sortOrder}`,
        },
        update: { title: mod.title, sortOrder: mod.sortOrder },
        create: {
          id: `${schoolRecord.id}-mod-${mod.sortOrder}`,
          schoolId: schoolRecord.id,
          title: mod.title,
          sortOrder: mod.sortOrder,
          isPublished: false,
        },
      });
    }

    console.log(`  ✓ ${school.title} — ${modules.length} modules`);
  }

  // Placement questions
  for (const q of PLACEMENT_QUESTIONS) {
    const stableId = `placement-${q.schoolSlug.toLowerCase()}-${PLACEMENT_QUESTIONS.indexOf(q) + 1}`;
    await db.placementQuestion.upsert({
      where: { id: stableId },
      update: {
        question: q.question,
        options: q.options,
        correctId: q.correctId,
        explanation: q.explanation ?? null,
        weight: q.weight,
      },
      create: {
        id: stableId,
        schoolSlug: q.schoolSlug as any,
        question: q.question,
        options: q.options,
        correctId: q.correctId,
        explanation: q.explanation ?? null,
        weight: q.weight,
        sortOrder: PLACEMENT_QUESTIONS.indexOf(q) + 1,
      },
    });
  }

  const schoolCount = await db.academySchool.count();
  const moduleCount = await db.academyModule.count();
  const questionCount = await db.placementQuestion.count();

  console.log(`\nSeeded:`);
  console.log(`  ${schoolCount} schools`);
  console.log(`  ${moduleCount} modules`);
  console.log(`  ${questionCount} placement questions`);
  console.log('\nDone. Run lesson seed next: node seed-academy-lessons.ts');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
