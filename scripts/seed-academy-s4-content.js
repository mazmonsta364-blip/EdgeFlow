// scripts/seed-academy-s4-content.js
// Reading content for School 4: Trade Execution - All 6 Modules
// Modules:
//   M1: The Trade Plan (2 lessons)
//   M2: Signal Reading and Scoring (2 lessons)
//   M3: Position Entry (2 lessons)
//   M4: Active Trade Management (2 lessons)
//   M5: The Post-Trade Loop (1 lesson)
//   M6: Performance Attribution (1 lesson)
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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S4 === "true";
const SCHOOL_SLUG = "TRADE_EXECUTION";

const LESSONS = [

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 1: The Trade Plan
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'the-edgeflow-trade-plan-structure-and-purpose',
    content: `
A trade plan is not a prediction. It is a decision framework — a document you complete before entering any position that defines exactly what you're doing, why you're doing it, and what you'll do in every scenario that might follow. The EdgeFlow Trade Planner is built around this framework. This lesson explains the structure and why every element exists.

---

### Why Written Plans Outperform Mental Plans

Research in behavioral finance consistently shows that written plans with defined decision rules outperform mental frameworks in trading outcomes. The reasons are mechanical, not motivational:

**Memory under pressure:** under the stress of real-time P&L movement, short-term memory is impaired by cortisol release. Traders who "planned" their exits mentally often cannot accurately recall the specific exit criteria when the moment arrives. The written plan substitutes memory with documentation.

**Commitment effect:** a written, timestamped plan creates accountability. Changing the exit criteria mid-trade is visible — you have to overwrite something that was already decided. This friction reduces impulsive changes to exit rules that are almost always motivated by hope or fear rather than analysis.

**Post-trade learning:** you cannot accurately evaluate your process without a record of what you intended before the trade. The written plan becomes the benchmark against which actual behavior is compared in the journal review.

---

### The Six Elements of a Complete Trade Plan

**Element 1: The Setup**

What specifically triggered this trade consideration? The setup is the combination of conditions that make this trade worth evaluating — not a vague impression but a specific, enumerable list.

Example: "SPY bull put spread. Trigger: SPY broke above $553 resistance on above-average volume. Market regime: RANGING per EdgeFlow snapshot. IVR: 64 (high, favorable for selling). Signal score: 78. Alignment score: 71."

The setup is what you'd explain to another professional trader in 3–4 sentences. If you can't explain it clearly, you don't understand it clearly.

**Element 2: The Instrument and Structure**

Which underlying, which strategy, which specific strikes, which expiration.

Example: "SPY bull put spread. Sell $538 put (0.22 delta), buy $528 put (0.12 delta), 28 DTE, March 21 expiration. Net credit target: $1.40 at mid."

Every element is specified before entry. The Trade Planner in EdgeFlow completes this automatically when you select the signal and the tier.

**Element 3: The Entry Criteria**

What must be true for you to actually enter the trade? What price or condition makes the trade valid?

Example: "Enter at $1.40 credit or better. If mid is below $1.20, the spread is not worth entering — reassess or skip."

The entry criteria prevent entering a trade at an unfavorable price simply because the setup was good. A good setup at a bad price is still a bad trade.

**Element 4: Position Size**

How many contracts, and why that many?

Example: "1 contract. Maximum loss at spread width ($10) minus credit ($1.40) = $860. Account: $50,000. Risk: $860 / $50,000 = 1.72%. Within the 2% limit."

The position size calculation is explicit and tied to the maximum loss, not to a round number chosen arbitrarily.

**Element 5: The Exit Plan**

Three exits, pre-defined:
- Profit target: what price or P&L triggers the close for a winning trade?
- Stop loss: what price or P&L triggers the close for a losing trade?
- Time stop: what date or DTE triggers the close regardless of P&L?

Example: "Profit: close at $0.70 (50% of credit). Stop: close if spread reaches $2.80 (2× credit). Time: close at 21 DTE (March 1)."

**Element 6: The Risk Assessment**

What could go wrong, and is that outcome acceptable?

Example: "If SPY falls below $538 and the spread is threatened: stop loss triggers at $2.80 total spread value. Maximum loss of $860 is 1.72% of account — within tolerance. I would not hold through a market decline that takes SPY below $530 without exiting."

This is not pessimism — it's the honest acknowledgment that the trade can fail, and that you've already decided how much failure is acceptable before you're emotionally invested in the position.

---

### The Trade Planner in EdgeFlow

The Trade Planner guides you through these six elements in sequence. It cannot be skipped — the execution panel (order entry) only opens after the plan is complete and confirmed.

This is a deliberate design constraint. The platform enforces the discipline of planning before executing. Traders who resent this constraint are typically the same traders who benefit most from it.

The completed plan is automatically saved to the trade journal record, so the post-trade review always has the original plan to compare against actual execution. This is the foundation of the improvement loop — measuring what you intended against what you did.
`.trim()
  },

  {
    slug: 'pre-trade-checklist-the-12-gates-before-execution',
    content: `
The 12-gate pre-trade checklist is a systematic filter applied to every trade before the order is submitted. Each gate is a binary pass/fail question. If any gate fails, the trade is either modified (if the issue is correctable) or skipped entirely. There are no exceptions.

The checklist exists because every dangerous trade begins with a rationalization for why "this one is different." The checklist doesn't allow for different. It applies the same standard to every trade, removing the emotional reasoning that leads to taking trades that shouldn't be taken.

---

### The 12 Gates

**Gate 1: Is there an active EdgeFlow signal with a score above 65?**
Below 65, the signal doesn't meet the baseline quality threshold. Trade ideas without signal backing are directional guesses, not systematic trades. If the score is 60–64 on a particularly compelling setup, note the exception in the plan — but don't make exceptions routine.

**Gate 2: Is the alignment score above 60?**
The alignment score incorporates market regime, behavioral readiness, and technical confluence. Below 60, one or more of these factors is misaligned with the trade. Misaligned trades have lower expected value even when the signal score is high.

**Gate 3: Is the IVR appropriate for the strategy?**
For credit spreads and iron condors: IVR above 30% minimum, above 50% preferred.
For debit spreads and long options: IVR below 50% preferred.
Trading a premium-selling strategy in sub-20% IVR collects inadequate premium relative to the risk taken.

**Gate 4: Does the market regime support the strategy?**
Range-bound strategy (condor, butterfly): regime must be RANGING.
Directional premium-selling (bull put spread): regime should not be TRENDING_DOWN.
Directional long option: regime should support the direction (TRENDING_UP for bullish).
A mismatch between strategy and regime reduces expected value significantly.

**Gate 5: Is there a major catalyst within the trade's lifetime?**
Earnings, FOMC meetings, CPI releases, major geopolitical scheduled events. If a known catalyst falls within the option's expiration window: either the position is specifically sized for the catalyst event (as in School 2's earnings module) or the trade is skipped until after the catalyst.

**Gate 6: Is the position size within the 2% maximum loss rule?**
The mathematical calculation must be completed and verified. If the position size required for the trade setup exceeds 2% maximum loss, reduce contracts until it fits or skip the trade.

**Gate 7: Is the expected credit at least 25% of the spread width?**
For credit spreads and condors: the credit received should be at least 25% of the maximum loss. Below this threshold, the risk/reward ratio is insufficient. Adjust strikes or skip.

**Gate 8: Are bid-ask spreads within acceptable limits?**
The bid-ask spread on the spread itself (the difference between the bid and ask of the net credit) should not exceed 15% of the expected credit. Wide bid-ask spreads on the spread are a direct cost that reduces the expected value of the trade.

**Gate 9: Is the underlying's liquidity sufficient?**
Open interest on each leg of at least 100 contracts. For the short strike: at least 500 open interest preferred. For the long strike: at least 100. Insufficient open interest means the exit may be difficult to execute at a fair price.

**Gate 10: Has the behavioral check-in been completed?**
The Mental Edge pre-trade check-in must be submitted before execution. If the readiness score is below the threshold (typically 60), the trade is permissible but position size is reduced by 50%.

**Gate 11: Has the trade plan been documented in the Trade Planner?**
All six elements of the trade plan must be complete. The profit target, stop loss, and time stop must all be specified before the execution panel opens. The order entry panel in EdgeFlow does not open without a completed plan.

**Gate 12: Can you explain the trade clearly in two sentences?**
This is the final sanity check. If you cannot articulate the setup, the strategy, and the exit criteria in two sentences, the trade is not well-understood. Complexity you can't articulate is risk you can't manage.

---

### Gate Failures and Responses

When a gate fails, there are three responses:

**Modify and re-check:** if the failure is correctable (position size too large → reduce contracts; IVR marginal → wait one day for more favorable conditions), make the modification and re-run all gates.

**Skip the trade:** if the failure is structural (no valid signal, wrong regime for the strategy, catalyst within expiration window), skip this trade entirely. The next trade opportunity will come.

**Note the exception:** on rare occasions, a trade may have 11/12 gates passing with one marginal failure on a gate that you believe is genuinely not applicable to this specific setup. Document the exception explicitly in the trade plan. Review these exceptions in the monthly performance review — if exception trades consistently underperform, eliminate the practice of exceptions.

The purpose of the checklist is not to eliminate all trades with imperfect conditions. It's to ensure that you know exactly what you're accepting when you enter a trade with a known imperfection. Documentation converts blind spots into conscious decisions.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 2: Signal Reading and Scoring
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'reading-edgeflow-signals-score-components-and-what-they-mean',
    content: `
The EdgeFlow signal score is a composite of multiple analytical components. Understanding what each component measures — and how they interact to produce the final score and alignment — allows you to read a signal with professional depth rather than treating the number as a black box.

---

### The Signal Score (0–100)

The signal score measures the quality of the trading opportunity on the technical and volatility dimensions. A score of 80+ is high-confidence. 65–79 is acceptable. Below 65 does not meet the execution threshold.

**Technical component (40% of score):**
The technical score measures the strength and clarity of the price action signal. It incorporates:
- Trend strength (is the underlying in a clear trend or ranging?)
- Key level interaction (is price testing a significant level — PDH, ONH, VWAP, prior resistance?)
- Momentum (is price approaching the level with momentum or exhaustion?)
- Volume confirmation (is above-average volume supporting the move?)

A high technical score (above 70) means the price action is clear, the level interaction is significant, and volume supports the setup. A low technical score (below 40) means the technical picture is ambiguous or contradictory.

**Volatility component (35% of score):**
The volatility score measures the favorability of the current implied volatility environment for the implied strategy.

For premium-selling strategies:
- IVR above 60: maximum score (selling at historically elevated volatility)
- IVR 40–60: moderate score
- IVR below 30: low score (selling at historically low volatility)

For premium-buying strategies:
- IVR below 25: maximum score (buying at historically cheap volatility)
- IVR 25–50: moderate
- IVR above 60: low score (overpaying for volatility)

**Market structure component (25% of score):**
The market structure score incorporates the broader market context — regime, sector behavior, related markets, and time of day. A signal generated in a clear RANGING regime with supporting sector behavior scores higher on market structure than the same technical and volatility signal in a TRENDING_DOWN regime when the underlying is in an uptrend.

---

### The Alignment Score (0–100)

The alignment score measures how well the trade aligns with the current combination of market regime, behavioral readiness, and strategy appropriateness.

**Regime alignment (50% of alignment score):**
Is the signal's implied strategy appropriate for the current market regime?
- Condor signal in RANGING regime: full regime alignment score
- Bull put spread signal in TRENDING_UP regime: full alignment
- Condor signal in TRENDING_DOWN regime: near-zero regime alignment (strategy/regime mismatch)

**Behavioral alignment (30% of alignment score):**
The Mental Edge system feeds a behavioral readiness score into the alignment calculation. Readiness above 75: full behavioral alignment. Readiness 50–74: partial alignment. Below 50: near-zero behavioral alignment (the system recommends against trading at this readiness level).

This is the most personalized component of the signal. Two traders seeing the identical market signal receive different alignment scores based on their individual behavioral readiness at the moment of the signal. This personalization is the core product differentiation of EdgeFlow's signal system.

**Strategy fit (20% of alignment score):**
Does the implied strategy (credit spread, condor, long straddle) match your established trading parameters — your preferred DTE range, your capital tier, your account size?

A signal that recommends a 0DTE position for a trader who has selected Conservative tier in their preferences receives lower strategy fit than the same signal for a trader who has explicitly selected Aggressive tier. The system adjusts for your explicitly stated parameters.

---

### Reading Signals at Different Score Levels

**Score 85+, Alignment 80+:** the highest-quality signal the system generates. All components are aligned — strong technical setup, favorable volatility environment, appropriate regime, high behavioral readiness. Execute at standard position size.

**Score 70–84, Alignment 65–79:** solid signal with minor weaknesses. One component may be slightly unfavorable (moderate IVR rather than high, or slightly lower behavioral readiness). Execute at 75% of standard position size.

**Score 65–69, Alignment 60–64:** borderline signal. All 12 pre-trade gates still apply — if the signal passes all gates, it's tradeable, but at 50% of standard position size. Be particularly careful about regime alignment at this score level.

**Score below 65 or Alignment below 60:** below threshold. The signal is not actionable under standard parameters. If you believe the setup has merit despite the low score, complete the 12-gate checklist and document the overriding rationale — but do not make this a habit.

---

### When Signals Disagree With Your Independent Analysis

A frequent scenario: the EdgeFlow signal score is high, but your own reading of the chart or the fundamental picture suggests the signal is wrong.

**The appropriate response:** trust your analysis, not the signal, when you have specific, articulate reasoning for the disagreement.

The signal is a systematic score based on quantifiable factors. Your independent analysis may incorporate qualitative information the system doesn't have: a news item you just read, a pattern you've observed in how a specific underlying behaves at a specific level, context from your own research.

When you override a signal — either by taking a lower-scored trade your analysis favors or by skipping a high-scored trade your analysis disagrees with — document the reasoning in your trade plan and track these override trades separately. The override tracking reveals whether your independent analysis adds genuine alpha above the system's baseline or whether overrides systematically underperform signals.

The honest answer for most traders is that systematic signals, followed without override, outperform selective intuition-based overrides — especially in the first 6–12 months of trading the system. After extensive journal analysis showing where your overrides consistently add value, selective overrides become appropriate. Until then, trust the system.
`.trim()
  },

  {
    slug: 'signal-staleness-timing-and-the-8-minute-execution-window',
    content: `
A signal is a time-stamped event. It reflects market conditions at the moment it was generated. Markets move continuously, and a signal generated at 10:15 AM may no longer reflect the same conditions at 10:35 AM. The 8-minute execution window is the operational framework for managing this time-sensitivity.

---

### Why Signals Expire

The EdgeFlow signal engine generates a signal when a specific combination of conditions is met simultaneously: the technical setup, the volatility environment, the market regime, and the alignment components all reach their thresholds at the same moment.

Once the signal is generated:
- The underlying continues moving. Price may have shifted materially from the signal's reference level.
- Implied volatility continues changing. The IVR that supported the signal may have compressed.
- Market regime context evolves. A RANGING signal generated before a market acceleration is no longer appropriate.

A signal that is 20 minutes old when you attempt to act on it may be describing conditions that no longer exist. Executing against a stale signal is trading on outdated information — a structural disadvantage.

---

### The 3-Minute and 8-Minute Thresholds

**3 minutes (amber warning):** signals older than 3 minutes receive an amber indicator in the terminal. The underlying conditions are likely still intact, but the trader should verify that the setup hasn't changed materially before executing. Check current price relative to the signal's reference price. Check that no new news or catalyst has emerged. If conditions are unchanged, the signal is still valid.

**8 minutes (blocked for execution):** signals older than 8 minutes are marked STALE and cannot be executed directly. The underlying conditions have had sufficient time to change materially. The STALE signal is archived for reference — it informs you that a setup existed, which is useful context — but it is not actionable without generating a new signal from current conditions.

**Why 8 minutes specifically:** this threshold is empirically derived from analysis of signal condition persistence — the rate at which the specific combination of factors that generate a high-quality signal degrades in a typical trading session. 8 minutes represents the point at which signal condition persistence falls below 70%, meaning more than 30% of 8-minute-old signals describe conditions that no longer fully exist.

---

### Practical Signal Execution Timing

**The 2-minute standard:** from signal generation to order submitted should take no longer than 2 minutes in a standard execution flow. The Trade Planner is designed to complete the six-element plan in under 90 seconds for a trader who knows the setup and has their parameters defined.

If completing the trade plan takes longer than 2 minutes, the signal may be approaching the amber threshold. In that case:
1. Complete the plan
2. Before submitting the order, check that the signal's reference conditions still hold
3. If they do, proceed. If they don't, archive the plan and wait for the next signal.

**Pre-loading common setups:** for systematic traders who run the same strategies repeatedly (bull put spreads on SPY at the Balanced tier, for example), the Trade Planner allows pre-configured templates. The template pre-fills the strategy, tier, and exit parameters — reducing the plan completion time to under 60 seconds and ensuring the order is submitted well within the 2-minute window.

---

### Acting on Stale Signals: What's Permitted

When a signal is marked STALE:
- You cannot execute against it directly
- You CAN use it as context for your own independent analysis
- You CAN generate a fresh analysis from current conditions and execute if current conditions independently support the trade
- Document the stale signal reference in your trade plan if you do execute: "Based on stale signal #1234 from 10:15 AM; current conditions independently verified at 10:31 AM before entry."

The stale signal becomes a hypothesis that you're testing against current conditions. If current conditions confirm the hypothesis, the trade is valid as your own independent decision. If current conditions no longer support the hypothesis, the trade is skipped.

This distinction — between acting on a stale signal (not permitted) and independently verifying and acting on a fresh analysis that happens to align with a prior stale signal (permitted) — is important for maintaining signal discipline without being unnecessarily rigid about the rare cases where a setup genuinely persists beyond the staleness threshold.

---

### The Execution Window in EdgeFlow

The terminal displays every signal with a real-time timer showing its age. The timer progresses through three states:

**0–3 minutes (green):** signal is fresh. Execute without additional verification.
**3–8 minutes (amber):** signal is aging. Verify conditions before executing.
**8+ minutes (red/STALE):** signal has expired. Do not execute directly.

The execution panel becomes unavailable for STALE signals. This is an intentional friction — if you want to trade based on an expired signal, you must acknowledge the staleness explicitly and generate your own current-conditions analysis. This acknowledgment reduces impulsive execution on outdated information.

Traders who find this constraint frustrating are, more often than not, the traders who would most benefit from it. A signal that you "know" should still be valid 15 minutes later deserves the 30 seconds required to verify it is.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 3: Position Entry
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'order-entry-in-the-edgeflow-terminal-limit-orders-and-fills',
    content: `
The mechanics of order entry in the EdgeFlow terminal are designed around one principle: execute at the best available price within a reasonable timeframe, without chasing fills that compromise the trade's risk/reward. This lesson covers the specific mechanics of entering positions through the terminal.

---

### The Execution Panel

The execution panel opens only after the Trade Planner is complete. It displays:
- The spread structure (both legs, strikes, expiration)
- The current bid, ask, and mid for the net spread
- The target credit or debit (from the plan)
- The position size (from the plan)
- The pre-entered exit orders (profit target and stop)

The panel has one job: submit the order at the target credit or debit with pre-entered exits.

---

### Limit Order Pricing Strategy for Options Spreads

All options spread entries use limit orders. The pricing strategy for credit spreads:

**Start at the mid.** The mid price of the net spread (the midpoint between the spread's bid and ask) is the starting point. For a bull put spread with a bid of $1.20 and ask of $1.60, the mid is $1.40.

**Wait 30–60 seconds.** On liquid underlyings (SPY, SPX, QQQ) during regular hours, fills at or near the mid are common within 30 seconds. Don't move the order before this initial wait period.

**Adjust by $0.05 per step.** If no fill after 60 seconds, move the limit by $0.05 toward the natural (the price at which a fill is guaranteed). For selling: move from $1.40 to $1.35. Wait another 30–60 seconds.

**Adjust at most 3 times.** If you haven't filled after moving the limit three times (from $1.40 to $1.25 in this example), you're now $0.15 below your original target. At this point, either:
- Accept the fill at $1.25 if the credit is still above your minimum (typically 20% of spread width)
- Cancel the order and wait for better conditions

**Never use market orders on options spreads.** The bid-ask spread on a four-leg iron condor can be $0.50+ during less liquid periods. A market order fills at the worst possible price for each leg simultaneously.

---

### Single-Leg vs. Multi-Leg Order Entry

**Single spreads (two-leg):** always enter as a single net spread order, never as two separate single-leg orders. As covered in the risk management module, separate leg entry exposes you to leg risk — one leg fills, the market moves, and the second leg fills at a worse price than intended.

**Iron condors (four-leg):** enter as a single four-leg spread order. Most major brokers support four-leg spreads as a single order type. The terminal's execution panel submits all four legs simultaneously.

**Iron condor alternative:** if your broker doesn't support four-leg orders, enter the put spread first and the call spread second as separate two-leg orders. The risk window between the two orders is small (seconds) but real — acknowledge it and move quickly.

---

### Working a Difficult Fill

Some spreads are difficult to fill at the mid due to wide bid-ask spreads on one or more legs. When the spread market is wide:

**Check open interest and volume.** If any leg has very low volume (under 20 contracts today), the market maker is quoting defensively — the spread is wide because they're uncertain about the fair price. Consider trading a more liquid strike or waiting for more volume to develop.

**Try breaking into two orders.** As a last resort on a spread that absolutely will not fill as a single order: enter the more liquid leg first (the one with higher open interest), then immediately enter the less liquid leg. This adds leg risk but sometimes resolves difficult fill situations on less liquid instruments.

**Accept a worse price or skip.** If the fill price required to get filled is below your minimum credit threshold (typically 20% of spread width), the trade is not worth taking. The bid-ask spread is a cost embedded in the position — paying it in full (lifting the ask to buy, hitting the bid to sell) on every leg destroys the expected value of the trade. Skip the trade and wait for tighter markets or a different underlying.

---

### Confirming the Fill

After a fill confirms:

1. **Verify both legs** are filled at the expected strikes, expiration, and quantity.
2. **Confirm the net credit received** matches or exceeds the target from the Trade Planner.
3. **Verify the exit orders** were submitted correctly — the profit target and stop loss should be visible as open orders in your position panel.
4. **Log the fill in the journal** — the terminal does this automatically, but verify the entry price, time, and fill details are captured.

A fill at $1.35 when you planned for $1.40 is an acceptable outcome — note the $0.05 execution cost in your journal as a transaction quality metric. Over 50+ trades, tracking execution quality (planned credit vs. actual fill) reveals whether your order entry discipline is costing or saving money relative to the market mid.
`.trim()
  },

  {
    slug: 'timing-entries-around-market-events-and-volatility-conditions',
    content: `
The execution checklist and order entry mechanics define how to enter. This lesson covers when — the specific timing considerations that improve fill quality, reduce adverse selection, and align entries with the highest-probability windows of the trading session.

---

### Avoid the First 15 Minutes

The first 15 minutes after the equity market opens (9:30–9:45 AM ET) are characterized by:
- Wide bid-ask spreads as market makers establish their opening quotes
- Elevated volatility as overnight order imbalances are resolved
- Higher probability of gap-and-reverse behavior that invalidates opening signals
- Institutional order flow that is non-representative of the day's longer-term direction

Options spreads entered in the first 15 minutes frequently receive poor fills because market makers are pricing defensively during this period.

**The standard entry window for systematic options strategies: 9:45 AM–11:30 AM ET.** By 9:45 AM, the initial opening volatility has typically settled, bid-ask spreads have tightened, and the session's directional character is becoming clearer. Entries in this window capture favorable IV and tighter execution without the opening noise.

---

### The Pre-Catalyst Avoidance Window

Any major scheduled economic data release or Fed announcement creates a specific avoidance window:

**15 minutes before release:** spreads widen as market makers hedge their exposure to the impending catalyst. Do not enter new positions within 15 minutes of a known catalyst.

**15–30 minutes after release:** the initial reaction is typically overdone and partially reverses. Wait for the post-catalyst volatility to settle before entering new positions. The IV that spiked on the catalyst announcement will be repricing rapidly — entering a credit spread in the immediate aftermath means selling into a rapidly changing IV environment.

**The post-catalyst sweet spot:** 30–60 minutes after a major data release, the market has typically absorbed the initial shock, IV has partially settled, and directional character is becoming clear. This is often a favorable entry window for premium-selling strategies — IV is still elevated from the catalyst but settling toward post-event levels.

---

### IV Timing: When Premium Is Most Favorable

IV follows daily and weekly patterns that create predictable windows for premium selling:

**Monday and Tuesday:** IV is often elevated from the weekend's accumulated news uncertainty. Monday opens with some "weekend risk premium" in options pricing. This risk premium is typically highest in the first few hours of the week and gradually normalizes as the week progresses without events.

**Wednesday (post-Fed or EIA):** after major mid-week catalysts (FOMC statements, EIA crude oil report), IV contracts sharply as uncertainty resolves. The immediate post-catalyst period often presents favorable premium-selling conditions.

**Thursday and Friday:** IV typically drifts lower through the end of the week as short-term uncertainty resolves and weekend risk premium is not yet building. Friday afternoon premium selling carries weekend gap risk (the unmonitored period) — factor this into the position size.

**Earnings cycles:** in the two weeks before heavy earnings seasons (typically late January, late April, late July, late October), IV on individual stocks and indices is elevated across the board. This is a structural premium-selling opportunity on a seasonal basis.

---

### Re-Entry After a Stop-Out

When a position is stopped out, the impulse to immediately re-enter is strong — particularly if the stop was triggered by a move that then reversed. Managing re-entry discipline:

**Wait 30 minutes minimum.** After a stop-out, the position you were managing is closed and you're evaluating objectively again. The 30-minute wait prevents the revenge re-entry — entering based on frustration that the stop was triggered rather than on fresh analysis.

**Re-enter only if a new signal is generated.** The stopped-out trade's signal is expired and the conditions have changed enough to trigger a stop. A re-entry requires a new signal, not the assumption that the original setup is still valid.

**Reduce size on the first re-entry.** After a stop-out, the next position in the same underlying is entered at 50–75% of normal size. This is not a punishment — it's risk management that acknowledges the higher-than-average probability that conditions in this underlying are currently unfavorable.

---

### The Session Entry Plan

The complete entry timing workflow for each session:

**Pre-market (before 9:30 AM ET):**
- Review the economic calendar for the day
- Note any catalysts and their times
- Identify the entry avoidance windows (15 min before each catalyst)
- Set alerts at those times

**Opening (9:30–9:45 AM ET):**
- Observe but do not trade. Let the opening volatility settle.
- Note the overnight high and low relative to the open (gap up, gap down, or inside the range)

**Primary entry window (9:45 AM–11:30 AM ET):**
- Monitor the signal feed for signals above the threshold
- Apply the 12-gate checklist to any signal that triggers interest
- Execute within 2 minutes of signal generation

**Midday (11:30 AM–2:00 PM ET):**
- Reduced trading activity. This session is appropriate for monitoring existing positions and reviewing the journal.
- New entries only if a high-conviction signal (85+) appears with all 12 gates passing.

**Afternoon (2:00–3:45 PM ET):**
- Secondary entry window for day trading setups
- For options strategies with multi-week expirations: the afternoon is acceptable for entries if the signal is fresh
- Close all 0DTE positions by 3:30 PM

**After close:**
- No new entries. The market is closed. Review positions and journal.
- Prepare tomorrow's pre-market session assessment.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 4: Active Trade Management
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'monitoring-positions-the-daily-review-cadence',
    content: `
Active trade management is not continuous monitoring — it's structured monitoring at defined intervals with specific decision criteria. The distinction matters because continuous monitoring (watching P&L tick by tick throughout the day) is one of the most reliable ways to make poor trading decisions. The structure prevents the impulsive interventions that constant monitoring enables.

---

### The Daily Review Protocol

For positions with multi-week expirations (the majority of the income portfolio), the appropriate monitoring cadence is once per day, not continuously.

**The 10-minute daily review (end of RTH session or morning before open):**

1. **Check each position's current value against the three exits:**
   - Is any position above the profit target? If yes, verify the GTC order executed and log the close.
   - Is any position approaching the stop loss? If yes, determine the distance and set a price alert.
   - Is any position approaching the time stop? If yes, mark the upcoming close date.

2. **Check net portfolio Greeks:**
   - Is net delta within the target range (±3.0 on a $100,000 account)?
   - Is net theta still positive and within the expected range?
   - Has any individual position's Greek profile shifted significantly from entry?

3. **Review market regime and IVR:**
   - Has the market regime changed since entry? If a condor was entered in RANGING and the regime has shifted to TRENDING, the position requires elevated attention.
   - Has IVR moved significantly? A sharp IVR drop after entry is favorable (short vega position gains); a sharp rise is adverse.

4. **Note anything requiring action tomorrow:**
   - Any position with DTE reaching 21 in the next 3 days
   - Any position with the underlying within 3% of a short strike
   - Any position in an underlying with an upcoming earnings announcement

The 10-minute review is fast because it has structure. There's no freestyle "how am I feeling about this trade?" — there are specific questions with specific answers. If all answers are normal, the review is done. If any answer triggers attention, the action required is noted for the following session.

---

### When to Intervene Between Reviews

Outside the daily review cadence, three conditions justify immediate intervention:

**Condition 1: The stop loss is triggered.**
Close immediately. Don't wait for the next scheduled review. If an automated stop order is in place (and it should be), it will execute automatically — verify the execution has occurred and log it.

**Condition 2: A major unexpected catalyst occurs.**
A significant market event that was not on the calendar — a flash crash, breaking geopolitical news, an unexpected Fed statement — may immediately invalidate the conditions under which the trade was entered. If the underlying has moved more than 2% rapidly and the position is threatened, evaluate immediately rather than waiting for the daily review.

**Condition 3: The underlying approaches the short strike within 3%.**
When the underlying is within 3% of the short strike with more than 14 DTE remaining, the position has moved out of its comfortable range and requires daily attention (not just the standard review). Set price alerts and check the position after each significant market move until it either recovers distance from the strike or hits the stop.

---

### The Danger of Over-Management

The most common active management mistake is not under-management — it's over-management. Moving stop losses, adjusting profit targets, closing positions early for unclear reasons, and adding to positions that are working are all forms of over-management that systematically reduce returns.

**Moving stop losses:** once set, stop losses should not be moved further from the current price to give the position "more room." This converts a limited loss into a potentially unlimited one. If the stop was set correctly based on the trade plan, it should not be changed. If you find yourself wanting to move the stop regularly, the stop was set incorrectly at entry.

**Closing early for unclear reasons:** "I have a bad feeling about this trade" is not a valid exit criterion. The trade plan has three exits: profit target, stop loss, and time stop. Any exit outside these three should have specific, articulable reasoning that wasn't available when the plan was created. "I'm anxious about this trade" is not reasoning.

**The exception for regime changes:** if the market regime has changed materially since entry (from RANGING to TRENDING_DOWN when you're in a bull put spread), this is a legitimate basis for early close. A regime change invalidates the thesis of the trade, which is a new fact that wasn't present when the plan was created. Document the regime change as the reason for the early close.

---

### Managing Multiple Positions Simultaneously

When running a full book of 5–10 positions simultaneously, the daily review becomes a systematic sweep rather than a deep dive into each individual position.

The order of the sweep matters: prioritize positions closest to their exits (profit target, stop, or time stop) first. Positions that are comfortable — well away from all exit triggers — need only a brief check. Positions that are at risk demand focused attention.

A useful practice: maintain a simple position tracking table (the EdgeFlow Positions panel shows this in real time):

| Underlying | Entry Date | DTE | Current P&L | Distance to Stop | Distance to Target |
|---|---|---|---|---|---|
| SPY | 3/1 | 14 | +$45 (+32%) | $420 | $25 |
| QQQ | 3/3 | 12 | -$20 (-14%) | $200 | $80 |

The table shows at a glance which positions need attention (QQQ is 14% of the way to the stop) and which are comfortable (SPY has significant cushion). The daily review focuses first on the positions with the least cushion.
`.trim()
  },

  {
    slug: 'adjusting-positions-and-knowing-when-to-close-early',
    content: `
The decision to close a position early — before any of the three pre-planned exits are triggered — is one of the most difficult judgment calls in trading. Done rarely and for the right reasons, it demonstrates adaptive management. Done frequently and for the wrong reasons, it systematically undermines the statistical edge of the strategy.

This lesson defines the specific circumstances that justify early close, and the larger set of circumstances that do not.

---

### Legitimate Reasons to Close Early

**1. The original thesis has been invalidated by new information.**

The thesis is the reasoning that made the trade worth taking in the first place. When specific new information — not available when the trade was entered — directly contradicts the thesis, closing early is appropriate.

Examples of thesis invalidation:
- Entered a bull put spread on QQQ based on a RANGING regime signal. The following day, QQQ breaks decisively below a major support level on high volume, establishing a TRENDING_DOWN regime. The original ranging thesis is invalid.
- Entered a credit spread on an individual stock with no earnings in the expiration window. The company announces an unscheduled earnings release within the position's expiration. The original "no earnings catalyst" assumption is now false.

What is NOT thesis invalidation:
- The position is temporarily down 30–40% but the original conditions still hold.
- The underlying has moved 1–2% against you but no structural change has occurred.
- You're uncertain about the trade's outcome.

**2. The market regime has changed.**

If the EdgeFlow market regime has shifted from the regime that justified the entry (e.g., from RANGING to HIGH_VOLATILITY), the underlying conditions that made the trade attractive have changed. Close positions whose strategy was regime-dependent.

**3. A catalyst has appeared within the position's lifetime that wasn't present at entry.**

An earnings release, an FDA decision, or an FOMC meeting scheduled after entry that falls within the option's expiration window is new risk that was not priced into the original position sizing. This typically justifies closing before the catalyst rather than holding through it.

**4. You need the capital for a significantly higher-quality setup.**

On rare occasions, a particularly high-quality signal (90+ score, all 12 gates passing) appears when your capital is fully deployed and cannot be allocated without closing an existing position. If closing an existing position at a modest gain or small loss to enter a materially better setup is appropriate, document the rationale clearly. This should be exceptional, not routine.

---

### Illegitimate Reasons to Close Early

**"I'm anxious about this position."** Anxiety is information about your emotional state, not about the trade. If the anxiety is disconnected from any specific new information, it's not a valid reason to close.

**"The market feels like it's going to move against me."** Markets always feel like they might move against you. This is the nature of holding a position. Feelings without specific analytical backing are not exit criteria.

**"I could redeploy this capital at a better price right now."** The grass-is-always-greener fallacy. There will always be a seemingly better trade. Closing current positions to chase new ones — without a specific, documented reason the current position should be closed — is a transaction cost generator, not a return generator.

**"I've made enough on this position already."** The profit target is the profit target. If the position hasn't reached the profit target, the statistical rationale for holding it still applies. Closing at 30% of credit collected rather than waiting for 50% systematically reduces the expected value of the strategy.

---

### The Early Close Process

When an early close is justified:

1. **Document the reason in the Trade Planner.** The specific new information or changed condition that justified the early close must be written down before submitting the closing order. This isn't bureaucracy — it's the record that allows the monthly review to assess whether early closes add or subtract value.

2. **Enter the closing order as a spread order.** Close all legs simultaneously at the current mid price, working the order in the same way as the entry (start at mid, adjust by $0.05 increments).

3. **Log the close in the journal immediately.** The journal entry for an early close specifically notes: "Early close — reason: [specific reason]." These entries are reviewed separately in the monthly performance assessment.

4. **Review early closes monthly.** Are they concentrated after specific types of market moves? Are they more common after prior-day losses (revenge trading, closed as a substitute for the prior day's loss)? Are they improving returns or reducing them? The data from the journal answers these questions systematically.

---

### The Net Effect of Early Close Discipline

The most counter-intuitive finding in systematic premium selling data: traders who close less frequently (who hold to profit targets or stops rather than closing early) consistently outperform traders who actively manage positions with frequent early closes.

This isn't because the early closes themselves are necessarily bad decisions. It's because the discipline required to not close early — to trust the plan — produces better outcomes in aggregate than the alternative of constant adjustment. Each early close decision is subject to behavioral bias (fear, recency, correlation bias with prior losses). The plan is not.

The plan, built systematically before the emotional investment of holding a live position, is more reliable than any in-trade adjustment motivated by current feelings. Trust the plan.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 5: The Post-Trade Loop
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'the-post-trade-loop-review-journal-and-improvement',
    content: `
Every completed trade — win, loss, or scratch — generates one mandatory output: a complete journal entry. The post-trade loop is the process by which raw trading experience becomes systematic learning. Without it, the same mistakes recur indefinitely. With it, the quality of trading decisions improves measurably over time.

---

### The Three Stages of the Post-Trade Loop

**Stage 1: Immediate capture (within 2 hours of close)**

The EdgeFlow system automatically captures the objective data when a position closes: entry price, exit price, net P&L, signal score at entry, alignment score at entry, market snapshot at entry, and Greeks at entry. This happens without any action from you.

Your action: complete the subjective record — the four prompts that the system cannot complete automatically.

**Prompt 1: Setup rationale.**
"Why did I take this trade?" In 2–3 sentences, explain the setup: what signal, what market context, what strategy logic. If you find yourself writing vague answers ("it looked good," "the signal was high"), the plan wasn't specific enough at entry. This prompt reveals planning quality.

**Prompt 2: Plan adherence.**
"Did I follow the trade plan?" Yes or no. If no, specify what deviated: early exit, moved stop, incorrect position size, didn't enter exit orders immediately.

This is the most important data point in the entire journal. A trade that followed the plan and lost money is information about market conditions. A trade that deviated from the plan and lost money is information about behavioral discipline. They require different responses.

**Prompt 3: Market outcome description.**
"What happened?" A factual description of what the underlying did during the trade. Not "it worked" or "it didn't work" — what specifically occurred in the market. This is the objective record that allows pattern analysis: does your strategy underperform in specific market conditions?

**Prompt 4: Lesson.**
One specific, actionable thing you'll do differently on the next similar setup. Not "be more disciplined" — that's not actionable. "When the underlying approaches the short strike with 10+ DTE remaining, I will close half the position rather than waiting for the stop" is actionable.

---

### Stage 2: Weekly Review (every Friday after close)

The weekly review takes 20–30 minutes and covers the last 5 trading days:

**P&L summary:** total net P&L for the week. Compare to expected theta income for the week (based on positions open at the start of the week). If actual P&L is significantly below expected theta income, identify the cause: position stops hit, early closes, or execution slippage.

**Plan adherence rate:** how many trades this week followed the plan completely? Target: above 90%. If below 80%, identify the recurring pattern of deviations.

**Signal quality distribution:** what were the signal scores of trades taken this week? Are you taking trades below threshold? Tracking this weekly prevents the gradual threshold drift that happens when traders start accepting lower-quality signals.

**Win rate check:** with a small weekly sample (2–8 trades), statistical conclusions can't be drawn — but flagrant mismatches (0/4 wins on a strategy with 70% theoretical win rate) warrant noting for the monthly review.

---

### Stage 3: Monthly Review (first weekend of each month)

The monthly review is the substantive analysis that produces actual improvements to the trading system.

**Core metrics calculation:**
- Total net P&L vs. expected theta income for the month
- Win rate by strategy (bull put spreads separately from condors, etc.)
- Average win size vs. average loss size
- Number of positions where the trade plan was violated
- IVR at entry for winning vs. losing trades
- Regime at entry for winning vs. losing trades

**The improvement identification process:**
For each metric that deviates from target, ask: "What is the single most likely cause?" Then ask: "What is the single smallest change to my process that would address this cause?"

Make one change per monthly cycle. Not five. One. Changes compound over months — the trader who makes one well-reasoned improvement per month is running a fundamentally different process after 12 months than the trader who makes random adjustments whenever something goes wrong.

**The improvement tracker:**
Maintain a simple log of monthly changes:
- Month 1: Raised minimum IVR threshold from 30% to 40%. Rationale: data showed entries below IVR 40 had 52% win rate vs 74% above.
- Month 2: Added 21 DTE mandatory close to all condors. Rationale: positions held past 21 DTE showed significantly worse average P&L than those closed at or before 21 DTE.

After 6 months of this discipline, the process improvements are documented, tested, and integrated — not anecdotally remembered.

---

### The Trade Replay Feature

For significant trades — major wins, major losses, or trades with unusual outcomes — the Trade Replay feature in EdgeFlow reconstructs the full trade context. It shows:
- The signal and market snapshot at entry
- The underlying's price path through the trade
- The P&L curve from entry to exit
- The AI Coach debrief with process analysis

Use Trade Replay for the 20% of trades that warrant deeper analysis: the ones where something unusual happened, where you deviated significantly from the plan, or where the outcome was dramatically different from the expectation. The remaining 80% of routine trades are adequately reviewed in the journal entry without the full replay.

The combination of the journal entry (immediate subjective capture), the weekly review (pattern identification), the monthly review (systematic improvement), and the Trade Replay (deep dives on significant trades) creates the learning loop that transforms trading experience into trading skill. Without this loop, 1,000 trades produces 1,000 isolated data points that generate no improvement. With it, 1,000 trades produces a continuously improving system calibrated to your specific strengths, weaknesses, and market environment.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 6: Performance Attribution
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'performance-attribution-separating-skill-from-luck',
    content: `
Performance attribution is the systematic process of identifying what actually drove your trading results — which factors produced the returns, which factors cost you, and how much of the outcome was skill versus favorable market conditions. Without attribution, traders mistake luck for skill and perpetuate behaviors that happen to have worked recently without understanding why.

---

### The Attribution Framework

Options trading P&L comes from four sources. Separating them reveals what's actually working.

**1. Theta income (expected):** the theoretical theta income from all positions held during the period. This is what the book "should" earn if no positions are stopped out, no exits occur early, and all positions decay normally to the profit target.

Calculate: sum of all positions' daily theta × average days held.

Example: 6 positions averaging $12/day in theta, held average 18 days each. Expected theta income: 6 × $12 × 18 = $1,296.

**2. Stop-loss and adverse outcome costs:** the total dollar cost of all positions that hit stops, received maximum losses, or were closed for losses.

Calculate: sum of all loss transactions.

Example: 2 positions stopped out at average loss of $420 each = $840 in stop-loss costs.

**3. Execution slippage:** the difference between the theoretical credit at signal generation and the actual credit received at fill. For every trade, the trade plan recorded the target credit; the fill confirmation recorded the actual credit. The difference × contracts × 100 = execution slippage.

Calculate: sum of (target credit − actual fill credit) × contracts × 100 across all trades.

Example: 6 trades with average $0.05 slippage, 1 contract each = $30 in execution costs (6 × $0.05 × 100).

**4. Variance from IV environment:** the portion of returns attributable to IV movements after entry. If IV compressed significantly after entry (favorable for short premium), this component is positive. If IV spiked adversely, this component is negative.

This is the hardest component to isolate precisely, but a useful approximation: calculate the dollar impact of the change in IVR from entry to exit across all positions.

---

### Interpreting the Attribution

**Net P&L = Theta income − Stop costs − Execution slippage ± IV variance**

If actual net P&L is significantly below (Theta income − Stop costs − Execution slippage):
The position monitoring or exit discipline may be costing additional money through early closes or below-market fills on exits.

If actual net P&L is close to (Theta income − Stop costs):
The core strategy is functioning as designed. The primary improvement opportunities are in reducing stops (better entry conditions) and reducing execution slippage (better limit order execution).

If actual net P&L exceeds the sum of components:
IV variance was strongly favorable — you were net short vega in a declining IV environment. This is favorable but not sustainable as the primary driver of returns. Don't attribute it to skill — attribute it to being properly positioned in a favorable environment.

---

### The Luck vs. Skill Question

The most difficult attribution question: how much of a good month (or bad month) was skill versus luck?

The honest answer requires large samples. With 20–30 trades per month, individual monthly results have high variance — a skilled strategy can produce a loss month, and an unskilled strategy can produce a gain month. Monthly attribution is useful for identifying patterns; conclusions about skill require 3–6 months of data.

**Signals that results reflect skill:**
- Win rate is consistently near or above the theoretical win rate for the delta tier used
- Plan adherence is above 90% across the period
- Average win size exceeds average loss size at the appropriate ratio (for 70% win rate strategy: avg win ÷ avg loss should be approximately 0.5 or better)
- Results are consistent across different market regimes (not only positive in trending markets)

**Signals that results reflect favorable conditions rather than skill:**
- Win rate spikes in one specific regime and is near breakeven in others
- P&L is highly correlated with VIX declining (which benefits all short premium strategies, skilled and unskilled)
- Stop-loss rate is near zero (the market simply didn't test any positions — favorable conditions, not strategy quality)
- Large concentration of P&L in one or two exceptional wins that are unlike the rest of the trade history

The skilled practitioner wants their results to be attributable to process quality, not to favorable conditions. Because favorable conditions eventually become unfavorable — and only skill-based results survive the cycle.

---

### Building a Rolling Performance Dashboard

After 3+ months of systematic journaling and monthly reviews, maintain a rolling 90-day performance dashboard:

**Core metrics (updated monthly):**
- 90-day net P&L and annualized return on capital
- Win rate by strategy (90-day rolling)
- Average win / average loss ratio
- Plan adherence rate
- Execution slippage per trade (average)
- Number of early closes and their net P&L impact

**Benchmark comparison:**
Compare your 90-day P&L to a simple benchmark: selling the 0.25 delta put on SPY at 30 DTE and closing at 50% profit, without any of the additional disciplines. If your results don't exceed this simple benchmark over 3+ months, identify why — either the additional disciplines are costing returns (unlikely if applied correctly) or the trades being taken are systematically worse quality than the benchmark.

**The improvement trajectory:**
The most important single metric in the dashboard is not your current performance but the direction of change. Is win rate increasing over the past 3 months? Is plan adherence improving? Is execution slippage decreasing? Improving trends in process metrics predict improving financial results — often with a 1–3 month lag.

School 4's curriculum is complete. You now have the full execution framework: the trade plan, the 12-gate checklist, signal reading, entry mechanics, position monitoring, early close discipline, the post-trade loop, and performance attribution. School 5 — Mental Edge — addresses the human factor that determines whether all of this knowledge is actually applied when real money is at stake.
`.trim()
  }

];

const MODULE_UPGRADES = [
  ["Building a Trade Plan", "The Trade Plan", 1],
  ["Using AI Coach", "Signal Reading and Scoring", 2],
  ["Trade Scoring", "Position Entry", 3],
  ["Risk Controls & Position Sizing", "Active Trade Management", 4],
  ["The Journal Workflow", "The Post-Trade Loop", 5],
  ["The Review Process", "Performance Attribution", 6],
];

const OLD_LESSON_SLUGS = [
  "execution-what-is-a-trade-plan",
  "execution-thesis-and-invalidation",
  "execution-ai-coach-pre-trade",
  "execution-ai-coach-post-trade",
  "execution-trade-score",
  "execution-daily-loss-limit",
  "execution-account-sizing",
  "execution-journal-what-to-record",
  "execution-weekly-review",
  "execution-when-not-to-trade",
];

const LESSON_META = {
  "the-edgeflow-trade-plan-structure-and-purpose": {
    moduleTitle: "The Trade Plan",
    title: "The EdgeFlow Trade Plan: Structure and Purpose",
    description: "The six-element trade plan, why written plans outperform mental plans, and how the EdgeFlow Trade Planner turns intent into executable rules.",
    sortOrder: 1,
    estimatedMinutes: 30,
    difficultyLevel: 2,
    conceptTags: ["trade-plan", "execution", "decision-rules", "pre-trade-analysis", "trade-planner"],
  },
  "pre-trade-checklist-the-12-gates-before-execution": {
    moduleTitle: "The Trade Plan",
    title: "Pre-Trade Checklist: The 12 Gates Before Execution",
    description: "A binary 12-gate checklist applied before every order, including the final two-sentence clarity test.",
    sortOrder: 2,
    estimatedMinutes: 32,
    difficultyLevel: 2,
    conceptTags: ["trade-plan", "checklist", "risk-controls", "entry-criteria", "execution-discipline"],
  },
  "reading-edgeflow-signals-score-components-and-what-they-mean": {
    moduleTitle: "Signal Reading and Scoring",
    title: "Reading EdgeFlow Signals: Score Components and What They Mean",
    description: "How signal score and alignment score are built, what thresholds mean, and when a signal is actionable.",
    sortOrder: 1,
    estimatedMinutes: 34,
    difficultyLevel: 3,
    conceptTags: ["signals", "signal-score", "alignment-score", "market-regime", "strategy-fit"],
  },
  "signal-staleness-timing-and-the-8-minute-execution-window": {
    moduleTitle: "Signal Reading and Scoring",
    title: "Signal Staleness, Timing, and the 8-Minute Execution Window",
    description: "The 3-minute and 8-minute signal freshness framework and the distinction between acting on stale signals and independently verifying current conditions.",
    sortOrder: 2,
    estimatedMinutes: 30,
    difficultyLevel: 3,
    conceptTags: ["signals", "staleness", "execution-window", "timing", "trade-validation"],
  },
  "order-entry-in-the-edgeflow-terminal-limit-orders-and-fills": {
    moduleTitle: "Position Entry",
    title: "Order Entry in the EdgeFlow Terminal: Limit Orders and Fills",
    description: "Limit order pricing, spread order entry, adjustment increments, and when single-leg execution is appropriate.",
    sortOrder: 1,
    estimatedMinutes: 32,
    difficultyLevel: 3,
    conceptTags: ["order-entry", "limit-orders", "fills", "spreads", "execution"],
  },
  "timing-entries-around-market-events-and-volatility-conditions": {
    moduleTitle: "Position Entry",
    title: "Timing Entries Around Market Events and Volatility Conditions",
    description: "Entry timing windows, catalyst avoidance, first-15-minute discipline, and volatility context before execution.",
    sortOrder: 2,
    estimatedMinutes: 30,
    difficultyLevel: 3,
    conceptTags: ["entry-timing", "catalysts", "volatility", "execution", "market-events"],
  },
  "monitoring-positions-the-daily-review-cadence": {
    moduleTitle: "Active Trade Management",
    title: "Monitoring Positions: The Daily Review Cadence",
    description: "The 10-minute daily review process and the few conditions that justify immediate intervention between reviews.",
    sortOrder: 1,
    estimatedMinutes: 30,
    difficultyLevel: 3,
    conceptTags: ["trade-management", "monitoring", "daily-review", "position-management", "discipline"],
  },
  "adjusting-positions-and-knowing-when-to-close-early": {
    moduleTitle: "Active Trade Management",
    title: "Adjusting Positions and Knowing When to Close Early",
    description: "Legitimate and illegitimate reasons to adjust or close early, with a discipline-first framework for intervention.",
    sortOrder: 2,
    estimatedMinutes: 32,
    difficultyLevel: 3,
    conceptTags: ["adjustments", "early-close", "position-management", "discipline", "exit-rules"],
  },
  "the-post-trade-loop-review-journal-and-improvement": {
    moduleTitle: "The Post-Trade Loop",
    title: "The Post-Trade Loop: Review, Journal, and Improvement",
    description: "The 2-hour, weekly, and monthly review cycle that turns completed trades into process improvement.",
    sortOrder: 1,
    estimatedMinutes: 36,
    difficultyLevel: 3,
    conceptTags: ["post-trade-review", "journal", "improvement-loop", "process", "ai-coach"],
  },
  "performance-attribution-separating-skill-from-luck": {
    moduleTitle: "Performance Attribution",
    title: "Performance Attribution: Separating Skill From Luck",
    description: "The four-component attribution framework for separating setup quality, execution, management, market condition, skill, and luck.",
    sortOrder: 1,
    estimatedMinutes: 38,
    difficultyLevel: 4,
    conceptTags: ["performance-attribution", "skill", "luck", "process", "performance-review"],
  },
};

async function getSchool() {
  const school = await prisma.academySchool.findUnique({ where: { slug: SCHOOL_SLUG } });
  if (!school) throw new Error("TRADE_EXECUTION school not found. Run prisma/seed-academy.ts first.");
  return school;
}

async function upgradeModules(schoolId) {
  for (const [oldTitle, newTitle, sortOrder] of MODULE_UPGRADES) {
    const existing = await prisma.academyModule.findFirst({
      where: { schoolId, OR: [{ title: newTitle }, { title: oldTitle }] },
    });

    if (!existing) {
      await prisma.academyModule.create({
        data: {
          schoolId,
          title: newTitle,
          sortOrder,
          description: null,
          isPublished: SHOULD_PUBLISH,
        },
      });
      console.log(`  Created module: ${newTitle}`);
      continue;
    }

    await prisma.academyModule.update({
      where: { id: existing.id },
      data: { title: newTitle, sortOrder, isPublished: SHOULD_PUBLISH },
    });
    console.log(`  Module ready: ${newTitle}`);
  }

  const modules = await prisma.academyModule.findMany({
    where: { schoolId },
    select: { id: true, title: true },
  });

  return new Map(modules.map((module) => [module.title, module.id]));
}

async function disableOldLessons() {
  await prisma.academyLesson.updateMany({
    where: { slug: { in: OLD_LESSON_SLUGS } },
    data: { isPublished: false, sortOrder: 99 },
  });
}

async function upsertLesson(lesson, moduleMap) {
  const meta = LESSON_META[lesson.slug];
  if (!meta) throw new Error(`Missing metadata for ${lesson.slug}`);

  const moduleId = moduleMap.get(meta.moduleTitle);
  if (!moduleId) throw new Error(`${meta.moduleTitle} module not found.`);

  await prisma.academyLesson.upsert({
    where: { slug: lesson.slug },
    update: {
      moduleId,
      title: meta.title,
      description: meta.description,
      sortOrder: meta.sortOrder,
      estimatedMinutes: meta.estimatedMinutes,
      difficultyLevel: meta.difficultyLevel,
      conceptTags: meta.conceptTags,
      readingContent: lesson.content,
      isPublished: SHOULD_PUBLISH,
    },
    create: {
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
    },
  });
}

async function main() {
  console.log("Loading School 4 Trade Execution content...\n");
  const school = await getSchool();
  const moduleMap = await upgradeModules(school.id);

  let loaded = 0;
  for (const lesson of LESSONS) {
    await upsertLesson(lesson, moduleMap);
    console.log(`  Loaded ${lesson.slug}`);
    loaded++;
  }

  await disableOldLessons();

  console.log(`\nDone. ${loaded}/${LESSONS.length} School 4 lessons loaded.`);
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
