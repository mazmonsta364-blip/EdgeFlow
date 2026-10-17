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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S2M2 === "true";
const SCHOOL_SLUG = "OPTIONS_TRADING";
const MODULE_TITLE = "Risk Management";

const PART_1 = [
  {
    slug: "risk-defined-vs-undefined",
    title: "Defined Risk vs Undefined Risk: What You Can Actually Lose",
    sortOrder: 1,
    readingContent: `Every options position falls into one of two categories: defined risk or undefined risk. This is the most important structural distinction in options trading. Understanding it — and choosing deliberately between the two — is the foundation of a professional risk management approach.

---

### Defined Risk

A defined risk position has a maximum loss that is known precisely before you enter the trade. It cannot increase beyond that amount regardless of what the market does.

**Example:** You sell a put credit spread on SPY — sell the $540 put, buy the $535 put. The spread is 5 points wide. Maximum loss = $500 per spread (the full width), minus the premium you collected. If you collected $1.50, your maximum loss is $350.

No matter how far SPY falls — $100, $200, the entire index — your loss on this spread cannot exceed $350. The long $535 put you bought caps the loss at that level.

**The defining feature:** a long option at a further OTM strike creates an absolute loss ceiling. The position is "defined" by that ceiling.

Defined risk structures include: credit spreads (bull put spread, bear call spread), debit spreads, iron condors, iron butterflies, and any long options position (maximum loss = premium paid).

**Why defined risk matters:** you can size precisely. If your maximum loss is $350 and you have a $35,000 account, that's exactly 1% of capital at risk. You can calculate this before entry and know with certainty what the worst case looks like. There are no surprises.

---

### Undefined Risk

An undefined risk position has a theoretical maximum loss that far exceeds any reasonable position size — potentially unlimited.

**Example:** You sell a naked put on SPY — sell the $540 put with no long put to protect you. If SPY falls to $480, the $540 put is now worth $60 — a $6,000 loss per contract. If SPY falls to $400 (a severe market crash), the $540 put is worth $140 — a $14,000 loss per contract.

There is no floor. The position loses $50 for every $1 SPY falls, with no limit other than zero.

Undefined risk structures include: naked short puts, naked short calls, naked short straddles/strangles, and covered calls (which have limited upside but full downside on the underlying).

**The risk reality:** naked short puts on indices like SPY have a floor because the index cannot go below zero. But the practical risk — a 30–50% market decline during a crisis — is still enormous relative to the premium collected. A naked short put that collected $3.00 ($300 per contract) can produce losses of $10,000–$20,000 per contract in a crash scenario.

---

### Why Professional Traders Use Both

Defined risk positions are not automatically superior. Undefined risk positions have real advantages that make them appropriate in specific contexts for appropriately capitalized traders.

**Undefined risk advantages:**
- Higher premium collection (no cost of the long hedge leg)
- Better theta decay profile (collecting premium on a single short option rather than paying for a protective wing)
- Simpler management (one leg, not two)
- Often better fills (single-leg options are more liquid than spreads)

**When undefined risk is appropriate:**
- Well-capitalized accounts with enough margin to withstand adverse moves
- High-conviction, actively managed positions with strict stop-loss discipline
- Index products (SPX, ES) where the "unlimited" risk has a practical floor
- Experienced traders who understand margin requirements and can act quickly

**When defined risk is mandatory:**
- Smaller accounts where the margin required for naked options consumes too large a fraction of capital
- Learning environments — new traders should always start with defined risk
- High-volatility market regimes where outsized moves are more likely
- Any position where you cannot actively monitor and respond to adverse moves

**The EdgeFlow default:** the signal engine's Conservative and Balanced tiers always recommend defined risk structures. The Aggressive tier may include undefined risk positions (naked short options) but does so only at the explicit discretion of the trader and only after the account meets size and experience thresholds.

---

### The Mental Model

Think of defined risk as buying insurance for your short option. You pay a cost (the long hedge leg premium), and in exchange you receive a guarantee: no matter what happens, you cannot lose more than a known amount.

Whether that insurance is worth the cost depends on the premium differential. In high-IV environments, the premium collected from the short option is large enough that paying for the long hedge still leaves substantial net premium. In low-IV environments, the hedge cost can consume most of the premium, making defined risk structures less attractive relative to their undefined counterparts.

The module on credit spreads will cover exactly when the spread structure adds value versus when a naked option is more efficient. The principle established here — know your maximum risk before you enter — applies to every trade regardless of structure.`,
  },
  {
    slug: "risk-spreads-vs-naked",
    title: "Credit Spreads vs Naked Options: Why Professionals Choose Spreads",
    sortOrder: 2,
    readingContent: `The choice between a credit spread and a naked short option is one of the most common decisions a premium seller faces. It's not just a risk management decision — it's a capital efficiency decision, a probability decision, and a strategy decision simultaneously.

This lesson gives you the complete comparison so you can make it deliberately.

---

### The Naked Short Put

You sell one SPY $540 put for $3.00 ($300 credit).

**Maximum profit:** $300 (if SPY closes above $540 at expiration)
**Maximum loss:** Theoretically $54,000 (if SPY goes to zero), practically $25,000–$35,000 in a severe crash
**Breakeven:** $537 (strike minus premium collected)
**Margin requirement:** Approximately $5,000–$8,000 per contract (broker-dependent)
**Theta income per day:** Full theta on one put — approximately $0.08/day (30 DTE)
**Probability of max profit (rough):** 70% (delta of 0.30 short put = 70% probability of expiring worthless)

---

### The Bull Put Credit Spread

You sell the SPY $540 put for $3.00 and buy the SPY $530 put for $1.50. Net credit: $1.50 ($150).

**Maximum profit:** $150 (if SPY closes above $540 at expiration)
**Maximum loss:** $850 (10-point spread width × $100, minus $150 credit)
**Breakeven:** $538.50 (short strike minus net credit)
**Margin requirement:** $1,000 (the spread width — no additional margin needed beyond this)
**Theta income per day:** Reduced (you're paying theta on the long put, offsetting some of what you collect)
**Probability of max profit:** Similar to the naked put — approximately 65–70%

---

### The Direct Comparison

| Factor | Naked Put | Credit Spread |
|---|---|---|
| Premium collected | $300 | $150 |
| Maximum loss | ~$30,000+ | $850 |
| Capital required | $5,000–$8,000 | $1,000 |
| Return on capital | ~4–6% | ~15% |
| Risk if assigned | Full stock position | Capped at spread width |
| Flexibility to roll | Higher (more premium) | Lower (less premium) |

**The counterintuitive result:** the credit spread, despite collecting less absolute premium, often produces a higher return on capital than the naked put — because the capital required is dramatically lower.

If you allocate $8,000 to one naked put collecting $300, your return on capital is 3.75%.

If you allocate $8,000 to eight credit spreads ($1,000 each) collecting $150 apiece, your total collection is $1,200 — a 15% return on the same capital, with an $850 maximum loss per spread rather than a $30,000+ risk on a single position.

---

### When the Naked Option Wins

The naked option is preferable when:

**Premium is high enough.** If the naked put collects $8.00 and the protective long put costs $6.00, the spread nets only $2.00 while the naked collects $8.00. The hedge costs 75% of the premium — inefficient. In high-IV environments on liquid underlyings, the naked option sometimes collects enough premium that the hedge cost isn't justified.

**Active management is planned.** A trader who monitors positions throughout the day and has the discipline to stop out quickly can manage naked options more effectively. The wider stop-loss flexibility (more premium buffer) and simpler single-leg management can justify the undefined risk.

**The underlying is an index with a practical loss floor.** A naked short put on SPX has a theoretical maximum loss of the full index value — but the practical risk in the worst historical scenarios (2008, 2020) was a 35–60% decline. For a trader who has sized the position correctly relative to their account, that risk is manageable.

---

### When the Credit Spread Wins

The credit spread is preferable when:

**Account size is limited.** With $25,000, selling naked SPX puts requires allocating a large fraction of capital to margin. A credit spread on the same underlying requires $2,500–$5,000 per spread — allowing proper diversification across multiple positions and underlyings.

**Market conditions are uncertain.** In high-volatility regimes, undefined risk positions can move against you faster than you can react. The defined maximum loss of a spread removes the scenario where an overnight gap creates a loss exceeding your stop.

**You're still building experience.** Every new options strategy should be learned with defined risk first. The spread structure forces you to think about both your entry strike (the short) and your protection (the long) — building the analytical habit that serves you when you eventually add undefined risk positions.

**The rule:** always know which category your position falls into before you enter. Never accidentally take undefined risk when you intended to take defined risk.`,
  },
  {
    slug: "risk-otm-options",
    title: "Out-of-the-Money Options: How They Work and Why They Mislead Beginners",
    sortOrder: 3,
    readingContent: `Premium sellers have a statistical edge that options buyers do not. Understanding exactly what that edge is — where it comes from, how large it is, and what its limitations are — is essential before you commit capital to any options strategy.

---

### The Probability Foundation

When you sell an OTM put with a delta of 0.25, that delta tells you something important: the option has approximately a 25% probability of expiring in the money.

Equivalently: there is approximately a 75% probability the option expires worthless — which is your maximum profit scenario.

This is where the premium seller's edge begins. If you sell this option 100 times in identical conditions, approximately 75 times you keep the full premium and 25 times the option expires in the money (though not necessarily at maximum loss — the underlying may finish only slightly in the money).

Over a large enough sample, this 75% win rate produces a positive expected value — if the premium collected exceeds the expected losses from the 25% losing trades.

---

### Probability of Profit vs. Expected Value

Probability of profit (POP) is the likelihood of making any profit on a trade. For a short OTM put, POP ≈ 1 − delta, adjusted slightly for the premium collected.

But POP alone is not enough. You also need expected value — what the average outcome is across all scenarios.

A trade with 90% POP but a 10× loss when it fails has a negative expected value despite the high win rate. This is the danger of selling very far OTM options: the win rate is high but the occasional large loss can overwhelm the collected premium.

**The premium seller's challenge:** the market prices options to be approximately fair — meaning the expected value of buying and selling options is theoretically close to zero before transaction costs. The edge comes from:

**1. The volatility risk premium.** Implied volatility consistently overstates realized volatility over time. Options are priced as if the underlying will move more than it actually does. Sellers of premium capture this overpayment systematically. This premium has averaged approximately 2–5 volatility points over most measured periods — meaning if IV is 20%, realized volatility has historically been closer to 15–18%.

**2. Behavioral and structural demand.** Retail investors and portfolio managers consistently overpay for protection (put options). The demand for downside protection creates a structurally elevated put premium, particularly in OTM puts. This is why the volatility skew exists and why selling OTM puts has historically been profitable over long periods.

**3. Process edge.** Disciplined traders who sell at high IV, manage positions systematically, and avoid catastrophic losses capture the volatility risk premium more efficiently than those who trade randomly.

---

### The Expected Move

The expected move is a concept derived from the option's implied volatility. It represents one standard deviation of the underlying's expected price range over the life of the option.

**Approximation:** Expected move ≈ ATM straddle price

If the 30-DTE ATM SPY straddle (the combined price of the ATM call and put) costs $14.00, the market is pricing in an expected move of approximately ±$14 over the next 30 days — roughly ±2.5% at SPY $550.

This means: the market expects SPY to be within $536–$564 at expiration with approximately 68% probability (one standard deviation). There is approximately a 16% probability SPY falls below $536 and a 16% probability it rises above $564.

**Application for strike selection:** if you sell the $530 put (below the expected move), you're positioned outside the range the market considers likely. Your strike is more than one standard deviation below current price. This doesn't mean SPY can't reach $530 — it means the probability is approximately 10–15% based on current pricing.

The Smart Strike Selector in EdgeFlow uses delta to approximate these probabilities automatically. A 0.20 delta strike has approximately a 20% chance of being in the money at expiration.

---

### Realistic Win Rates at Different Deltas

| Short Strike Delta | Approx. POP | Premium Profile |
|---|---|---|
| 0.10 delta | ~90% | Very low premium; occasional catastrophic loss |
| 0.20 delta | ~80% | Low-moderate premium; manageable loss profile |
| 0.30 delta | ~70% | Moderate premium; standard edge |
| 0.40 delta | ~60% | Higher premium; closer to ATM, more directional risk |
| 0.50 delta (ATM) | ~50% | Maximum premium; essentially a directional bet |

The optimal delta for credit spreads — from a risk-adjusted return standpoint — is typically in the 0.20–0.35 range. Below 0.20, premiums are too thin to justify position monitoring and transaction costs. Above 0.35, the increasing gamma risk and directional exposure begins to outweigh the higher premium.

The EdgeFlow signal engine's Conservative tier targets the 0.20–0.30 range and Balanced tier targets 0.35–0.45 for exactly these reasons.

---

### What the Win Rate Does Not Tell You

A 70% win rate does not mean you'll win 7 out of every 10 trades in any specific 10-trade sequence. Probability doesn't work that way.

In any given 10-trade sequence, you might win 4 or win 9. The 70% expectation only becomes reliable over hundreds of trades. This is why risk management and position sizing are as important as strategy selection — you need to survive the inevitable losing streaks that occur even in profitable strategies.

The two most common mistakes that destroy otherwise sound premium-selling approaches:

**Oversizing:** taking positions large enough that a string of 3–4 consecutive losses materially damages the account. If each loss on a single position is 5% of account value and you have 4 consecutive losses, you've lost 20% before the statistical edge has had a chance to manifest.

**Holding through catastrophic moves:** not closing losing positions when stop levels are hit, hoping for recovery. This converts manageable defined losses into account-threatening events.

The strategy has edge. The risk management determines whether you're around long enough to collect it.`,
  },
  {
    slug: "risk-assignment",
    title: "Assignment Risk: What It Is, When It Happens, and How to Manage It",
    sortOrder: 4,
    readingContent: `Assignment is one of the most misunderstood concepts in options trading. New options sellers frequently panic when they receive an assignment notice, believing something has gone wrong. In most cases, assignment is simply the mechanics of the contract working as designed. Understanding when assignment happens, what it produces, and how to manage it removes the anxiety and reveals a manageable — sometimes advantageous — event.

---

### What Assignment Means

When you sell an option, you take on an obligation. If the buyer of that option chooses to exercise it, you are "assigned" — obligated to fulfill the terms of the contract.

**If you are short a put and get assigned:** you are obligated to buy 100 shares of the underlying at the strike price, per contract. If you sold the SPY $540 put and get assigned, you must purchase 100 shares of SPY at $540 — regardless of where SPY is currently trading.

**If you are short a call and get assigned:** you are obligated to sell 100 shares of the underlying at the strike price. If you sold a covered call at $560 and get assigned, you sell your 100 shares of SPY at $560.

Assignment occurs when the option buyer exercises their right. For American-style options (standard equity and ETF options), the buyer can exercise at any time before expiration. For European-style options (SPX, NDX, RUT index options), exercise only occurs at expiration.

---

### When Assignment Actually Happens

Despite the theoretical possibility of early assignment at any time on American-style options, early assignment is relatively rare in practice. It occurs primarily in three circumstances:

**1. Deep in-the-money options near expiration.** When an option has little or no extrinsic value remaining, there is no reason to wait. The holder exercises immediately to capture the intrinsic value. For a deeply ITM put on SPY with 2 DTE and $0.02 of extrinsic value, the holder is better off exercising now rather than waiting.

**2. Before ex-dividend date (for calls).** Call holders sometimes exercise early on the day before a stock goes ex-dividend to capture the dividend payment. If a stock pays a $0.50 dividend and the call is deep ITM, the holder might exercise to receive the dividend. For index options (SPX, SPY as a whole), this is less significant because dividends are distributed across hundreds of stocks and are factored into the option price.

**3. When extrinsic value is essentially zero.** If an option's bid is at or below parity (just its intrinsic value), there's nothing stopping assignment. The holder has no reason to sell the option in the market rather than exercise it directly.

**The practical implication:** if you're managing your positions properly — closing before expiration, monitoring DTE — early assignment is uncommon. The scenario most traders face is at expiration, not before.

---

### Assignment at Expiration

At expiration, every option with any intrinsic value (in the money) will be exercised automatically by most brokers, unless you specifically instruct otherwise.

**For short put sellers:** if SPY closes at $538 and you sold the $540 put, you will be assigned 100 shares of SPY at $540 per contract. Your cost basis is $540 minus the premium you originally collected.

**The resulting position:** you now own 100 shares of SPY at a cost of $540 (adjusted for premium). If SPY is at $538 at the time of assignment, you immediately have an unrealized loss of $2 per share — but your effective cost basis (including premium) is lower than $540.

This is not necessarily a disaster. Owning SPY at an effective cost basis of $538 (if you collected $2.00 in premium) when the market is at $538 is a neutral outcome — you broke even on the trade, just with shares instead of cash.

---

### Managing Assignment Risk

**Close before expiration.** The simplest way to avoid assignment is to close short options before expiration. The general rule for premium sellers: close at 21 DTE or when you've captured 50% of your maximum profit — whichever comes first. At 21 DTE, you still have enough extrinsic value in your short option that early exercise is uneconomical for the holder.

**Be aware of your buying power.** If you sell naked puts, you need enough capital to purchase the underlying shares if assigned. Selling 10 naked puts on a $100 stock requires the ability to buy 1,000 shares — $100,000. If your account doesn't have that buying power and you're assigned, your broker will immediately sell the stock you received, potentially at a loss and with additional margin fees.

**Use spreads to eliminate assignment on the long leg.** In a credit spread, the long option you bought cannot be assigned — only short options can be assigned. The spread structure reduces your assignment exposure to just the short leg, and the loss is capped at the spread width even if assignment occurs.

**For covered calls:** if your covered call is assigned, you simply sell your shares at the strike price. This is the intended outcome of a covered call — you sold the right to buy your shares at a price you found acceptable. Assignment on a covered call is not a loss event; it's a profitable exit (you sold shares above cost basis and collected the call premium).

---

### The Emotional Component

The most important thing to understand about assignment is this: it is a mechanical event, not a signal that you did something wrong.

Receiving an assignment notice causes anxiety for new traders because it's unfamiliar and feels like something is broken. Nothing is broken. The contract worked exactly as designed. What matters is whether the resulting position — the shares you now hold, or the obligation you now have — is consistent with your risk management plan.

If you're assigned on a put that was within your risk parameters, and you own shares at an effective cost basis that is reasonable, you can hold or sell immediately depending on your view. If you're assigned outside your risk parameters — more shares than you have capital for, or at a price well below current market — that points to a position sizing or strike selection error that the assignment is revealing, not causing.

The goal is to manage positions such that assignment, if it happens, is an acceptable outcome rather than a crisis. That means only selling puts on stocks and ETFs you'd be willing to own at the strike price, and at position sizes consistent with actually being able to hold the resulting shares if needed.`,
  },
];

