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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S1M4 === "true";

const LESSONS = [
  {
    slug: "futures-intro-what-is-a-futures-contract",
    title: "What a Futures Contract Is",
    sortOrder: 1,
    estimatedMinutes: 18,
    difficultyLevel: 1,
    conceptTags: ["futures", "contracts", "hedging", "mark-to-market", "futures-basics"],
    readingContent: `A futures contract is a legally binding agreement to buy or sell a specific asset at a predetermined price on a specific date in the future.

That definition sounds straightforward. What makes futures interesting — and powerful — is what it implies: you are not buying something today. You are making a commitment about a future transaction, and that commitment has real financial consequences from the moment you enter it.

---

### Where Futures Came From

Futures markets have existed for centuries. The first formalized futures exchange was the Dojima Rice Exchange in Osaka, Japan, in the early 1700s. Japanese rice merchants needed a way to lock in prices for rice that hadn't been harvested yet. Farmers needed certainty about future revenue. Merchants needed certainty about future costs. The futures contract solved both problems simultaneously.

The same logic applies today. An airline needs jet fuel six months from now. It doesn't know what the price will be. By entering a futures contract, it locks in today's price for a future delivery — hedging against the risk that fuel prices spike. The other side of that trade is taken by a speculator who believes fuel prices will fall and wants to profit from that view.

This is the original purpose of futures: **risk transfer**. One party eliminates price uncertainty. Another party accepts it in exchange for the opportunity to profit.

Modern financial futures — S&P 500 futures, Nasdaq futures, Treasury futures — follow the same structure but settle in cash rather than physical delivery. When an ES futures contract expires, no shares of the S&P 500 change hands. Cash equivalent to the price difference is transferred between counterparties.

---

### The Key Futures Contracts You'll Work With

**ES — E-mini S&P 500**
Tracks the S&P 500 index. Each contract has a value of $50 × the S&P 500 price. At 5,500, one ES contract controls $275,000 of notional value. This is the most liquid futures contract in the world by dollar volume.

**MES — Micro E-mini S&P 500**
The same instrument at 1/10th the size — $5 × the S&P 500 price. One MES at 5,500 = $27,500 notional. Ideal for position sizing at smaller account sizes or for fine-tuning hedge ratios.

**NQ — E-mini Nasdaq-100**
Tracks the Nasdaq-100. $20 × the Nasdaq price. At 19,000, one NQ contract = $380,000 notional. More volatile than ES due to Nasdaq's technology weighting.

**MNQ — Micro E-mini Nasdaq-100**
1/10th of NQ. $2 × the Nasdaq price. One MNQ at 19,000 = $38,000 notional.

**CL — Crude Oil**
1,000 barrels of WTI crude oil per contract. At $80/barrel, one CL contract = $80,000 notional. Highly sensitive to geopolitical events, OPEC decisions, and EIA inventory reports.

**GC — Gold**
100 troy ounces of gold per contract. At $2,000/oz, one GC contract = $200,000 notional. Trades as a safe-haven asset — tends to rise during equity stress and dollar weakness.

These are the instruments covered in depth in School 3. For now, know what they are and what they track.

---

### The Contract Specification

Every futures contract has a specification — a precise definition of what the contract covers. The key elements:

**Underlying:** What the contract tracks (S&P 500 index, crude oil, gold).

**Contract size (multiplier):** How much of the underlying each contract represents. $50 per point for ES, $20 per point for NQ, 1,000 barrels for CL.

**Tick size:** The minimum price increment. For ES, one tick = 0.25 points = $12.50 per contract. For NQ, one tick = 0.25 points = $5.00 per contract. This determines the minimum P&L increment per trade.

**Expiration:** The date the contract expires. Most equity futures expire quarterly — March, June, September, December — on the third Friday of the expiration month. Traders who want to hold positions longer than one quarter must **roll** — closing the expiring contract and opening the next quarterly contract.

**Settlement method:** Cash-settled (ES, NQ — no physical delivery, just cash equivalent) or physically delivered (CL — actual barrels of crude, though most traders close before delivery).

**Trading hours:** CME Globex operates nearly 24 hours a day, 5 days a week. ES and NQ trade from Sunday 5:00 PM CT through Friday 4:00 PM CT with a brief daily maintenance break. This near-24-hour access is one of futures' major advantages over equity options — you can react to overnight news in real time.

---

### Mark-to-Market: The Daily Settlement

This is the most important mechanical difference between futures and options or stocks.

**Futures positions are marked to market daily.** At the end of each trading session, your futures position is valued at the settlement price. If the position moved in your favor, cash is credited to your account. If it moved against you, cash is debited.

This happens every single day — gains and losses are realized daily, not just when you close the position.

**The implication:** you can have a profitable trade idea that is correct over a week but still face daily losses that trigger margin calls along the way. The daily mark-to-market is why futures require disciplined risk management — you cannot simply hold through a drawdown without having the cash to cover daily losses.

This is fundamentally different from holding a stock or an option. A stock you bought at $50 that drops to $40 shows a $10 unrealized loss — no cash leaves your account until you sell. A futures contract that moves against you debits cash from your account daily. The loss is realized in cash every evening.

---

### Who Trades Futures and Why

**Hedgers** use futures to eliminate price risk. Airlines hedging fuel costs, farmers locking in crop prices, pension funds reducing equity exposure before a risk event. For hedgers, the futures price is less important than the certainty — they're paying for predictability.

**Speculators** take the other side. They believe they can forecast price direction and profit from it. They provide the liquidity that makes futures markets function — without speculators willing to take price risk, hedgers couldn't find counterparties.

**Arbitrageurs** exploit price discrepancies between the futures price and the underlying index or asset. When ES futures trade at a price that's out of line with SPY plus carrying costs, arbitrageurs step in and close the gap. This keeps futures prices anchored to fair value.

As a retail trader, you're a speculator. Understanding that position — and what it means about the risks you're accepting — is the starting point for trading futures with discipline.

---

### What Comes Next

This lesson established what futures are, how they're structured, and the key contracts you'll work with. The next lesson goes directly into leverage, margin, and the mechanics that make futures both powerful and dangerous if used without discipline.

School 3 covers futures trading comprehensively — session analysis, contract specifics, position sizing, margin management, and execution. What you're building here in Foundations is the conceptual layer that makes School 3's depth accessible.`,
  },
  {
    slug: "futures-intro-leverage-and-margin",
    title: "Leverage, Margin, and Why Futures Are Different",
    sortOrder: 2,
    estimatedMinutes: 22,
    difficultyLevel: 2,
    conceptTags: ["futures", "margin", "leverage", "tick-value", "position-sizing", "risk-management"],
    readingContent: `Leverage is the reason futures attract traders and the reason futures have destroyed accounts. Understanding exactly how it works — mechanically, not abstractly — is what separates traders who use futures as a precision tool from those who use them as a gambling mechanism.

---

### What Leverage Means in Futures

When you buy 100 shares of SPY at $550, you spend $55,000. You control $55,000 of market exposure with $55,000 of capital. Leverage ratio: 1:1.

When you buy one ES futures contract at 5,500, you control $275,000 of notional S&P 500 exposure ($50 × 5,500). The margin required to hold that contract is approximately $12,000–$15,000, depending on your broker's requirements. You control $275,000 with roughly $13,000. Leverage ratio: approximately 18:1 to 22:1.

That ratio is why futures move fast. A 1% move in the S&P 500 (55 points on ES) produces a gain or loss of $2,750 on one ES contract — regardless of whether you posted $13,000 or $100,000 in margin. The dollar P&L is determined by the notional value, not the margin posted.

**This is the most important thing to understand about futures leverage:** your loss potential is not limited to the margin you posted. It's tied to the full notional value of the position.

---

### Initial Margin and Maintenance Margin

Futures margin works differently from equity margin. It is not a loan. It is a performance bond — a good-faith deposit that demonstrates you have the financial capacity to meet potential losses.

**Initial margin** is the amount required to open a position. Set by the exchange (CME) and adjusted based on market volatility. For ES, this is typically $12,000–$16,000 per contract in normal conditions. It rises during high-volatility periods.

**Maintenance margin** is the minimum equity required to keep the position open — usually 70–80% of initial margin. For ES, roughly $9,000–$11,000 per contract.

**Margin call:** if your account equity falls below the maintenance margin level, your broker issues a margin call. You must deposit additional funds immediately or your position will be liquidated — often at the worst possible time, during a fast-moving adverse move.

**Example:**
- You open one ES long at 5,500. Initial margin posted: $13,200.
- ES falls 100 points to 5,400. Loss: 100 × $50 = $5,000. Account equity: $8,200.
- Maintenance margin threshold: $9,900.
- Your equity ($8,200) is below maintenance ($9,900). Margin call issued.
- You must deposit at least $5,000 to bring equity back to initial margin level, or your position is force-liquidated.

The margin call happens when the market has already moved against you. Force-liquidation happens at the current market price — which may be far from where you intended to stop out.

---

### The Tick: Understanding P&L in Futures

Every futures contract has a minimum price increment called a tick. Knowing the tick value is essential for position sizing and P&L calculation.

**ES (E-mini S&P 500):**
- Tick size: 0.25 points
- Tick value: $12.50 per contract
- A 10-point move: 40 ticks × $12.50 = $500 per contract

**MES (Micro E-mini S&P 500):**
- Tick size: 0.25 points
- Tick value: $1.25 per contract
- Same 10-point move: $50 per contract

**NQ (E-mini Nasdaq-100):**
- Tick size: 0.25 points
- Tick value: $5.00 per contract
- A 100-point move in the Nasdaq: 400 ticks × $5.00 = $2,000 per contract

**CL (Crude Oil):**
- Tick size: $0.01 per barrel
- Tick value: $10.00 per contract (1,000 barrels × $0.01)
- A $1.00 move in crude: 100 ticks × $10.00 = $1,000 per contract

Before placing any futures trade, calculate the dollar value of a one-point move and a reasonable stop-loss move. If a 20-point stop on ES represents $1,000 and that's more than 2% of your account, you're over-leveraged.

---

### Position Sizing in Futures: The 2% Rule Applied

The 2% rule states that no single trade should risk more than 2% of your total account equity.

**Application to futures:**

Account size: $50,000
Maximum risk per trade: 2% × $50,000 = $1,000

ES trade with a 20-point stop:
- Risk per contract: 20 points × $50 = $1,000
- Contracts allowed: $1,000 / $1,000 = 1 contract ✓

ES trade with a 20-point stop on a $25,000 account:
- Maximum risk: 2% × $25,000 = $500
- Risk per contract: $1,000
- You cannot trade ES within the 2% rule at this account size
- Solution: trade MES instead. Risk per MES contract: 20 points × $5 = $100. Contracts allowed: 5 MES.

This is exactly why micro contracts exist — they allow proper risk management at smaller account sizes. Never size a futures position based on what you can afford to lose on margin. Size it based on what your stop-loss level implies for dollar risk.

---

### Overnight Risk: A Futures-Specific Consideration

Stocks can gap overnight — open dramatically higher or lower than where they closed. Options traders accept this because options can be structured to define the maximum loss. Futures traders face this gap with fully undefined risk.

When you hold an ES position overnight and a major geopolitical event hits at 2:00 AM, the futures market moves — and your position P&L moves with it in real time. By the time you wake up, the loss may have already occurred and triggered a margin call.

**Managing overnight risk in futures:**
- Reduce position size before holding overnight. Many intraday futures traders close all positions before 4:00 PM CT to avoid overnight gap risk entirely.
- Understand that higher margin requirements apply to overnight positions at many brokers.
- Set contingent orders (stops) that remain active in the overnight session — most CME Globex-connected brokers support this.

This is not a reason to avoid overnight positions — it's a reason to size them correctly and have explicit risk management in place before the position is opened.

---

### Futures vs. Equity Margin: A Critical Distinction

In equity accounts, margin is a loan. Your broker lends you money to buy more shares than your cash balance supports. You pay interest on the borrowed amount.

In futures accounts, margin is a performance bond — not a loan, no interest. The exchange requires it as collateral. It does not amplify your buying power in the same way equity margin does. You're not borrowing to buy a futures contract. You're posting security for a contractual obligation.

This distinction matters for:
- **Tax treatment:** futures margin interest doesn't exist, so there's nothing to deduct. But futures themselves get the 60/40 Section 1256 tax treatment.
- **Risk profile:** equity margin amplifies losses on a leveraged position. Futures margin is just the collateral — the leverage comes from the contract's notional value, not from borrowing.

---

### The Account Size Reality Check

Futures are not appropriate for undercapitalized accounts. The math is direct:

To trade one ES contract with proper risk management (2% risk, 20-point stop):
- Required: $50,000 account minimum (the math above showed this)
- Comfortable: $75,000+

To trade one MES contract with proper risk management (2% risk, 20-point stop):
- Required: $5,000 account minimum
- Comfortable: $10,000+

Trading below these levels forces either oversized risk (violating the 2% rule) or stops so tight that normal market noise stops you out before your trade idea has room to develop. Both outcomes are account-damaging over time.

Start with MES. Build the skill. Scale to ES when your account and your risk management discipline can support it. This is the progression School 3 is built around.`,
  },
  {
    slug: "options-vs-futures-rights-vs-obligations",
    title: "Rights vs Obligations: The Core Difference Between Options and Futures",
    sortOrder: 3,
    estimatedMinutes: 14,
    difficultyLevel: 1,
    conceptTags: ["options-vs-futures", "options-basics", "futures-basics", "rights", "obligations"],
    readingContent: `The single most important distinction between options and futures is captured in one word each.

Options give buyers a **right**. Futures give both parties an **obligation**.

Everything else that differs between these two instruments flows from this one distinction.

---

### The Option Buyer's Right

When you buy a call option on SPY with a $550 strike, you have the right to purchase 100 shares of SPY at $550 per share at any time before expiration. You are not required to exercise that right. If SPY is trading at $530 at expiration, you let the option expire worthless. Your loss is exactly the premium you paid — nothing more.

The word "right" carries legal precision here. You paid for something: the right to make a specific transaction at a specific price within a specific timeframe. You can exercise it. You can sell it to someone else. You can let it expire. The choice is entirely yours.

**Maximum loss for the option buyer: the premium paid.** Always. Regardless of how far the market moves against you.

---

### The Futures Obligation

When you buy one ES futures contract at 5,500, you have entered a binding contractual obligation to purchase the equivalent of $275,000 of S&P 500 exposure at 5,500 at contract expiration. You are not buying a right. You are making a commitment.

If ES falls to 5,000 and you still hold the contract, you are losing $25,000 — whether you want to or not. The loss is real and accruing daily through mark-to-market. You cannot simply let it expire worthless. You must either close the position (by selling the contract) or face the financial consequences of the move.

The short side of a futures contract is equally obligated. The seller of an ES contract at 5,500 is obligated to deliver (or cash-settle) at expiration. If ES rises to 6,000, the short loses $25,000.

**Both the long and the short in a futures contract carry obligations. Neither can simply walk away.**

---

### What Happens at Expiration

**Options:** The buyer chooses. If the option is in the money, the buyer can exercise (receive shares at the strike price for equity options, or cash for index options). If it's out of the money, the buyer lets it expire. The option simply ceases to exist.

For most retail options traders, exercise is rare — positions are typically closed before expiration by selling the option back into the market.

**Futures:** Both parties are obligated to settle. For cash-settled contracts like ES and NQ, the settlement is automatic — the price difference is transferred in cash at the settlement price. For physically delivered contracts like CL, actual crude oil changes hands — which is why retail traders always close their CL positions before the delivery notice period.

The practical implication: futures require active management. You cannot simply forget about a futures position and let it expire the way an OTM option expires worthless. If you hold it to expiration, settlement occurs automatically whether or not you intended it.

---

### The Risk Asymmetry

This obligation structure creates a fundamental asymmetry in risk profiles.

**Long option:** Risk is fixed and known before entry. You pay a premium; that premium is your maximum loss. Upside is theoretically unlimited (for calls) or limited to the strike price (for puts — the underlying can't go below zero).

**Long futures:** Risk is open-ended in both directions. A long ES position loses $50 for every point the market falls — with no floor other than zero. A short ES position loses $50 for every point the market rises — with no theoretical ceiling.

This is not a reason to avoid futures. It's a reason to use stops, size positions correctly, and never hold futures positions without knowing exactly where you will exit if the trade moves against you.

---

### The Mental Model

Think of it this way: an option is an insurance policy. You pay a premium for protection or for the right to benefit from a move. If the event doesn't happen, you lose the premium and nothing more.

A futures contract is a forward commitment — like signing a purchase contract on a house. You've agreed to a price and a transaction. The market moving doesn't change your commitment. You must either complete the transaction or negotiate your way out of it (by closing the position).

Both instruments are powerful. They serve different purposes. The next three lessons explain exactly when each is the better choice.`,
  },
  {
    slug: "options-vs-futures-leverage-and-risk",
    title: "Leverage, Risk, and Capital: How Options and Futures Compare",
    sortOrder: 4,
    estimatedMinutes: 16,
    difficultyLevel: 2,
    conceptTags: ["options-vs-futures", "leverage", "risk-management", "capital-efficiency", "defined-risk"],
    readingContent: `Both options and futures are leveraged instruments. But the nature of that leverage is completely different — and confusing the two is one of the most expensive mistakes a new trader can make.

---

### Options Leverage: Defined and Bounded

When you buy a call option for $3.00 ($300 per contract), you control 100 shares of the underlying. If SPY is at $550, one contract gives you exposure to $55,000 of SPY — for $300 of capital.

The leverage ratio is enormous: $55,000 of exposure for $300. But here's the critical point: **your maximum loss is $300.** The leverage amplifies your upside dramatically. It does not amplify your downside beyond the premium.

This is what makes options unique among leveraged instruments: **the buyer's loss is precisely defined and cannot exceed the premium paid**, regardless of how far the market moves.

If SPY falls from $550 to $480 — a 13% collapse — your call expires worthless. Loss: $300. Exactly $300. Not more.

---

### Futures Leverage: Enormous and Unbounded

One ES contract at 5,500 controls $275,000 of S&P 500 exposure. Initial margin is approximately $13,000. Leverage ratio: roughly 21:1.

But unlike options, the loss is not bounded by the margin posted.

If ES falls 200 points, the loss is 200 × $50 = **$10,000** — nearly the entire margin posted — and the position is still open, still losing. If ES falls 400 points, the loss is $20,000 — more than the initial margin. Your account equity goes negative. You owe money.

**There is no floor on futures losses other than zero (for the underlying).** The margin is not your maximum loss. It's a performance bond that the exchange requires. The loss is determined by the market move × the contract multiplier.

---

### Precision Risk Budgeting: Where Options Win

The most practical difference for a trader managing risk carefully:

**Scenario:** You want to express a bullish view on SPY with a defined $500 risk budget.

*With options:* Buy one ATM call for $5.00 ($500 per contract). Risk: exactly $500. No stop needed. No margin call possible. You know with certainty that your maximum loss is $500.

*With futures:* A 10-point stop on one MES contract risks 10 × $5 = $50. To risk $500 you'd need a 100-point stop — which is a wide stop that many traders wouldn't use. Or you trade 10 MES contracts with a 10-point stop, but now you're managing 10 contracts and complexity increases. And unlike the option, if the market gaps past your stop, you can lose more than $500.

Options provide **precision risk budgeting** that futures cannot match. The premium is a fixed, known, non-expandable risk. This is why new traders are often better served starting with defined-risk options strategies — your worst case is always known before you enter.

---

### Capital Efficiency: Where Futures Can Win

For a trader with a large, well-capitalized account who wants to hedge or express a directional view efficiently, futures have advantages.

**Scenario:** You manage a $500,000 equity portfolio and want to hedge it against a 10% decline over the next 3 months.

*With options:* You'd need to buy a large number of SPY put options. At $5.00 per contract covering 100 shares ($55,000 notional), you'd need roughly 9–10 contracts — costing $4,500–$5,000 in premium — just to approximate the hedge. That premium is gone if the market doesn't decline.

*With futures:* Short 2 ES contracts. Each covers $275,000 notional, so 2 contracts hedge $550,000 — approximately your portfolio value. Margin required: ~$26,000 in collateral (not spent, just posted). No premium cost. If the market is flat, you're flat on the hedge. If the market falls, the short futures offset your portfolio losses.

The futures hedge is capital-efficient (no premium outlay), but it's symmetrical — it also caps your upside. If markets rally, your short futures positions lose, offsetting some of your portfolio gains.

The options hedge costs premium but is asymmetrical — you retain upside above the put strike.

---

### The Rule of Thumb

Use **options** when you want:
- Precisely defined maximum loss
- The ability to benefit from a move while limiting downside
- Premium collection strategies (selling, not buying)
- Any situation where "defined risk" is the priority

Use **futures** when you want:
- Pure directional exposure with no premium decay
- Large-scale portfolio hedging at low cost
- Nearly 24-hour market access for reacting to news
- Positions where you have a specific, actively managed stop loss

Most professional traders use both — options for income and defined-risk strategies, futures for directional trading and hedging. The instrument choice is driven by the specific objective of each trade.`,
  },
  {
    slug: "options-vs-futures-volatility-and-decay",
    title: "Volatility, Time Decay, and the Strategic Toolkit",
    sortOrder: 5,
    estimatedMinutes: 17,
    difficultyLevel: 2,
    conceptTags: ["options-vs-futures", "implied-volatility", "theta", "time-decay", "premium-selling"],
    readingContent: `Options have two pricing inputs that futures completely lack: implied volatility and time. These two factors create an entirely different strategic toolkit — one that has no equivalent in futures trading.

---

### Implied Volatility: The Third Dimension of Options Pricing

A futures contract's price is simple: the market's best estimate of where the underlying will be at a specific future date, adjusted for carrying costs. That's it. No complexity beyond price direction.

An options contract's price has an additional layer: implied volatility (IV). IV reflects the market's expectation of how much the underlying will move over the life of the option. When uncertainty is high — earnings approaching, macro events, market stress — IV rises, making options more expensive. When uncertainty is low — calm markets, post-event resolution — IV falls, making options cheaper.

**This creates a strategic dimension that futures don't have: you can be right about volatility being high or low without being right about price direction.**

When IVR (IV Rank) is at 85 — meaning IV is in the 85th percentile of its one-year range — options are expensive relative to their history. A premium seller in this environment collects significantly more income than the same trade in a low-IV environment. And because IV tends to mean-revert, there's a second tailwind: IV falling back toward normal compresses the option's value even if the underlying doesn't move much.

A futures trader in the same market can only express a directional view. They cannot trade the volatility itself.

---

### Time Decay: Options Have an Expiration Clock, Futures Don't

Every long option position loses value every day from theta decay — time eroding the extrinsic value of the option. An option you buy today with 30 days to expiration is worth less tomorrow, and less the day after, and less every day until expiration — all else equal.

A futures contract does not decay. An ES long at 5,500 today is worth the same in two weeks if the S&P 500 is still at 5,500. There is no clock ticking against the futures holder.

**For option buyers:** theta is a cost. Every day you hold a long option, time is working against you. You need the underlying to move enough, fast enough, to overcome the daily theta drain.

**For option sellers:** theta is income. Every day that passes without a damaging move, you collect decay. This is the core of premium-selling strategies — you are paid to wait.

The theta decay profile is not linear. An option with 30 DTE loses roughly $5/day in theta (example). At 15 DTE, that same option loses $8/day. At 7 DTE, $15/day. At 1 DTE, $40/day. Decay accelerates dramatically in the final weeks of an option's life.

This is why premium sellers enter at 30–45 DTE (enough premium to collect, decay beginning to accelerate) and close at 21 DTE or 50% profit (beyond this, gamma risk grows faster than theta income).

---

### The Strategic Toolkit Options Create

Because options have volatility and time as pricing components, they enable strategies that have no futures equivalent:

**Premium selling in high-IV environments:** sell options when IV is elevated, collect premium, benefit from IV mean-reversion and time decay simultaneously. A futures trader cannot do this — there's no premium to sell.

**Defined-risk income:** iron condors, credit spreads, iron butterflies — these collect premium with defined maximum loss. Futures have no equivalent to a defined maximum loss on a short position.

**Volatility trading without direction:** calendar spreads, diagonal spreads, volatility surface trades — these profit from changes in IV or the rate of IV change, independent of where the underlying goes. A futures trader must pick a direction.

**Asymmetric upside:** buying calls or puts provides capped downside with unlimited (or large) upside. A long futures position has both unlimited upside and unlimited downside.

**Earnings plays:** options allow structured positions around earnings events — buying straddles to profit from large moves regardless of direction, selling condors to profit from IV crush after the event. Futures can only express a directional view on earnings.

---

### When Futures' Simplicity Is the Advantage

None of this means options are always better. The additional complexity of options — IV changes, theta decay, gamma risk — cuts both ways.

For **pure directional intraday trading**, futures are often cleaner:
- No theta working against a long position
- No IV to buy into
- Direct, immediate dollar-for-dollar (adjusted for multiplier) exposure to the index move
- Near-24-hour access to react to news

An options trader who buys a call at 9:45 AM and the market rallies 0.5% by 11:30 AM might be disappointed to find the call is barely profitable — because IV compressed as the market moved up calmly (rising markets tend to reduce fear, which reduces IV). The futures trader with a long ES position made a clean, predictable profit on the same move.

---

### The Combined Toolkit

Professional traders who understand both instruments use each where it excels:

- Futures for intraday directional trades on index moves, reactive trading around macro events
- Options for income (premium selling), defined-risk entries, earnings plays, and portfolio hedging

Neither instrument is universally superior. The question is always: what is the specific objective of this trade, and which instrument achieves it most efficiently?

The next lesson answers that question with a decision framework and covers the tax dimension — which often determines instrument choice when the strategies are otherwise equivalent.`,
  },
  {
    slug: "options-vs-futures-tax-and-use-cases",
    title: "Tax Treatment, Use Cases, and Choosing the Right Instrument",
    sortOrder: 6,
    estimatedMinutes: 18,
    difficultyLevel: 2,
    conceptTags: ["options-vs-futures", "tax", "section-1256", "use-cases", "instrument-selection"],
    readingContent: `The choice between options and futures is not always about strategy. Sometimes it's about taxes. And the tax difference between these instruments is material enough to change which one a professional trader uses even when both could express the same trade.

---

### Section 1256: The Futures Tax Advantage

Futures contracts and certain index options qualify for special tax treatment under Section 1256 of the US tax code. The rule is called the **60/40 rule**:

- 60% of gains are taxed as long-term capital gains
- 40% of gains are taxed as short-term capital gains (ordinary income rate)

This treatment applies **regardless of how long you held the position**. A futures trade held for 30 seconds gets the same 60/40 treatment as one held for 11 months.

**The after-tax impact is significant.** For a trader in the 37% ordinary income tax bracket:

Standard short-term rate (stocks/ETF options held under a year): 37%

Section 1256 blended rate: 60% × 20% (long-term rate) + 40% × 37% (short-term rate) = 12% + 14.8% = **26.8%**

That's a 10-percentage-point difference on every dollar of trading profits. On $100,000 of annual trading gains, that's $10,000 in additional after-tax income for the Section 1256 trader versus the short-term trader.

---

### Which Instruments Qualify for Section 1256

**Qualifies:**
- All regulated futures contracts (ES, MES, NQ, MNQ, CL, GC, etc.)
- Broad-based index options: SPX, NDX, RUT, XSP, VIX options
- Foreign currency contracts regulated by CFTC

**Does NOT qualify:**
- Options on individual stocks (AAPL, TSLA, etc.)
- Options on ETFs (SPY, QQQ, IWM — even though they track the same index as SPX/NDX/RUT)
- Equity options in general

**The SPY vs. SPX distinction matters enormously here.** SPY and SPX both track the S&P 500 — but SPY is an ETF and its options are standard equity options. SPX is the index itself and its options are Section 1256 contracts. A trader who runs an iron condor on SPX instead of SPY gets the 60/40 tax treatment. Same strategy, different tax bill.

This is one of the primary reasons professional premium sellers migrate from SPY to SPX as their account grows. The after-tax return difference compounds significantly over years.

---

### Mark-to-Market at Year-End

Section 1256 contracts have one additional tax feature: **mark-to-market accounting at year-end**.

At December 31, all open Section 1256 positions are treated as if they were closed at the settlement price — regardless of whether you actually closed them. The gains or losses are recognized for that tax year. The next year, the positions are treated as if they were opened at that same settlement price.

This means:
- You can have a tax liability on a futures position you still hold and believe in
- Losses from mark-to-market can be carried back 3 years against prior Section 1256 gains
- Tax planning around year-end futures positions requires attention

This is not a disadvantage — it's simply a different accounting treatment that requires awareness. Covered thoroughly in School 6.

---

### The Decision Framework

Use this framework when choosing between options and futures for a specific trade:

**Step 1: What is the objective?**
- Pure directional, intraday: lean toward futures (no theta, clean exposure)
- Income/premium collection: options only (futures have no premium to sell)
- Defined maximum loss: options only (futures cannot define max loss)
- Large portfolio hedge: futures (capital-efficient, no premium outlay)
- Earnings play: options only (futures can't structure around IV crush)

**Step 2: What is the time horizon?**
- Intraday: futures often cleaner
- 1–7 days: either works, depends on IV conditions
- 7–45 days: options (theta and vega become significant advantages)
- 180+ days: options (LEAPS) or futures (roll quarterly)

**Step 3: What are the tax implications?**
- If the strategy can be expressed equivalently in futures or index options vs. ETF options: prefer the Section 1256 instrument
- SPX over SPY. ES/MES over leveraged equity positions. NDX/NQ over QQQ.
- The after-tax return difference is real and compounds over time.

**Step 4: What is the account size and risk capacity?**
- Under $10,000: options only, defined risk. Futures leverage is inappropriate.
- $10,000–$50,000: MES/MNQ for futures learning; options for income strategies
- $50,000+: full options toolkit + ES/NQ for directional and hedging

---

### The Complete Picture

After this module, you understand both instruments at a foundational level:

- Futures are obligations with open-ended risk, no time decay, no volatility component — clean directional instruments with favorable tax treatment and near-24-hour access.
- Options are rights with defined buyer risk, time decay working for sellers, volatility as a trading dimension — more complex instruments with a richer strategic toolkit.

Most professional traders who have moved through the full curriculum — Options Trading in School 2, Futures Trading in School 3, Trade Execution in School 4 — use both. They reach for the right tool based on what the specific trade calls for.

That's the goal of this Academy: to give you both toolkits at the professional level, so you're never forced to use the wrong instrument because you don't know how to use the right one.

School 2 starts with options pricing — how the Black-Scholes model works, what determines an option's value, and why implied volatility is the single most important concept in options trading. That's where the advanced curriculum begins.`,
  },
];

