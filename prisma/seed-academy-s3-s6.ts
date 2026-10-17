/**
 * EdgeFlow Trading Academy™
 * Schools 3–6 Lesson Plans
 *
 * School 3 — Futures Trading
 * School 4 — Trade Execution
 * School 5 — Mental Edge
 * School 6 — Professional Trader Business
 *
 * Each school's lessons are exported as a data structure.
 * The seed runner at the bottom loops over all four.
 *
 * node --experimental-strip-types prisma/seed-academy-s3-s6.ts
 */
import 'dotenv/config';
import { prisma } from '../src/lib/db/client.ts';

const db = prisma as any;

const PROFESSIONAL_BUSINESS_DISCLOSURE =
  'This content is for educational purposes only and does not constitute tax or legal advice. Consult a qualified professional for your specific situation.';

// ---------------------------------------------------------------------------
// School 3 — Futures Trading
// ---------------------------------------------------------------------------

const S3_LESSONS = {
  school: 'FUTURES_TRADING' as const,
  modules: [
    {
      title: 'Futures Mechanics & Contracts',
      lessons: [
        {
          slug: 'futures-globex-and-sessions',
          title: 'CME Globex, Sessions, and Key Times',
          description: 'The electronic trading platform behind ES, NQ, CL, and GC. Regular trading hours vs overnight, the importance of the RTH open, London session, and overnight high/low.',
          estimatedMinutes: 20,
          difficultyLevel: 2,
          conceptTags: ['futures', 'globex', 'sessions', 'rth', 'london-open', 'overnight'],
          platformActions: [],
          quiz: [
            { question: 'The most significant session for US equity index futures (ES/NQ) is:', options: ['A: The overnight session (6pm–9:30am ET)', 'B: The regular trading hours session (9:30am–4pm ET), particularly the open and close', 'C: The London session open (3am ET)', 'D: After-hours (4pm–8pm ET)'], correctId: 'B' },
          ],
        },
        {
          slug: 'futures-contract-specs',
          title: 'Contract Specifications: ES, NQ, MES, MNQ, CL, GC',
          description: 'Tick sizes, tick values, contract months, and margin requirements for the major futures instruments. The relationship between full-size and micro contracts.',
          estimatedMinutes: 22,
          difficultyLevel: 2,
          conceptTags: ['futures', 'contract-specs', 'tick-value', 'es', 'nq', 'cl', 'gc', 'micros'],
          platformActions: [
            {
              type: 'AI_COACH_ACTION',
              title: 'Calculate Dollar Risk Per Point on Each Instrument',
              description: 'Ask AI Coach to walk you through the dollar value of a 10-point move on ES, NQ, MES, and MNQ. Calculate what a 1% adverse move costs on one contract of each.',
              toolRoute: '/terminal/coach',
              toolContext: { mode: 'education', topic: 'futures-contract-math' },
              requiredForCompletion: true,
            },
          ],
          quiz: [
            { question: 'The tick value of one ES futures tick is:', options: ['A: $12.50', 'B: $25.00', 'C: $50.00', 'D: $5.00'], correctId: 'A', explanation: 'ES ticks in 0.25-point increments. Each point = $50. Each tick = $50 × 0.25 = $12.50.' },
          ],
        },
        {
          slug: 'futures-rollover',
          title: 'Contract Rollover: Why and When to Roll',
          description: 'Quarterly expirations, the front month vs back month, rollover week, and how to transition without disrupting your position.',
          estimatedMinutes: 15,
          difficultyLevel: 2,
          conceptTags: ['futures', 'rollover', 'expiration', 'front-month', 'contract-month'],
          platformActions: [],
          quiz: [
            { question: 'When rolling a futures position, the trader:', options: ['A: Loses all accumulated profit', 'B: Closes the expiring contract and opens an equivalent position in the next expiration', 'C: Converts the position to options', 'D: Is automatically moved to the new contract by the exchange'], correctId: 'B' },
          ],
        },
      ],
    },
    {
      title: 'ES & NQ — Index Futures',
      lessons: [
        {
          slug: 'futures-es-nq-correlation',
          title: 'ES vs NQ: When They Move Together and When They Diverge',
          description: 'ES tracks the S&P 500, NQ the Nasdaq-100. Their correlation, what divergence signals, and how to use one as a leading indicator for the other.',
          estimatedMinutes: 20,
          difficultyLevel: 3,
          conceptTags: ['futures', 'es', 'nq', 'correlation', 'divergence', 'leading-indicator'],
          platformActions: [
            {
              type: 'MARKET_ANALYSIS',
              title: 'Observe ES/NQ Divergence in the Live Market',
              description: 'Watch ES and NQ simultaneously during a 30-minute window. Note any moments where one is leading the other. Document what you observed and what it seemed to predict.',
              toolRoute: '/terminal',
              toolContext: { task: 'es-nq-divergence-observation' },
              requiredForCompletion: true,
            },
          ],
          quiz: [],
        },
        {
          slug: 'futures-key-levels',
          title: 'Key Levels for Index Futures: ONH/ONL, VWAP, Previous Day Levels',
          description: 'Overnight high and low, VWAP, previous day high/low/close, weekly and monthly levels. Which levels matter most for intraday index futures trading.',
          estimatedMinutes: 25,
          difficultyLevel: 3,
          conceptTags: ['futures', 'key-levels', 'onh', 'onl', 'vwap', 'previous-day', 'intraday'],
          platformActions: [],
          quiz: [
            { question: 'The overnight high (ONH) is significant because:', options: ['A: It represents the exchange\'s official opening price', 'B: It often acts as resistance in the regular session — breaking above it signals bullish continuation', 'C: It determines margin requirements', 'D: It is only relevant for currency futures'], correctId: 'B' },
          ],
        },
      ],
    },
    {
      title: 'CL & GC — Commodities',
      lessons: [
        {
          slug: 'futures-crude-oil',
          title: 'Trading Crude Oil Futures (CL)',
          description: 'CL contract specs, EIA inventory reports, OPEC decisions, geopolitical drivers. Why crude oil is more volatile than equity index futures and how to size accordingly.',
          estimatedMinutes: 25,
          difficultyLevel: 3,
          conceptTags: ['futures', 'crude-oil', 'cl', 'eia', 'opec', 'commodities'],
          platformActions: [],
          quiz: [
            { question: 'The EIA weekly petroleum inventory report matters for CL traders because:', options: ['A: It determines the settlement price for all CL contracts', 'B: Inventory builds or draws directly affect short-term supply/demand and create sharp price moves', 'C: It is only relevant for physical commodity buyers', 'D: The report has no predictable effect on CL price'], correctId: 'B' },
          ],
        },
        {
          slug: 'futures-gold',
          title: 'Trading Gold Futures (GC)',
          description: 'GC contract specs, the relationship between gold and the dollar/interest rates, safe haven dynamics, and how to trade around Fed announcements.',
          estimatedMinutes: 22,
          difficultyLevel: 3,
          conceptTags: ['futures', 'gold', 'gc', 'safe-haven', 'dollar', 'fed', 'interest-rates'],
          platformActions: [],
          quiz: [
            { question: 'Gold prices typically have an inverse relationship with:', options: ['A: Stock prices', 'B: The US dollar and real interest rates', 'C: Crude oil prices', 'D: Technology sector earnings'], correctId: 'B' },
          ],
        },
      ],
    },
    {
      title: 'Position Sizing & Margin',
      lessons: [
        {
          slug: 'futures-sizing-for-leverage',
          title: 'Position Sizing with Leverage: The Math That Saves Accounts',
          description: 'Why 2% risk per trade in futures is not the same calculation as in stocks. Account-based sizing with full notional exposure. The path from micro to full-size contracts.',
          estimatedMinutes: 28,
          difficultyLevel: 3,
          conceptTags: ['futures', 'position-sizing', 'leverage', 'risk-management', 'account-sizing'],
          platformActions: [
            {
              type: 'TRADE_PLANNER',
              title: 'Calculate Your Max Contract Size',
              description: 'In the Trade Planner, enter your account size and your max acceptable loss per trade (in dollars and %). Calculate the maximum number of MES and ES contracts you should be trading to stay within those limits.',
              toolRoute: '/terminal/plan',
              toolContext: { task: 'futures-position-size-calculator' },
              requiredForCompletion: true,
            },
          ],
          quiz: [
            { question: 'A trader with a $20,000 account risks 1% per trade ($200). ES is at 5,500. One ES contract = $275,000 notional. A 1% stop on ES = $2,750. This trader should trade:', options: ['A: One ES contract', 'B: Zero ES contracts — the minimum risk exceeds their limit, so they should trade MES', 'C: Two ES contracts', 'D: Ten MES contracts (which equals one ES)'], correctId: 'B' },
          ],
        },
        {
          slug: 'futures-managing-overnight-risk',
          title: 'Managing Overnight Risk in Futures',
          description: 'Futures trade nearly 24 hours. Gaps, flash crashes, geopolitical events. When holding overnight is appropriate and when it is not. Stop placement for held positions.',
          estimatedMinutes: 20,
          difficultyLevel: 3,
          conceptTags: ['futures', 'overnight-risk', 'gap-risk', 'stops', 'position-management'],
          platformActions: [],
          quiz: [
            { question: 'Holding a leveraged futures position overnight without a stop:', options: ['A: Is standard practice for all futures traders', 'B: Exposes you to potentially catastrophic losses from gap events — geopolitical news, economic data, flash crashes', 'C: Is safer than holding during regular session hours', 'D: Has no additional risk compared to intraday trading'], correctId: 'B' },
          ],
        },
      ],
    },
    {
      title: 'Session Analysis',
      lessons: [
        {
          slug: 'futures-session-analysis',
          title: 'Reading Overnight Context for the RTH Open',
          description: 'How to read the overnight session to prepare for regular trading hours. Where did price spend most of its time? Did it test and reject key levels? What is the bias entering RTH?',
          estimatedMinutes: 22,
          difficultyLevel: 3,
          conceptTags: ['futures', 'session-analysis', 'overnight-context', 'rth-open', 'market-preparation'],
          platformActions: [
            {
              type: 'MARKET_ANALYSIS',
              title: 'Write a Pre-Market Futures Context Report',
              description: 'Before the RTH open on any trading day, document: overnight high/low, VWAP from overnight, key levels tested, and your bias for the opening session. Review it after the RTH open to see if the context was accurate.',
              toolRoute: '/terminal',
              toolContext: { task: 'pre-market-futures-report' },
              requiredForCompletion: true,
            },
          ],
          quiz: [],
        },
      ],
    },
    {
      title: 'Execution & Risk Controls',
      lessons: [
        {
          slug: 'futures-execution-discipline',
          title: 'Execution Discipline in Futures: Rules Before the Market Opens',
          description: 'Your stop is placed before you enter. Your size is determined before you look at the chart. Why these rules have to be set in advance when trading a leveraged instrument.',
          estimatedMinutes: 20,
          difficultyLevel: 2,
          conceptTags: ['futures', 'execution', 'discipline', 'pre-trade-rules', 'stop-placement'],
          platformActions: [
            {
              type: 'MENTAL_EDGE_REVIEW',
              title: 'Set Your Futures Trading Rules in Mental Edge',
              description: 'Before trading futures live (or continuing to), document your rules in Mental Edge: max daily loss, position sizing formula, stop placement method, and what conditions cause you to stop trading for the day.',
              toolRoute: '/mental-edge/rules',
              toolContext: { category: 'futures-trading-rules' },
              requiredForCompletion: true,
            },
          ],
          quiz: [],
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// School 4 — Trade Execution
// ---------------------------------------------------------------------------

const S4_LESSONS = {
  school: 'TRADE_EXECUTION' as const,
  modules: [
    {
      title: 'Building a Trade Plan',
      lessons: [
        {
          slug: 'execution-what-is-a-trade-plan',
          title: 'What Goes in a Trade Plan',
          description: 'A trade plan is not a prediction — it is a decision framework. Entry criteria, position size, max loss, profit target, adjustment triggers, and exit conditions all defined before you enter.',
          estimatedMinutes: 20,
          difficultyLevel: 1,
          conceptTags: ['trade-plan', 'execution', 'pre-trade-analysis', 'entry-criteria'],
          platformActions: [
            {
              type: 'TRADE_PLANNER',
              title: 'Write Your First Structured Trade Plan',
              description: 'In the Trade Planner, build a complete trade plan for any hypothetical position. All six elements must be defined: entry criteria, size, max loss, profit target, adjustment trigger, exit condition.',
              toolRoute: '/terminal/plan',
              toolContext: { task: 'first-trade-plan', template: 'standard' },
              requiredForCompletion: true,
            },
          ],
          quiz: [
            { question: 'The main purpose of a trade plan is:', options: ['A: To guarantee a profitable trade', 'B: To make all decisions before entering so emotions do not drive choices mid-trade', 'C: To impress other traders', 'D: Required by law for all traders'], correctId: 'B' },
          ],
        },
        {
          slug: 'execution-thesis-and-invalidation',
          title: 'Your Thesis and Its Invalidation Point',
          description: 'Every trade needs a reason and a point at which that reason is proven wrong. Defining the invalidation point is where your stop loss placement comes from.',
          estimatedMinutes: 18,
          difficultyLevel: 2,
          conceptTags: ['trade-plan', 'thesis', 'invalidation', 'stop-loss', 'decision-making'],
          platformActions: [],
          quiz: [
            { question: 'The invalidation point of a trade is:', options: ['A: The price at which you take profit', 'B: The price level at which your original trade thesis is proven wrong', 'C: A point where the stock stops trading', 'D: Your broker\'s margin call level'], correctId: 'B' },
          ],
        },
      ],
    },
    {
      title: 'Using AI Coach',
      lessons: [
        {
          slug: 'execution-ai-coach-pre-trade',
          title: 'Using AI Coach for Pre-Trade Analysis',
          description: 'How to use EdgeFlow\'s AI Coach as a systematic pre-trade checklist. Market conditions, sector context, the specific setup, and stress-testing your thesis before you risk capital.',
          estimatedMinutes: 20,
          difficultyLevel: 2,
          conceptTags: ['ai-coach', 'pre-trade', 'analysis', 'checklist', 'trade-preparation'],
          platformActions: [
            {
              type: 'AI_COACH_ACTION',
              title: 'Run a Pre-Trade Analysis for Any Setup',
              description: 'Identify a current trade setup you find interesting. Open AI Coach and walk through: (1) what the setup is, (2) why you like it, (3) what conditions would invalidate it, (4) how much you are risking. Let AI Coach challenge your reasoning.',
              toolRoute: '/terminal/coach',
              toolContext: { mode: 'pre-trade-analysis' },
              requiredForCompletion: true,
            },
          ],
          quiz: [],
        },
        {
          slug: 'execution-ai-coach-post-trade',
          title: 'Using AI Coach for Post-Trade Review',
          description: 'Post-trade review is where most learning happens. Using AI Coach to analyze what went well, what did not, and what process improvement to make before the next trade.',
          estimatedMinutes: 18,
          difficultyLevel: 2,
          conceptTags: ['ai-coach', 'post-trade', 'review', 'learning', 'process-improvement'],
          platformActions: [
            {
              type: 'AI_COACH_ACTION',
              title: 'Review Your Last Three Trades with AI Coach',
              description: 'Open AI Coach and describe your last three trades — the setup, what happened, and the outcome. Ask it to identify any patterns in what is working and what is not. Apply one insight to your next trade plan.',
              toolRoute: '/terminal/coach',
              toolContext: { mode: 'post-trade-review' },
              requiredForCompletion: true,
            },
          ],
          quiz: [],
        },
      ],
    },
    {
      title: 'Trade Scoring',
      lessons: [
        {
          slug: 'execution-trade-score',
          title: 'Trade Scoring: Process Over Outcome',
          description: 'EdgeFlow scores trades on process quality, not P&L. Why a well-executed losing trade and a poorly-executed winning trade are not equivalent — and how this changes what you learn.',
          estimatedMinutes: 22,
          difficultyLevel: 2,
          conceptTags: ['trade-scoring', 'process', 'outcome-bias', 'performance-review', 'discipline'],
          platformActions: [],
          quiz: [
            { question: 'A trade following your plan perfectly results in a loss. Your trade score should be:', options: ['A: Zero — losses should never score well', 'B: High — process quality is independent of outcome', 'C: Below 50 because you lost money', 'D: Not assigned because you need more data'], correctId: 'B', explanation: 'Process and outcome are separated. A market can punish a good decision. Consistently good process is what creates sustainable profitability.' },
          ],
        },
      ],
    },
    {
      title: 'Risk Controls & Position Sizing',
      lessons: [
        {
          slug: 'execution-daily-loss-limit',
          title: 'The Daily Loss Limit: Your Hard Stop on a Bad Day',
          description: 'Your daily loss limit is the only trade that matters if you are losing. Why every professional trader has one, how to set it, and what to do when you hit it.',
          estimatedMinutes: 20,
          difficultyLevel: 1,
          conceptTags: ['risk-controls', 'daily-loss-limit', 'discipline', 'drawdown', 'stopping'],
          platformActions: [
            {
              type: 'MENTAL_EDGE_REVIEW',
              title: 'Set Your Daily Loss Limit in Mental Edge',
              description: 'In Mental Edge, formally set your daily maximum loss as both a dollar amount and a percentage of account. This is a rule, not a guideline. Once set, it triggers a hard stop on your trading day.',
              toolRoute: '/mental-edge/rules',
              toolContext: { category: 'daily-loss-limit' },
              requiredForCompletion: true,
            },
          ],
          quiz: [
            { question: 'What should you do when you hit your daily loss limit?', options: ['A: Place one more trade to try to recover', 'B: Increase position size to make it back faster', 'C: Stop trading for the day regardless of how confident you feel', 'D: Only trade smaller size the rest of the day'], correctId: 'C' },
          ],
        },
        {
          slug: 'execution-account-sizing',
          title: 'Account-Based Position Sizing',
          description: 'Fixed fractional position sizing — risking the same percentage on every trade regardless of confidence. Why this is better than intuitive sizing.',
          estimatedMinutes: 18,
          difficultyLevel: 2,
          conceptTags: ['position-sizing', 'fixed-fractional', 'account-management', 'risk-per-trade'],
          platformActions: [],
          quiz: [
            { question: 'Fixed fractional position sizing means:', options: ['A: Trading the same number of contracts on every trade', 'B: Risking the same percentage of your current account balance on each trade', 'C: Increasing size on winning streaks and decreasing on losing streaks', 'D: Splitting your account equally across all open positions'], correctId: 'B' },
          ],
        },
      ],
    },
    {
      title: 'The Journal Workflow',
      lessons: [
        {
          slug: 'execution-journal-what-to-record',
          title: 'What to Record in Your Trading Journal',
          description: 'Screenshot at entry and exit. The thesis. Your emotional state before, during, and after. What you would do differently. The four records that create actual learning.',
          estimatedMinutes: 18,
          difficultyLevel: 1,
          conceptTags: ['journal', 'trade-journal', 'recording', 'review-process'],
          platformActions: [
            {
              type: 'AI_COACH_ACTION',
              title: 'Journal Your Last Trade with AI Coach Prompting',
              description: 'Open AI Coach and ask it to guide you through journaling your most recent trade. Let it ask the questions. See if its prompts surface anything you would not have noted on your own.',
              toolRoute: '/terminal/coach',
              toolContext: { mode: 'journal-guided' },
              requiredForCompletion: true,
            },
          ],
          quiz: [],
        },
      ],
    },
    {
      title: 'The Review Process',
      lessons: [
        {
          slug: 'execution-weekly-review',
          title: 'The Weekly Review: What to Look For',
          description: 'Win rate, average win vs average loss, number of plan violations, what setups worked and did not. The metrics that tell you whether your process is working.',
          estimatedMinutes: 22,
          difficultyLevel: 2,
          conceptTags: ['review-process', 'weekly-review', 'metrics', 'performance-analysis'],
          platformActions: [
            {
              type: 'AI_COACH_ACTION',
              title: 'Run Your Weekly Review with AI Coach',
              description: 'At the end of the week, open AI Coach and share your week\'s trade results. Ask it to identify: your best and worst trade from a process standpoint, any patterns in your wins vs losses, and one specific thing to work on next week.',
              toolRoute: '/terminal/coach',
              toolContext: { mode: 'weekly-review' },
              requiredForCompletion: true,
            },
          ],
          quiz: [
            { question: 'The most useful metric in a weekly trading review is:', options: ['A: Total P&L for the week', 'B: Plan adherence rate — what percentage of trades fully followed your pre-defined plan', 'C: Number of trades taken', 'D: Win rate only'], correctId: 'B' },
          ],
        },
        {
          slug: 'execution-when-not-to-trade',
          title: 'Recognizing When Not to Trade',
          description: 'Low volatility chop, news uncertainty, emotional state after losses, excessive losses in a single session. The conditions that justify stepping back entirely.',
          estimatedMinutes: 18,
          difficultyLevel: 2,
          conceptTags: ['discipline', 'when-not-to-trade', 'market-conditions', 'emotional-state'],
          platformActions: [],
          quiz: [
            { question: 'After three consecutive losing trades in one session, the most disciplined response is:', options: ['A: Increase size on the next trade to recover faster', 'B: Switch to a completely different strategy', 'C: Review your plan, check your emotional state, and consider stopping for the day', 'D: Place one more trade only if you feel very confident'], correctId: 'C' },
          ],
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// School 5 — Mental Edge
// ---------------------------------------------------------------------------

const S5_LESSONS = {
  school: 'MENTAL_EDGE' as const,
  modules: [
    {
      title: 'Discipline & Consistency',
      lessons: [
        {
          slug: 'mental-discipline-what-it-is',
          title: 'What Discipline Actually Means in Trading',
          description: 'Discipline is not willpower — it is pre-decision. Rules made in advance of temptation. Why the best traders are not the most disciplined in the moment but the most systematic in advance.',
          estimatedMinutes: 20,
          difficultyLevel: 1,
          conceptTags: ['discipline', 'consistency', 'pre-decision', 'rules', 'mental-edge'],
          platformActions: [
            {
              type: 'MENTAL_EDGE_REVIEW',
              title: 'Document Your Non-Negotiable Rules',
              description: 'In Mental Edge, list your three non-negotiable rules — the ones that never have exceptions. These could be your daily loss limit, never trading without a plan, or always placing your stop before entry.',
              toolRoute: '/mental-edge/rules',
              toolContext: { category: 'non-negotiables' },
              requiredForCompletion: true,
            },
          ],
          quiz: [],
        },
        {
          slug: 'mental-consistency-process',
          title: 'Building a Consistent Trading Process',
          description: 'Morning routine, pre-market preparation, session checklist, post-session review. Why a consistent process is what creates consistent performance.',
          estimatedMinutes: 20,
          difficultyLevel: 1,
          conceptTags: ['consistency', 'process', 'routine', 'pre-market', 'post-session'],
          platformActions: [],
          quiz: [
            { question: 'A consistent trading process is valuable because:', options: ['A: It guarantees profits in all market conditions', 'B: It removes variability from behavior, making it easier to identify whether results are due to process or randomness', 'C: It means you never make mistakes', 'D: Regulators require documented processes for retail traders'], correctId: 'B' },
          ],
        },
      ],
    },
    {
      title: 'Decision Making Under Pressure',
      lessons: [
        {
          slug: 'mental-pressure-stress-response',
          title: 'How Stress Changes Decision Making',
          description: 'Under stress, the brain shortcuts to fast emotional responses. Why a trader in drawdown makes decisions differently than a trader who is up. The physiology and how to counteract it.',
          estimatedMinutes: 22,
          difficultyLevel: 2,
          conceptTags: ['decision-making', 'stress', 'psychology', 'cognitive-load', 'emotional-response'],
          platformActions: [],
          quiz: [
            { question: 'A trader hits their daily loss limit. The rational decision is to stop trading. Stress tends to cause them to:', options: ['A: Follow their rules more carefully than usual', 'B: Override the rule and trade to recover, driven by emotional urgency', 'C: Trade with smaller size to reduce further risk', 'D: Call their broker to discuss risk parameters'], correctId: 'B' },
          ],
        },
        {
          slug: 'mental-pressure-pre-decision',
          title: 'The Pre-Decision Framework: Deciding Before the Pressure Arrives',
          description: 'Pre-commitment removes the decision under pressure. Your rules are already set before the emotional state arrives. How to build and maintain a pre-commitment framework for trading.',
          estimatedMinutes: 20,
          difficultyLevel: 2,
          conceptTags: ['decision-making', 'pre-commitment', 'rules', 'pressure', 'framework'],
          platformActions: [
            {
              type: 'MENTAL_EDGE_REVIEW',
              title: 'Document Your Pressure Scenarios and Responses',
              description: 'In Mental Edge, write your response to four scenarios: (1) three consecutive losses, (2) a big winning day followed by a big reversal, (3) missing a move you were watching, (4) a trade going strongly in your favor — should you add? Define your answer to each before they happen.',
              toolRoute: '/mental-edge/rules',
              toolContext: { category: 'pressure-scenarios' },
              requiredForCompletion: true,
            },
          ],
          quiz: [],
        },
      ],
    },
    {
      title: 'Cognitive Biases in Trading',
      lessons: [
        {
          slug: 'mental-bias-recency',
          title: 'Recency Bias: Why the Last Trade Distorts the Next One',
          description: 'After a loss, expecting more losses. After a win, expecting more wins. Recency bias causes traders to size incorrectly and enter setups that do not meet their criteria.',
          estimatedMinutes: 18,
          difficultyLevel: 2,
          conceptTags: ['cognitive-bias', 'recency-bias', 'decision-making', 'psychology'],
          platformActions: [],
          quiz: [
            { question: 'Recency bias is most dangerous after:', options: ['A: A long period of flat performance', 'B: A significant loss or win streak — it causes you to over-weight recent events in future decisions', 'C: Successfully following your rules for 10 consecutive trades', 'D: A period of low market volatility'], correctId: 'B' },
          ],
        },
        {
          slug: 'mental-bias-confirmation',
          title: 'Confirmation Bias: Only Seeing What You Want to See',
          description: 'Once you have a position, you unconsciously filter for information that confirms it. How to deliberately seek disconfirming evidence before and after entering a trade.',
          estimatedMinutes: 18,
          difficultyLevel: 2,
          conceptTags: ['cognitive-bias', 'confirmation-bias', 'objectivity', 'trading-psychology'],
          platformActions: [],
          quiz: [
            { question: 'The best antidote to confirmation bias is:', options: ['A: Holding positions longer to see if you are right', 'B: Actively seeking arguments against your trade thesis before entering', 'C: Trading smaller size', 'D: Checking more data sources that all say the same thing'], correctId: 'B' },
          ],
        },
        {
          slug: 'mental-bias-loss-aversion',
          title: 'Loss Aversion: Why Losses Hurt Twice as Much as Gains Feel Good',
          description: 'The asymmetry of loss vs gain in human psychology. Why traders hold losers too long and cut winners too early — and the systematic rules that counteract this.',
          estimatedMinutes: 22,
          difficultyLevel: 2,
          conceptTags: ['cognitive-bias', 'loss-aversion', 'prospect-theory', 'holding-losers', 'cutting-winners'],
          platformActions: [
            {
              type: 'MENTAL_EDGE_REVIEW',
              title: 'Review Your Last 10 Trades for Loss Aversion Patterns',
              description: 'In Mental Edge, review your last 10 trade exits. Were any held longer than your plan dictated? Were any winners cut before your profit target? Document the pattern. This is your baseline.',
              toolRoute: '/mental-edge/review',
              toolContext: { category: 'loss-aversion-audit' },
              requiredForCompletion: true,
            },
          ],
          quiz: [
            { question: 'Loss aversion explains why traders commonly:', options: ['A: Take profits too early and let losses run past their stops', 'B: Always follow their stops exactly', 'C: Over-trade in flat markets', 'D: Miss earnings setups due to risk aversion'], correctId: 'A' },
          ],
        },
        {
          slug: 'mental-bias-gamblers-fallacy',
          title: "The Gambler's Fallacy in Trading",
          description: 'After three losses, "I am due for a win." After five wins, "This cannot keep going." Markets have no memory of your recent trades. Why this matters for sizing and entry criteria.',
          estimatedMinutes: 15,
          difficultyLevel: 1,
          conceptTags: ['cognitive-bias', 'gamblers-fallacy', 'randomness', 'psychology'],
          platformActions: [],
          quiz: [
            { question: 'A trader has lost on 5 consecutive trades using the same strategy. The probability that their next trade wins is:', options: ['A: Higher than normal because they are "due"', 'B: Lower than normal because something is wrong with the strategy', 'C: The same as their strategy\'s historical win rate — past results do not change future probabilities', 'D: Zero — losing streaks always continue'], correctId: 'C' },
          ],
        },
      ],
    },
    {
      title: 'Emotional Control',
      lessons: [
        {
          slug: 'mental-emotions-fomo',
          title: 'FOMO: The Fear of Missing Out',
          description: 'Chasing a move that has already happened. The setup that "should have been taken." Why FOMO trades are usually the worst trades and how to systematically avoid them.',
          estimatedMinutes: 18,
          difficultyLevel: 2,
          conceptTags: ['emotions', 'fomo', 'chasing', 'discipline', 'psychology'],
          platformActions: [],
          quiz: [
            { question: 'The most important rule for handling FOMO is:', options: ['A: Always enter a trade if you think there is more upside', 'B: Never chase a trade that has already moved significantly from your original entry criteria', 'C: Halve your size when you feel FOMO so the risk is lower', 'D: Use a market order to get in quickly before missing more of the move'], correctId: 'B' },
          ],
        },
        {
          slug: 'mental-emotions-revenge-trading',
          title: 'The Revenge Trade Cycle',
          description: 'Loss → frustration → oversized trade to recover → bigger loss → worse emotional state. The anatomy of account destruction and how to interrupt the cycle at the first step.',
          estimatedMinutes: 22,
          difficultyLevel: 2,
          conceptTags: ['emotions', 'revenge-trading', 'overtrading', 'psychology', 'drawdown'],
          platformActions: [
            {
              type: 'MENTAL_EDGE_REVIEW',
              title: 'Define Your Revenge Trade Circuit Breaker',
              description: 'In Mental Edge, document your personal warning signs for revenge trading — what thoughts, feelings, or behaviors signal you are entering that state — and what rule you commit to when those signals appear.',
              toolRoute: '/mental-edge/rules',
              toolContext: { category: 'revenge-trade-prevention' },
              requiredForCompletion: true,
            },
          ],
          quiz: [
            { question: 'The revenge trade is dangerous primarily because:', options: ['A: Brokers charge higher commissions for emotional traders', 'B: It is entered without a proper setup, while emotional, often with excessive size', 'C: Revenge trades always result in the maximum loss', 'D: They violate SEC regulations'], correctId: 'B' },
          ],
        },
      ],
    },
    {
      title: 'Confidence Calibration',
      lessons: [
        {
          slug: 'mental-confidence-overconfidence',
          title: 'Overconfidence After a Winning Streak',
          description: 'Winning does not mean you have mastered the market. It may mean the market rewarded a favorable environment. How to stay process-focused when results are good.',
          estimatedMinutes: 20,
          difficultyLevel: 2,
          conceptTags: ['confidence', 'overconfidence', 'winning-streak', 'psychology', 'edge'],
          platformActions: [],
          quiz: [
            { question: 'A trader wins 8 of their last 10 trades. The most important check is:', options: ['A: Immediately increase position size to capitalize on the hot streak', 'B: Evaluate whether the wins came from skill and process adherence or favorable market conditions', 'C: Stop reviewing trades — the streak proves the system works', 'D: Upgrade to more complex strategies immediately'], correctId: 'B' },
          ],
        },
        {
          slug: 'mental-confidence-calibration',
          title: 'Calibrating Confidence to Your Actual Edge',
          description: 'Your confidence in a trade should be proportional to how well it meets your criteria, not to how you feel. The difference between confidence from process and confidence from emotion.',
          estimatedMinutes: 18,
          difficultyLevel: 2,
          conceptTags: ['confidence', 'calibration', 'edge', 'process', 'criteria-based'],
          platformActions: [],
          quiz: [],
        },
      ],
    },
    {
      title: 'Routines & Preparation',
      lessons: [
        {
          slug: 'mental-routines-pre-market',
          title: 'The Pre-Market Routine',
          description: 'What to review before the market opens: overnight levels, economic calendar, sector movers, current positions. The routine that puts you in the right mental state before the first trade.',
          estimatedMinutes: 20,
          difficultyLevel: 1,
          conceptTags: ['routines', 'pre-market', 'preparation', 'market-open', 'mental-state'],
          platformActions: [
            {
              type: 'MARKET_ANALYSIS',
              title: 'Build Your Pre-Market Routine',
              description: 'Document your personal pre-market routine: what you check, in what order, and how long it takes. Run it for 5 consecutive days and note whether it improves your mental state at the open.',
              toolRoute: '/terminal',
              toolContext: { task: 'pre-market-routine-template' },
              requiredForCompletion: true,
            },
          ],
          quiz: [],
        },
        {
          slug: 'mental-routines-post-session',
          title: 'The Post-Session Routine',
          description: 'Closing trades is not the end of a trading session. Review, journal, score, and reset. Why 20 minutes after the market closes is often more valuable than 20 minutes during.',
          estimatedMinutes: 18,
          difficultyLevel: 1,
          conceptTags: ['routines', 'post-session', 'journal', 'review', 'reset'],
          platformActions: [
            {
              type: 'MENTAL_EDGE_REVIEW',
              title: 'Complete a Post-Session Review in Mental Edge',
              description: 'After today\'s trading session (or any recent session), open Mental Edge and complete a full post-session review: trades taken, plan adherence, emotional state, and the one thing you will do differently tomorrow.',
              toolRoute: '/mental-edge/review',
              toolContext: { category: 'post-session' },
              requiredForCompletion: true,
            },
          ],
          quiz: [],
        },
      ],
    },
    {
      title: 'Recovery After Losses',
      lessons: [
        {
          slug: 'mental-recovery-drawdown',
          title: 'Navigating a Drawdown',
          description: 'Every professional trader experiences drawdowns. What a drawdown does to psychology, the common mistakes made during drawdowns, and the systematic approach to coming out the other side.',
          estimatedMinutes: 25,
          difficultyLevel: 3,
          conceptTags: ['recovery', 'drawdown', 'psychology', 'resilience', 'position-sizing'],
          platformActions: [],
          quiz: [
            { question: 'The most common mistake traders make during a drawdown is:', options: ['A: Trading too infrequently', 'B: Increasing position size to recover losses faster, often accelerating the drawdown', 'C: Reviewing their journal', 'D: Taking a day off'], correctId: 'B' },
          ],
        },
        {
          slug: 'mental-recovery-reset',
          title: 'Resetting After a Significant Loss',
          description: 'When to step back entirely. How to evaluate whether the loss came from process failure or bad luck. The return-to-trading protocol that professional traders use.',
          estimatedMinutes: 22,
          difficultyLevel: 2,
          conceptTags: ['recovery', 'reset', 'significant-loss', 'process-evaluation', 'return-to-trading'],
          platformActions: [
            {
              type: 'AI_COACH_ACTION',
              title: 'Debrief a Significant Loss with AI Coach',
              description: 'Describe to AI Coach a losing trade or losing period that was significant for you. Walk through: what happened, what you should have done, what you will change. Ask it to challenge any conclusions you are avoiding.',
              toolRoute: '/terminal/coach',
              toolContext: { mode: 'loss-debrief' },
              requiredForCompletion: true,
            },
          ],
          quiz: [],
        },
      ],
    },
    {
      title: 'Performance Reviews',
      lessons: [
        {
          slug: 'mental-performance-monthly',
          title: 'The Monthly Performance Review',
          description: 'Looking beyond individual trades: monthly P&L, win rate, average R, plan adherence rate, and the one metric that changed. The review that tells you if your edge is real.',
          estimatedMinutes: 22,
          difficultyLevel: 2,
          conceptTags: ['performance-review', 'monthly-review', 'metrics', 'edge', 'statistics'],
          platformActions: [
            {
              type: 'AI_COACH_ACTION',
              title: 'Run a Monthly Performance Review with AI Coach',
              description: 'At the end of a full trading month, open AI Coach with your trade log. Ask it to identify: your actual win rate, average win/loss ratio, your worst decision of the month from a process standpoint, and whether your results suggest a statistical edge.',
              toolRoute: '/terminal/coach',
              toolContext: { mode: 'monthly-review' },
              requiredForCompletion: true,
            },
          ],
          quiz: [],
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// School 6 — Professional Trader Business
// ---------------------------------------------------------------------------

const S6_LESSONS = {
  school: 'PROFESSIONAL_BUSINESS' as const,
  modules: [
    {
      title: 'Record Keeping & Reporting',
      lessons: [
        {
          slug: 'business-record-keeping',
          title: 'Record Keeping Requirements for Traders',
          description: 'What records to keep, for how long, and why. Trade confirmations, year-end 1099s, account statements, and the records that matter if you are ever audited.',
          estimatedMinutes: 18,
          difficultyLevel: 2,
          conceptTags: ['record-keeping', 'documentation', 'audit', 'compliance', 'business'],
          platformActions: [
            {
              type: 'TAX_WALLET_ACTION',
              title: 'Connect Your Brokerage to Tax Wallet',
              description: 'In Tax Wallet, connect your primary brokerage account so your trade history imports automatically. Confirm that your realized P&L and cost basis are displaying correctly.',
              toolRoute: '/tax/wallet',
              toolContext: { task: 'connect-brokerage', mode: 'education' },
              requiredForCompletion: true,
            },
          ],
          quiz: [],
        },
      ],
    },
    {
      title: 'Tax Fundamentals for Traders',
      lessons: [
        {
          slug: 'business-wash-sale',
          title: 'The Wash Sale Rule: What It Is and How It Affects Options Traders',
          description: 'Selling a security at a loss and buying substantially identical securities within 30 days before or after. Why wash sales can create unexpected tax liability and how to avoid triggering them.',
          estimatedMinutes: 25,
          difficultyLevel: 3,
          conceptTags: ['tax', 'wash-sale', 'loss-harvesting', 'irs', 'tax-planning'],
          platformActions: [
            {
              type: 'TAX_WALLET_ACTION',
              title: 'Check Your Wash Sale Exposure in Tax Wallet',
              description: 'In Tax Wallet, review your current positions and recent losses for potential wash sale issues. Are there any positions you closed at a loss that you re-entered within 30 days?',
              toolRoute: '/tax/wallet',
              toolContext: { task: 'wash-sale-review' },
              requiredForCompletion: true,
            },
          ],
          quiz: [
            { question: 'If you sell shares of XYZ at a $1,000 loss and then buy XYZ options within 30 days, the wash sale rule:', options: ['A: Does not apply — options on XYZ are a different security', 'B: May apply — options on the same underlying can constitute substantially identical securities', 'C: Applies only to stocks, not options', 'D: Only applies if you buy the exact same number of shares'], correctId: 'B', explanation: 'The IRS defines substantially identical broadly. Consult a tax professional — options on the same underlying have been treated as wash sale triggers in various rulings.' },
          ],
        },
        {
          slug: 'business-section-1256',
          title: 'Section 1256 Contracts: The 60/40 Rule',
          description: 'Futures and broad-based index options (SPX, NDX, RUT, VIX) are Section 1256 contracts. 60% long-term / 40% short-term regardless of holding period. How this changes your after-tax returns.',
          estimatedMinutes: 22,
          difficultyLevel: 3,
          conceptTags: ['tax', 'section-1256', '60-40-rule', 'futures-tax', 'index-options'],
          platformActions: [
            {
              type: 'TAX_WALLET_ACTION',
              title: 'Review Your Section 1256 Positions in Tax Wallet',
              description: 'In Tax Wallet, identify your trades that qualify as Section 1256 contracts. Confirm Tax Wallet is applying the 60/40 classification correctly. Note the estimated tax benefit vs if these were classified as short-term gains.',
              toolRoute: '/tax/wallet',
              toolContext: { task: 'section-1256-review' },
              requiredForCompletion: true,
            },
          ],
          quiz: [
            { question: 'You trade SPX options (Section 1256 contracts) and have $50,000 in gains. Assuming a 37% ordinary income rate and 20% LTCG rate, approximately what is your blended tax rate?', options: ['A: 37% — all short-term because you day-trade', 'B: 20% — all long-term', 'C: Approximately 29.8% (60% at 20% LTCG + 40% at 37% ordinary)', 'D: 0% — futures gains are not taxable'], correctId: 'C' },
          ],
        },
        {
          slug: 'business-trader-tax-status',
          title: 'Trader Tax Status (TTS)',
          description: 'The IRS criteria for qualifying as a trader for tax purposes rather than an investor. What TTS enables (business expense deductions, Section 475 election) and the requirements to qualify.',
          estimatedMinutes: 25,
          difficultyLevel: 3,
          conceptTags: ['tax', 'trader-tax-status', 'tts', 'business-expenses', 'section-475'],
          platformActions: [],
          quiz: [
            { question: 'Trader Tax Status (TTS) primarily benefits traders by:', options: ['A: Eliminating all capital gains taxes', 'B: Allowing business expense deductions and potential Section 475 mark-to-market election', 'C: Reducing self-employment tax to zero', 'D: Automatically qualifying for a home office deduction'], correctId: 'B', explanation: 'TTS is determined by the IRS based on trading frequency, volume, and intent. A tax professional should evaluate your specific situation.' },
          ],
        },
        {
          slug: 'business-quarterly-taxes',
          title: 'Quarterly Estimated Taxes',
          description: 'Trading income is not withheld. You owe quarterly estimated tax payments to avoid penalties. How to calculate them, when they are due, and how Tax Wallet helps you stay on track.',
          estimatedMinutes: 20,
          difficultyLevel: 2,
          conceptTags: ['tax', 'estimated-taxes', 'quarterly', 'safe-harbor', 'tax-planning'],
          platformActions: [
            {
              type: 'TAX_WALLET_ACTION',
              title: 'Review Your Tax Reserve in Tax Wallet',
              description: 'In Tax Wallet, check your current estimated tax liability and your reserve balance. Is your reserve tracking your liability? If not, calculate what you need to set aside from upcoming income.',
              toolRoute: '/tax/wallet',
              toolContext: { task: 'quarterly-review' },
              requiredForCompletion: true,
            },
          ],
          quiz: [
            { question: 'US traders generally must pay quarterly estimated taxes by:', options: ['A: January 1, April 1, July 1, October 1', 'B: April 15, June 15, September 15, January 15 (following year)', 'C: Once per year on April 15', 'D: Only if total tax owed exceeds $100,000'], correctId: 'B' },
          ],
        },
      ],
    },
    {
      title: 'Entity Structures',
      lessons: [
        {
          slug: 'business-sole-prop',
          title: 'Sole Proprietorship: The Default and Its Limits',
          description: 'Most retail traders are sole proprietors by default. What that means for taxes, liability, and complexity — and when it makes sense to stay there.',
          estimatedMinutes: 18,
          difficultyLevel: 2,
          conceptTags: ['entity', 'sole-proprietorship', 'business-structure', 'liability'],
          platformActions: [],
          quiz: [],
        },
        {
          slug: 'business-llc',
          title: 'The LLC for Traders: Protection, Flexibility, and Pass-Through Tax',
          description: 'Limited liability, pass-through taxation, and operational flexibility. When an LLC makes sense for a trader and how to structure it correctly.',
          estimatedMinutes: 22,
          difficultyLevel: 3,
          conceptTags: ['entity', 'llc', 'liability-protection', 'pass-through', 'business-structure'],
          platformActions: [],
          quiz: [
            { question: 'A single-member LLC taxed as a disregarded entity:', options: ['A: Pays corporate income tax separately from the owner', 'B: Is treated as a pass-through — income and losses flow to the owner\'s personal return', 'C: Eliminates all self-employment tax', 'D: Automatically qualifies the owner for Trader Tax Status'], correctId: 'B' },
          ],
        },
      ],
    },
    {
      title: 'Capital Allocation',
      lessons: [
        {
          slug: 'business-capital-allocation',
          title: 'Allocating Capital Across Strategies and Accounts',
          description: 'How to divide trading capital between strategies, time frames, and account types (taxable, IRA, LLC). The allocation framework that reduces correlation and volatility of returns.',
          estimatedMinutes: 25,
          difficultyLevel: 3,
          conceptTags: ['capital-allocation', 'portfolio', 'diversification', 'account-types', 'business'],
          platformActions: [
            {
              type: 'TRADE_PLANNER',
              title: 'Define Your Capital Allocation Framework',
              description: 'In the Trade Planner, document: what percentage of your trading capital is allocated to each strategy or time frame. What is your reasoning? What is the maximum drawdown you would tolerate in any single allocation before rebalancing?',
              toolRoute: '/terminal/plan',
              toolContext: { task: 'capital-allocation-framework' },
              requiredForCompletion: true,
            },
          ],
          quiz: [],
        },
      ],
    },
    {
      title: 'Banking & Credit',
      lessons: [
        {
          slug: 'business-banking-for-traders',
          title: 'Banking, Credit, and Building a Financial Foundation as a Trader',
          description: 'Self-employed income and how it affects credit applications. The accounts, credit products, and financial structures that support a professional trading business. Introduction to EdgeFlow Financial tools.',
          estimatedMinutes: 22,
          difficultyLevel: 2,
          conceptTags: ['banking', 'credit', 'self-employed', 'financial-foundation', 'edgeflow-financial'],
          platformActions: [],
          quiz: [],
        },
      ],
    },
    {
      title: 'Retirement Planning',
      lessons: [
        {
          slug: 'business-retirement-solo-401k',
          title: 'Solo 401(k) and SEP IRA for Self-Employed Traders',
          description: 'The two most powerful retirement accounts for self-employed traders. Contribution limits, the tax advantages of each, and the Solo 401k\'s ability to shelter substantially more than a SEP IRA.',
          estimatedMinutes: 25,
          difficultyLevel: 3,
          conceptTags: ['retirement', 'solo-401k', 'sep-ira', 'tax-advantaged', 'self-employed'],
          platformActions: [],
          quiz: [
            { question: 'The Solo 401(k) allows higher contributions than a SEP IRA for many traders because:', options: ['A: It is government-subsidized for traders specifically', 'B: It allows both employee (elective deferral) and employer (profit sharing) contributions, enabling higher total contributions', 'C: It has no income limit', 'D: Contributions are taxed at a lower rate'], correctId: 'B' },
          ],
        },
        {
          slug: 'business-financial-statement-advanced',
          title: 'Advanced Financial Statement Analysis for Trader Decisions',
          description: 'Using 10-K and 10-Q filings beyond the income statement. Segment reporting, footnotes, guidance language, what CFOs say vs what the numbers show. For earnings strategies and sector analysis.',
          estimatedMinutes: 30,
          difficultyLevel: 4,
          conceptTags: ['fundamentals', 'financial-analysis', '10-k', '10-q', 'advanced', 'earnings', 'sector-analysis'],
          platformActions: [
            {
              type: 'MARKET_ANALYSIS',
              title: 'Read a 10-Q and Identify What the Press Release Left Out',
              description: 'Pull the most recent 10-Q for a major company (AAPL, MSFT, NVDA). Find one material disclosure in the footnotes or segment reporting that was not mentioned in the earnings press release. Document why it matters for the stock.',
              toolRoute: '/terminal',
              toolContext: { task: '10q-footnote-analysis' },
              requiredForCompletion: true,
            },
          ],
          quiz: [
            { question: 'The most important section of a 10-K for identifying risk that the company has disclosed but not emphasized is:', options: ['A: The cover page', 'B: The CEO letter to shareholders', 'C: The Risk Factors section (Item 1A) and footnotes to financial statements', 'D: The auditor\'s report'], correctId: 'C' },
          ],
        },
      ],
    },
    {
      title: 'Risk of Ruin & Long-Term Wealth',
      lessons: [
        {
          slug: 'business-risk-of-ruin',
          title: 'Risk of Ruin: The Math You Cannot Ignore',
          description: 'Risk of ruin is the probability of losing all trading capital. How position size and win rate interact to determine this probability. Why small sizing errors compound into catastrophic outcomes.',
          estimatedMinutes: 28,
          difficultyLevel: 3,
          conceptTags: ['risk-of-ruin', 'position-sizing', 'probability', 'mathematics', 'capital-preservation'],
          platformActions: [],
          quiz: [
            { question: 'Risk of ruin increases most dramatically when:', options: ['A: You trade a diversified portfolio of strategies', 'B: Position size is too large relative to account equity combined with a declining win rate', 'C: You reduce the number of trades per day', 'D: You only trade high-IV environments'], correctId: 'B' },
          ],
        },
        {
          slug: 'business-long-term-wealth',
          title: 'Building Long-Term Wealth Alongside Trading Income',
          description: 'Trading income vs investment income. Not re-risking all profits back into trading. The wealth-building framework that moves trading profits into lasting financial security.',
          estimatedMinutes: 25,
          difficultyLevel: 2,
          conceptTags: ['wealth-building', 'long-term', 'financial-planning', 'trading-income', 'investment'],
          platformActions: [
            {
              type: 'AI_COACH_ACTION',
              title: 'Build Your Wealth Allocation Framework with AI Coach',
              description: 'Ask AI Coach: "I want to use a percentage of my monthly trading income for long-term wealth building. What is the framework for deciding how to allocate between reinvesting in my trading business, retirement accounts, and other investments?" Apply the framework to your current situation.',
              toolRoute: '/terminal/coach',
              toolContext: { mode: 'wealth-planning' },
              requiredForCompletion: true,
            },
          ],
          quiz: [],
        },
      ],
    },
  ],
};

// ---------------------------------------------------------------------------
// Shared seed runner
// ---------------------------------------------------------------------------

async function seedSchool(schoolData: typeof S3_LESSONS) {
  const school = await db.academySchool.findUnique({ where: { slug: schoolData.school } });
  if (!school) { console.warn(`School ${schoolData.school} not found — skipping`); return; }

  let totalLessons = 0, totalActions = 0, totalQuestions = 0;
  console.log(`\nSchool: ${school.title}`);

  for (const modDef of schoolData.modules) {
    const mod = await db.academyModule.findFirst({ where: { schoolId: school.id, title: modDef.title } });
    if (!mod) { console.warn(`  ! Module "${modDef.title}" not found`); continue; }
    console.log(`  Module: ${modDef.title}`);

    for (let li = 0; li < modDef.lessons.length; li++) {
      const l = modDef.lessons[li];
      const schoolSlug = String(schoolData.school);
      const description =
        schoolSlug === 'PROFESSIONAL_BUSINESS'
          ? `${l.description} ${PROFESSIONAL_BUSINESS_DISCLOSURE}`
          : l.description;
      const lesson = await db.academyLesson.upsert({
        where: { slug: l.slug },
        update: { title: l.title, description, estimatedMinutes: l.estimatedMinutes, difficultyLevel: l.difficultyLevel, conceptTags: l.conceptTags, sortOrder: li + 1, isPublished: false },
        create: { moduleId: mod.id, slug: l.slug, title: l.title, description, estimatedMinutes: l.estimatedMinutes, difficultyLevel: l.difficultyLevel, conceptTags: l.conceptTags, sortOrder: li + 1, isPublished: false },
      });

      for (let ai = 0; ai < l.platformActions.length; ai++) {
        const a = l.platformActions[ai];
        await db.lessonPlatformAction.upsert({
          where: { id: `${lesson.id}-action-${ai}` },
          update: { ...a, toolContext: a.toolContext as any, sortOrder: ai },
          create: { id: `${lesson.id}-action-${ai}`, lessonId: lesson.id, ...a, toolContext: a.toolContext as any, sortOrder: ai },
        });
        totalActions++;
      }

      for (let qi = 0; qi < l.quiz.length; qi++) {
        const q = l.quiz[qi];
        const options = q.options.map((o: string) => ({ id: o.split(':')[0].trim(), text: o.split(':')[1].trim() }));
        await db.quizQuestion.upsert({
          where: { id: `${lesson.id}-q-${qi}` },
          update: { question: q.question, options, correctIds: [q.correctId], explanation: (q as any).explanation ?? null, sortOrder: qi },
          create: { id: `${lesson.id}-q-${qi}`, lessonId: lesson.id, question: q.question, options, correctIds: [q.correctId], explanation: (q as any).explanation ?? null, sortOrder: qi, points: 1 },
        });
        totalQuestions++;
      }

      console.log(`    ✓ ${l.title}`);
      totalLessons++;
    }
  }

  return { totalLessons, totalActions, totalQuestions };
}

async function main() {
  console.log('Seeding Schools 3–6 lessons...');

  for (const school of [S3_LESSONS, S4_LESSONS, S5_LESSONS, S6_LESSONS]) {
    await seedSchool(school as any);
  }

  const totalLessons = await db.academyLesson.count();
  const totalActions = await db.lessonPlatformAction.count();
  const totalQuestions = await db.quizQuestion.count();

  console.log(`\nFinal totals across all schools:`);
  console.log(`  ${totalLessons} lessons`);
  console.log(`  ${totalActions} platform actions`);
  console.log(`  ${totalQuestions} quiz questions`);
  console.log('\nAcademy curriculum is fully seeded.');
  console.log('Next: set isPublished = true on any school/module/lesson to make it visible to users.');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