const PART_2 = [
  {
    slug: "risk-cash-vs-physical-settlement",
    title: "Cash-Settled vs Physically-Settled: The SPX/NDX Advantage",
    sortOrder: 5,
    readingContent: `Settlement method determines what actually happens when your option expires in the money. For most equity options, settlement means shares change hands. For index options, it means cash changes hands. The difference has real implications for how you manage positions near expiration.

---

### Physical Settlement

Standard equity options and ETF options (options on AAPL, TSLA, SPY, QQQ) settle physically. If your option expires in the money, shares are delivered.

**Long call exercised:** you receive 100 shares per contract at the strike price. Cash is debited from your account equal to strike × 100.

**Short put assigned:** you are obligated to purchase 100 shares per contract at the strike price. Cash is debited from your account; shares arrive.

Physical settlement requires the actual infrastructure to hold and transfer shares. Your broker handles this automatically, but the result is a stock position in your account.

For SPY options specifically, physical settlement means you receive or deliver actual SPY shares. If you sold an ITM SPY put and get assigned, you own 100 shares of SPY per contract at the strike price.

---

### Cash Settlement

Index options — SPX, NDX, RUT, XSP, VIX — settle in cash. No shares change hands. Instead, the difference between the strike price and the settlement price is transferred as cash.

**Example:** You sold one SPX $5,400 put (settled European-style, exercises only at expiration). At expiration, SPX settles at $5,350. Your short put is $50 in the money.

Settlement: $50 × 100 = $5,000 is debited from your account and credited to the option holder. No shares change hands. The position simply closes with a $5,000 loss (net of premium collected).

**The SPX settlement price** is not the closing price of the S&P 500 on expiration Friday. It is the Special Opening Quotation (SOQ) — a calculated value based on the opening prices of all 500 S&P 500 components on expiration Friday morning. This is an important operational detail: SPX options settle on Friday morning based on opening prints, not the Friday closing price. A position that appears safe based on Thursday's close can settle differently if markets gap on Friday morning.

For SPY options (physical settlement), the settlement is simply the closing price on Friday. Simpler, but with the share delivery consequence.

---

### Why Cash Settlement Is Often Preferred

Cash settlement eliminates the assignment and share delivery complications of physical settlement. For options traders who don't want to own actual shares:

**No assignment risk at expiration.** A cash-settled option simply closes at its intrinsic value. There are no shares arriving in your account, no obligation to purchase stock, no need to manage an unwanted equity position.

**Cleaner position management.** A $5,000 loss on an SPX spread closes cleanly. The same outcome on an SPY spread might involve being assigned 100 shares of SPY per contract, requiring additional management decisions.

**Tax advantages.** SPX, NDX, and RUT options are Section 1256 contracts with 60/40 tax treatment — as covered in the Options vs. Futures comparison module. SPY and QQQ options are standard equity options with short-term capital gains treatment for positions held under a year.

**For premium sellers running multiple positions:** cash settlement simplifies the expiration process. Every position closes to a known P&L. No unexpected equity positions arrive in the account.

---

### The SPX vs. SPY Decision in Practice

Both track the S&P 500. The settlement method and tax treatment often determine which is preferable.

**Use SPX when:**
- Running systematic premium-selling strategies with frequent expiration
- Tax efficiency matters (Section 1256 60/40 treatment)
- Avoiding physical assignment risk is important
- Account size supports the larger notional (one SPX contract ≈ 10 SPY contracts)

**Use SPY when:**
- Account size is smaller (SPY contracts are 1/10th the size of SPX)
- You want physical settlement flexibility (the ability to hold shares if assigned)
- Trading shorter-term options where the tax difference is less meaningful

The EdgeFlow signal engine can generate signals for both. For systematic income strategies in well-capitalized accounts, SPX is typically preferred. For traders building positions in smaller accounts or learning the mechanics, SPY provides the same exposure in a more manageable contract size.`,
  },
  {
    slug: "risk-pin-risk",
    title: "Pin Risk: The Hidden Danger at Expiration on Physically-Settled Options",
    sortOrder: 6,
    readingContent: `Pin risk is a specific expiration scenario that catches unprepared options sellers: the underlying closes exactly at or very near your short strike at expiration. The result is uncertainty about whether your option will be assigned, and that uncertainty creates risk on both sides.

---

### Why Pinning Happens

As covered in the Market Participants module, market makers delta-hedge their short gamma exposure by buying and selling the underlying as it moves relative to their short options. Near expiration, large open interest at specific strikes creates concentrated hedging flows.

When many options are concentrated at a particular strike, market makers hedging their positions push the underlying toward that strike as a side effect of their own hedging. Price "pins" — oscillates around the strike for hours — because buying pressure appears when price dips below (from delta-hedging long calls) and selling pressure appears when price rises above (from delta-hedging short puts).

This self-reinforcing dynamic is mechanically created by the hedging activity. It's not manipulation — it's the unintended consequence of a large number of market participants all hedging the same exposure simultaneously.

---

### The Risk This Creates

Suppose you sold the SPY $550 put as part of a credit spread, and at Friday 4:00 PM close, SPY finishes at $549.95 — $0.05 in the money.

For physical-settlement options: your short $550 put is in the money by $0.05. The option holder must decide by 5:30 PM ET whether to exercise. If they exercise, you are assigned — obligated to buy 100 shares of SPY at $550 when the market just closed at $549.95.

**The uncertainty:** you closed your position at $549.95, but you don't know until Monday morning whether you've been assigned. If assigned, you own 100 shares of SPY at $550 — bought $0.05 above market close. Over the weekend, SPY could:
- Open Monday at $560 — you have a profitable position
- Open Monday at $535 — you have a $15/share loss

This weekend gap risk is pin risk in its most consequential form. You don't know you're assigned until the market is closed and you can't manage the resulting position until Monday morning.

---

### Managing Pin Risk

**Close before expiration.** The most reliable way to eliminate pin risk is to close or roll any position where the short strike is within 2–3% of the current price before the last hour of trading on expiration day. Once you've closed the position, there's no option to be assigned.

**Use cash-settled options.** SPX, NDX, and RUT options settle in cash and close cleanly at expiration. There's no assignment process, no weekend gap exposure from an unwanted share position. If your SPX $5,500 put expires with the index at $5,499.50, you lose $50 in cash. The position is done. No shares, no Monday morning surprise.

**Understand expiration time on Friday.** For standard monthly expirations, exercise instructions for equity options must be submitted by 5:30 PM ET on expiration Friday. Positions that are very slightly in the money (called "near the money" by brokers) may or may not be exercised by the option holder. Your broker typically closes or manages positions near parity automatically, but confirm your broker's specific policy.

**The 21 DTE rule eliminates most pin risk.** If you close positions at 21 days to expiration — well before the final expiration week — you never encounter pin risk in practice. The rule exists partly for this reason.

---

### Pin Risk for Multi-Leg Spreads

In a spread position, pin risk can create a gap between when your short leg is assigned and when you can exercise your long leg.

**Scenario:** you hold a bull put spread — short $550 put, long $545 put. SPY closes at $549.75 at expiration. Your $550 short put is $0.25 in the money. The option holder exercises — you're assigned, buying 100 shares of SPY at $550.

Your long $545 put is out of the money ($0.00 intrinsic value) and expires worthless. You do not exercise it.

You now own 100 shares of SPY at $550 (assigned from the short put) with no offsetting long put protection (it expired worthless). Your protection evaporated because the underlying was between your two strikes. The spread that was supposed to cap your loss at $500 has instead left you with a full stock position.

This is the worst-case pin scenario for a spread. It doesn't happen often, but it happens — and it surprises traders who assumed the spread would always function as designed through expiration.

**The prevention:** close spreads before expiration whenever either strike is close to the underlying price. Don't rely on the mathematical model to make it work out cleanly at expiration when the underlying is sitting on one of your strikes.`,
  },
  {
    slug: "risk-when-to-buy-naked-options",
    title: "When Buying a Naked Call or Put Is the Right Trade",
    sortOrder: 7,
    readingContent: `This curriculum focuses heavily on selling premium — and for good reason. Systematic premium selling has a statistical edge, produces consistent income, and suits the risk management framework the EdgeFlow system is built around.

But buying options outright — long calls, long puts, long straddles — is not a flawed strategy. It's a different tool for different circumstances. Understanding when buying makes more sense than selling is part of a complete options education.

---

### The Premium Buyer's Disadvantage (and How to Overcome It)

The general disadvantage of buying options is straightforward: time decay works against you. Every day you hold a long option, theta erodes its value. To be profitable, the underlying must move enough, in the right direction, fast enough to overcome the daily decay.

Additionally, if you buy options when IV is elevated, you're paying full price for the option's volatility component. If IV subsequently falls (as it often does after events), you lose from the vega effect even if the underlying moves in your favor.

These are real disadvantages. They don't make buying options wrong — they make buying options in the wrong circumstances wrong.

---

### When Buying Options Is Correct

**1. When you have high conviction about a specific, near-term move.**

The most appropriate use of long options is when you have a specific, time-bound thesis — a catalyst that you believe will move the underlying significantly in a known timeframe.

Earnings announcements, FDA decisions, merger announcements, major economic data releases — these are events where an informed analysis might genuinely forecast a large move. A long straddle before earnings captures the move in either direction. A directional call or put position expresses a specific view on the direction of the catalyst.

The key: the thesis must include a timeframe. Buying a 90-DTE call because "I think this stock is going to rally eventually" is not a high-conviction thesis — it's a hope. Buying a 14-DTE call before earnings because your analysis suggests a significant beat and the options market hasn't fully priced in that scenario is a thesis.

**2. When implied volatility is historically low.**

The volatility risk premium — the tendency for implied volatility to overstate realized volatility — is not constant. In low-IV environments (VIX below 15, IVR in the 10th–20th percentile), options are relatively cheap compared to their historical pricing.

When options are cheap, buying them makes more sense. The cost of theta is lower. The risk of IV compression is lower (IV can't fall much further). The potential for IV expansion — and the resulting vega gains on long options — is higher.

Premium sellers often struggle in low-IV environments precisely because there's not enough premium to sell. Buyers find low-IV environments more favorable.

**3. When you need asymmetric protection.**

Portfolio hedging with long puts is a legitimate and important use of buying options. The cost of the hedge is the premium (and theta decay), but the payoff is asymmetric — the put gains dramatically in value if the market falls sharply, while the premium loss is fixed if it doesn't.

For a portfolio manager who cannot reduce equity exposure (for mandate reasons), buying SPX or SPY puts is the most efficient way to define downside risk. The cost is real, but the protection is real.

**4. When the spread would be too inefficient.**

Sometimes, the spread structure doesn't add enough value to justify the complexity. If you want to buy a call option on a stock before earnings and the nearest OTM put you'd buy for the hedge is so far out that it barely reduces your risk, the pure long call might make more sense. Buying a $5 call spread when $4.50 of the premium is in the short call and only $0.50 is the width makes the spread nearly as expensive as the outright option but with a capped upside.

---

### Sizing Long Options Positions

Because theta works against you daily, long options positions require tighter discipline on position sizing and time management.

**Size based on dollar risk, not contract count.** If you're willing to lose $500 on a speculative earnings trade, buy $500 worth of calls — not "one contract" without knowing what one contract costs. The premium paid is your maximum loss and should be sized as a percentage of account (typically 1–3% per position for speculative long options).

**Set time stops, not just price stops.** If your thesis hasn't played out with 50% of your time to expiration remaining, consider closing the position. Theta decay accelerates in the second half of an option's life; holding a losing long option into the final week is usually more expensive than cutting the loss earlier.

**Accept the binary outcome.** Unlike premium selling, which produces consistent small wins, long options produce a different P&L distribution: many small losses and occasional large gains. A well-placed long call before a major catalyst that moves the underlying 15%+ can return 300–500%. Those wins compensate for the many times the underlying didn't move enough or moved in the wrong direction.

---

### The Integrated Approach

Most professional options traders use both strategies — selling premium as the core income strategy and buying options selectively for high-conviction directional and event-driven plays.

The sale of premium provides the consistent theta income base. The occasional purchase of options — sized appropriately, with specific catalysts — provides asymmetric exposure to outsized moves that the premium-selling book isn't positioned for.

Knowing when to shift from seller to buyer, and back again, is what distinguishes a complete options trader from one who applies a single strategy regardless of conditions.`,
  },
  {
    slug: "risk-first-decision-framework",
    title: "The Risk-First Framework: Making Every Trade Decision in the Right Order",
    sortOrder: 8,
    readingContent: `Most traders think about trades from the potential reward first. "This credit spread collects $1.50. If I do this 10 times, that's $1,500." The position is entered with the profit in mind.

Professional traders think about trades from the potential loss first. "If this goes against me, what is the worst realistic outcome, and can I accept it?"

This is not pessimism. It's the operating logic of durable trading. Reward takes care of itself when your process is sound. Risk is the only thing that ends careers.

---

### The Risk-First Questions

Before entering any options position, answer these four questions in order. If you can't answer all four satisfactorily, don't enter the trade.

**1. What is my maximum loss?**

For defined risk positions: this is the spread width minus the premium collected. For the $540/$530 bull put spread with $1.50 credit: maximum loss = $8.50 per spread ($850 per contract).

For undefined risk positions: this is the realistic worst case in adverse market conditions. For a naked $540 SPY put with $3.00 premium: realistic maximum loss in a 20% market decline = ($540 − $440) × 100 − $300 = $9,700 per contract.

Know the number precisely before you enter.

**2. What percentage of my account is this maximum loss?**

$850 maximum loss on a $50,000 account = 1.7% of capital. Acceptable.
$850 maximum loss on a $10,000 account = 8.5% of capital. Dangerously large.

The rule: no single position should have a maximum loss exceeding 2–3% of total account capital. Multiple positions combined should not exceed 15–20% of total capital in correlated instruments.

**3. What would have to happen for me to hit maximum loss?**

On a $540/$530 bull put spread with SPY at $555: SPY would need to fall approximately $25 (4.5%) to reach the short strike, and fall another $10 to reach maximum loss at the long strike. Is that realistic? Yes — it happens in market corrections. Is it likely by expiration? Given the 7–14 DTE and the probability framework, the underlying reaching your long strike by expiration is approximately a 5–10% probability.

Understanding the scenario, not just the probability, is what matters. A 5% probability event is small — but it happens roughly once in 20 trades. With 100 trades per year, it happens 5 times. Does your account survive 5 maximum-loss events per year at this position size? If yes, proceed. If not, reduce size.

**4. What is my exit plan if the trade goes against me?**

Before the trade is open, define:
- At what underlying price will you close or adjust the position? (Stop level)
- At what profit level will you close the position? (Target)
- What is your time stop? (21 DTE, or a specific date)

Write these down in the Trade Planner before executing. Enter the exit orders immediately after the position opens. The moment you have a position, the emotional dynamics of P&L watching begin — and those emotions will work against disciplined exit decisions if no plan exists.

---

### Applying the Framework: A Complete Example

**Proposed trade:** Sell SPX $5,300/$5,250 bull put spread with 21 DTE. SPX is at $5,500. Net credit: $2.50 ($250 per spread).

**Question 1: Maximum loss?**
Spread width: 50 points × $100 = $5,000. Minus credit: $250. Maximum loss: $4,750 per spread.

**Question 2: Account impact?**
$50,000 account. $4,750 maximum loss = 9.5% of account. Too large. Reduce to 1 contract and recognize that this trade risks 9.5% per position — outside the 2–3% guideline unless the trade size is reduced to 1/4 of intended size. Alternatively: narrow the spread (use $5,300/$5,275 — 25 points wide) for a smaller maximum loss.

Revised: $5,300/$5,275 spread. Maximum loss: 25 × $100 − $150 credit = $2,350. On $50,000 account: 4.7%. Still elevated. Use smaller size or look for a higher credit to reduce net risk.

**Question 3: What would have to happen?**
SPX would need to fall from $5,500 to $5,300 — a 3.6% decline — to reach the short strike. Another 1.4% decline reaches maximum loss. In the 21-DTE window, this is a realistic adverse scenario. The probability of SPX finishing below $5,250 at expiration: approximately 5–8% based on the delta framework.

**Question 4: Exit plan?**
- Profit target: close at 50% profit ($125 credit remaining = buy to close at $1.25 debit)
- Stop loss: close if spread value reaches $4.00 (losing $1.50 of the $2.50 credit — a 60% of max loss trigger)
- Time stop: close at 7 DTE if neither target nor stop has been hit

Trade Planner input complete. Enter the position.

---

### The Risk-First Mindset in Practice

The risk-first framework doesn't prevent you from taking trades. It prevents you from taking trades you haven't thought through — which is where most trading losses originate.

It also changes how you experience a trade once you're in it. When you've already accepted the worst case before entry, the position moving against you doesn't trigger panic. You knew this could happen. You sized for it. You have an exit plan. The market doing what markets do is not a surprise — it's the scenario you already accounted for.

Traders who enter trades focused on reward become defensive when the trade goes wrong — they hold too long hoping for recovery, they remove stops because "it's just a temporary dip." Traders who enter focused on risk are already prepared for the adverse scenario. They act on their plan rather than their hope.

This is the foundation that every advanced strategy in this school is built on. Credit spreads, iron condors, calendar spreads — all of them are applications of this framework. The strategy is the vehicle. The risk-first planning is what determines whether that vehicle gets you where you're going.`,
  },
];