async function main() {
  console.log("Loading School 1 Module 4 lesson content...\n");
  console.log(`Publish updated lessons: ${SHOULD_PUBLISH ? "yes" : "no"}\n`);

  const missing = [];
  let updated = 0;

  for (const lesson of LESSONS) {
    const result = await prisma.academyLesson.updateMany({
      where: { slug: lesson.slug },
      data: {
        title: lesson.title,
        sortOrder: lesson.sortOrder,
        estimatedMinutes: lesson.estimatedMinutes,
        difficultyLevel: lesson.difficultyLevel,
        conceptTags: lesson.conceptTags,
        readingContent: lesson.readingContent,
        isPublished: SHOULD_PUBLISH,
      },
    });

    if (result.count === 0) {
      console.error(`  MISSING ${lesson.slug}`);
      missing.push(lesson.slug);
      continue;
    }

    console.log(`  OK ${lesson.slug}`);
    updated++;
  }

  if (missing.length > 0) {
    throw new Error(`Missing ${missing.length} Module 4 lesson(s): ${missing.join(", ")}`);
  }

  console.log(`\nUpdated ${updated} lesson body record(s).`);
  if (!SHOULD_PUBLISH) {
    console.log('Lessons remain unpublished. Re-run with ACADEMY_PUBLISH_S1M4="true" when ready to show them.');
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
