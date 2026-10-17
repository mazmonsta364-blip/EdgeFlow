/**
 * EdgeFlow Trading Academy™
 * School 2 — Professional Options Trading
 * Complete lesson plans for all 12 modules
 *
 * node --experimental-strip-types prisma/seed-academy-s2-options.ts
 */
import 'dotenv/config';
import { prisma } from '../src/lib/db/client.ts';

const db = prisma as any;

const SCHOOL_SLUG = 'OPTIONS_TRADING';

const MODULES_WITH_LESSONS = [
  {
    title: 'Options Pricing & Theory',
    lessons: [
      {
        slug: 'options-pricing-black-scholes',
        title: 'How Options Are Priced: Black-Scholes and Beyond',
        description: 'The five inputs to options pricing — stock price, strike, time to expiration, volatility, and interest rate. What Black-Scholes tells us and what its limitations are in practice.',
        estimatedMinutes: 25,
        difficultyLevel: 2,
        conceptTags: ['options-pricing', 'black-scholes', 'pricing-model', 'theoretical-value'],
        platformActions: [
          {
            type: 'OPTIONS_PLANNER',
            title: 'Price an Option Manually, Then Verify',
            description: 'Using the Options Planner, compare the platform\'s theoretical value for an ATM option to the current market price. Note the difference and ask AI Coach why the two diverge.',
            toolRoute: '/terminal/options',
            toolContext: { task: 'theoretical-value-comparison', mode: 'education' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'All else equal, which will have a higher premium — an option expiring in 60 days or one expiring in 30 days?', options: ['A: 30 days', 'B: 60 days', 'C: They will be priced the same', 'D: It depends on the strike'], correctId: 'B', explanation: 'More time = more opportunity for the underlying to move = more premium. Time value decays as expiration approaches.' },
        ],
      },
      {
        slug: 'options-pricing-iv-what-it-is',
        title: 'Implied Volatility: What the Market Is Saying',
        description: 'IV is the market\'s consensus forecast of future volatility, backed out from the current option price. Why IV is more important than historical volatility for options trading.',
        estimatedMinutes: 22,
        difficultyLevel: 2,
        conceptTags: ['implied-volatility', 'iv', 'volatility', 'vix', 'market-forecast'],
        platformActions: [],
        quiz: [
          { question: 'Implied volatility is best described as:', options: ['A: How much a stock has moved in the past year', 'B: The market\'s consensus expectation of future price movement embedded in the current option price', 'C: The annualized standard deviation of historical returns', 'D: The gap between the bid and ask on an option'], correctId: 'B' },
        ],
      },
      {
        slug: 'options-pricing-iv-rank',
        title: 'IV Rank and IV Percentile: Knowing When Premium Is Cheap or Expensive',
        description: 'IVR tells you where current IV sits relative to its 52-week range. IVP tells you what percentage of the past year had lower IV. Why selling premium when IVR is high is a statistical edge.',
        estimatedMinutes: 20,
        difficultyLevel: 2,
        conceptTags: ['iv-rank', 'iv-percentile', 'ivr', 'ivp', 'premium-selling', 'volatility'],
        platformActions: [
          {
            type: 'OPTIONS_PLANNER',
            title: 'Find High-IVR Candidates',
            description: 'In the Options Planner, filter for tickers where IVR is above 50. Pick one and note: what is happening with the stock that might explain elevated IV? Is there a news event or earnings coming?',
            toolRoute: '/terminal/options',
            toolContext: { task: 'ivr-scan', filter: { ivr_min: 50 } },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'A stock has a 52-week IV range of 20% to 80%. Current IV is 70%. IV Rank is approximately:', options: ['A: 70%', 'B: 83%', 'C: 50%', 'D: 30%'], correctId: 'B', explanation: 'IVR = (current IV - 52w low) / (52w high - 52w low) = (70-20)/(80-20) = 50/60 ≈ 83%. Premium is expensive relative to its history.' },
        ],
      },
    ],
  },
  {
    title: 'The Greeks',
    lessons: [
      {
        slug: 'greeks-delta',
        title: 'Delta: Directional Exposure and the Probability Shortcut',
        description: 'Delta as rate of change in option price per $1 move in the underlying. Delta as an approximate probability of finishing in the money. Positive and negative delta positions.',
        estimatedMinutes: 25,
        difficultyLevel: 2,
        conceptTags: ['greeks', 'delta', 'directional-exposure', 'probability', 'hedging'],
        platformActions: [
          {
            type: 'AI_COACH_ACTION',
            title: 'Ask AI Coach to Analyze Your Position Delta',
            description: 'Set up a hypothetical options position in the platform and ask AI Coach to calculate and explain your total position delta. What would a $5 move in the underlying do to your P&L?',
            toolRoute: '/terminal/coach',
            toolContext: { mode: 'greeks-analysis', greek: 'delta' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'A call option has a delta of 0.40. The stock moves up $2. The option price will approximately:', options: ['A: Increase by $0.40', 'B: Increase by $0.80', 'C: Increase by $2.00', 'D: Decrease by $0.80'], correctId: 'B', explanation: 'Delta × price change = 0.40 × $2 = $0.80 increase. Remember options control 100 shares, so that\'s $80 per contract.' },
          { question: 'A short put has a delta of -0.30. Your overall position delta is:', options: ['A: -0.30', 'B: +0.30', 'C: 0', 'D: Cannot be determined'], correctId: 'B', explanation: 'A short put has negative delta when long, but short the put reverses the sign: short put delta = +0.30, meaning you profit if the stock rises.' },
        ],
      },
      {
        slug: 'greeks-gamma',
        title: 'Gamma: Why Your Delta Changes and Why It Matters Near Expiration',
        description: 'Gamma measures how fast delta changes. Why gamma is highest for ATM options near expiration. Long gamma vs short gamma and the different risk profiles.',
        estimatedMinutes: 22,
        difficultyLevel: 3,
        conceptTags: ['greeks', 'gamma', 'gamma-risk', 'expiration', 'dte'],
        platformActions: [],
        quiz: [
          { question: 'Gamma risk is highest for:', options: ['A: Deep in-the-money options with 60+ days to expiration', 'B: At-the-money options close to expiration', 'C: Far out-of-the-money options regardless of expiration', 'D: Options on low-volatility underlyings'], correctId: 'B', explanation: 'ATM options near expiration have the highest gamma — a small move in the underlying creates a large change in delta, making short-gamma positions dangerous in 0DTE and near-expiration trading.' },
        ],
      },
      {
        slug: 'greeks-theta',
        title: 'Theta: Time Decay as Income',
        description: 'Theta is the daily decay in an option\'s time value. Why theta accelerates in the final 30 days. The relationship between theta and the passage of time for premium sellers.',
        estimatedMinutes: 20,
        difficultyLevel: 2,
        conceptTags: ['greeks', 'theta', 'time-decay', 'premium-selling', 'theta-positive'],
        platformActions: [
          {
            type: 'OPTIONS_PLANNER',
            title: 'Observe Theta on Your Position',
            description: 'In the Options Planner, build an iron condor and look at the position\'s total theta. If the position were held until tomorrow with no price move, what is the expected P&L from theta alone?',
            toolRoute: '/terminal/options',
            toolContext: { strategy: 'IRON_CONDOR', task: 'theta-analysis' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'A position has a theta of -$15 per day. This means:', options: ['A: The position gains $15 per day from time passing', 'B: The position loses $15 per day from time passing, assuming no other changes', 'C: The position will expire worthless in 15 days', 'D: The position has 15 days to expiration'], correctId: 'B', explanation: 'Negative theta means you are long options (paying for time that decays). Positive theta means you sold options and collect that decay.' },
        ],
      },
      {
        slug: 'greeks-vega',
        title: 'Vega: Your Exposure to Volatility Changes',
        description: 'Vega measures how much an option\'s value changes per 1% change in implied volatility. Why IV expansion hurts short premium strategies and helps long premium strategies.',
        estimatedMinutes: 20,
        difficultyLevel: 3,
        conceptTags: ['greeks', 'vega', 'implied-volatility', 'volatility-exposure', 'vega-risk'],
        platformActions: [],
        quiz: [
          { question: 'You sold an iron condor. IV jumps 10 points. Your position will most likely:', options: ['A: Profit — higher IV means more premium collected', 'B: Lose — the options you sold are now worth more, hurting your short position', 'C: Be unaffected — iron condors are vega-neutral', 'D: Auto-expire since IV exceeded strike distance'], correctId: 'B', explanation: 'Short premium strategies are short vega. When IV rises, the value of short options increases, which hurts the position.' },
        ],
      },
      {
        slug: 'greeks-putting-together',
        title: 'Reading a Position\'s Full Greek Profile',
        description: 'Portfolio-level Greeks: total delta, total gamma, total theta, total vega. How to read your overall exposure across multiple positions and what adjustments to make.',
        estimatedMinutes: 25,
        difficultyLevel: 3,
        conceptTags: ['greeks', 'portfolio-greeks', 'position-management', 'greek-profile'],
        platformActions: [
          {
            type: 'AI_COACH_ACTION',
            title: 'Get a Full Greek Analysis of a Multi-Leg Position',
            description: 'Build a two-position portfolio in the Options Planner (e.g., an iron condor on SPY and a covered call on a stock). Ask AI Coach to summarize your total portfolio Greek exposure and identify your biggest risk.',
            toolRoute: '/terminal/coach',
            toolContext: { mode: 'greek-portfolio-analysis' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'A portfolio with high positive theta and high negative vega suggests:', options: ['A: A long premium position betting on big moves', 'B: A short premium position that profits from time decay and falling IV', 'C: A delta-neutral hedged position', 'D: An earnings play designed for a large move'], correctId: 'B' },
        ],
      },
    ],
  },
  {
    title: 'Volatility & IV',
    lessons: [
      {
        slug: 'volatility-historical-vs-implied',
        title: 'Historical Volatility vs Implied Volatility',
        description: 'HV measures what the stock has done. IV measures what the market expects it to do. The relationship between the two — and why the spread creates opportunities.',
        estimatedMinutes: 22,
        difficultyLevel: 2,
        conceptTags: ['volatility', 'historical-volatility', 'implied-volatility', 'iv-hv-spread'],
        platformActions: [],
        quiz: [
          { question: 'Implied volatility is consistently higher than historical volatility on average because:', options: ['A: Options market makers price in a risk premium for bearing uncertainty', 'B: Historical volatility calculations are always understated', 'C: Options buyers are irrational', 'D: The VIX artificially inflates IV'], correctId: 'A', explanation: 'This is known as the volatility risk premium — one of the core statistical edges underlying premium-selling strategies.' },
        ],
      },
      {
        slug: 'volatility-vix',
        title: 'The VIX: Fear Gauge and Hedging Tool',
        description: 'How the VIX is calculated, what it measures, and what VIX levels historically have meant for the market. VIX as a contrarian indicator.',
        estimatedMinutes: 18,
        difficultyLevel: 2,
        conceptTags: ['volatility', 'vix', 'fear-gauge', 'market-sentiment'],
        platformActions: [
          {
            type: 'AI_COACH_ACTION',
            title: 'Ask AI Coach: What Does the Current VIX Level Mean?',
            description: 'Open AI Coach and ask: "The VIX is at [current level]. What does this historically suggest about near-term market conditions and premium pricing?" Note the context.',
            toolRoute: '/terminal/coach',
            toolContext: { mode: 'education', topic: 'vix-interpretation' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'A VIX reading of 40 (very high) historically suggests:', options: ['A: Very calm markets with limited opportunity', 'B: Elevated fear and expensive options premiums — often near market bottoms', 'C: A guaranteed market crash within 30 days', 'D: Low opportunity for premium sellers'], correctId: 'B' },
        ],
      },
      {
        slug: 'volatility-skew',
        title: 'Volatility Skew and the Smile',
        description: 'Why puts on the same underlying with the same expiration have higher IV than calls. The volatility skew, what drives it, and how to use skew in strategy selection.',
        estimatedMinutes: 25,
        difficultyLevel: 3,
        conceptTags: ['volatility', 'skew', 'put-skew', 'volatility-smile', 'strategy-selection'],
        platformActions: [],
        quiz: [
          { question: 'Put options typically have higher IV than equidistant calls because:', options: ['A: Puts are more liquid than calls', 'B: Investors and institutions buy puts for portfolio protection, creating higher demand and therefore higher IV on the put side', 'C: The exchange sets put IV higher by regulation', 'D: Puts have longer expirations on average'], correctId: 'B' },
        ],
      },
    ],
  },
  {
    title: 'Debit Spreads',
    lessons: [
      {
        slug: 'debit-spreads-bull-call',
        title: 'The Bull Call Spread',
        description: 'Buy a lower strike call, sell a higher strike call. Defined risk and defined reward. When to use it instead of a long call, and how to choose strikes and expiration.',
        estimatedMinutes: 25,
        difficultyLevel: 2,
        conceptTags: ['spreads', 'debit-spread', 'bull-call-spread', 'defined-risk', 'vertical-spread'],
        platformActions: [
          {
            type: 'OPTIONS_PLANNER',
            title: 'Structure a Bull Call Spread',
            description: 'In the Options Planner, build a bull call spread on a ticker you think is going higher. Document your max loss, max profit, breakeven, and probability of profit. Do not execute — this is a planning exercise.',
            toolRoute: '/terminal/options',
            toolContext: { strategy: 'BULL_CALL_SPREAD', task: 'structure-and-analyze' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'A bull call spread has a max profit when:', options: ['A: The stock falls below the lower strike', 'B: The stock rises above the higher strike at expiration', 'C: IV increases significantly', 'D: The stock stays exactly at the lower strike'], correctId: 'B', explanation: 'Both legs are in the money at expiration — you get the full spread width as profit, minus the net debit paid.' },
        ],
      },
      {
        slug: 'debit-spreads-bear-put',
        title: 'The Bear Put Spread',
        description: 'Buy a higher strike put, sell a lower strike put. The bearish equivalent of the bull call. Strike selection for directional conviction vs premium reduction.',
        estimatedMinutes: 22,
        difficultyLevel: 2,
        conceptTags: ['spreads', 'debit-spread', 'bear-put-spread', 'bearish', 'vertical-spread'],
        platformActions: [
          {
            type: 'OPTIONS_PLANNER',
            title: 'Structure a Bear Put Spread',
            description: 'Build a bear put spread on any S&P-tracking ETF. Choose strikes that express a specific level of bearish conviction. Compare the cost to a long put on the same strike.',
            toolRoute: '/terminal/options',
            toolContext: { strategy: 'BEAR_PUT_SPREAD', task: 'structure-and-compare' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'Buying a bear put spread versus buying a single put at the same strike:', options: ['A: Has higher max loss but higher max profit', 'B: Costs less but caps your maximum gain', 'C: Has no difference — they are identical strategies', 'D: Requires less margin'], correctId: 'B' },
        ],
      },
    ],
  },
  {
    title: 'Credit Spreads',
    lessons: [
      {
        slug: 'credit-spreads-bull-put',
        title: 'The Bull Put Spread',
        description: 'Sell a higher strike put, buy a lower strike put. Collect a credit upfront. Max profit if the stock stays above your short strike. The most common first premium-selling strategy.',
        estimatedMinutes: 25,
        difficultyLevel: 2,
        conceptTags: ['spreads', 'credit-spread', 'bull-put-spread', 'premium-selling', 'defined-risk'],
        platformActions: [
          {
            type: 'OPTIONS_PLANNER',
            title: 'Structure a Bull Put Spread with Positive Expected Value',
            description: 'In the Options Planner, find a bull put spread on SPY or QQQ where your short strike is at or below a key support level and probability of profit is above 70%. Analyze the risk/reward.',
            toolRoute: '/terminal/options',
            toolContext: { strategy: 'BULL_PUT_SPREAD', ticker: 'SPY', task: 'ev-analysis' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'In a bull put spread, the maximum profit occurs when:', options: ['A: The stock falls to the short put strike', 'B: The stock remains above the short put strike at expiration', 'C: IV increases after trade entry', 'D: You close the position early at max loss'], correctId: 'B' },
          { question: 'The break-even of a bull put spread is:', options: ['A: The short strike price', 'B: The long strike price', 'C: Short strike minus the credit received', 'D: Short strike plus the credit received'], correctId: 'C' },
        ],
      },
      {
        slug: 'credit-spreads-bear-call',
        title: 'The Bear Call Spread',
        description: 'Sell a lower strike call, buy a higher strike call. The bearish version of the credit spread. Using resistance levels for strike selection.',
        estimatedMinutes: 22,
        difficultyLevel: 2,
        conceptTags: ['spreads', 'credit-spread', 'bear-call-spread', 'resistance', 'premium-selling'],
        platformActions: [
          {
            type: 'OPTIONS_PLANNER',
            title: 'Place a Bear Call Spread Above Key Resistance',
            description: 'Identify a resistance level on any index ETF. Structure a bear call spread with your short strike just above that resistance. Document why that level is significant.',
            toolRoute: '/terminal/options',
            toolContext: { strategy: 'BEAR_CALL_SPREAD', task: 'resistance-based-entry' },
            requiredForCompletion: true,
          },
        ],
        quiz: [],
      },
    ],
  },
  {
    title: 'Iron Condors',
    lessons: [
      {
        slug: 'iron-condor-mechanics',
        title: 'Iron Condor Mechanics: Selling Both Sides',
        description: 'Combining a bull put spread and a bear call spread. The profit zone, wings, and premium collected. Why iron condors work when IV is high and the market is rangebound.',
        estimatedMinutes: 28,
        difficultyLevel: 3,
        conceptTags: ['iron-condor', 'neutral-strategy', 'premium-selling', 'range-bound', 'defined-risk'],
        platformActions: [
          {
            type: 'OPTIONS_PLANNER',
            title: 'Build Your First Iron Condor',
            description: 'In the Options Planner, build a 30-45 DTE iron condor on SPY. Set strikes so both short options are approximately 0.16 delta. Review: max profit, max loss, breakevens, current probability of profit, and position theta.',
            toolRoute: '/terminal/options',
            toolContext: { strategy: 'IRON_CONDOR', ticker: 'SPY', dte_target: 45, delta_target: 0.16 },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'An iron condor profits when:', options: ['A: The underlying makes a large directional move', 'B: IV increases significantly', 'C: The underlying stays within the short strike range at expiration', 'D: The underlying moves exactly to one short strike'], correctId: 'C' },
          { question: 'The maximum profit on an iron condor is:', options: ['A: The width of one spread', 'B: The total credit received when both spreads expire worthless', 'C: Unlimited if the stock stays flat', 'D: The width of both spreads combined'], correctId: 'B' },
        ],
      },
      {
        slug: 'iron-condor-management',
        title: 'Managing an Iron Condor: Defense, Adjustment, and Exit',
        description: 'When to take profit early (50% of credit is standard). How to defend a threatened wing — rolling, closing the untested side, converting to an iron fly. When to just take the loss. Pin risk matters near expiration on stock and ETF iron condors: if the underlying closes near a short strike, assignment may not be known until after hours, leaving unexpected share exposure into the next session. Experienced traders usually close or adjust short equity/ETF options before expiration day. Cash-settled SPX-style condors do not carry the same share-delivery risk, which is why they can often be managed closer to expiration.',
        estimatedMinutes: 30,
        difficultyLevel: 3,
        conceptTags: ['iron-condor', 'position-management', 'rolling', 'adjustments', 'profit-taking'],
        platformActions: [
          {
            type: 'AI_COACH_ACTION',
            title: 'Ask AI Coach to Walk Through an Adjustment Decision',
            description: 'Present AI Coach with this scenario: "My iron condor on SPY has the call side tested — stock rallied into my short call. I have 15 days left and am sitting at 80% of max loss. Walk me through my options." Evaluate the suggestions.',
            toolRoute: '/terminal/coach',
            toolContext: { mode: 'position-management', strategy: 'IRON_CONDOR', scenario: 'call-side-threatened' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'The most common iron condor profit target is closing at:', options: ['A: 100% of max profit (hold to expiration)', 'B: 25% of the credit received', 'C: 50% of the credit received', 'D: 75% of the credit received'], correctId: 'C', explanation: 'Closing at 50% profit captures the meat of the trade while reducing time spent in the market and gamma risk as expiration approaches.' },
        ],
      },
    ],
  },
  {
    title: 'Butterflies',
    lessons: [
      {
        slug: 'butterfly-standard',
        title: 'The Standard Butterfly: Pinning the Strike',
        description: 'Buy a lower strike, sell two middle strikes, buy a higher strike. Max profit when the underlying pins exactly at the middle strike. When to use butterflies vs iron condors.',
        estimatedMinutes: 25,
        difficultyLevel: 3,
        conceptTags: ['butterfly', 'neutral-strategy', 'low-cost-debit', 'pin-risk'],
        platformActions: [
          {
            type: 'OPTIONS_PLANNER',
            title: 'Build a Butterfly at a Key Level',
            description: 'In the Options Planner, build a call butterfly centered on a key technical level (a round number or recent high). Analyze the probability of the stock pinning near that strike by your chosen expiration.',
            toolRoute: '/terminal/options',
            toolContext: { strategy: 'BUTTERFLY', task: 'key-level-entry' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'A butterfly spread compared to an iron condor:', options: ['A: Has a wider profit zone but higher cost', 'B: Has a narrower profit zone but is a low-cost debit strategy with higher max reward if the stock pins', 'C: Has identical risk/reward profiles', 'D: Can only be entered with equal-width wings'], correctId: 'B' },
        ],
      },
      {
        slug: 'butterfly-broken-wing',
        title: 'The Broken Wing Butterfly: Creating a Directional Bias and Potential Credit',
        description: 'Making the wings unequal creates a directional lean. A BWB can often be entered for a credit, meaning you profit even if your directional thesis is wrong.',
        estimatedMinutes: 28,
        difficultyLevel: 4,
        conceptTags: ['broken-wing-butterfly', 'bwb', 'directional-bias', 'credit', 'advanced-strategies'],
        platformActions: [
          {
            type: 'OPTIONS_PLANNER',
            title: 'Structure a Broken Wing Butterfly for a Credit',
            description: 'In the Options Planner, build a call BWB where the upper wing is wider than the lower wing, targeting a net credit. Verify: in what scenarios do you lose money, and in what scenarios do you profit even if wrong on direction?',
            toolRoute: '/terminal/options',
            toolContext: { strategy: 'BROKEN_WING_BUTTERFLY', task: 'credit-entry' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'A call broken wing butterfly entered for a credit means:', options: ['A: You borrowed money to enter the trade', 'B: You collect premium upfront and profit even if the stock falls, as long as IV does not spike', 'C: The trade has unlimited upside', 'D: Both wings are equal width'], correctId: 'B' },
        ],
      },
    ],
  },
  {
    title: 'Calendar & Diagonal Spreads',
    lessons: [
      {
        slug: 'calendar-spread-mechanics',
        title: 'Calendar Spreads: Trading Time Differential',
        description: 'Sell a near-term option, buy the same strike in a later expiration. Front-month decays faster. Maximum profit when the underlying is near the strike at front expiration.',
        estimatedMinutes: 25,
        difficultyLevel: 3,
        conceptTags: ['calendar-spread', 'time-spread', 'horizontal-spread', 'theta', 'dte'],
        platformActions: [
          {
            type: 'OPTIONS_PLANNER',
            title: 'Compare Theta Between Front and Back Month',
            description: 'In the Options Planner, build a calendar spread. Compare the theta of the front-month option vs the back-month option at the same strike. How does theta differential change as the front expiration approaches?',
            toolRoute: '/terminal/options',
            toolContext: { strategy: 'CALENDAR', task: 'theta-differential-analysis' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'A calendar spread profits primarily from:', options: ['A: A large directional move in either direction', 'B: The front-month option decaying faster than the back-month near the short strike', 'C: An increase in the underlying above the strike', 'D: A decrease in implied volatility in the back month'], correctId: 'B' },
        ],
      },
      {
        slug: 'diagonal-spread',
        title: 'Diagonal Spreads: Combining Direction and Time',
        description: 'Sell a near-term option and buy a longer-dated different strike. The poor man\'s covered call. How to roll the short leg repeatedly for income against a long-dated position.',
        estimatedMinutes: 25,
        difficultyLevel: 3,
        conceptTags: ['diagonal-spread', 'pmcc', 'poor-mans-covered-call', 'rolling', 'leaps'],
        platformActions: [],
        quiz: [
          { question: 'A "poor man\'s covered call" uses:', options: ['A: Shares of stock plus a short call', 'B: A deep ITM long-dated call (often a LEAP) plus a short near-term call at a higher strike', 'C: A put spread to simulate owning stock', 'D: Two short calls at different strikes'], correctId: 'B' },
        ],
      },
    ],
  },
  {
    title: 'Ratio Spreads & Broken Wing Butterflies',
    lessons: [
      {
        slug: 'ratio-spread',
        title: 'Ratio Spreads: Getting Paid to be Wrong',
        description: 'Buy one option, sell more than one option at a further strike. Net credit possible. The undefined-risk component — when and why it is acceptable.',
        estimatedMinutes: 28,
        difficultyLevel: 4,
        conceptTags: ['ratio-spread', 'back-spread', 'front-spread', 'undefined-risk', 'advanced-strategies'],
        platformActions: [
          {
            type: 'AI_COACH_ACTION',
            title: 'Ask AI Coach to Explain Your Ratio Spread Risk',
            description: 'Build a 1x2 call ratio spread in the Options Planner. Then ask AI Coach to explain exactly where and how much you lose if the stock rallies past the short strikes. Make sure you fully understand the risk before moving on.',
            toolRoute: '/terminal/coach',
            toolContext: { mode: 'risk-analysis', strategy: 'RATIO_SPREAD' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'A 1x2 call ratio spread (buy 1 call, sell 2 calls at a higher strike) has:', options: ['A: Defined risk in all scenarios', 'B: Defined max profit but potentially undefined loss if the stock rallies far above the short strikes', 'C: No profit potential', 'D: The same risk profile as an iron condor'], correctId: 'B' },
        ],
      },
    ],
  },
  {
    title: '0DTE Trading',
    lessons: [
      {
        slug: '0dte-mechanics-and-risks',
        title: '0DTE Options: The Rules Are Different',
        description: 'Zero-days-to-expiration options have compressed time and explosive gamma. Why the strategies that work at 45 DTE can be catastrophic at 0DTE. The unique opportunity and unique danger.',
        estimatedMinutes: 30,
        difficultyLevel: 4,
        conceptTags: ['0dte', 'zero-dte', 'gamma', 'expiration', 'intraday-options', 'risk'],
        platformActions: [
          {
            type: 'MENTAL_EDGE_REVIEW',
            title: 'Set Your 0DTE Rules Before You Trade',
            description: 'Before trading 0DTE, define your rules in writing via Mental Edge: max position size, max daily loss, time windows when you will and will not trade, and what circumstances cause you to stop. Review them after every 0DTE session.',
            toolRoute: '/mental-edge/rules',
            toolContext: { category: '0dte-trading-rules' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'The primary risk that makes 0DTE different from standard options is:', options: ['A: Higher commissions per trade', 'B: Explosive gamma near expiration — small moves create large, rapid delta changes', 'C: Lower liquidity than monthly options', 'D: Limited profit potential on the upside'], correctId: 'B' },
        ],
      },
      {
        slug: '0dte-strategies',
        title: '0DTE Strategies: Credit Spreads, Butterflies, and Iron Condors',
        description: 'Which standard structures work at 0DTE and which do not. The compressed timeline for position management. Taking profit fast — 25% is often the right target at 0DTE.',
        estimatedMinutes: 28,
        difficultyLevel: 4,
        conceptTags: ['0dte', 'zero-dte', 'intraday', 'credit-spreads', 'profit-targets', 'position-management'],
        platformActions: [
          {
            type: 'PAPER_TRADE',
            title: 'Paper Trade a 0DTE Credit Spread',
            description: 'On a day with normal market conditions, paper trade one 0DTE credit spread on SPY or QQQ. Follow your entry rules, set your profit target and stop before entering, and close the position — do not let it go to expiration. Log the result and what you observed.',
            toolRoute: '/terminal/paper',
            toolContext: { task: '0dte-credit-spread', underlying: 'SPY' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'A reasonable profit target for a 0DTE credit spread is:', options: ['A: 100% — hold to expiration', 'B: 75% of the credit', 'C: 25% of the credit, taken quickly before gamma works against you', 'D: 0% — 0DTE spreads should always be taken to expiration'], correctId: 'C', explanation: '0DTE positions must be managed actively. Gamma moves quickly and what looks like a profit can reverse in minutes.' },
        ],
      },
    ],
  },
  {
    title: 'Earnings Strategies',
    lessons: [
      {
        slug: 'earnings-reading-statements-for-trade',
        title: 'Using Financial Statements to Set Earnings Expectations',
        description: 'How to read the income statement, guidance history, and analyst estimates before an earnings trade. Revenue growth trend, margin trend, beat/miss history, and what the stock historically does after.',
        estimatedMinutes: 28,
        difficultyLevel: 3,
        conceptTags: ['earnings', 'fundamentals', 'income-statement', 'guidance', 'financial-analysis', 'earnings-play'],
        platformActions: [
          {
            type: 'MARKET_ANALYSIS',
            title: 'Build an Earnings Research Template',
            description: 'For any upcoming earnings report, research: (1) expected EPS and revenue vs last quarter, (2) the stock\'s average post-earnings move over the last 8 quarters, (3) current IV rank vs pre-earnings norm. Document your findings and what options strategy that analysis suggests.',
            toolRoute: '/terminal',
            toolContext: { task: 'earnings-pre-analysis' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'A stock has beaten EPS estimates for 6 straight quarters and rallied after 5 of them. Going into next earnings, you should:', options: ['A: Automatically assume it will beat and rally again', 'B: Use history as context but still analyze current IV, expected move, and guidance risk before committing', 'C: Avoid trading it entirely because the pattern is too obvious', 'D: Only trade the stock the day after earnings when direction is known'], correctId: 'B' },
        ],
      },
      {
        slug: 'earnings-iv-crush',
        title: 'IV Crush: The Earnings Options Seller\'s Edge',
        description: 'IV spikes before earnings then collapses immediately after the announcement. This systematic pattern is the edge behind earnings premium-selling strategies.',
        estimatedMinutes: 22,
        difficultyLevel: 3,
        conceptTags: ['earnings', 'iv-crush', 'implied-volatility', 'premium-selling', 'straddle'],
        platformActions: [],
        quiz: [
          { question: 'A stock moves 4% after earnings but you sold a straddle expecting a 3% move. You most likely:', options: ['A: Profit because IV crush partially offsets the directional loss', 'B: Lose money because the actual move exceeded the expected move', 'C: Break even because the premium collected equals the intrinsic value', 'D: Profit regardless because all straddles profit after earnings'], correctId: 'B', explanation: 'If the actual move exceeds the implied expected move (priced in by the straddle), the straddle seller loses despite IV crush.' },
        ],
      },
      {
        slug: 'earnings-strategy-selection',
        title: 'Choosing the Right Strategy for Each Earnings Setup',
        description: 'Short straddle for high IV / history of small moves. Iron condor for defined risk version. Long straddle for low IV / history of large moves. The decision framework.',
        estimatedMinutes: 25,
        difficultyLevel: 3,
        conceptTags: ['earnings', 'strategy-selection', 'straddle', 'iron-condor', 'long-premium', 'expected-move'],
        platformActions: [
          {
            type: 'OPTIONS_PLANNER',
            title: 'Structure an Earnings Trade with Full Analysis',
            description: 'Pick a real upcoming earnings event. In the Options Planner, build two structures — a short iron condor and a long straddle — on the same underlying. Compare breakevens, max P&L, and probability of profit for each. Choose one and document your reasoning.',
            toolRoute: '/terminal/options',
            toolContext: { task: 'earnings-strategy-comparison' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'A stock has a history of moving 12% on earnings and current IVR is 30 (low). The most appropriate strategy is:', options: ['A: Short iron condor to collect premium', 'B: Long straddle or strangle to capture the move with cheap premium', 'C: Bull call spread predicting higher', 'D: Selling a single put at the ATM strike'], correctId: 'B', explanation: 'Low IV + history of large moves = buy premium. The move is likely to exceed the cheap expected move priced in.' },
        ],
      },
    ],
  },
  {
    title: 'Portfolio Management',
    lessons: [
      {
        slug: 'portfolio-position-sizing',
        title: 'Position Sizing for an Options Portfolio',
        description: 'Risk per trade as a percentage of account. Concentration limits per underlying. How many concurrent positions is too many. The math of portfolio-level risk.',
        estimatedMinutes: 25,
        difficultyLevel: 3,
        conceptTags: ['portfolio-management', 'position-sizing', 'risk-management', 'concentration'],
        platformActions: [
          {
            type: 'TRADE_PLANNER',
            title: 'Define Your Portfolio-Level Rules',
            description: 'In the Trade Planner, document: (1) max % of account risked per trade, (2) max % in any single underlying, (3) max total number of concurrent positions. These are your rules — they should not change trade by trade.',
            toolRoute: '/terminal/plan',
            toolContext: { task: 'portfolio-rules-definition' },
            requiredForCompletion: true,
          },
        ],
        quiz: [
          { question: 'Risking 5% of a $50,000 account per trade means your maximum loss on any single position should be:', options: ['A: $5,000', 'B: $2,500', 'C: $500', 'D: $250'], correctId: 'B' },
        ],
      },
      {
        slug: 'portfolio-hedging',
        title: 'Portfolio Hedging with Options',
        description: 'Using long puts, put spreads, or VIX calls to hedge a portfolio of short premium positions. The cost of hedging vs the protection provided. The hedge vehicle matters: cash-settled index options such as SPX and NDX avoid assignment and pin risk, while physically-settled ETF or single-stock options can create share-delivery exposure. Underlying choice also affects tax treatment, so portfolio hedging should account for risk profile, settlement type, and after-tax impact.',
        estimatedMinutes: 25,
        difficultyLevel: 4,
        conceptTags: ['portfolio-management', 'hedging', 'tail-risk', 'long-puts', 'vix'],
        platformActions: [],
        quiz: [
          { question: 'The main trade-off of adding portfolio-level hedges is:', options: ['A: They guarantee you will not lose money', 'B: They cost premium, reducing your overall theta and profitability in normal conditions', 'C: They are only useful for equity options, not index options', 'D: They must be re-hedged every day'], correctId: 'B' },
        ],
      },
      {
        slug: 'portfolio-review-and-adjustment',
        title: 'The Weekly Portfolio Review: What to Check and When to Adjust',
        description: 'Portfolio-level Greeks, correlation across positions, positions approaching key dates (earnings, expiration), and the systematic adjustment process.',
        estimatedMinutes: 22,
        difficultyLevel: 3,
        conceptTags: ['portfolio-management', 'review-process', 'adjustment', 'weekly-review'],
        platformActions: [
          {
            type: 'AI_COACH_ACTION',
            title: 'Run a Weekly Portfolio Review with AI Coach',
            description: 'At the end of a trading week, open AI Coach and walk through your current positions. Ask it to identify your largest exposures, any positions with upcoming earnings or expiration, and what your aggregate Greek profile suggests about your biggest current risk.',
            toolRoute: '/terminal/coach',
            toolContext: { mode: 'portfolio-review', frequency: 'weekly' },
            requiredForCompletion: true,
          },
        ],
        quiz: [],
      },
    ],
  },
];

// Reuse the same seeding function as S1
async function main() {
  console.log('Seeding School 2 — Professional Options Trading...\n');

  const school = await db.academySchool.findUnique({ where: { slug: SCHOOL_SLUG } });
  if (!school) throw new Error('School not found. Run seed-academy.ts first.');

  let totalLessons = 0, totalActions = 0, totalQuestions = 0;

  for (const modDef of MODULES_WITH_LESSONS) {
    const mod = await db.academyModule.findFirst({
      where: { schoolId: school.id, title: modDef.title },
    });
    if (!mod) { console.warn(`  ! Module "${modDef.title}" not found`); continue; }
    console.log(`  Module: ${modDef.title}`);

    for (let li = 0; li < modDef.lessons.length; li++) {
      const l = modDef.lessons[li];
      const lesson = await db.academyLesson.upsert({
        where: { slug: l.slug },
        update: { title: l.title, description: l.description, estimatedMinutes: l.estimatedMinutes, difficultyLevel: l.difficultyLevel, conceptTags: l.conceptTags, sortOrder: li + 1, isPublished: false },
        create: { moduleId: mod.id, slug: l.slug, title: l.title, description: l.description, estimatedMinutes: l.estimatedMinutes, difficultyLevel: l.difficultyLevel, conceptTags: l.conceptTags, sortOrder: li + 1, isPublished: false },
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

  console.log(`\nSeeded: ${totalLessons} lessons, ${totalActions} platform actions, ${totalQuestions} quiz questions`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