const LESSONS = [...PART_1, ...PART_2];

async function getOrCreateModule() {
  const school = await prisma.academySchool.findUnique({ where: { slug: SCHOOL_SLUG } });
  if (!school) throw new Error("OPTIONS_TRADING school not found. Run prisma/seed-academy.ts first.");

  const existing = await prisma.academyModule.findFirst({
    where: { schoolId: school.id, title: MODULE_TITLE },
  });
  if (existing) return existing;

  await prisma.academyModule.updateMany({
    where: { schoolId: school.id, sortOrder: { gte: 2 } },
    data: { sortOrder: { increment: 1 } },
  });

  return prisma.academyModule.create({
    data: {
      schoolId: school.id,
      title: MODULE_TITLE,
      description: "Risk-first options trading: defined risk, assignment, settlement, pin risk, long premium, and trade planning discipline.",
      sortOrder: 2,
      isPublished: SHOULD_PUBLISH,
    },
  });
}

async function main() {
  console.log("Loading School 2 Module 2 risk management content...\n");
  console.log(`Publish updated lessons: ${SHOULD_PUBLISH ? "yes" : "no"}\n`);

  const module = await getOrCreateModule();
  let updated = 0;

  for (const lesson of LESSONS) {
    await prisma.academyLesson.upsert({
      where: { slug: lesson.slug },
      update: {
        moduleId: module.id,
        title: lesson.title,
        sortOrder: lesson.sortOrder,
        readingContent: lesson.readingContent,
        isPublished: SHOULD_PUBLISH,
      },
      create: {
        moduleId: module.id,
        slug: lesson.slug,
        title: lesson.title,
        description: lesson.title,
        sortOrder: lesson.sortOrder,
        estimatedMinutes: 20,
        difficultyLevel: 2,
        conceptTags: ["risk-management", "options"],
        readingContent: lesson.readingContent,
        isPublished: SHOULD_PUBLISH,
      },
    });
    console.log(`  OK ${lesson.slug}`);
    updated++;
  }

  console.log(`\nUpdated ${updated} lesson body record(s).`);
  if (!SHOULD_PUBLISH) {
    console.log('Lessons remain unpublished. Re-run with ACADEMY_PUBLISH_S2M2="true" when ready to show them.');
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
