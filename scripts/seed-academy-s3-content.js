// scripts/seed-academy-s3-content.js
// Reading content for School 3: Futures Trading - All 6 Modules
// Modules:
//   M1: Futures Mechanics and Contracts (2 lessons)
//   M2: ES and NQ — Trading the Equity Indices (2 lessons)
//   M3: CL and GC — Crude Oil and Gold (2 lessons)
//   M4: Position Sizing and Margin Management (2 lessons)
//   M5: Session Analysis (2 lessons)
//   M6: Execution and Risk Controls (1 lesson)
// Load into DB field: readingContent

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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S3 === "true";
const SCHOOL_SLUG = "FUTURES_TRADING";

const LESSONS = [

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 1: Futures Mechanics and Contracts
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'futures-contract-specifications-and-the-cme-globex-session',
    content: `
School 1 established what futures contracts are — the legal obligation structure, the underlying instruments, and the conceptual comparison with options. School 3 goes deeper: the operational mechanics of CME Globex, the specific contract specifications you need to know before placing a trade, and the session structure that governs when and how these markets behave.

---

### CME Globex: The 24-Hour Futures Exchange

CME Globex is the electronic trading platform operated by the Chicago Mercantile Exchange. It runs nearly continuously, opening Sunday at 5:00 PM CT and closing Friday at 4:00 PM CT. Within that week, there are brief daily maintenance breaks (typically 4:00–5:00 PM CT each day).

This near-24-hour schedule is one of futures' primary advantages over equity options: you can react to overnight news, international market moves, and geopolitical events in real time rather than waiting for the US equity market to open at 9:30 AM ET.

**Session structure for ES and NQ:**
- **Globex session (overnight):** 5:00 PM CT previous day to 8:30 AM CT
- **RTH (Regular Trading Hours):** 8:30 AM CT to 3:15 PM CT (corresponds to 9:30 AM–4:15 PM ET equity market hours, with a 15-minute futures close extension)
- **Electronic close:** 3:15–4:00 PM CT daily maintenance

The overnight session (Globex) is lower volume with wider bid-ask spreads. The RTH session is when institutional participation is highest, spreads are tightest, and price discovery is most reliable. Execution quality during RTH is significantly better than overnight for most purposes.

---

### Contract Specifications: The Numbers You Must Know

Before placing any futures trade, know these specifications by heart for every contract you trade.

**ES — E-mini S&P 500**
- Underlying: S&P 500 index
- Contract size: $50 × S&P 500 price
- Tick size: 0.25 points
- Tick value: $12.50 per contract
- Trading hours: CME Globex near 24/5
- Settlement: cash-settled quarterly (March, June, September, December)
- Initial margin: approximately $12,000–$16,000 (CME SPAN, varies with volatility)

**MES — Micro E-mini S&P 500**
- Contract size: $5 × S&P 500 price (1/10th of ES)
- Tick size: 0.25 points
- Tick value: $1.25 per contract
- Initial margin: approximately $1,200–$1,600

**NQ — E-mini Nasdaq-100**
- Underlying: Nasdaq-100 index
- Contract size: $20 × Nasdaq-100 price
- Tick size: 0.25 points
- Tick value: $5.00 per contract
- Initial margin: approximately $17,000–$22,000

**MNQ — Micro E-mini Nasdaq-100**
- Contract size: $2 × Nasdaq-100 price (1/10th of NQ)
- Tick size: 0.25 points
- Tick value: $0.50 per contract

**CL — Crude Oil (WTI)**
- Underlying: West Texas Intermediate crude oil
- Contract size: 1,000 barrels
- Tick size: $0.01 per barrel
- Tick value: $10.00 per contract
- Expires monthly — deliver the month before the contract month
- Settlement: physical delivery (most retail traders roll or close before first notice day)

**GC — Gold**
- Underlying: 100 troy ounces of gold
- Contract size: 100 troy ounces
- Tick size: $0.10 per troy ounce
- Tick value: $10.00 per contract
- Settlement: physical delivery (most retail traders close before expiration)

---

### The Rollover Cycle

Futures contracts have fixed expiration dates. Unlike options that expire monthly and weekly, standard equity futures expire quarterly. The quarterly expiration cycle for ES and NQ falls on the third Friday of March, June, September, and December.

As the expiration date approaches (typically 10–15 days before), volume migrates from the current front-month contract to the next contract. This migration is called the "roll." 

**The roll process:**
1. Monitor open interest and volume in the front month vs. the next contract
2. When the next contract has higher volume than the front month (this happens around 8–10 days before expiration), switch to trading the next contract
3. Close existing front-month positions and open equivalent positions in the next contract

The roll typically involves a small price difference called the "calendar spread" or "roll spread." The next contract trades at a slightly different price than the front month — reflecting interest rates, dividends (for equity indices), and carry costs.

**Practical guidance:** most retail futures traders follow the exchange-published "roll dates" and move to the next contract simultaneously with the majority of market participants, which minimizes the impact of the roll spread on execution quality.

---

### Mark-to-Market: The Daily Settlement Reality

Every futures position is marked to market at the end of each settlement period. Gains are credited to your account in cash; losses are debited in cash. This happens daily.

**The operational implication:** your futures account balance changes every day regardless of whether you've closed any positions. A profitable day adds cash to your account — available immediately. A losing day removes cash — if the balance falls below maintenance margin, you receive a margin call.

This is the mechanism that makes futures discipline non-negotiable: every day, the market tells you exactly how much you've won or lost, and the cash reflects it immediately. There's no "I'll evaluate my position at expiration" in futures the way an options holder can defer. Every day is a settlement day.

**Tracking daily P&L correctly:** sum the day's tick moves × tick value × number of contracts. For a position that moved 20 ticks against you on 2 ES contracts: 20 ticks × $12.50 × 2 = $500 debited from your account that evening.
`.trim()
  },

  {
    slug: 'futures-rollover-and-the-seasonal-patterns-that-matter',
    content: `
The rollover cycle and seasonal patterns in futures markets create recurring, predictable opportunities and risks that don't exist in other asset classes. Understanding them is part of the professional futures trader's edge.

---

### The Roll in Practice

The roll from front-month to next-month contracts creates several considerations for active traders:

**Bid-ask spread widening:** during the roll period (when both contracts are actively traded), the front-month contract's bid-ask spread typically widens as market makers anticipate reduced liquidity. Execute rollovers earlier rather than later — in the first few days of the standard roll window, not on the last day.

**The roll spread (calendar spread):** the price difference between front-month and next-month contracts is not random — it reflects the cost of carry (interest rates) and, for commodity futures, storage costs. For equity index futures, the next-month contract typically trades at a slight premium to the front month in normal interest rate environments (reflecting the cost of capital for the period until the next expiration).

Understanding the roll spread helps you evaluate whether the roll is executing at fair value: if the spread is wider than the theoretical carry cost, you're paying an execution penalty that can be reduced by rolling earlier when more participants are active.

---

### Quarterly Expiration Dynamics

The quarterly expiration of equity index futures (the "triple witching" Friday when equity options, stock index options, and equity futures all expire simultaneously) produces characteristic market behavior:

**Increased volatility in the week before expiration.** Position rolling by large institutions and systematic funds creates unusual volume and price patterns in the week before the quarterly expiration.

**Convergence to fair value at expiration.** As the front-month futures contract approaches expiration, its price converges precisely to the S&P 500 (or Nasdaq-100) index level. Any discount or premium that existed during the month's trading is erased at settlement. This convergence can create opportunities to trade the basis between the futures and the underlying ETF (SPY for ES), though this is primarily an institutional strategy.

**Volume concentration on the roll date.** On the standard roll date (typically 8–10 days before expiration), volume in the next-month contract spikes. Trading the next-month contract before most participants have rolled provides slightly better liquidity than waiting until the roll's final day.

---

### Seasonal Patterns in Futures Markets

Futures markets — particularly commodity futures — exhibit seasonal patterns that reflect the physical cycles of the underlying commodities. These patterns are not guaranteed, but they're statistically significant enough to provide context for positioning.

**Crude Oil (CL):**
- **Autumn driving season decline (September–November):** US gasoline demand typically falls after Labor Day, reducing refinery demand for crude. CL historically faces headwinds in early autumn.
- **Winter heating demand (November–February):** distillate demand (diesel, heating oil) rises, supporting crude prices.
- **Spring driving season buildup (March–May):** refineries switch to summer-blend gasoline, drawing down crude inventories and typically supporting prices.
- **OPEC meeting seasonality:** OPEC production decisions occur throughout the year; track the OPEC meeting calendar as a near-term catalyst that overlays the seasonal pattern.

**Gold (GC):**
- **Indian wedding season (October–November and February–March):** India is the world's largest consumer of physical gold jewelry; wedding seasons create seasonal demand.
- **Chinese New Year (January–February):** gift-giving demand for gold jewelry and small bars.
- **Summer doldrums (June–August):** historically a quieter period for gold demand with mixed seasonal performance.
- **Safe-haven demand:** gold's seasonal patterns are often overwhelmed by macro factors — dollar strength/weakness, real interest rates, geopolitical events. Seasonal context is the background; macro context is the foreground.

**Equity Index Futures (ES, NQ):**
- **"Sell in May and go away":** the historical tendency for equity markets to underperform between May and October relative to the November–April period. This is a weak seasonal signal — it has many exceptions — but influences some institutional positioning.
- **Year-end rally (December):** institutional portfolio window-dressing and retail investor inflows historically support equity markets in December.
- **January effect:** historical tendency for small-caps (not directly ES/NQ) to outperform in January as year-end tax-loss selling reverses.

---

### Using Seasonal Context in Trading

Seasonal patterns are context, not signals. They inform the background probability of a direction without providing specific entry timing.

**The correct application:** when a seasonal pattern aligns with your technical and macro analysis, it adds to your conviction. When it contradicts your analysis, it reduces your conviction and warrants smaller position size.

Example: CL is showing a bullish technical breakout in March (spring driving season buildup, historically supportive). The seasonal pattern aligns with the technical signal. This is a higher-conviction setup than a bullish CL breakout in October (when the autumn headwind is the seasonal background).

Never trade a seasonal pattern in isolation. "Gold tends to rally in October–November because of Indian wedding season" is not a trade. "Gold broke out above key resistance on high volume, the seasonal pattern supports the move, and real interest rates are declining" is a trade.

The seasonal background is one input among many — use it as the last check before sizing a position, not as the primary rationale for entering.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 2: ES and NQ — Trading the Equity Indices
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'es-and-nq-correlation-divergence-and-key-levels',
    content: `
ES and NQ are the two most actively traded futures contracts in the world. Both track US equity indices — the S&P 500 and the Nasdaq-100 respectively — and they are highly correlated. But their divergences carry some of the most useful information available to an index futures trader.

---

### The Correlation Between ES and NQ

ES and NQ move together on most days. When the S&P 500 rises, the Nasdaq-100 almost always rises with it. The correlation coefficient between their daily returns is typically 0.90–0.95 over most 90-day periods.

This correlation means that trading both simultaneously with the same directional position provides little additional diversification — you're essentially doubling your equity index exposure, not diversifying it.

Where the correlation becomes strategically useful is in its divergences.

---

### Reading ES/NQ Divergence

When ES and NQ diverge meaningfully — one rising while the other falls, or one significantly outperforming — it carries information about the character of the day's trading.

**NQ leading ES higher:**
The Nasdaq (technology-heavy) is outperforming the broad S&P 500. This typically reflects a risk-on environment where growth stocks and technology are being accumulated. The session has a growth/momentum character. Breakout trades and directional momentum strategies in the direction of NQ's move tend to perform better on these days.

**ES leading NQ higher (NQ lagging):**
The S&P 500 broad market is rising while the Nasdaq lags. This typically reflects rotation into value sectors (financials, energy, industrials) and out of technology. The rally has more breadth but less momentum in high-growth names. Range-bound strategies often work better on these sessions than strong directional momentum.

**NQ selling off while ES is flat or rising:**
Technology weakness is not contaminating the broader market. This can indicate institutional rotation out of growth into value. Bearish NQ trades may outperform bearish ES trades in this environment.

**Both selling off together but NQ selling faster:**
Risk-off conditions with growth stocks leading the decline. This is the classic "de-risking" pattern — institutions reducing their highest-growth, highest-multiple positions first.

---

### The Key Levels: ONH, ONL, and Prior Day Context

The most reliable price levels for ES and NQ come from recent market structure rather than arbitrary indicators.

**ONH (Overnight High) and ONL (Overnight Low):**
The highest and lowest prices reached during the Globex overnight session (5 PM CT previous day to 8:30 AM CT current day). These are the first key levels of every trading day because they represent the range within which the market has been trading before US participants enter.

- When RTH opens above the ONH: the market has opened with bullish momentum above where it traded all night. Trend-following strategies favor the long side.
- When RTH opens below the ONL: the market has opened below overnight trading range. Bearish momentum is suggested.
- When RTH opens inside the ONH/ONL range: the open is within the established overnight range. Range-bound behavior is more likely at the open; wait for the range to be tested before committing to a direction.

**Prior Day High (PDH) and Prior Day Low (PDL):**
The high and low of the previous RTH session. These are significant because they represent where the prior session's bulls and bears established their extreme positions.

- PDH becomes resistance until broken
- PDL becomes support until broken
- A sustained break above PDH on good volume suggests the bullish momentum from the prior session is continuing
- A break below PDL opens potential for a larger decline toward the prior session's significant support levels

**VWAP (Volume-Weighted Average Price):**
As covered in the Market Participants module, VWAP is the institutional execution benchmark. Price above RTH VWAP: institutional buying pressure supports the price. Price below RTH VWAP: institutional selling is dominating. The VWAP reclaim — price dipping below VWAP then recovering above it on increased volume — is one of the most reliable intraday signals for a reversal of a temporary dip.

**Previous week's high and low:**
For swing traders holding ES or NQ positions for days to weeks, the prior week's high and low serve as the equivalent of the prior day's levels on a longer timeframe. A sustained break above the prior week's high is a positive momentum signal on the weekly structure.

---

### The Opening Range

The first 30 minutes of RTH (8:30–9:00 AM CT, equivalent to 9:30–10:00 AM ET) establish the Opening Range — the high and low of the first 30 minutes.

The Opening Range is significant because it reflects the initial battle between buyers and sellers in the primary session. Institutions that accumulated overnight positions are now meeting institutional counterparties who have different views. The range that forms represents the initial equilibrium.

**Opening Range Breakout (ORB) strategy:**
When ES or NQ breaks decisively above the Opening Range High or below the Opening Range Low on above-average volume after the first 30 minutes, the breakout direction often signals the day's trend. Entering in the breakout direction with a stop at the range high/low provides a defined-risk directional trade with the session's initial momentum behind it.

The ORB is not a mechanical entry — it requires confirmation: volume should be elevated on the break, the break should be sustained for at least 3–5 minutes rather than immediately reversing, and the broader market context (ES and NQ moving together) should support the direction.
`.trim()
  },

  {
    slug: 'trading-es-and-nq-setups-and-execution',
    content: `
The key levels from the previous lesson provide the map. This lesson provides the trading decisions — the specific setups that arise from those levels, and how to execute them with appropriate risk management.

---

### The Three Core Intraday Setups

**Setup 1: The VWAP Reclaim**

Conditions:
- ES or NQ has been above VWAP for most of the morning
- A pullback takes price below VWAP (typically a 0.3–0.7% decline)
- Price stabilizes below VWAP for 15–30 minutes
- Price recovers back above VWAP on above-average volume

Entry: on the reclaim of VWAP — when the bar closes above VWAP for the first time after the pullback.

Stop: close below the low of the pullback (the low made during the dip below VWAP).

Target: the morning's high (for the first target) or the ONH (for the extended target). Take partial profits at the first target; trail the stop on the remainder.

**The logic:** the VWAP reclaim signals that institutional buyers who are benchmarked to VWAP are stepping in to acquire the dip. The selling pressure that caused the pullback has been absorbed. The reclaim is confirmation that the institutional trend remains intact.

**Setup 2: The Opening Range Breakout (with Volume Confirmation)**

Conditions:
- First 30 minutes of RTH establish the Opening Range
- After 9:00 AM CT, price breaks above the range high or below the range low
- Volume on the breakout bar is at least 1.5× the average volume of the prior 30-minute bars
- The breakout holds for at least 5 minutes without immediately reversing

Entry: on the first bar that closes outside the Opening Range with confirmed volume.

Stop: back inside the Opening Range (just below the range high for a long, just above the range low for a short).

Target: the range width projected from the breakout point. If the Opening Range was 10 points wide and the breakout is to the upside, the first target is 10 points above the range high.

**The logic:** the Opening Range represents the initial equilibrium. A volume-confirmed break signals that one side (buyers above, sellers below) has overwhelmed the other side's supply/demand at the range boundary. The projected target is the implied move from the resolved equilibrium.

**Setup 3: The Key Level Reaction**

Conditions:
- Price approaches a key level: PDH, PDL, ONH, ONL, or a prior week's high/low
- A reaction occurs at the level — a pause, a test, a temporary reversal
- A specific candlestick pattern forms at the level (a rejection wick, a hammer, a shooting star) on the 5-minute or 15-minute chart
- Volume confirms the rejection (above-average volume on the rejection candle)

Entry: on the rejection from the level — entering in the direction of the expected continuation away from the level.

Stop: slightly beyond the level being tested (a long position at PDH support: stop below the prior day's high with a few ticks of buffer).

Target: the next key level in the direction of the trade. Long from PDH (now acting as support): target the ONH or the morning's high.

---

### Execution in Futures: Limit Orders and Timing

Unlike options (where limit orders near the mid are standard), futures execution has its own discipline:

**Limit orders are generally preferred for planned setups.** For the VWAP reclaim and key level reaction setups, you have time to place a limit order at your intended entry price. Enter the limit 1–2 ticks inside the intended entry to increase the probability of a fill without sacrificing meaningful price.

**Market orders are acceptable for breakouts.** When a breakout is occurring in real time and you want to ensure participation, a market order on liquid contracts like ES and NQ during RTH hours is acceptable — the bid-ask spread on ES during RTH is typically 0.25 points (1 tick = $12.50), making market order slippage minimal.

**Stop-loss orders:** always use stop-limit orders rather than stop-market orders on futures. A stop-limit order converts to a limit order when the stop price is hit, preventing catastrophic fills in fast markets. The limit should be 1–2 ticks below the stop price to ensure a fill while preventing runaway execution.

---

### The 1-Minute vs. 5-Minute Timeframe Decision

ES and NQ traders use multiple timeframes. The standard approach:

**15-minute chart:** identifies the day's key levels (ONH, ONL, PDH, PDL, VWAP relationship) and the overall session character (range day vs. trend day). This is the context layer.

**5-minute chart:** identifies specific setup formation — where the VWAP reclaim is developing, where the ORB is forming, whether key levels are holding or being rejected. This is the setup layer.

**1-minute chart:** timing the entry. Once a setup is identified on the 5-minute, use the 1-minute to find the specific bar for entry — often a 1-minute reversal bar or volume spike confirms the exact entry point.

The progression: context (15-minute) → setup (5-minute) → entry (1-minute). Never start with the 1-minute and work up — you'll find patterns everywhere without the context to distinguish meaningful from noise.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 3: CL and GC — Crude Oil and Gold
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'crude-oil-futures-eia-reports-and-geopolitical-drivers',
    content: `
Crude oil (CL) is the most physically consequential futures market — its price affects transportation costs, manufacturing inputs, consumer gasoline prices, and geopolitical relationships simultaneously. Trading CL requires a different analytical framework than equity index futures: supply/demand fundamentals, geopolitical context, and weekly inventory data all influence prices in ways that have no direct equivalent in ES or NQ.

---

### What Moves Crude Oil

**1. EIA Weekly Petroleum Status Report (Wednesday 10:30 AM ET)**

The most important regular data release in the crude oil market. The US Energy Information Administration reports weekly US crude oil inventories, gasoline inventories, distillate inventories, and refinery utilization rates.

When inventories are lower than the consensus estimate: bullish signal — less oil in storage means tighter supply.
When inventories are higher than estimate: bearish signal — more supply than expected.

The reaction to the EIA report is fast and sharp. CL typically moves $0.50–$1.50 in the minutes following the release, with larger moves (>$2.00) on significant surprises. Trading CL around the EIA report without a clear plan for the release is exposing yourself to a significant catalyst without edge.

**Professional approach to EIA reports:** have a pre-release plan: "If the report shows a surprise draw of 3M+ barrels, I go long. If it shows a surprise build of 3M+ barrels, I go short. If the report is within 1M barrels of consensus, I wait for the initial reaction to settle before entering."

**2. OPEC and OPEC+ Production Decisions**

OPEC (Organization of Petroleum Exporting Countries) and OPEC+ (OPEC plus Russia and others) collectively control approximately 40% of global crude oil production. Their decisions to increase or cut production directly affect global supply.

OPEC meetings occur approximately 6 times per year. The decisions — particularly unexpected cuts or production increases — can move CL $3–$8 in a single session.

**Tracking OPEC context:** before entering any significant CL position, check when the next OPEC meeting or production review is scheduled. Holding a CL position through an OPEC announcement without having sized for the potential move is accepting binary risk without compensation.

**3. Geopolitical Events**

The Middle East, Russia, and West Africa account for the majority of OPEC production. Geopolitical instability in these regions creates supply disruption risk that CL prices discount immediately.

Russian supply disruptions (sanctions, pipeline issues), Middle East conflict escalation (Strait of Hormuz, which accounts for 20%+ of global seaborne oil), and Libyan or Nigerian production disruptions are the most common geopolitical drivers.

Geopolitical risk is not forecastable for individual traders in the way that EIA data is. The practical approach: maintain smaller CL positions when geopolitical tension is elevated (the risk premium in the price is already high, and further escalation creates outsized risk), and accept that geopolitical news will occasionally produce gaps that stop-loss orders cannot protect against.

**4. US Dollar Strength/Weakness**

Crude oil is priced in US dollars globally. When the dollar strengthens, oil becomes more expensive for international buyers, which reduces demand and tends to suppress prices. When the dollar weakens, oil becomes relatively cheaper internationally, supporting demand and prices.

The correlation between the DXY (US Dollar Index) and CL is reliably negative over medium timeframes. Check the dollar's trend when positioning in CL — a strong dollar headwind reduces the statistical edge of a CL long even when supply/demand fundamentals are supportive.

---

### CL Trading Mechanics

CL has different mechanics from equity index futures that require specific attention:

**Delivery:** CL is physically settled — if you hold a CL contract to expiration (first notice day, typically near the end of the month before the contract month), you may receive a notice that you've been designated for physical delivery of 1,000 barrels of crude oil at Cushing, Oklahoma. Most retail brokers automatically close CL positions before first notice day, but verify your broker's policy and set calendar reminders.

**Margin:** CL margin requirements are high relative to contract value — approximately $4,500–$6,000 per contract (for a contract worth $80,000+ at $80/barrel). This reflects the volatility of the underlying.

**Tick size and minimum move:** $0.01/barrel = $10 per contract. A $1 move in crude = $1,000 per contract. A trader expecting a $3 move in CL needs to be comfortable with $3,000 of P&L per contract moving against them before the trade reaches target or stop.

**Session:** CL trades on CME Globex with the same near-24-hour schedule as equity futures. The most active period is the RTH overlap (when both the US and European markets are open: 9:00 AM–2:30 PM ET). The API crude inventory report is released Tuesday evening after close and often moves CL in the overnight session, setting up the reaction ahead of Wednesday's official EIA data.
`.trim()
  },

  {
    slug: 'gold-futures-the-dollar-rates-and-safe-haven-framework',
    content: `
Gold (GC) is the oldest store of value in financial markets and the primary safe-haven asset in modern portfolios. Trading gold futures requires understanding not just technical price action but the macro relationships that drive gold's fundamental valuation — relationships that are more systematic and predictable than most commodity markets.

---

### The Three Drivers of Gold

**1. Real Interest Rates**

This is the most important driver of gold prices. Real interest rates are nominal interest rates minus inflation expectations.

When real interest rates are positive (nominal rates > inflation): holding gold has an opportunity cost — you could hold Treasury bonds and earn a positive real return instead of holding gold, which earns nothing. Gold prices are typically pressured when real rates are positive and rising.

When real interest rates are negative (nominal rates < inflation): gold's opportunity cost disappears. You're not giving up a positive real return by holding gold — in fact, the alternative (holding a bond that loses real purchasing power) is worse. Gold prices historically rally when real rates are negative or declining.

**The practical implementation:** monitor the 10-year TIPS (Treasury Inflation-Protected Securities) yield as a real interest rate proxy. When the TIPS yield is rising, gold faces headwinds. When the TIPS yield is falling, gold has a tailwind.

The relationship is not perfectly synchronous — other factors (dollar, geopolitical risk, demand flows) can override the real rate signal for extended periods. But on a 3–12 month horizon, the real rate relationship is the dominant fundamental driver.

**2. US Dollar Strength/Weakness**

Like crude oil, gold is priced in US dollars globally. A stronger dollar makes gold more expensive for non-US buyers, reducing demand. A weaker dollar makes gold relatively cheaper internationally, supporting demand.

The DXY-gold correlation is reliably negative over medium timeframes. When the dollar is in a downtrend, gold's technical signals carry more weight — the fundamental backdrop supports the move. When the dollar is strengthening against a basket of major currencies, gold technical breakouts have lower follow-through probability.

**3. Safe-Haven Demand**

During periods of financial market stress, geopolitical uncertainty, or sovereign risk (concerns about government debt sustainability), demand for gold as a store of value increases. This "flight to safety" can override the real rate and dollar relationships — gold rallies even when real rates are rising and the dollar is strengthening if the stress event is severe enough.

The 2008 financial crisis and COVID-19 panic (March 2020) both initially saw gold sell off alongside risk assets (as investors liquidated everything for cash), then rally sharply as safe-haven demand overwhelmed the liquidation pressure.

---

### GC Trading Mechanics

**Contract specifications recap:**
- 100 troy ounces per contract
- $0.10/troy ounce minimum tick = $10 per tick
- A $10 move in gold = $1,000 per contract
- Initial margin: approximately $9,000–$12,000 per contract
- Physical delivery: settlement at licensed vaults; most retail traders close before expiration

**Trading sessions:** GC trades globally. The most important sessions:
- Asian session (typically 8 PM–2 AM ET): significant Asian physical demand flows, particularly when Chinese or Indian markets are open
- London session (3 AM–8 AM ET): European institutional flows, strong activity
- New York session (8:30 AM–2:30 PM ET): US economic data releases affect gold through their impact on rates and the dollar; highest liquidity

**Key price reactions:**
- CPI and PCE inflation data: higher-than-expected inflation initially supports gold (real rates may fall); but if the Fed is expected to raise rates aggressively in response, the rate rise expectation can override the inflation support
- FOMC meetings and Fed speeches: the most important near-term catalysts for gold, via their impact on rate expectations and the dollar
- Non-Farm Payrolls: strong employment supports rate expectations (negative for gold), weak employment reduces rate expectations (positive for gold)

---

### The Gold-Equity Correlation in Practice

Gold has historically been negatively correlated with equity markets over long horizons — it rises when stocks fall. This property makes it valuable for portfolio hedging (as discussed in School 2's hedging module).

But the correlation is not reliable over short timeframes. During acute market crises (March 2020, October 2008), gold initially fell alongside equities as investors sold everything for cash. After the initial panic, gold recovered quickly and rallied while equities remained depressed.

For a futures trader, this matters in two ways:

**1. Don't expect gold to offset intraday equity losses in real time.** On a bad equity day, gold might actually fall with equities during market hours before diverging over subsequent days. The negative correlation is a multi-week phenomenon, not a same-day hedge.

**2. Watch gold behavior during equity stress as a confirmation signal.** If equities are falling but gold is also falling (not rising), it suggests the decline is liquidity-driven (everything being sold for cash) rather than a fundamental rotation to safety. Liquidity-driven declines often recover faster. If equities are falling and gold is rising, it suggests a genuine risk-off rotation that tends to be more sustained.

---

### GC and Geopolitical Risk

Unlike CL, where geopolitical risk primarily affects supply, gold's response to geopolitical risk is about demand — specifically, the demand for a store of value when confidence in financial systems or sovereign stability is at risk.

Major geopolitical escalations (war, military conflict between significant powers, nuclear risk signaling) typically produce immediate gold rallies. These moves are often sharp and then partially reversed as the initial fear premium is priced in and the situation stabilizes without escalating further.

Trading the initial geopolitical spike in gold is difficult because the move happens at the moment of the news — before retail traders can react. The better opportunity is often the partial reversal 2–5 days after the initial spike, as the fear premium diminishes while the underlying geopolitical risk remains elevated. This "sell the peak of fear" strategy requires monitoring geopolitical news attentively and having a pre-defined response plan for major escalation scenarios.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 4: Position Sizing and Margin Management
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'futures-position-sizing-the-dollar-risk-per-contract-framework',
    content: `
Position sizing in futures is more consequential than in any other market covered in this curriculum. The leverage available in futures — 15:1 to 25:1 for equity index contracts — means that incorrect position sizing is the fastest path from a promising trading strategy to an account-destroying disaster. This lesson provides the framework that makes sizing concrete and repeatable.

---

### The Dollar Risk Per Contract Calculation

The correct approach to futures position sizing starts with the dollar risk per contract — the dollar amount lost if the stop loss is hit on a single contract.

**Formula:** Dollar risk per contract = Stop distance in points × Tick value per point × Number of ticks per point

For ES with a 20-point stop:
- 20 points × (1 point ÷ 0.25 ticks per point) × $12.50 per tick
- = 20 × 4 ticks × $12.50
- = 20 × $50 per point
- = $1,000 per ES contract

For MES with the same 20-point stop:
- Same calculation but $1.25 per tick instead of $12.50
- = 20 × $5 per point
- = $100 per MES contract

**Memorize the dollar-per-point values:**
- ES: $50 per point
- MES: $5 per point
- NQ: $20 per point
- MNQ: $2 per point
- CL: $1,000 per $1.00 move ($10 per $0.01 move)
- GC: $100 per $1.00 move ($10 per $0.10 move)

---

### The 1–2% Risk Rule Applied to Futures

The 1–2% risk rule: no single trade should risk more than 1–2% of total account equity.

**$100,000 account, 1% risk per trade:**
Maximum dollar risk per trade: $1,000.

ES trade with 20-point stop: $1,000 ÷ $1,000 per contract = 1 contract maximum.
ES trade with 10-point stop: $1,000 ÷ $500 per contract = 2 contracts maximum.
MES trade with 20-point stop: $1,000 ÷ $100 per contract = 10 contracts maximum.

**$25,000 account, 1% risk per trade:**
Maximum dollar risk per trade: $250.

ES trade with 20-point stop: $250 ÷ $1,000 per contract = 0.25 contracts. Cannot trade ES with this risk. Use MES: $250 ÷ $100 per contract = 2.5 contracts. Trade 2 MES contracts.

**The account size implication:** for any account under $50,000, ES positions with standard stop distances require using MES to maintain proper risk management. This is the intended purpose of micro contracts — they make proper position sizing accessible at smaller account sizes.

---

### Stop Distance: Setting the Right Stop for Each Setup

The stop distance directly determines how many contracts you can trade within the risk rule. Tighter stops allow larger position sizes; wider stops require fewer contracts.

The stop should be set based on the trade's structure — not set backwards from a desired position size.

**Incorrect (backwards) approach:** "I want to trade 3 ES contracts, so I'll set a 5-point stop to keep my risk at $750." The 5-point stop may be too tight for the setup's actual noise level, causing a stop-out before the trade has time to work.

**Correct approach:** "This VWAP reclaim setup has its stop at the low of the pullback — 12 points below my entry. At $50 per point × 12 points = $600 per ES contract. My $1,000 risk budget allows 1 ES contract, or I could trade 10 MES contracts for the same dollar risk."

The stop distance comes from the market structure. The position size follows from the stop distance and the risk budget. Never reverse this logic.

---

### Overnight Margin vs. Intraday Margin

Most futures brokers offer reduced intraday margin during RTH hours. This "day trading margin" can be as low as 25–50% of the standard overnight margin.

**ES example:**
- Standard overnight margin: $13,200 per contract
- Day trading intraday margin: $500–$1,000 per contract (broker-dependent)

The day trading margin makes it mathematically possible to trade many more contracts than proper risk management would allow. A trader with $10,000 who sees that intraday margin is $500 per ES contract might think they can trade 20 ES contracts — exposing themselves to a $1,000 loss per point ($20 × $50) on a 1% S&P 500 move.

**The rule:** ignore intraday margin when calculating position size. Use the 1–2% risk rule with the dollar risk per contract calculation. The intraday margin is relevant only as a check that you have enough capital to hold the position — not as a position sizing tool.

---

### Managing Margin Calls

Despite proper position sizing, margin calls can occur from:

**Overnight gaps:** if you hold a position overnight and a major event occurs while markets are closed (not applicable to futures, which trade overnight, but applicable to gaps at the weekly open on Sunday evening).

**Extended adverse moves:** a position sized at 1% risk per trade with a 20-point stop can experience a 30-point adverse move if the stop is not hit before a large event (an EIA surprise, a geopolitical shock, a significant data release during after-hours trading).

**The margin call response:** broker protocols vary, but the standard response is:
1. The broker notifies you (usually by email and platform alert)
2. You must deposit additional funds or reduce position size within a specific timeframe (often same business day or next morning)
3. If you don't respond, the broker liquidates positions at market until the account is above maintenance margin

**Prevention:** maintain a cash buffer above the required margin equal to at least the maximum possible adverse move on your positions. If you're holding 2 ES contracts with 20-point stops, maintain at least $2,000 cash above margin — the stop may not execute at the exact stop price in a fast market, and the buffer protects against the forced liquidation scenario.
`.trim()
  },

  {
    slug: 'margin-calls-overnight-risk-and-building-account-equity',
    content: `
This lesson extends the position sizing framework to the multi-session dimension — the risks that accumulate when positions are held overnight, the mechanics of account equity growth, and the practical approach to building a futures account from a smaller starting base.

---

### Overnight Risk in Futures: What Can Happen

Futures markets don't close overnight — they trade on Globex from 5:00 PM CT through the next day's session. This creates both the advantage (24-hour reaction ability) and the primary risk of futures: your position's P&L updates continuously, including at times when you may not be watching.

**Sunday evening gap risk:** the one genuine gap in futures is the weekly market close (Friday 4:00 PM CT to Sunday 5:00 PM CT). During this 49-hour window, the market is closed while the world continues to generate news. On Sunday evening at 5:00 PM CT when futures reopen, prices gap to reflect the weekend's events — elections, geopolitical developments, economic data from Asian markets, or any significant news.

**Managing Sunday gap risk:**
- Close all significant positions by Friday's close if you're not comfortable with the gap risk
- Size positions smaller on Fridays if you intend to hold into the weekend
- Use wider mental stops for positions held through the weekend (accepting more risk per contract) rather than tight stops that a normal gap might trigger

**Planned overnight catalysts:** when holding positions overnight, always check:
- Is there a Fed speaker or FOMC minutes release overnight?
- Are there significant international economic data releases (Bank of Japan, ECB announcements)?
- Are there geopolitical developments that could produce overnight moves?

Positions held through known catalysts are essentially catalyst trades — accept that the risk includes the catalyst's potential impact.

---

### The Compounding Math of a Futures Account

Futures accounts can compound dramatically from consistent profitable trading because the leverage works in reverse during drawdowns — but also accelerates growth during profitable periods.

**Example: $50,000 account, 1% risk per trade, 2 trades per day, 60% win rate, average win = 2× average loss:**

Average win: $500 (1% × 2)
Average loss: $250 (1%)
Expected value per trade: (0.60 × $500) − (0.40 × $250) = $300 − $100 = $200

Over 20 trading days, at 2 trades per day (40 trades):
Expected net income: 40 × $200 = $8,000
Return on $50,000 account: 16% in one month

This is the theoretical expectation. Actual results vary significantly due to:
- Win rate clustering (good months and bad months)
- Position sizing variance
- The gap between expected and realized stop-loss execution

The math illustrates why consistent, disciplined futures trading with proper risk management can compound significantly over time — but also why a 40% loss rate on 1% risk trades means 40% of days you're losing $250, requiring the 60% winning days to compensate.

---

### Building From a Smaller Account

The pathway from a small account to professional-scale futures trading follows a specific progression that mirrors the contract size ladder.

**Stage 1: $5,000–$15,000 — MES and MNQ only**
At this account size, ES and NQ are inappropriate (proper risk management requires too many contracts or too tight stops). Trade exclusively MES (S&P 500 micro) and MNQ (Nasdaq-100 micro). Use 5–10 contract positions, learn execution and session analysis, build consistency.

**Stage 2: $15,000–$50,000 — Transition to full-size**
At $15,000, proper risk management supports 1–2 ES contracts with 15-point stops. Begin transitioning — run a mix of MES (for finer-grained sizing) and ES (for the single-contract experience). The ES contract's larger minimum move creates better trading decisions because the real P&L impact is more significant.

**Stage 3: $50,000+ — Full ES/NQ, begin multi-contract positions**
At $50,000, the full range of ES, NQ, CL, and GC positions at professional scale becomes accessible. Multi-contract positions (2–5 ES contracts) allow scaling out of winners — closing half at the first target, trailing the remainder to the second target.

**Stage 4: $150,000+ — Full professional toolkit**
At this account size, the complete portfolio approach described in School 2's portfolio management module applies to futures: multiple uncorrelated positions (ES, CL, GC) running simultaneously, portfolio-level Greek management (for traders combining futures and options), and full access to the institutional-equivalent strategy set.

---

### The Daily Loss Limit

Professional futures traders enforce a daily maximum loss — the absolute dollar amount they will lose in a single session before stopping trading for the day.

**The recommended daily loss limit: 3× the risk per trade.**

If risk per trade is $500: daily loss limit = $1,500.

When the daily loss limit is hit, all positions are closed and no new trades are entered for the rest of the session. Period. This rule exists because the worst trading days typically involve multiple consecutive losses where decision quality deteriorates after the first loss. Stopping after 3 losses prevents the escalating mistake pattern (increasing size to recover, taking low-quality setups out of frustration) that turns a $1,500 bad day into a $5,000 catastrophic day.

The daily loss limit is the single most important risk management rule that separates traders who survive long enough to develop skill from those who blow up their accounts before they can learn from experience. Enforce it without exception.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 5: Session Analysis
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'reading-overnight-context-for-the-rth-open',
    content: `
The overnight session (Globex hours, 5:00 PM CT to 8:30 AM CT) establishes the context for the Regular Trading Hours open. Reading that context correctly — understanding what the overnight session has communicated about supply and demand before US equity markets open — is one of the highest-value preparation activities for a professional futures trader.

---

### The Overnight Narrative

Before the RTH open, the overnight session has been running for 15+ hours. During that time:
- Asian equity markets have opened and closed
- European markets have opened and are active
- Economic data from international sources has been released
- News (geopolitical, earnings, central bank decisions) has accumulated
- Futures have moved in response to all of the above

The overnight session's price action is a narrative: a story about how the world processed information while US retail traders were not watching. Reading this narrative gives you the context to interpret the RTH open correctly.

---

### The Four Questions for Pre-RTH Analysis

**Question 1: Where did the overnight session close relative to the prior RTH session's range?**

**Above the prior RTH high:** overnight buyers pushed price beyond where the prior US session topped out. This is a bullish overnight signature — buyers have been more aggressive than sellers overnight, and price opens in "price discovery" territory — above the range that attracted sellers in the prior session.

**Below the prior RTH low:** overnight sellers pushed price below where the prior US session found support. Bearish overnight signature — sellers have been more aggressive, and the prior session's support has been breached.

**Inside the prior RTH range:** the overnight session has been range-bound, with neither buyers nor sellers establishing new extremes. Neutral overnight signature — the RTH open is likely to be influenced by early session behavior rather than having a predetermined directional bias.

**Question 2: What is the overnight range (ONH to ONL), and where is the current price within it?**

A narrow overnight range (less than half the typical overnight range for that instrument) suggests consolidation — the market is waiting for the RTH session to provide direction. Wide overnight ranges suggest active positioning is occurring overnight.

The position of the current price within the overnight range:
- Near the ONH at the RTH open: buyers have been dominant overnight; the open tests overnight highs
- Near the ONL at the RTH open: sellers have been dominant; the open may continue lower or reverse off overnight lows
- Near the middle of the overnight range: balanced positioning; the RTH open will establish initial direction

**Question 3: Were there any significant overnight events (economic data, central bank decisions, geopolitical news)?**

Significant events that moved the overnight session explain the overnight range and position context. If the overnight move was driven by a specific catalyst, that catalyst's impact has likely already been priced in — and the RTH session may see "sell the news" behavior even if the news was positive.

If no significant events explain the overnight move, the move is structural (position-driven) and may be more likely to extend into the RTH session.

**Question 4: What are related markets telling you?**

ES and NQ correlation: if both are up overnight, the picture is consistent. If they're diverging (ES up, NQ down or flat), read the divergence as described in the ES/NQ module.

International equity indices: European equity futures (DAX, FTSE) that are down overnight while US futures are flat suggest potential catch-down when European markets open their cash session.

Crude oil and gold: significant moves in these markets overnight can influence the RTH open for equity futures — particularly for the energy and materials sectors that have large weightings in the S&P 500.

---

### Constructing the Pre-Market View

After answering the four questions, synthesize a view:

**Bullish context:** price is above the prior RTH high, the overnight range is above yesterday's level, related markets (European equities, US futures, NQ) are consistent, no negative overnight catalyst explains the setup.

**Bearish context:** price is below the prior RTH low, overnight session showed sustained selling, related markets confirm weakness, no positive catalyst provides a reversal catalyst.

**Neutral/wait context:** price is inside the prior RTH range, overnight range is narrow, no clear directional bias from related markets, or the overnight session had contradictory signals (NQ up, ES flat, for example).

This pre-market view is the starting point for the RTH session — not a trading signal, but a directional lean that informs which setups you'll prioritize. A bullish pre-market view means VWAP reclaim setups (buying dips to VWAP) have higher priority than short setups. A neutral view means the first 30-minute opening range is more important for establishing direction.

---

### The Gap-Up and Gap-Down Open

When ES or NQ opens significantly above or below the prior RTH close (typically more than 0.3%), a "gap" has occurred. Gaps have specific behavioral characteristics:

**Gap-up opens (ES opens above prior RTH high):**
- If the gap holds (price stays above the prior RTH high after the first 30 minutes): trend day higher is likely. Trade long setups only.
- If the gap fails (price falls back below the prior RTH high within the first 30 minutes): "gap fill" behavior — the gap tends to close, with price trading back toward the prior close. Consider short setups targeting the prior close or midrange.

**Gap-down opens (ES opens below prior RTH low):**
- Gap holds: trend day lower. Trade short setups only.
- Gap fills (price recovers above prior RTH low): potential reversal day. Consider long setups.

The gap-fill tendency is statistically reliable for small gaps (0.3–0.7% gaps fill approximately 70% of the time within the first 90 minutes of trading). Large gaps (> 1%) fill less reliably — the larger the gap, the more likely it represents a genuine new-direction move rather than an overnight overreaction that reverts.
`.trim()
  },

  {
    slug: 'trend-days-vs-range-days-identifying-session-character',
    content: `
The most important analytical decision a futures day trader makes is identifying the character of the current session: is this a trend day or a range day? Every tactical decision — which setups to trade, which direction to favor, how aggressively to trail stops — flows from this determination.

---

### The Two Primary Session Characters

**Trend day:** the underlying moves primarily in one direction from open to close. One side (buyers or sellers) is persistently dominant throughout the session. Price makes a new session high or low in the final hour. VWAP is consistently above (uptrend) or below (downtrend) the price for the majority of the session.

On trend days:
- Buying dips to VWAP (in an uptrend) is the primary strategy
- Short setups against the trend fail repeatedly
- Profit targets should be extended — the trend continues further than most traders expect
- Trailing stops are more appropriate than fixed targets

**Range day:** the underlying oscillates between a defined high and low throughout the session. Neither buyers nor sellers sustain a directional advantage for more than 30–60 minutes. The session closes near the middle of the day's range. VWAP oscillates within the price range throughout the day.

On range days:
- Selling the range high and buying the range low is the primary strategy
- Breakout attempts fail repeatedly (false breakouts are common)
- Profit targets should be fixed at the range boundary — don't expect follow-through
- Trend-following strategies lose money repeatedly as the market reverses at extremes

The fundamental error most futures day traders make: applying trend-day tactics on range days (running stops too wide, expecting breakouts to follow through) and applying range-day tactics on trend days (taking profit too early at "resistance," re-entering short at new highs that continue higher).

---

### Identifying Session Character at the Open

Session character is not always identifiable at the open — it often becomes clear in the first 30–60 minutes. But specific pre-market indicators give early signals:

**Signals of a likely trend day:**
- Large gap open (> 0.5% above or below prior close)
- Major overnight catalyst (economic data, Fed decision, geopolitical event)
- VIX spiking significantly at the open
- High pre-market futures volume (above 1.5× average for the time of day)
- Strong correlation between ES and NQ (both moving in the same direction with similar magnitude)

**Signals of a likely range day:**
- Flat overnight session (price is near the prior close)
- No significant catalysts on the economic calendar
- VIX is flat or declining
- Low pre-market volume relative to average
- Mixed signals between ES and NQ

**The first 30 minutes as confirmation:** regardless of pre-market signals, let the first 30 minutes confirm the character:
- If the opening range is being tested and the tests are reversing: range day confirmed. Trade at the range extremes.
- If the opening range has been broken cleanly and the break is being held: potential trend day in the breakout direction. Prioritize trend-following strategies.

---

### Adapting to Session Character Mid-Session

Session character can change. A range day can become a trend day after a major headline or technical level break mid-session. A trend day can stall and enter a trading range after an initial directional surge.

The key signals that session character is changing:

**Range day becoming a trend day:**
- Price breaks cleanly above the range high or below the range low on significantly above-average volume
- The break is sustained for more than 15–20 minutes without reverting to the range
- Volume accelerates as price moves away from the range boundary

**Trend day entering a range:**
- Price stalls near a major resistance/support level for 30+ minutes without breaking through
- Volume decreases significantly as the trend stalls
- Price begins oscillating in a narrowing range below the day's high or above the day's low

When you detect a character change, immediately adjust your strategy: if you were shorting range extremes and the day has just broken out as a trend day, stop the range-bound strategy and either get out of the way or go with the trend.

---

### The Volume Profile as Session Character Indicator

The volume profile — a histogram showing how much volume occurred at each price level — is one of the most useful tools for confirming session character throughout the day.

**Trend day volume profile:** a long, thin profile with volume distributed across a wide price range. No single price level has dramatically concentrated volume — the market spent equal time at many different levels, consistent with sustained directional movement.

**Range day volume profile:** a fat, bell-shaped profile centered on a single price area (the value area). High volume is concentrated at the middle of the range — the market spent most of its time at these levels, consistent with oscillation around a central value.

The volume profile is visible in real time on most professional charting platforms (TradingView, Sierra Chart, NinjaTrader). When the day's profile is forming a bell shape, it confirms range behavior. When it's forming a narrow, tall distribution, it confirms trending behavior.

Using the volume profile in conjunction with the key levels (ONH, ONL, PDH, PDL, VWAP) gives you the most complete picture of session character available within the trading session itself.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 6: Execution and Risk Controls
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'futures-execution-pre-session-rules-and-mental-edge-for-futures',
    content: `
School 3's final lesson integrates the technical knowledge from the preceding modules with the execution discipline and mental edge framework from the broader EdgeFlow curriculum. Knowing how futures markets work is necessary but not sufficient — the trader who executes with precision and controls their psychology under real-money pressure is the one who captures the edge that the technical knowledge provides.

---

### The Pre-Session Routine

Every professional futures trading session begins with a structured pre-session preparation period. The specific content of the preparation was established in the session analysis modules. The routine here establishes how to formalize it into a consistent, repeatable practice.

**30 minutes before RTH open (8:00 AM CT):**

1. Review overnight session: answer the four pre-RTH questions (position relative to prior RTH range, overnight range analysis, overnight events, related markets).

2. Identify key levels for the session:
   - ONH and ONL from the overnight session
   - PDH and PDL from yesterday's RTH session
   - Prior week's high and low (for context on multi-day structure)
   - Current VWAP at the time of review (RTH VWAP begins calculating from the 8:30 AM CT open)

3. Mark these levels on your chart. These are the levels that will matter today. Don't add additional levels — having too many levels creates paralysis.

4. Assess the economic calendar: what data is being released today? At what time? What is the likely market reaction if the data surprises?

5. Determine session bias: based on the pre-RTH analysis, is the probability slightly bullish, slightly bearish, or neutral? This is not a trading signal — it's the directional lean that informs which setups you'll prioritize.

6. Set your daily risk limit: reconfirm the maximum dollar loss for the session. Write it down. When that number is hit, you stop trading.

**10 minutes before RTH open:**

7. Check the Mental Edge readiness score in EdgeFlow. If the score is below the threshold (typically 60), acknowledge the signal. This doesn't mean you can't trade — it means you enter with awareness that your decision-making capacity may be impaired and that smaller sizing or fewer trades is appropriate.

8. Brief mental reset: 2 minutes of focused breathing or any other centering practice you've established. The purpose is to transition from preparation mode to execution mode — to approach the open with a clear, present mindset rather than the analysis residue from the preparation session.

---

### Intraday Risk Controls

Beyond the daily loss limit, professional futures traders apply intraday controls that prevent the most common escalating loss scenarios.

**The consecutive loss rule:** after 3 consecutive losing trades, step away from the screen for at least 30 minutes before entering another trade. Consecutive losses impair judgment through loss aversion and frustration. The 30-minute pause allows emotional reset and prevents the "revenge trading" pattern — taking increasingly large or low-quality trades to recover losses quickly.

**The position limit:** never trade more than the maximum number of contracts specified in your pre-session plan. If you planned for 2 ES contracts and the trade is moving in your favor, do not add a third contract impulsively. Adding contracts to a winning position can be appropriate (scaling in) when it's part of a predetermined plan — not as an impulse during the trade.

**The time limit:** futures day traders typically focus their activity within 2–3 hours of the RTH open (8:30–11:30 AM CT) and the final hour before the close (2:00–3:15 PM CT). The midday period (11:30 AM–2:00 PM CT) is characterized by lower volume, wider spreads, and more erratic price behavior. Most professionals reduce or eliminate trading during the midday period and take a break.

**The catalyst avoidance rule:** if a significant economic data release is scheduled within 15 minutes of your intended entry, wait until after the release to enter. Trading into a known catalyst is accepting binary risk — the report can produce a move in either direction that hits your stop before your thesis has time to develop.

---

### Mental Edge Considerations Specific to Futures

The Mental Edge framework from School 5 applies to futures with specific considerations unique to the instrument's characteristics.

**The mark-to-market psychology:** every futures position produces daily P&L swings that are realized in cash. For traders accustomed to long-term stock investing (where paper losses don't affect the cash balance), the daily settlement reality can be psychologically jarring. An overnight position that loses $1,500 has $1,500 physically removed from your account — not a "paper loss" but a realized cash deduction.

The psychological implication: futures P&L volatility is more viscerally felt than options or stock P&L. Position sizing that produces 1% risk per trade is absolutely necessary for maintaining the emotional stability to continue trading systematically through losing periods. Oversizing — even slightly — creates psychological pressure that compromises decision quality.

**The speed trap:** futures markets, particularly during high-activity RTH periods, move at speeds that can trigger impulsive decisions. An ES level break that looks decisive on the 1-minute chart may have reversed by the time you've processed and entered the order. The appropriate response to a missed entry is to wait for the next setup — not to chase the entry at an increasingly worse price.

The discipline of "if I missed the entry, I wait for the next one" is one of the most difficult and most important behaviors to develop in futures trading. New futures traders consistently chase entries and consistently execute at the worst possible prices because of it.

**Journaling futures trades:** the same journaling discipline applied to options trades in the academy applies to futures. Every futures trade receives a journal entry: the setup identified, the entry rationale, the exit result, and the process assessment. The specific questions for futures journal entries include:
- Did I wait for proper setup confirmation or did I enter early/impulsively?
- Was the stop placed at the correct technical level or was it placed at a dollar amount that didn't match the setup?
- Did I follow the pre-session routine completely?
- Was my session character assessment correct?

Over 50+ journal entries, the patterns that emerge will tell you more about your specific edge and specific weaknesses than any additional technical education can.

---

### Integrating Futures With the Options Book

For traders running both an options income portfolio (from School 2) and active futures positions (from School 3), the integration creates both benefits and risks:

**Benefits:** futures positions can serve as delta hedges for the options book (short ES contracts to offset accumulated positive delta in bull put spreads). Futures provide intraday liquidity and reaction capability that options can't match. The combined toolkit covers more market regimes than either instrument alone.

**Risks:** capital allocation between the two strategies requires explicit planning. If both the options book and futures positions require simultaneous margin, you can find yourself with insufficient capital to manage either properly during an adverse period. Set explicit capital allocation before running both simultaneously: for example, "60% of account capital is dedicated to the options income book, 30% is available for futures margin and buffer, 10% is held in reserve."

The complete EdgeFlow terminal integrates the options portfolio's Greek exposure with active futures positions — showing how a futures short on ES reduces the options portfolio's net positive delta and what the combined portfolio's aggregate exposure looks like at any moment. This integration view is what separates the EdgeFlow approach from platforms that treat each position in isolation.

School 4 — Trade Execution — takes everything from Schools 1, 2, and 3 and translates it into the systematic trade planning process that the EdgeFlow terminal is built to support. The trade plan, the execution checklist, the post-trade review — the formal process that makes the knowledge from the prior three schools consistently actionable.
`.trim()
  }

];

const LESSON_META = {
  "futures-contract-specifications-and-the-cme-globex-session": {
    legacySlug: "futures-contract-specs",
    moduleTitle: "Futures Mechanics & Contracts",
    title: "Futures Contract Specifications and the CME Globex Session",
    description: "CME Globex session structure, contract specifications, rollover mechanics, and daily mark-to-market settlement.",
    sortOrder: 1,
    estimatedMinutes: 35,
    difficultyLevel: 3,
    conceptTags: ["futures", "globex", "sessions", "contract-specs", "tick-value", "mark-to-market"],
  },
  "futures-rollover-and-the-seasonal-patterns-that-matter": {
    legacySlug: "futures-rollover",
    moduleTitle: "Futures Mechanics & Contracts",
    title: "Futures Rollover and the Seasonal Patterns That Matter",
    description: "How futures rollovers work, what expiration dynamics create, and how seasonal patterns inform context without becoming standalone signals.",
    sortOrder: 2,
    estimatedMinutes: 28,
    difficultyLevel: 3,
    conceptTags: ["futures", "rollover", "seasonality", "expiration", "commodities", "context"],
  },
  "es-and-nq-correlation-divergence-and-key-levels": {
    legacySlug: "futures-es-nq-correlation",
    moduleTitle: "ES & NQ — Index Futures",
    title: "ES and NQ: Correlation, Divergence, and Key Levels",
    description: "How ES and NQ move together, what divergence signals, and how ONH, ONL, VWAP, and prior-day levels guide intraday decisions.",
    sortOrder: 1,
    estimatedMinutes: 34,
    difficultyLevel: 3,
    conceptTags: ["futures", "es", "nq", "correlation", "divergence", "key-levels", "vwap"],
  },
  "trading-es-and-nq-setups-and-execution": {
    legacySlug: "futures-key-levels",
    moduleTitle: "ES & NQ — Index Futures",
    title: "Trading ES and NQ: Setups and Execution",
    description: "VWAP reclaims, opening range breakouts, key-level reactions, and the execution discipline for liquid index futures.",
    sortOrder: 2,
    estimatedMinutes: 32,
    difficultyLevel: 3,
    conceptTags: ["futures", "es", "nq", "setups", "execution", "opening-range", "vwap"],
  },
  "crude-oil-futures-eia-reports-and-geopolitical-drivers": {
    legacySlug: "futures-crude-oil",
    moduleTitle: "CL & GC — Commodities",
    title: "Crude Oil Futures: EIA Reports and Geopolitical Drivers",
    description: "The supply, inventory, OPEC, dollar, and geopolitical forces that drive crude oil futures.",
    sortOrder: 1,
    estimatedMinutes: 30,
    difficultyLevel: 3,
    conceptTags: ["futures", "crude-oil", "cl", "eia", "opec", "geopolitics"],
  },
  "gold-futures-the-dollar-rates-and-safe-haven-framework": {
    legacySlug: "futures-gold",
    moduleTitle: "CL & GC — Commodities",
    title: "Gold Futures: The Dollar, Rates, and Safe-Haven Framework",
    description: "How real rates, the US dollar, and safe-haven demand shape gold futures behavior.",
    sortOrder: 2,
    estimatedMinutes: 30,
    difficultyLevel: 3,
    conceptTags: ["futures", "gold", "gc", "real-rates", "dollar", "safe-haven"],
  },
  "futures-position-sizing-the-dollar-risk-per-contract-framework": {
    legacySlug: "futures-sizing-for-leverage",
    moduleTitle: "Position Sizing & Margin",
    title: "Futures Position Sizing: The Dollar Risk Per Contract Framework",
    description: "The dollar-risk-per-contract framework, proper use of micro contracts, and why intraday margin is not a sizing tool.",
    sortOrder: 1,
    estimatedMinutes: 34,
    difficultyLevel: 3,
    conceptTags: ["futures", "position-sizing", "leverage", "margin", "risk-management", "micros"],
  },
  "margin-calls-overnight-risk-and-building-account-equity": {
    legacySlug: "futures-managing-overnight-risk",
    moduleTitle: "Position Sizing & Margin",
    title: "Margin Calls, Overnight Risk, and Building Account Equity",
    description: "How overnight risk, margin calls, account progression, and daily loss limits shape a professional futures account.",
    sortOrder: 2,
    estimatedMinutes: 30,
    difficultyLevel: 3,
    conceptTags: ["futures", "margin-call", "overnight-risk", "account-growth", "daily-loss-limit"],
  },
  "reading-overnight-context-for-the-rth-open": {
    legacySlug: "futures-session-analysis",
    moduleTitle: "Session Analysis",
    title: "Reading Overnight Context for the RTH Open",
    description: "The four-question pre-RTH framework for turning overnight futures action into an actionable session bias.",
    sortOrder: 1,
    estimatedMinutes: 28,
    difficultyLevel: 3,
    conceptTags: ["futures", "session-analysis", "overnight-context", "rth-open", "market-preparation"],
  },
  "trend-days-vs-range-days-identifying-session-character": {
    legacySlug: null,
    moduleTitle: "Session Analysis",
    title: "Trend Days vs. Range Days: Identifying Session Character",
    description: "How to distinguish trend days from range days, adapt mid-session, and use volume profile as confirmation.",
    sortOrder: 2,
    estimatedMinutes: 28,
    difficultyLevel: 3,
    conceptTags: ["futures", "trend-day", "range-day", "session-character", "volume-profile"],
  },
  "futures-execution-pre-session-rules-and-mental-edge-for-futures": {
    legacySlug: "futures-execution-discipline",
    moduleTitle: "Execution & Risk Controls",
    title: "Futures Execution: Pre-Session Rules and Mental Edge for Futures",
    description: "The pre-session routine, intraday risk controls, futures-specific psychology, and integration with the options book.",
    sortOrder: 1,
    estimatedMinutes: 32,
    difficultyLevel: 3,
    conceptTags: ["futures", "execution", "risk-controls", "mental-edge", "pre-session-routine"],
  },
};

async function getModuleMap() {
  const school = await prisma.academySchool.findUnique({ where: { slug: SCHOOL_SLUG } });
  if (!school) throw new Error("FUTURES_TRADING school not found. Run prisma/seed-academy.ts first.");

  const modules = await prisma.academyModule.findMany({
    where: { schoolId: school.id },
    select: { id: true, title: true },
  });

  return new Map(modules.map((module) => [module.title, module.id]));
}

async function disableOldGlobexShell() {
  await prisma.academyLesson.updateMany({
    where: { slug: "futures-globex-and-sessions" },
    data: { isPublished: false, sortOrder: 99 },
  });
}

async function upsertLesson(lesson, moduleMap) {
  const meta = LESSON_META[lesson.slug];
  if (!meta) throw new Error(`Missing metadata for ${lesson.slug}`);

  const moduleId = moduleMap.get(meta.moduleTitle);
  if (!moduleId) throw new Error(`${meta.moduleTitle} module not found. Run prisma/seed-academy-s3-s6.ts first.`);

  const data = {
    moduleId,
    slug: lesson.slug,
    title: meta.title,
    description: meta.description,
    sortOrder: meta.sortOrder,
    estimatedMinutes: meta.estimatedMinutes,
    difficultyLevel: meta.difficultyLevel,
    conceptTags: meta.conceptTags,
    readingContent: lesson.content,
    isPublished: SHOULD_PUBLISH,
  };

  const current = await prisma.academyLesson.findUnique({ where: { slug: lesson.slug } });
  if (current) {
    await prisma.academyLesson.update({ where: { id: current.id }, data });
    return "updated";
  }

  if (meta.legacySlug) {
    const legacy = await prisma.academyLesson.findUnique({ where: { slug: meta.legacySlug } });
    if (legacy) {
      await prisma.academyLesson.update({ where: { id: legacy.id }, data });
      return "migrated";
    }
  }

  await prisma.academyLesson.create({ data });
  return "created";
}

async function main() {
  console.log("Loading School 3 Futures Trading content...\n");
  const moduleMap = await getModuleMap();
  let loaded = 0;

  for (const lesson of LESSONS) {
    const action = await upsertLesson(lesson, moduleMap);
    console.log(`  ${action}: ${lesson.slug}`);
    loaded++;
  }

  await disableOldGlobexShell();

  console.log(`\nDone. ${loaded}/${LESSONS.length} School 3 lessons loaded.`);
  console.log(`Published: ${SHOULD_PUBLISH ? "yes" : "no"}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
