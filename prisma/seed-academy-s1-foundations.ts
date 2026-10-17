/**
 * EdgeFlow Trading Academy™
 * School 1 — Foundations
 * Complete lesson plans for all 6 modules
 *
 * Run after seed-academy.ts (schools and modules must exist first):
 * node --experimental-strip-types prisma/seed-academy-s1-foundations.ts
 */
import 'dotenv/config';
import { prisma } from '../src/lib/db/client.ts';

const db = prisma as any;

const SCHOOL_SLUG = 'FOUNDATIONS';

const MODULES_WITH_LESSONS = [
  {
    title: 'How Markets Work',
    lessons: [
      {
        slug: 'how-markets-work-exchanges',
        title: 'Exchanges, ECNs, and Where Trades Actually Happen',
        description: 'NYSE, NASDAQ, CBOE — what they are, how they differ, and what actually happens from the moment you click Buy to the moment your order fills.',
        estimatedMinutes: 18,
        difficultyLevel: 1,
        conceptTags: ['markets', 'exchanges', 'order-routing', 'market-structure'],
        platformActions: [
          {
            type: 'AI_COACH_ACTION',
            title: 'Ask AI Coach: Where Did My Last Order Route?',
            description: 'Open AI Coach and ask it to explain order routing and what "price improvement" means for retail traders. Note what you learn.',
            toolRoute: '/terminal/coach',
            toolContext: { mode: 'education', topic: 'order-routing' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'What does a market maker do?', options: ['A: Sets government regulations on trading', 'B: Provides liquidity by continuously quoting bid and ask prices', 'C: Executes trades only for institutional clients', 'D: Determines the official closing price'], correctId: 'B', explanation: 'Market makers profit from the bid-ask spread while providing continuous liquidity to the market.' },
          { question: 'What is the bid-ask spread?', options: ['A: The daily price range of a stock', 'B: The commission charged by your broker', 'C: The difference between the highest price a buyer will pay and the lowest price a seller will accept', 'D: The gap between pre-market and regular session prices'], correctId: 'C' },
        ],
      },
      {
        slug: 'how-markets-work-participants',
        title: 'Who Is On the Other Side of Your Trade',
        description: 'Retail traders, institutions, hedge funds, HFTs, market makers — who they are, what they want, and why this changes how you should trade.',
        estimatedMinutes: 20,
        difficultyLevel: 1,
        conceptTags: ['markets', 'market-participants', 'institutions', 'hft'],
        platformActions: [
          {
            type: 'REFLECTION',
            title: 'Who Was On the Other Side?',
            description: 'Think about your last three trades. Who do you think was on the other side of each one and why? Write a brief reflection.',
            toolRoute: '/academy/reflect',
            toolContext: { prompt: 'Consider a recent trade. Who likely took the other side — a market maker, an institution, or another retail trader? What does that tell you about the trade?' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'High-frequency trading firms (HFTs) primarily make money by:', options: ['A: Taking large directional positions overnight', 'B: Capturing tiny price discrepancies at high speed across many trades', 'C: Managing retirement funds for institutions', 'D: Selling research reports to other traders'], correctId: 'B' },
        ],
      },
      {
        slug: 'how-markets-work-sessions',
        title: 'Market Sessions: When Liquidity Lives',
        description: 'Regular session, pre-market, after-hours, overnight futures. Why volume and behavior differ across sessions and how to use that to your advantage.',
        estimatedMinutes: 15,
        difficultyLevel: 1,
        conceptTags: ['markets', 'sessions', 'liquidity', 'pre-market', 'after-hours'],
        platformActions: [
          {
            type: 'MARKET_ANALYSIS',
            title: 'Observe Session Volume Patterns',
            description: 'Pull up SPY on the platform and observe where volume clusters during the day. Identify the first 30-minute volume bar vs midday vs the close.',
            toolRoute: '/terminal',
            toolContext: { ticker: 'SPY', task: 'session-volume-analysis' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'Why do most traders avoid placing market orders in pre-market?', options: ['A: Brokers do not allow it', 'B: Pre-market orders are illegal', 'C: Spreads are wider and liquidity is thin, increasing slippage risk', 'D: Pre-market prices do not affect the regular session open'], correctId: 'C' },
        ],
      },
    ],
  },
  {
    title: 'Stocks & ETFs',
    lessons: [
      {
        slug: 'stocks-etfs-what-is-a-stock',
        title: 'What a Share of Stock Actually Represents',
        description: 'Equity ownership, voting rights, dividends, share dilution. What you actually own when you buy a stock and why it matters for options traders.',
        estimatedMinutes: 12,
        difficultyLevel: 1,
        conceptTags: ['stocks', 'equity', 'dividends', 'dilution'],
        platformActions: [],
        quiz: [
          { question: 'When a company issues new shares, existing shareholders experience:', options: ['A: A guaranteed stock split', 'B: Dilution — their percentage ownership decreases', 'C: An automatic dividend payment', 'D: No change to their position'], correctId: 'B' },
        ],
      },
      {
        slug: 'stocks-etfs-etf-mechanics',
        title: 'ETFs: Creation, Redemption, and Why They Track Their Index',
        description: 'How the creation/redemption mechanism keeps ETF prices aligned with NAV, why SPY and QQQ trade differently from individual stocks, and how to use ETFs for options.',
        estimatedMinutes: 18,
        difficultyLevel: 1,
        conceptTags: ['etfs', 'nav', 'creation-redemption', 'spy', 'qqq', 'index'],
        platformActions: [],
        quiz: [
          { question: 'An ETF\'s price diverges significantly from its NAV. Authorized participants will most likely:', options: ['A: Report the discrepancy to the SEC', 'B: Buy the underlying basket and redeem for ETF shares (or vice versa) to profit from the difference', 'C: Wait for the market to self-correct over several days', 'D: Request the ETF sponsor to adjust the price'], correctId: 'B', explanation: 'Arbitrage by authorized participants is what keeps ETF prices aligned with NAV.' },
        ],
      },
      {
        slug: 'stocks-etfs-reading-income-statement',
        title: 'Reading an Income Statement',
        description: 'Revenue, cost of goods sold, gross profit, operating expenses, EBITDA, net income, EPS. What each line tells you about a business and what to look for before trading around earnings.',
        estimatedMinutes: 25,
        difficultyLevel: 2,
        conceptTags: ['fundamentals', 'income-statement', 'revenue', 'eps', 'earnings', 'financial-analysis'],
        platformActions: [
          {
            type: 'MARKET_ANALYSIS',
            title: 'Read a Real Income Statement',
            description: 'Pull up the most recent income statement for AAPL or MSFT on any financial data site. Identify: total revenue, gross profit margin, net income, and EPS. Compare to the prior year quarter.',
            toolRoute: '/terminal',
            toolContext: { task: 'income-statement-analysis', tickers: ['AAPL', 'MSFT'] },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'A company reports revenue of $10B and net income of $1B. Its net profit margin is:', options: ['A: 1%', 'B: 10%', 'C: 100%', 'D: Cannot be determined from this data'], correctId: 'B' },
          { question: 'EPS (Earnings Per Share) is calculated as:', options: ['A: Total revenue divided by shares outstanding', 'B: Net income divided by shares outstanding', 'C: Operating income divided by total assets', 'D: Gross profit divided by number of employees'], correctId: 'B' },
          { question: 'A company beats EPS estimates but lowers forward guidance. The stock will most likely:', options: ['A: Rise sharply because the beat is all that matters', 'B: Do nothing — past and future cancel out', 'C: Fall because guidance drives forward expectations more than the current beat', 'D: Be halted by the exchange'], correctId: 'C', explanation: 'The stock market prices the future. Lowered guidance often matters more than a single quarter beat.' },
        ],
      },
      {
        slug: 'stocks-etfs-reading-balance-sheet',
        title: 'Reading a Balance Sheet and Cash Flow Statement',
        description: 'Assets, liabilities, equity, debt load, cash position. Free cash flow vs net income. What makes a company financially strong vs fragile — especially important before selling puts.',
        estimatedMinutes: 22,
        difficultyLevel: 2,
        conceptTags: ['fundamentals', 'balance-sheet', 'cash-flow', 'debt', 'financial-analysis'],
        platformActions: [
          {
            type: 'REFLECTION',
            title: 'Would You Sell a Put on This Company?',
            description: 'After reviewing a balance sheet and cash flow statement, write a brief assessment: Is this company financially strong enough that you would be comfortable owning shares at a lower price? What specifically made you decide?',
            toolRoute: '/academy/reflect',
            toolContext: { prompt: 'Balance sheet and cash flow analysis — would you sell a cash-secured put on this company?' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'Free cash flow is best defined as:', options: ['A: Net income plus depreciation', 'B: Cash generated from operations minus capital expenditures', 'C: Total cash on the balance sheet', 'D: Revenue minus all expenses'], correctId: 'B', explanation: 'FCF = Operating cash flow - CapEx. It is the cash a business generates after maintaining and expanding its asset base.' },
        ],
      },
    ],
  },
  {
    title: 'Introduction to Options',
    lessons: [
      {
        slug: 'options-intro-what-is-a-contract',
        title: 'What an Options Contract Is',
        description: 'The right but not the obligation. Calls and puts. Strike price, expiration, premium. Why options exist and what problem they were designed to solve.',
        estimatedMinutes: 20,
        difficultyLevel: 1,
        conceptTags: ['options', 'calls', 'puts', 'strike', 'expiration', 'premium', 'options-basics'],
        platformActions: [
          {
            type: 'OPTIONS_PLANNER',
            title: 'Look Up a Real Options Chain',
            description: 'Open the Options Planner and pull up the SPY options chain for the next monthly expiration. Identify: the at-the-money call and put, their premiums, and how premium changes as you move away from the money.',
            toolRoute: '/terminal/options',
            toolContext: { ticker: 'SPY', task: 'chain-exploration', mode: 'education' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'Buying a call option gives you:', options: ['A: The obligation to buy shares at the strike price', 'B: The right, but not the obligation, to buy shares at the strike price before expiration', 'C: Guaranteed profit if the stock rises', 'D: The right to sell shares at the strike price'], correctId: 'B' },
          { question: 'An option contract covers how many shares by default?', options: ['A: 1', 'B: 10', 'C: 100', 'D: 1000'], correctId: 'C' },
          { question: 'Options that are "out of the money" expire:', options: ['A: With intrinsic value equal to the distance from the strike', 'B: Worthless', 'C: Automatically exercised', 'D: Rolled to the next expiration'], correctId: 'B' },
        ],
      },
      {
        slug: 'options-intro-intrinsic-extrinsic',
        title: 'Intrinsic Value vs Extrinsic Value',
        description: 'Why a $200 strike call on a $210 stock costs more than $10. Breaking down premium into its two components and understanding why extrinsic value decays.',
        estimatedMinutes: 18,
        difficultyLevel: 2,
        conceptTags: ['options', 'intrinsic-value', 'extrinsic-value', 'time-value', 'options-pricing'],
        platformActions: [],
        quiz: [
          { question: 'A call option has a strike of $150. The stock is at $165. The option trades for $18. The intrinsic value is:', options: ['A: $18', 'B: $15', 'C: $3', 'D: $0'], correctId: 'B', explanation: 'Intrinsic value = stock price - strike = $165 - $150 = $15. The remaining $3 is extrinsic (time + volatility) value.' },
        ],
      },
      {
        slug: 'options-intro-long-vs-short',
        title: 'Buying vs Selling Options: The Risk Profile Difference',
        description: 'Long options: defined risk, unlimited upside (calls) or large downside exposure (puts). Short options: defined max profit, undefined risk. The asymmetry and why it changes your strategy.',
        estimatedMinutes: 22,
        difficultyLevel: 2,
        conceptTags: ['options', 'long-options', 'short-options', 'risk-profile', 'undefined-risk'],
        platformActions: [
          {
            type: 'AI_COACH_ACTION',
            title: 'Ask AI Coach to Compare Risk Profiles',
            description: 'Ask AI Coach: "What is the maximum loss on a long call vs a short call on the same strike?" Review the explanation and make sure you understand the asymmetry.',
            toolRoute: '/terminal/coach',
            toolContext: { mode: 'education', topic: 'risk-profiles-long-vs-short' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'The maximum loss when buying a call option is:', options: ['A: Unlimited', 'B: The premium paid', 'C: The strike price', 'D: The difference between the strike and the stock price'], correctId: 'B' },
          { question: 'A trader sells a naked call. Their maximum profit is:', options: ['A: Unlimited', 'B: The premium received', 'C: The strike price minus the premium', 'D: Zero — selling calls always loses money'], correctId: 'B', explanation: 'A short call\'s max profit is the premium received. Max loss is theoretically unlimited as the stock can rise indefinitely.' },
        ],
      },
    ],
  },
  {
    title: 'Introduction to Futures',
    lessons: [
      {
        slug: 'futures-intro-what-is-a-futures-contract',
        title: 'What a Futures Contract Is',
        description: 'An agreement to buy or sell something at a specified price and date. Why futures were invented (hedging), how they evolved into the ES, NQ, CL, and GC markets traders use today.',
        estimatedMinutes: 18,
        difficultyLevel: 1,
        conceptTags: ['futures', 'contracts', 'hedging', 'leverage', 'futures-basics'],
        platformActions: [],
        quiz: [
          { question: 'The original purpose of futures contracts was:', options: ['A: Speculative profit for retail traders', 'B: Hedging — allowing producers and consumers to lock in prices and reduce uncertainty', 'C: High-frequency trading', 'D: Replacing the stock market'], correctId: 'B' },
          { question: 'One ES futures contract represents:', options: ['A: $100 times the S&P 500 index', 'B: $50 times the S&P 500 index', 'C: 500 shares of SPY', 'D: $25 times the S&P 500 index'], correctId: 'B' },
        ],
      },
      {
        slug: 'futures-intro-leverage-and-margin',
        title: 'Leverage, Margin, and Why Futures Are Different',
        description: 'Initial margin, maintenance margin, mark-to-market daily settlement. A $5,000 margin deposit controlling a $200,000+ position — what that means for risk.',
        estimatedMinutes: 22,
        difficultyLevel: 2,
        conceptTags: ['futures', 'margin', 'leverage', 'mark-to-market', 'maintenance-margin'],
        platformActions: [
          {
            type: 'REFLECTION',
            title: 'Calculate Your Real Risk',
            description: 'If ES is at 5,500 and you hold one contract: what is the full notional value? What is a 1% adverse move in dollar terms? Write down the calculation and compare it to a typical options trade.',
            toolRoute: '/academy/reflect',
            toolContext: { prompt: 'Calculate the notional value and 1% move impact for one ES futures contract at current price.' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'Mark-to-market in futures means:', options: ['A: Your position is valued at the original purchase price', 'B: Gains and losses are settled daily in cash against your account', 'C: You must hold your position until expiration', 'D: The exchange sets your price each morning'], correctId: 'B', explanation: 'Unlike stocks where gains are unrealized until you sell, futures P&L is settled every day.' },
        ],
      },
    ],
  },
  {
    title: 'Order Types & Execution',
    lessons: [
      {
        slug: 'orders-market-and-limit',
        title: 'Market Orders vs Limit Orders',
        description: 'The difference between guaranteed execution and guaranteed price. When each is appropriate, and why options traders should almost never use market orders.',
        estimatedMinutes: 15,
        difficultyLevel: 1,
        conceptTags: ['orders', 'market-order', 'limit-order', 'execution', 'slippage'],
        platformActions: [
          {
            type: 'AI_COACH_ACTION',
            title: 'Ask AI Coach: Best Order Type for Options',
            description: 'Ask AI Coach: "When should I use a limit order vs a market order for options?" Apply what you learn to your next trade.',
            toolRoute: '/terminal/coach',
            toolContext: { mode: 'education', topic: 'order-types-options' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'You want to buy an options contract that has a bid of $1.20 and an ask of $1.50. You place a market order. You will most likely pay:', options: ['A: $1.20', 'B: $1.35', 'C: $1.50 or higher', 'D: The mid-price of $1.35'], correctId: 'C', explanation: 'A market order fills at the ask or worse. Wide bid-ask spreads on options make market orders expensive.' },
        ],
      },
      {
        slug: 'orders-advanced-types',
        title: 'Stop Orders, Stop-Limits, GTC, and Conditional Orders',
        description: 'Stop-loss placement, the difference between a stop and a stop-limit in fast markets, good-till-cancelled orders, and how to use conditional orders for automated risk management.',
        estimatedMinutes: 18,
        difficultyLevel: 2,
        conceptTags: ['orders', 'stop-loss', 'stop-limit', 'gtc', 'conditional-orders', 'risk-management'],
        platformActions: [
          {
            type: 'TRADE_PLANNER',
            title: 'Set Up a Paper Trade with a Stop Order',
            description: 'In the Trade Planner, build a hypothetical position and define your stop loss placement. Document why you placed it where you did.',
            toolRoute: '/terminal/plan',
            toolContext: { exercise: true, task: 'stop-placement' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'A stop-limit order differs from a stop order in that:', options: ['A: It executes immediately when triggered', 'B: Once triggered, it becomes a limit order rather than a market order, so execution is not guaranteed', 'C: It can only be used for stocks, not options', 'D: It automatically sets your profit target'], correctId: 'B', explanation: 'In a fast-moving market, a stop order becomes a market order and will fill at whatever price is available. A stop-limit becomes a limit order, which may not fill at all if the market moves through your limit.' },
        ],
      },
      {
        slug: 'orders-fills-and-slippage',
        title: 'Getting Filled: Slippage, Midpoint Orders, and Negotiating the Spread',
        description: 'Why you rarely get filled at the mid. How to work limit orders toward a better price. The relationship between liquidity and fill quality, and why this matters more for options than stocks.',
        estimatedMinutes: 16,
        difficultyLevel: 2,
        conceptTags: ['orders', 'slippage', 'fills', 'bid-ask', 'liquidity', 'execution-quality'],
        platformActions: [],
        quiz: [
          { question: 'An option has a $2.00 bid and a $2.40 ask. A reasonable starting limit order price would be:', options: ['A: $2.00 (the bid)', 'B: $2.40 (the ask)', 'C: Near the mid-price, around $2.15–$2.20, adjusted based on urgency', 'D: Always $0.01 above the bid'], correctId: 'C', explanation: 'Starting near the mid gives you a chance at a better fill. You can always adjust toward the ask if unfilled.' },
        ],
      },
    ],
  },
  {
    title: 'Market Participants & Structure',
    lessons: [
      {
        slug: 'market-structure-smart-money',
        title: 'Smart Money, Retail Money, and Dark Pools',
        description: 'Where institutional order flow actually goes, what dark pools are and why they exist, and how to read public tape despite the fact that most institutional volume is hidden.',
        estimatedMinutes: 20,
        difficultyLevel: 2,
        conceptTags: ['market-structure', 'institutions', 'dark-pools', 'order-flow', 'tape-reading'],
        platformActions: [],
        quiz: [
          { question: 'Dark pools exist primarily because:', options: ['A: They are illegal venues that regulators have not shut down yet', 'B: Large institutions need to execute big orders without moving the market against themselves', 'C: They offer better pricing than public exchanges for retail traders', 'D: They are used exclusively for options trading'], correctId: 'B' },
        ],
      },
      {
        slug: 'market-structure-levels',
        title: 'Level 1, Level 2, and the Depth of Market',
        description: 'What Level 2 actually shows you and what it does not. Reading the order book, understanding hidden orders, and why L2 is more useful for execution timing than direction prediction.',
        estimatedMinutes: 22,
        difficultyLevel: 2,
        conceptTags: ['market-structure', 'level-2', 'order-book', 'depth-of-market', 'execution'],
        platformActions: [
          {
            type: 'AI_COACH_ACTION',
            title: 'Ask AI Coach to Explain a Live Order Book',
            description: 'Open AI Coach while looking at a live Level 2 display. Ask it to help you interpret what the current bid/ask stacking might indicate about short-term order flow.',
            toolRoute: '/terminal/coach',
            toolContext: { mode: 'education', topic: 'level-2-interpretation' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'A large block of buy orders sitting on Level 2 at a price level means:', options: ['A: The stock will definitely bounce there', 'B: There appears to be support, but the order could be pulled (spoofed) before execution', 'C: Market makers are required to fill at that price', 'D: The stock will gap up at the open'], correctId: 'B', explanation: 'Orders can be spoofed — placed to create an appearance of support or resistance, then pulled before execution. Level 2 is informative but not definitive.' },
        ],
      },
      {
        slug: 'market-structure-putting-it-together',
        title: 'The Full Picture: From Order Entry to Market Movement',
        description: 'Synthesizing everything in Foundations — how a single order travels from your screen to an exchange, how enough orders in one direction create price movement, and what edge actually means in this context.',
        estimatedMinutes: 20,
        difficultyLevel: 2,
        conceptTags: ['market-structure', 'edge', 'price-discovery', 'synthesis'],
        platformActions: [
          {
            type: 'TRADE_PLANNER',
            title: 'Your First Trade Plan',
            description: 'Using everything from Foundations, build a simple trade plan for a hypothetical position. Specify: the instrument, your thesis, entry criteria, max loss, and profit target. This does not need to be executed — it is a planning exercise.',
            toolRoute: '/terminal/plan',
            toolContext: { exercise: true, task: 'foundations-synthesis-plan' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'Price discovery in markets refers to:', options: ['A: The process by which exchanges set opening prices each morning', 'B: The mechanism by which buyers and sellers find a price both are willing to transact at through the order matching process', 'C: A trader finding an undervalued stock before others notice', 'D: The calculation of fair value by analysts'], correctId: 'B' },
        ],
      },
    ],
  },
];

async function main() {
  console.log('Seeding School 1 — Foundations lessons...\n');

  const school = await db.academySchool.findUnique({ where: { slug: SCHOOL_SLUG } });
  if (!school) throw new Error('School not found. Run seed-academy.ts first.');

  let totalLessons = 0;
  let totalActions = 0;
  let totalQuestions = 0;

  for (const modDef of MODULES_WITH_LESSONS) {
    const mod = await db.academyModule.findFirst({
      where: { schoolId: school.id, title: modDef.title },
    });
    if (!mod) {
      console.warn(`  ! Module "${modDef.title}" not found — skipping`);
      continue;
    }

    console.log(`  Module: ${modDef.title}`);

    for (let li = 0; li < modDef.lessons.length; li++) {
      const l = modDef.lessons[li];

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
          update: { ...a, toolContext: a.toolContext as any, sortOrder: ai },
          create: { id: `${lesson.id}-action-${ai}`, lessonId: lesson.id, ...a, toolContext: a.toolContext as any, sortOrder: ai },
        });
        totalActions++;
      }

      // Quiz questions
      for (let qi = 0; qi < l.quiz.length; qi++) {
        const q = l.quiz[qi];
        const explanation = (q as any).explanation ?? null;
        const options = q.options.map((o: string) => ({ id: o.split(':')[0].trim(), text: o.split(':')[1].trim() }));
        await db.quizQuestion.upsert({
          where: { id: `${lesson.id}-q-${qi}` },
          update: { question: q.question, options, correctIds: [q.correctId], explanation, sortOrder: qi },
          create: { id: `${lesson.id}-q-${qi}`, lessonId: lesson.id, question: q.question, options, correctIds: [q.correctId], explanation, sortOrder: qi, points: 1 },
        });
        totalQuestions++;
      }

      console.log(`    ✓ ${l.title}`);
      totalLessons++;
    }
  }

  console.log(`\nSeeded: ${totalLessons} lessons, ${totalActions} platform actions, ${totalQuestions} quiz questions`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
