/**
 * EdgeFlow Trading Academy™ — Glossary Seed
 *
 * 60 terms covering options, futures, risk, trading psychology, and finance.
 * Each term includes the lesson slugs where it first appears so the UI can
 * surface a tooltip when the term is encountered in lesson descriptions.
 *
 * node --experimental-strip-types prisma/seed-academy-glossary.ts
 */
import 'dotenv/config';
import { prisma } from '../src/lib/db/client.ts';

const db = prisma as any;

type GlossaryEntry = {
  term: string;
  slug: string;
  definition: string;
  extendedDef?: string;
  relatedSlugs: string[];
  lessonSlugs: string[];
  schoolSlugs: string[];
};

const GLOSSARY: GlossaryEntry[] = [
  // ── Options Core ─────────────────────────────────────────────────
  {
    term: 'Call Option',
    slug: 'call-option',
    definition: 'A contract giving the buyer the right, but not the obligation, to purchase 100 shares of an underlying at the strike price before expiration.',
    extendedDef: 'Call buyers profit when the underlying rises above the strike price plus the premium paid. Call sellers collect premium but take on the obligation to deliver shares if exercised.',
    relatedSlugs: ['put-option', 'strike-price', 'premium', 'expiration'],
    lessonSlugs: ['options-intro-what-is-a-contract', 'risk-defined-vs-undefined'],
    schoolSlugs: ['FOUNDATIONS', 'OPTIONS_TRADING'],
  },
  {
    term: 'Put Option',
    slug: 'put-option',
    definition: 'A contract giving the buyer the right, but not the obligation, to sell 100 shares of an underlying at the strike price before expiration.',
    extendedDef: 'Put buyers profit when the underlying falls below the strike price minus the premium paid. Put sellers collect premium but take on the obligation to buy shares at the strike price if exercised.',
    relatedSlugs: ['call-option', 'strike-price', 'premium', 'assignment'],
    lessonSlugs: ['options-intro-what-is-a-contract', 'risk-assignment'],
    schoolSlugs: ['FOUNDATIONS', 'OPTIONS_TRADING'],
  },
  {
    term: 'Strike Price',
    slug: 'strike-price',
    definition: 'The price at which an options contract can be exercised — the price you can buy (call) or sell (put) the underlying.',
    relatedSlugs: ['call-option', 'put-option', 'in-the-money', 'out-of-the-money'],
    lessonSlugs: ['options-intro-what-is-a-contract'],
    schoolSlugs: ['FOUNDATIONS', 'OPTIONS_TRADING'],
  },
  {
    term: 'Premium',
    slug: 'premium',
    definition: 'The price paid by the buyer and received by the seller of an options contract. Premium = intrinsic value + extrinsic value.',
    relatedSlugs: ['intrinsic-value', 'extrinsic-value', 'implied-volatility', 'theta'],
    lessonSlugs: ['options-intro-what-is-a-contract', 'options-intro-intrinsic-extrinsic'],
    schoolSlugs: ['FOUNDATIONS', 'OPTIONS_TRADING'],
  },
  {
    term: 'Intrinsic Value',
    slug: 'intrinsic-value',
    definition: 'The portion of an option\'s premium that reflects how far in the money it is. For a call: stock price − strike price (when positive). For a put: strike price − stock price (when positive).',
    relatedSlugs: ['extrinsic-value', 'in-the-money', 'strike-price'],
    lessonSlugs: ['options-intro-intrinsic-extrinsic'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Extrinsic Value',
    slug: 'extrinsic-value',
    definition: 'The portion of an option\'s premium beyond its intrinsic value, reflecting time remaining and implied volatility. Also called time value. Extrinsic value decays to zero at expiration.',
    relatedSlugs: ['intrinsic-value', 'theta', 'implied-volatility', 'time-decay'],
    lessonSlugs: ['options-intro-intrinsic-extrinsic', 'greeks-theta'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Expiration',
    slug: 'expiration',
    definition: 'The date after which an options contract is no longer valid. Options that are out of the money expire worthless. In-the-money options may be exercised or automatically assigned.',
    relatedSlugs: ['pin-risk', 'assignment', 'theta', 'dte'],
    lessonSlugs: ['options-intro-what-is-a-contract', 'risk-pin-risk'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'DTE (Days to Expiration)',
    slug: 'dte',
    definition: 'The number of calendar days remaining until an options contract expires. DTE is a key factor in theta decay and strategy selection. Most premium sellers target 30–45 DTE.',
    relatedSlugs: ['theta', 'expiration', 'time-decay'],
    lessonSlugs: ['greeks-theta', 'iron-condor-mechanics'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },

  // ── Greeks ───────────────────────────────────────────────────────
  {
    term: 'Delta',
    slug: 'delta',
    definition: 'The rate of change in an option\'s price for a $1 move in the underlying. Also approximates the probability of the option finishing in the money at expiration. Ranges from 0 to 1 for calls, 0 to −1 for puts.',
    extendedDef: 'A 0.50 delta call gains approximately $0.50 when the stock rises $1. Delta also approximates probability of expiring ITM: a 0.30 delta option has roughly a 30% chance of being in the money at expiration.',
    relatedSlugs: ['gamma', 'probability-of-profit', 'in-the-money'],
    lessonSlugs: ['greeks-delta'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Gamma',
    slug: 'gamma',
    definition: 'The rate of change in delta for a $1 move in the underlying. Gamma is highest for ATM options near expiration, making short-gamma positions dangerous in 0DTE and expiration-week trading.',
    relatedSlugs: ['delta', '0dte', 'expiration'],
    lessonSlugs: ['greeks-gamma', '0dte-mechanics-and-risks'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Theta',
    slug: 'theta',
    definition: 'The daily decay in an option\'s time value, all else equal. Expressed as a negative number for long options (you lose value each day) and a positive number for short options (you gain from decay).',
    extendedDef: 'Theta accelerates significantly in the final 30 days before expiration. This is why premium sellers often target 30–45 DTE — theta decay is meaningful but gamma risk is still manageable.',
    relatedSlugs: ['extrinsic-value', 'time-decay', 'gamma', 'dte'],
    lessonSlugs: ['greeks-theta'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Vega',
    slug: 'vega',
    definition: 'The change in an option\'s price for a 1% change in implied volatility. Long options are long vega (benefit from IV increases). Short options are short vega (hurt by IV increases).',
    relatedSlugs: ['implied-volatility', 'iv-rank', 'iv-crush'],
    lessonSlugs: ['greeks-vega'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },

  // ── Volatility ───────────────────────────────────────────────────
  {
    term: 'Implied Volatility (IV)',
    slug: 'implied-volatility',
    definition: 'The market\'s consensus forecast of future price movement, derived from the current option price. Higher IV means more expensive options. IV is not directional — it reflects expected magnitude of moves.',
    relatedSlugs: ['iv-rank', 'historical-volatility', 'vega', 'iv-crush'],
    lessonSlugs: ['options-pricing-iv-what-it-is'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'IV Rank (IVR)',
    slug: 'iv-rank',
    definition: 'Where current IV sits relative to its 52-week range, expressed as a percentage. IVR of 80 means current IV is 80% of the way from the 52-week low to the 52-week high. High IVR = expensive premium.',
    extendedDef: 'IVR above 50 is generally considered elevated — a favorable environment for premium selling. IVR below 20 is considered low — a more favorable environment for buying premium.',
    relatedSlugs: ['implied-volatility', 'iv-percentile', 'premium-selling'],
    lessonSlugs: ['options-pricing-iv-rank'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'IV Crush',
    slug: 'iv-crush',
    definition: 'The rapid collapse in implied volatility immediately after a scheduled event (most commonly earnings). IV inflates before the event, then drops sharply once the uncertainty is resolved.',
    relatedSlugs: ['implied-volatility', 'earnings', 'straddle', 'vega'],
    lessonSlugs: ['earnings-iv-crush'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Volatility Skew',
    slug: 'volatility-skew',
    definition: 'The asymmetry in IV across different strikes. Put options typically have higher IV than equidistant calls on the same underlying due to institutional demand for downside protection.',
    relatedSlugs: ['implied-volatility', 'put-option', 'call-option'],
    lessonSlugs: ['volatility-skew'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'VIX',
    slug: 'vix',
    definition: 'The CBOE Volatility Index — measures the market\'s expectation of 30-day S&P 500 volatility derived from SPX options prices. Often called the "fear gauge."',
    relatedSlugs: ['implied-volatility', 'spx', 'hedging'],
    lessonSlugs: ['volatility-vix'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },

  // ── Moneyness ────────────────────────────────────────────────────
  {
    term: 'In the Money (ITM)',
    slug: 'in-the-money',
    definition: 'A call is ITM when the stock price is above the strike. A put is ITM when the stock price is below the strike. ITM options have intrinsic value.',
    relatedSlugs: ['out-of-the-money', 'at-the-money', 'intrinsic-value', 'strike-price'],
    lessonSlugs: ['options-intro-what-is-a-contract'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Out of the Money (OTM)',
    slug: 'out-of-the-money',
    definition: 'A call is OTM when the stock price is below the strike. A put is OTM when the stock price is above the strike. OTM options have no intrinsic value — only extrinsic value.',
    relatedSlugs: ['in-the-money', 'at-the-money', 'extrinsic-value', 'probability-of-profit'],
    lessonSlugs: ['risk-otm-options'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'At the Money (ATM)',
    slug: 'at-the-money',
    definition: 'An option whose strike price is equal or very close to the current price of the underlying. ATM options have the highest extrinsic value and the highest theta and gamma relative to their price.',
    relatedSlugs: ['in-the-money', 'out-of-the-money', 'theta', 'gamma'],
    lessonSlugs: ['options-intro-intrinsic-extrinsic'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },

  // ── Strategies ───────────────────────────────────────────────────
  {
    term: 'Iron Condor',
    slug: 'iron-condor',
    definition: 'A four-leg options strategy: sell an OTM call spread and sell an OTM put spread on the same underlying and expiration. Profits when the underlying stays between the short strikes.',
    extendedDef: 'Maximum profit = total credit received (when both spreads expire worthless). Maximum loss = spread width − credit received on the losing side.',
    relatedSlugs: ['credit-spread', 'defined-risk', 'pin-risk', 'theta', 'vega'],
    lessonSlugs: ['iron-condor-mechanics', 'iron-condor-management'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Credit Spread',
    slug: 'credit-spread',
    definition: 'An options spread entered for a net credit — you collect premium upfront. Maximum profit is the credit received. Maximum loss is the spread width minus the credit.',
    relatedSlugs: ['debit-spread', 'bull-put-spread', 'bear-call-spread', 'defined-risk'],
    lessonSlugs: ['credit-spreads-bull-put', 'risk-spreads-vs-naked'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Debit Spread',
    slug: 'debit-spread',
    definition: 'An options spread entered for a net debit — you pay premium upfront. Maximum loss is the debit paid. Maximum profit is the spread width minus the debit.',
    relatedSlugs: ['credit-spread', 'bull-call-spread', 'bear-put-spread', 'defined-risk'],
    lessonSlugs: ['debit-spreads-bull-call'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Butterfly Spread',
    slug: 'butterfly-spread',
    definition: 'A three-strike options strategy: buy a lower strike, sell two middle strikes, buy a higher strike. Maximum profit when the underlying pins at the middle strike at expiration.',
    relatedSlugs: ['broken-wing-butterfly', 'iron-condor', 'defined-risk'],
    lessonSlugs: ['butterfly-standard'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Broken Wing Butterfly (BWB)',
    slug: 'broken-wing-butterfly',
    definition: 'A butterfly with unequal wing widths, creating a directional bias. Can often be entered for a net credit, meaning you profit even if the directional thesis is wrong.',
    relatedSlugs: ['butterfly-spread', 'credit', 'directional-bias'],
    lessonSlugs: ['butterfly-broken-wing'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Calendar Spread',
    slug: 'calendar-spread',
    definition: 'Sell a near-term option and buy the same strike in a later expiration. Profits from the front-month decaying faster than the back-month near the short strike.',
    relatedSlugs: ['theta', 'diagonal-spread', 'dte'],
    lessonSlugs: ['calendar-spread-mechanics'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Straddle',
    slug: 'straddle',
    definition: 'Buy (or sell) a call and a put at the same strike and expiration. A long straddle profits from a large move in either direction. A short straddle profits from the underlying staying near the strike.',
    relatedSlugs: ['strangle', 'iv-crush', 'earnings', 'vega'],
    lessonSlugs: ['earnings-iv-crush', 'earnings-strategy-selection'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },

  // ── Risk ─────────────────────────────────────────────────────────
  {
    term: 'Defined Risk',
    slug: 'defined-risk',
    definition: 'A position where the maximum possible loss is known at entry and cannot grow beyond that amount regardless of how the underlying moves.',
    relatedSlugs: ['undefined-risk', 'credit-spread', 'debit-spread', 'iron-condor'],
    lessonSlugs: ['risk-defined-vs-undefined'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Undefined Risk',
    slug: 'undefined-risk',
    definition: 'A position where the maximum loss is not capped — it grows as the underlying moves adversely. Naked short calls have theoretically unlimited risk.',
    relatedSlugs: ['defined-risk', 'naked-option', 'assignment'],
    lessonSlugs: ['risk-defined-vs-undefined', 'risk-spreads-vs-naked'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Assignment',
    slug: 'assignment',
    definition: 'When an option seller is obligated to fulfill the contract — buying shares (short put) or delivering shares (short call) — because the option buyer has exercised.',
    extendedDef: 'Early assignment (before expiration) is most common on deep ITM options with little extrinsic value remaining and on calls before ex-dividend dates. Cash-settled index options like SPX cannot result in assignment.',
    relatedSlugs: ['early-assignment', 'pin-risk', 'cash-settlement', 'put-option'],
    lessonSlugs: ['risk-assignment'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Early Assignment',
    slug: 'early-assignment',
    definition: 'Exercise of an American-style option before its expiration date. Most common on short options that are deep in the money with little extrinsic value, or on calls before an ex-dividend date.',
    relatedSlugs: ['assignment', 'american-style', 'dividend', 'extrinsic-value'],
    lessonSlugs: ['risk-assignment'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Pin Risk',
    slug: 'pin-risk',
    definition: 'The uncertainty that arises when a physically-settled option expires with the underlying at or very near the short strike. You cannot know with certainty whether you have been assigned until after the market closes.',
    extendedDef: 'Pin risk is eliminated by closing short options before expiration day. Cash-settled index options (SPX, NDX, RUT) have no pin risk.',
    relatedSlugs: ['assignment', 'expiration', 'cash-settlement', 'physical-settlement'],
    lessonSlugs: ['risk-pin-risk'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Cash Settlement',
    slug: 'cash-settlement',
    definition: 'At expiration, the difference between the strike price and the index value is paid in cash — no shares change hands. SPX, NDX, RUT, and VIX options are cash-settled, eliminating assignment and pin risk.',
    relatedSlugs: ['physical-settlement', 'pin-risk', 'assignment', 'section-1256'],
    lessonSlugs: ['risk-cash-vs-physical-settlement'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Physical Settlement',
    slug: 'physical-settlement',
    definition: 'At expiration or exercise, shares of the underlying actually change hands. Stock and ETF options (AAPL, SPY, QQQ) are physically settled and carry assignment and pin risk.',
    relatedSlugs: ['cash-settlement', 'assignment', 'pin-risk'],
    lessonSlugs: ['risk-cash-vs-physical-settlement'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Probability of Profit (POP)',
    slug: 'probability-of-profit',
    definition: 'The estimated probability that a trade will be profitable at expiration, based on the current options pricing. Roughly approximated by 1 − delta for short options.',
    relatedSlugs: ['delta', 'expected-value', 'defined-risk'],
    lessonSlugs: ['greeks-delta', 'credit-spreads-bull-put'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'Expected Value (EV)',
    slug: 'expected-value',
    definition: '(Probability of profit × average profit) − (probability of loss × average loss). A positive EV trade is theoretically profitable over a large sample. EV analysis is how professionals evaluate trade quality.',
    relatedSlugs: ['probability-of-profit', 'risk-reward', 'position-sizing'],
    lessonSlugs: ['risk-spreads-vs-naked'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },

  // ── Futures ──────────────────────────────────────────────────────
  {
    term: 'ES (E-mini S&P 500)',
    slug: 'es',
    definition: 'The CME\'s E-mini S&P 500 futures contract. Each point = $50. Tick size = 0.25 points ($12.50). Trades nearly 24 hours on CME Globex. Standard instrument for index futures traders.',
    relatedSlugs: ['nq', 'mes', 'margin', 'futures-contract'],
    lessonSlugs: ['futures-contract-specs', 'futures-es-nq-correlation'],
    schoolSlugs: ['FUTURES_TRADING'],
  },
  {
    term: 'NQ (E-mini Nasdaq-100)',
    slug: 'nq',
    definition: 'The CME\'s E-mini Nasdaq-100 futures contract. Each point = $20. Tick size = 0.25 points ($5.00). More volatile than ES due to tech sector concentration.',
    relatedSlugs: ['es', 'mnq', 'futures-contract'],
    lessonSlugs: ['futures-contract-specs', 'futures-es-nq-correlation'],
    schoolSlugs: ['FUTURES_TRADING'],
  },
  {
    term: 'Initial Margin',
    slug: 'initial-margin',
    definition: 'The good-faith deposit required to open a futures position. Does not represent the full contract value — it is a fraction of notional exposure, creating leverage.',
    relatedSlugs: ['maintenance-margin', 'leverage', 'mark-to-market'],
    lessonSlugs: ['futures-intro-leverage-and-margin'],
    schoolSlugs: ['FUTURES_TRADING'],
  },
  {
    term: 'Mark-to-Market',
    slug: 'mark-to-market',
    definition: 'The daily settlement process in futures where gains and losses are credited or debited to your account at the end of each trading session, regardless of whether you have closed the position.',
    relatedSlugs: ['initial-margin', 'maintenance-margin', 'futures-contract'],
    lessonSlugs: ['futures-intro-leverage-and-margin'],
    schoolSlugs: ['FUTURES_TRADING'],
  },
  {
    term: 'VWAP (Volume Weighted Average Price)',
    slug: 'vwap',
    definition: 'The average price weighted by volume over a time period. Used as a key reference level for intraday trading — price above VWAP is generally bullish context, below is bearish.',
    relatedSlugs: ['es', 'nq', 'session-analysis', 'key-levels'],
    lessonSlugs: ['futures-key-levels'],
    schoolSlugs: ['FUTURES_TRADING'],
  },

  // ── Markets & Structure ──────────────────────────────────────────
  {
    term: 'Bid-Ask Spread',
    slug: 'bid-ask-spread',
    definition: 'The difference between the highest price a buyer will pay (bid) and the lowest price a seller will accept (ask). Wider spreads indicate less liquidity and higher transaction costs.',
    relatedSlugs: ['liquidity', 'slippage', 'market-maker'],
    lessonSlugs: ['how-markets-work-exchanges', 'orders-fills-and-slippage'],
    schoolSlugs: ['FOUNDATIONS'],
  },
  {
    term: 'Liquidity',
    slug: 'liquidity',
    definition: 'The ease with which an asset can be bought or sold without significantly affecting its price. High liquidity = tight bid-ask spreads, fast fills. Low liquidity = wide spreads, slippage.',
    relatedSlugs: ['bid-ask-spread', 'slippage', 'open-interest'],
    lessonSlugs: ['how-markets-work-sessions'],
    schoolSlugs: ['FOUNDATIONS', 'OPTIONS_TRADING'],
  },
  {
    term: 'Open Interest',
    slug: 'open-interest',
    definition: 'The total number of outstanding options or futures contracts that have not been settled or closed. High open interest indicates more activity and typically better liquidity at that strike.',
    relatedSlugs: ['volume', 'liquidity', 'strike-price'],
    lessonSlugs: ['how-markets-work-exchanges'],
    schoolSlugs: ['FOUNDATIONS', 'OPTIONS_TRADING'],
  },
  {
    term: 'Slippage',
    slug: 'slippage',
    definition: 'The difference between the expected execution price and the actual fill price. Most common on wide bid-ask spreads, market orders, and illiquid instruments.',
    relatedSlugs: ['bid-ask-spread', 'market-order', 'liquidity'],
    lessonSlugs: ['orders-fills-and-slippage'],
    schoolSlugs: ['FOUNDATIONS'],
  },
  {
    term: 'SPX',
    slug: 'spx',
    definition: 'The S&P 500 index options ticker on CBOE. SPX options are European-style (can only be exercised at expiration), cash-settled, and qualify as Section 1256 contracts for favorable tax treatment.',
    relatedSlugs: ['cash-settlement', 'section-1256', 'nsx', 'rut', 'spy'],
    lessonSlugs: ['risk-cash-vs-physical-settlement'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },

  // ── Psychology ───────────────────────────────────────────────────
  {
    term: 'Loss Aversion',
    slug: 'loss-aversion',
    definition: 'The psychological tendency to feel the pain of a loss approximately twice as strongly as the pleasure of an equivalent gain. Causes traders to hold losers too long and cut winners too early.',
    relatedSlugs: ['recency-bias', 'confirmation-bias', 'revenge-trading'],
    lessonSlugs: ['mental-bias-loss-aversion'],
    schoolSlugs: ['MENTAL_EDGE'],
  },
  {
    term: 'Recency Bias',
    slug: 'recency-bias',
    definition: 'The tendency to overweight recent events when making decisions. After a loss, expecting more losses; after a win, expecting more wins. Distorts position sizing and entry criteria.',
    relatedSlugs: ['loss-aversion', 'confirmation-bias', 'gamblers-fallacy'],
    lessonSlugs: ['mental-bias-recency'],
    schoolSlugs: ['MENTAL_EDGE'],
  },
  {
    term: 'Revenge Trading',
    slug: 'revenge-trading',
    definition: 'Placing a trade immediately after a loss with the explicit or implicit goal of recovering the lost money. Typically oversized, under-analyzed, and emotionally driven — the most common path to large drawdowns.',
    relatedSlugs: ['loss-aversion', 'daily-loss-limit', 'discipline'],
    lessonSlugs: ['mental-emotions-revenge-trading'],
    schoolSlugs: ['MENTAL_EDGE'],
  },
  {
    term: 'FOMO (Fear of Missing Out)',
    slug: 'fomo',
    definition: 'Entering a trade because a move has already occurred and you fear missing further gains — not because the setup meets your criteria. Almost always results in buying at the high or selling at the low.',
    relatedSlugs: ['revenge-trading', 'discipline', 'trade-plan'],
    lessonSlugs: ['mental-emotions-fomo'],
    schoolSlugs: ['MENTAL_EDGE'],
  },

  // ── Tax & Business ───────────────────────────────────────────────
  {
    term: 'Section 1256 Contract',
    slug: 'section-1256',
    definition: 'Futures contracts and broad-based index options (SPX, NDX, RUT, VIX) classified under IRS Section 1256. Gains and losses are taxed 60% at the long-term capital gains rate and 40% at the ordinary income rate, regardless of holding period.',
    relatedSlugs: ['wash-sale', 'trader-tax-status', 'spx', 'cash-settlement'],
    lessonSlugs: ['business-section-1256', 'risk-cash-vs-physical-settlement'],
    schoolSlugs: ['PROFESSIONAL_BUSINESS', 'OPTIONS_TRADING'],
  },
  {
    term: 'Wash Sale Rule',
    slug: 'wash-sale',
    definition: 'An IRS rule that disallows a tax loss if you buy the same or a substantially identical security within 30 days before or after the sale. Can create unexpected tax liability if not managed.',
    relatedSlugs: ['section-1256', 'trader-tax-status', 'tax-loss-harvesting'],
    lessonSlugs: ['business-wash-sale'],
    schoolSlugs: ['PROFESSIONAL_BUSINESS'],
  },
  {
    term: 'Trader Tax Status (TTS)',
    slug: 'trader-tax-status',
    definition: 'An IRS classification for traders who trade sufficiently frequently and with sufficient volume. TTS enables business expense deductions and potentially the Section 475 mark-to-market election, which eliminates the wash sale rule.',
    relatedSlugs: ['wash-sale', 'section-1256', 'section-475'],
    lessonSlugs: ['business-trader-tax-status'],
    schoolSlugs: ['PROFESSIONAL_BUSINESS'],
  },
  {
    term: 'Risk of Ruin',
    slug: 'risk-of-ruin',
    definition: 'The probability of losing all trading capital given a specific win rate, average win/loss ratio, and position size. Small changes in position sizing have large effects on risk of ruin.',
    relatedSlugs: ['position-sizing', 'drawdown', 'expected-value'],
    lessonSlugs: ['business-risk-of-ruin'],
    schoolSlugs: ['PROFESSIONAL_BUSINESS', 'TRADE_EXECUTION'],
  },

  // ── Execution ────────────────────────────────────────────────────
  {
    term: 'Position Sizing',
    slug: 'position-sizing',
    definition: 'Determining how many contracts or shares to trade based on the maximum acceptable dollar loss and the trade\'s maximum loss per unit. Correct sizing keeps any single trade from damaging the overall account.',
    relatedSlugs: ['risk-of-ruin', 'daily-loss-limit', 'expected-value', 'fixed-fractional'],
    lessonSlugs: ['execution-account-sizing', 'portfolio-position-sizing'],
    schoolSlugs: ['TRADE_EXECUTION', 'OPTIONS_TRADING'],
  },
  {
    term: 'Daily Loss Limit',
    slug: 'daily-loss-limit',
    definition: 'A pre-defined maximum loss for a single trading day. When hit, the trader stops trading for the day regardless of how confident they feel. One of the most important rules in professional trading.',
    relatedSlugs: ['position-sizing', 'risk-of-ruin', 'discipline'],
    lessonSlugs: ['execution-daily-loss-limit'],
    schoolSlugs: ['TRADE_EXECUTION'],
  },
  {
    term: 'Rolling a Position',
    slug: 'rolling',
    definition: 'Closing an existing options position and reopening a similar one at a different strike, expiration, or both. Used to extend time in a trade, adjust to price movement, or convert a losing position.',
    relatedSlugs: ['iron-condor', 'credit-spread', 'dte', 'management'],
    lessonSlugs: ['iron-condor-management'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: '0DTE (Zero Days to Expiration)',
    slug: '0dte',
    definition: 'Options contracts that expire on the same calendar day they are traded. 0DTE options have extremely high gamma, making them move rapidly with the underlying — both in your favor and against you.',
    relatedSlugs: ['gamma', 'expiration', 'dte', 'intraday'],
    lessonSlugs: ['0dte-mechanics-and-risks'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
  {
    term: 'IV Percentile (IVP)',
    slug: 'iv-percentile',
    definition: 'The percentage of the past year during which IV was lower than current IV. IVP of 80 means IV was lower than today 80% of the past year. Complements IVR for evaluating premium richness.',
    relatedSlugs: ['iv-rank', 'implied-volatility'],
    lessonSlugs: ['options-pricing-iv-rank'],
    schoolSlugs: ['OPTIONS_TRADING'],
  },
];

async function main() {
  console.log('Seeding Academy Glossary...\n');

  let created = 0;
  let updated = 0;

  for (const entry of GLOSSARY) {
    const sortLetter = entry.term[0].toUpperCase();

    const existing = await db.glossaryTerm.findUnique({ where: { slug: entry.slug } }).catch(() => null);

    if (existing) {
      await (prisma as any).glossaryTerm.update({
        where: { slug: entry.slug },
        data: {
          term: entry.term,
          definition: entry.definition,
          extendedDef: entry.extendedDef ?? null,
          relatedSlugs: entry.relatedSlugs,
          lessonSlugs: entry.lessonSlugs,
          schoolSlugs: entry.schoolSlugs,
          sortLetter,
        },
      });
      updated++;
    } else {
      await (prisma as any).glossaryTerm.create({
        data: {
          term: entry.term,
          slug: entry.slug,
          definition: entry.definition,
          extendedDef: entry.extendedDef ?? null,
          relatedSlugs: entry.relatedSlugs,
          lessonSlugs: entry.lessonSlugs,
          schoolSlugs: entry.schoolSlugs,
          sortLetter,
        },
      });
      created++;
    }

    process.stdout.write(`  ✓ ${entry.term}\n`);
  }

  console.log(`\nGlossary seeded: ${created} created, ${updated} updated`);
  console.log(`Total terms: ${GLOSSARY.length}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());