// scripts/seed-academy-s5-content.js
// Reading content for School 5: Mental Edge - All 8 Modules
// Modules:
//   M1: The Psychology of Trading (2 lessons)
//   M2: Cognitive Biases in Trading (3 lessons)
//   M3: Emotional Regulation (2 lessons)
//   M4: Discipline and Consistency (2 lessons)
//   M5: Loss Recovery (2 lessons)
//   M6: The Behavioral Check-In System (2 lessons)
//   M7: Using Your Mental Edge Data (2 lessons)
//   M8: The Performance Blueprint (2 lessons)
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

const SHOULD_PUBLISH = process.env.ACADEMY_PUBLISH_S5 === "true";
const SCHOOL_SLUG = "MENTAL_EDGE";

const LESSONS = [

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 1: The Psychology of Trading
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'why-psychology-determines-trading-outcomes',
    content: `
Trading has a knowledge problem and a behavior problem. Most traders spend the majority of their time on the knowledge problem — learning strategies, studying charts, understanding Greeks. The behavior problem receives far less attention. Yet the research consistently shows that behavioral failures — not knowledge gaps — account for the majority of preventable trading losses.

---

### The Research on Trading Psychology

Academic research on retail trader performance shows a consistent pattern: traders who have similar technical knowledge produce dramatically different outcomes based on behavioral differences. The factors that separate profitable from unprofitable traders over 12+ month periods are almost entirely behavioral:

- Profitable traders follow systematic entry and exit rules more consistently
- Profitable traders take smaller positions relative to account size
- Profitable traders close losing trades more quickly (stop-loss discipline)
- Profitable traders take profits more systematically (profit target discipline)
- Profitable traders show lower trade frequency during emotional states

None of these differentiators require additional technical knowledge. They require behavioral discipline applied to the knowledge already possessed.

This doesn't mean knowledge is unimportant — it's the prerequisite. But knowledge without behavioral control is a car with an engine and no brakes. The knowledge gets you to the starting line; the behavior determines whether you finish the race.

---

### The Core Behavioral Challenge

The difficulty of trading psychology comes from one fundamental source: **financial risk triggers emotional responses that impair rational decision-making**.

When you place a trade with real money, your nervous system responds to the financial risk the same way it responds to physical threats. Cortisol and adrenaline are released. Heart rate increases. The prefrontal cortex — the part of the brain responsible for rational planning and impulse control — becomes partially suppressed in favor of faster, more instinctive processing.

This neurological response was useful for our evolutionary ancestors in physical danger situations. It is actively harmful in trading, where the optimal response to a threatening market move is often to do nothing (let the stop execute automatically) rather than to act impulsively.

The result: under the pressure of live trading, the behaviors that are intellectually understood as correct become difficult to execute. Traders who understand intellectually that they should close a losing position often cannot bring themselves to do so because the loss becomes real at the moment of closure — the "paper loss" converts to a realized loss, which the brain processes differently.

---

### The Gap Between Knowing and Doing

The most frustrating experience for an educated trader: knowing exactly what you should do and being unable to do it.

You know you should close the losing position. You know moving the stop is a mistake. You know adding to a losing trade is irrational. You know revenge trading will cost you more money. And then you do all of these things anyway.

This is the knowing-doing gap — the space between intellectual understanding and behavioral execution under pressure. The Mental Edge system in EdgeFlow is designed to close this gap through two mechanisms:

**1. Pre-commitment:** the trade plan, completed before emotional investment, commits you in writing to specific behaviors (exit at stop, close at profit target). Pre-commitment studies in behavioral economics consistently show that written commitments made before the moment of temptation reduce the probability of impulsive deviation.

**2. Awareness and monitoring:** the behavioral check-in system and readiness scoring create a real-time feedback loop on your emotional state. Knowing that your readiness is at 52 (below the 60 threshold) changes your relationship to the temptation to trade — it externalizes the awareness that would otherwise exist only as a vague uncomfortable feeling.

---

### What School 5 Covers

This school does not teach you to be a different person. It teaches you to build systems that work with your psychology rather than against it.

Every trader has behavioral tendencies — some more prone to overconfidence, some to excessive caution, some to revenge trading, some to loss aversion. The goal is not to eliminate these tendencies (which is not achievable) but to build guardrails that prevent them from producing the specific behaviors that cost money.

The Mental Edge system provides three categories of guardrails:
- **Detection:** identifying when you're in a behavioral risk state before you trade
- **Interruption:** creating friction between the impulse and the action
- **Learning:** building a data set from your behavioral history that reveals your specific patterns

By the end of this school, you will have a detailed, data-driven picture of your specific behavioral profile and the specific conditions that create your specific risks. That picture — personalized to you — is more valuable than any generic trading psychology advice.
`.trim()
  },

  {
    slug: 'the-trader-identity-and-how-it-shapes-decisions',
    content: `
Every trader operates from a self-concept — a belief about who they are as a trader. "I'm a disciplined premium seller." "I'm an intuitive trader who reads markets well." "I'm aggressive and willing to take risk." This trader identity shapes every trading decision, often more powerfully than any conscious analysis.

Understanding your trader identity — and specifically, how it might be working against you — is one of the most important pieces of self-knowledge a trader can develop.

---

### How Identity Affects Trading Decisions

When your trading behavior deviates from your conscious strategy, identity is often the driver.

**The overconfident identity:** "I'm a skilled trader who reads markets better than most people." This identity makes it difficult to close losing positions because closing acknowledges that the market was right and you were wrong — which challenges the identity. The trader holds the losing position longer than the stop would allow because the alternative (admitting the error) is psychologically threatening.

**The performance identity:** "I'm defined by my trading results. A bad month means I'm a failure." This identity amplifies the emotional impact of losses beyond the financial reality, creating anxiety that impairs decision-making. A single bad week feels catastrophic, producing over-trading or position changes that make the month worse.

**The risk-taker identity:** "I'm not afraid to take big swings." This identity makes conservative position sizing feel inadequate — the 2% risk rule feels like insufficient engagement with the market. The result: over-sized positions that create excessive emotional volatility.

**The imposter identity:** "I'm not a real trader yet — I need more knowledge before I'm ready." This identity produces excessive study and delayed execution. The trader who knows options theory deeply but has never taken a live trade has an imposter identity that prevents the transition from knowledge to practice.

---

### Separating Identity from Performance

The most important mindset shift in trading psychology: **your results are not your identity**.

A bad trade does not make you a bad trader. A bad month does not make you a failure. A string of losses does not mean you have no edge. These are data points in a statistical sequence, not judgments about your character or capability.

This is not denial — losses have real financial consequences and patterns in losses contain real information about your process. But the appropriate response to a loss is analytical (what happened? what does this tell me about my process?), not existential (what does this mean about who I am?).

The traders who sustain long-term profitable careers have a consistent characteristic: they treat their trading as a craft being practiced and improved, not as a referendum on their intelligence or worth. A bad trade is information. It is not a verdict.

---

### Building a Process Identity

The behavioral shift that produces the most durable improvement in trading performance: replacing a results identity ("I'm a successful/unsuccessful trader") with a process identity ("I'm a trader who follows a systematic process").

The process identity produces different responses to the same events:

**After a winning trade:**
Results identity: "I'm good at this. I should take a bigger position next time."
Process identity: "The process worked. What specifically did I do well that I should repeat?"

**After a losing trade:**
Results identity: "I failed. Maybe I'm not cut out for this."
Process identity: "The trade had an adverse outcome. Did the process fail or did the market produce an unlikely outcome? What does this tell me about the process?"

**Before a risky decision:**
Results identity: "If I don't take this trade, I'll miss out. I need wins."
Process identity: "Does this trade meet all 12 gates? Is it consistent with my process?"

The process identity is not always natural — it requires development over time through journaling, performance review, and deliberate practice. But it is the foundation on which consistent, improving trading is built.

The Mental Edge engine's performance reviews are designed to reinforce the process identity: every monthly review asks questions about process quality, not just about outcomes. Over time, the habit of evaluating your own process rather than just your results builds the orientation that makes improvement possible.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 2: Cognitive Biases in Trading
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'loss-aversion-and-the-disposition-effect',
    content: `
Loss aversion is the most well-documented cognitive bias in financial decision-making. Discovered by Daniel Kahneman and Amos Tversky, the finding is robust across cultures, age groups, and experience levels: people experience the pain of losses approximately twice as intensely as the pleasure of equivalent gains.

For traders, loss aversion produces a specific and damaging pattern called the disposition effect — the tendency to sell winners too early and hold losers too long. Understanding this bias is the first step to building the structural protections that prevent it from undermining your process.

---

### The Disposition Effect in Practice

The disposition effect manifests in three characteristic behaviors:

**Cutting winners short:** a position is up 35% of its maximum profit. The trader closes it to "lock in" the gain before it can reverse. The profit target was set at 50% of maximum. The trade plan is abandoned because the psychological desire to realize a gain overrides the systematic plan.

**Holding losers too long:** a position is at 1.5× the original credit (approaching but not yet at the stop). The trader tells themselves the market will recover. The original stop was set at 2× credit. The stop is moved to "give it more room." Losses accumulate.

**Asymmetric risk perception:** when evaluating new trades, losses appear larger than equivalent gains. A trade with a $500 maximum loss and $500 maximum gain feels subjectively unbalanced — the potential $500 loss looms larger than the potential $500 gain.

---

### Why Closing a Losing Position Is Psychologically Difficult

Until a position is closed, the loss is "unrealized" — it exists only on paper. The moment you close the position, the loss becomes real: cash leaves your account, the trade appears permanently in your journal as a loss, and the psychological fact of having been wrong is sealed.

This transition from unrealized to realized loss is what makes stop-loss execution difficult. The brain treats the unrealized loss as still potentially reversible — "maybe it will come back" — even when every analytical factor says it will not. Closing eliminates the possibility of reversal, which is psychologically aversive even when closing is clearly the right decision.

**The solution is pre-commitment:** enter the stop-loss order immediately after the opening fill. When the stop is a standing order in the broker's system, it executes automatically when the price is reached. You don't have to make the decision to close in the moment — you already made that decision before emotional investment in the position began.

This is why the EdgeFlow Trade Planner requires exit orders to be entered before the execution panel opens. The structural constraint removes the need for willpower in the moment when willpower is least reliable.

---

### The Reference Point Problem

Loss aversion is always relative to a reference point — the "baseline" from which gains and losses are measured. For traders, this reference point is typically the entry price of a position.

When a position moves from entry into profit, then partially reverses, the trader may experience the partial reversal as a loss (from the peak value) rather than as a reduced gain (from the entry price). This reference point shift can trigger loss-aversion responses even when the position is still profitable.

Example: a bull put spread entered at $1.50 credit reaches $2.25 value (a $0.75 loss against the credit). The trader set a stop at $3.00 (2× credit). But after the position recovered to $0.75 profit (credit now $0.75 relative to the $1.50 received), then fell back to $1.20 value (back to $0.30 profit), the trader feels the reversal from $0.75 to $0.30 as a loss and wants to close.

The appropriate response: the position is still $0.30 in profit and well above the stop. The plan says to hold to 50% target ($0.75 remaining = close). The reference point shift is causing loss-aversion behavior inappropriately.

The fix: anchor to the trade plan, not to the position's peak P&L. The plan was set at entry. The plan defines the reference point. Everything else is noise.
`.trim()
  },

  {
    slug: 'overconfidence-and-recency-bias',
    content: `
Loss aversion is the most studied trading bias, but overconfidence and recency bias account for more profitable accounts turning unprofitable than any other behavioral pattern. They're particularly dangerous because they feel like skill during the periods when they're most active.

---

### Overconfidence: The Performance-Impairment Cycle

Overconfidence in trading takes a specific form: after a string of winning trades, traders systematically overestimate their edge, underestimate risk, and increase position sizes beyond what the process justifies.

The behavioral sequence:
1. Three consecutive winning trades
2. "I'm reading this market well"
3. Position size increases from 1 contract to 3 contracts on the next trade
4. The fourth trade has an adverse outcome
5. The loss on 3 contracts is 3× as large as a standard loss
6. Account drawdown triggers anxiety that impairs the next several decisions

The original three wins may have been edge-based, luck-based, or some combination. The overconfidence that produces the oversized fourth trade is never justified by the sample size of three trades. A 70% win-rate strategy loses 30% of the time — three consecutive wins is entirely normal probability and provides zero evidence that the next trade is safer.

**The overconfidence detection pattern in your journal data:**
If the five trades preceding a significant loss show gradually increasing position sizes without a corresponding change in signal quality, overconfidence is the likely driver. The Mental Edge engine tracks position size relative to signal score over time and flags divergences between the two.

**The structural protection:** position size is calculated from the risk rule (2% maximum loss) on every trade independently. This calculation produces the same answer regardless of recent trade history. A trader who made $1,500 yesterday and a trader who lost $1,500 yesterday should be calculating the same position size today if their account values are the same. Recent results are irrelevant to the current position size calculation.

---

### Recency Bias: When the Last Trade Defines the Next

Recency bias is the tendency to overweight recent events when forming expectations. In trading, it manifests as treating recent outcomes as predictive of future outcomes.

**After losses:** "This strategy isn't working. The market has changed. I need to change my approach." Three consecutive losses in a 70% win-rate strategy happens approximately 2.7% of the time — it's uncommon but expected. Recency bias interprets these three losses as evidence of a broken strategy rather than as the normal variance of a functional one.

**After wins:** "This setup has been working well lately. It has higher probability than normal." Three consecutive wins are similarly normal variance — not evidence that the next trade has higher probability.

The recency bias in trading is particularly damaging because it causes exactly the wrong responses at the wrong times:
- Changing strategy during a temporary losing streak (abandoning edge right before it would have recovered)
- Increasing size during a temporary winning streak (taking maximum risk right before variance reverts)

**The detection signal in your data:** compare your trade frequency and position size during the three sessions following significant wins versus the three sessions following significant losses. If you trade more frequently or at larger size after wins, and less frequently or at smaller size after losses, recency bias is influencing your behavior.

---

### Separating Variance from Signal

The most important analytical skill in managing these biases: distinguishing between a streak that reflects genuine edge degradation (the strategy or market conditions have fundamentally changed) and a streak that reflects normal variance in a functional strategy.

**Signals of genuine edge degradation:**
- The losing streak is concentrated in a specific regime that has lasted 3+ weeks (regime change)
- The win rate has dropped below 50% consistently across 20+ trades (not just a 5-trade streak)
- The signal scores at entry have been consistently lower than your historical norm (you've been taking lower-quality trades)
- Market structure has changed in a way that your analysis shows reduces strategy edge (IV has collapsed below historical ranges where your strategy performs)

**Signals of normal variance:**
- The losing streak is 3–5 trades long
- Signal scores at entry are consistent with your historical norm
- No regime change has persisted for more than 2 weeks
- The losses are distributed across multiple underlyings and strategies (no concentration suggesting a specific condition is broken)

When the evidence points to normal variance: continue the process, maintain standard position sizes, and do not change the strategy. When the evidence points to genuine edge degradation: reduce position size by 50%, identify the specific changed condition, and adjust the strategy to address it.
`.trim()
  },

  {
    slug: 'anchoring-confirmation-bias-and-the-sunk-cost-fallacy',
    content: `
Three biases — anchoring, confirmation bias, and the sunk cost fallacy — operate in different ways but share a common feature: they cause traders to make decisions based on irrelevant information. Learning to identify when these biases are active is the prerequisite for not acting on them.

---

### Anchoring: The Entry Price Trap

Anchoring is the cognitive tendency to rely too heavily on the first piece of information encountered when making decisions. In trading, the anchor is almost always the entry price.

**How anchoring appears:**

You bought SPY calls at $5.00. SPY has fallen and the calls are now worth $2.50. The "right" exit is determined by current conditions — your plan says close at 50% loss ($2.50). But your thinking is dominated by the $5.00 anchor: "I need to get back to breakeven first." The anchor impairs the exit decision.

**The correction:** evaluate every position as if you just entered it at the current price. Ask: "If I didn't have this position and SPY calls were at $2.50 right now, would I buy them?" If not, close. The entry price is a historical fact that has no bearing on what the position will do in the future.

**A related anchor: the prior account high.** When an account is below its peak equity, some traders anchor to the high-water mark and feel they must recover to that level before feeling "even." This creates performance pressure that produces the exactly wrong behaviors — increased risk, more frequent trading, strategy abandonment. The account high has no bearing on what trading decisions will produce the best outcomes going forward.

---

### Confirmation Bias: Finding Evidence for What You Already Believe

Confirmation bias causes people to seek, interpret, and remember information in a way that confirms their existing beliefs. For traders holding a position, this means seeing evidence the position is right and filtering out evidence it's wrong.

**How confirmation bias appears:**

You're long an SPY call spread. SPY has dipped below a key support level. Instead of evaluating whether this break signals a trend change (which would justify closing), you search for reasons the break is a false signal: "This is just a shakeout," "VIX hasn't confirmed the move," "The put/call ratio is at extreme bearish levels which is actually bullish." You're collecting confirming evidence while filtering out the disconfirming evidence that the support break itself represents.

**The detection question:** "What evidence would cause me to close this position?" If you can't answer this question, you're already in a confirmation bias state — your holding decision is not falsifiable by any evidence. The absence of a falsifying condition is the signal.

**The correction:** define your exit criteria before entering the trade (which the Trade Planner enforces). With pre-defined exit criteria, the decision is not "does the evidence support my position?" but "has the price reached the exit trigger?" — a factual question that doesn't require interpretation.

---

### The Sunk Cost Fallacy: Throwing Good Money After Bad

The sunk cost fallacy causes people to continue an endeavor because of past investments (time, money, effort) rather than future expected value. In trading: "I've already lost $500 on this trade — I need to hold until it recovers."

The $500 loss is already gone regardless of what you do next. The only relevant question is: "What is the best decision from this point forward, as if the prior $500 loss didn't exist?" If the best forward-looking decision is to close the position, close it. The $500 is sunk — it cannot be recovered by holding a losing position. It can only be prevented from growing by closing.

**The cascade pattern:** sunk cost thinking is especially dangerous when it produces additional investments in a losing position. Adding to a losing options spread to "average down" multiplies the exposure at exactly the point when the trade has already gone against you. The original loss is sunk — adding more capital doesn't change that fact, but it substantially increases the potential for further losses.

**The mental reframe:** instead of "I've lost $500 on this trade," ask "If I close now, what is the cost of entering a fresh position that starts from zero?" The answer is: transaction costs and a new trade at current market prices. That's the comparison — not the sunk cost.

---

### The Common Thread

Anchoring, confirmation bias, and sunk cost thinking all share the feature of making decisions based on information that has no bearing on future outcomes: the entry price (already executed, cannot change), evidence that confirms what you want to believe (not objective evaluation), and prior losses (already incurred, not recoverable). 

The structural correction for all three: the written trade plan, completed before entry, defines all exit decisions based on forward-looking criteria. The profit target, stop loss, and time stop are all defined relative to future price and time conditions — not relative to the entry price, not relative to your beliefs, and not relative to prior losses. The plan is the protection against all three biases simultaneously.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 3: Emotional Regulation
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'recognizing-your-emotional-states-and-their-trading-impact',
    content: `
Emotions are not the enemy of trading. They're information — signals about your current state that are useful when read correctly and costly when ignored or misidentified. The goal of emotional regulation in trading is not to become emotionless but to develop accurate awareness of your emotional state and its specific impact on your decision quality.

---

### The Four States That Most Affect Trading

**1. Fear**

The most common emotional state in trading and the most complex. Fear manifests in different ways at different times:

*Fear of loss (before entry):* the inability to pull the trigger on valid setups because the potential loss feels more vivid than the potential gain. This is loss aversion in its pre-trade form. Symptoms: hesitating on signals that meet all 12 gates, reducing position size below the plan, canceling valid orders before they fill.

*Fear of being wrong (during the trade):* maintaining a position long after the stop should have been triggered because closing confirms the error. Symptoms: moving stops further from current price, adding to losing positions "to average down," rationalizing holds.

*Fear of missing out (FOMO):* taking trades outside the plan because a move is occurring and you're not participating. Symptoms: entering without a signal, entering after significant moves have already occurred, increasing position size on "sure things."

**2. Frustration and anger**

Typically follows losses. The frustration is not about the money itself — it's about the feeling of being wrong, of having made an error. Frustrated traders make characteristic mistakes:

*Revenge trading:* immediately entering another position to "make back" the loss. The revenge trade is almost always underpinned by emotion rather than analysis — a different setup than the original with implicitly inflated expectations because of the emotional context.

*Over-analysis paralysis:* spending excessive time after a loss analyzing what went wrong, which delays re-engagement with the market after the loss and sometimes prevents entering valid setups.

**3. Euphoria and overconfidence**

Follows winning periods. The danger is not the positive feeling itself but the behavioral consequences: reduced due diligence ("I've been winning, I don't need to check all 12 gates"), increased position size beyond the plan, reduced stop discipline ("I'll give this one more room").

**4. Boredom and impatience**

The most underestimated trading emotion. In quiet markets, when no signals are generating, boredom and impatience produce the same symptoms as FOMO: taking trades that don't meet the standard, increasing frequency beyond what the strategy calls for, entering setups that are "close enough."

The trading journal prompt "emotional state at entry" is specifically designed to capture these states at the moment they're present. Over 50+ journal entries, patterns emerge: you may discover that your worst trades are systematically taken when your emotional state was "impatient" — or that your loss aversion is highest on Monday mornings.

---

### The Physical Signals of Emotional Interference

Before the emotion is cognitively identified, the body produces physical signals that can be learned to recognize:

- Increased heart rate while reviewing positions or considering entries
- Tension in the shoulders or jaw
- A sense of urgency or restlessness before a trading decision
- Reluctance to check the portfolio after a losing session
- Reduced appetite for preparation (skipping the pre-market checklist because "I already know what I want to do")

None of these are diagnostic certainties — they can occur for non-trading reasons. But learning to notice them in the trading context and pause before acting is a learnable skill.

The pause is the key behavior. The physical signal triggers a pause. The pause allows cognitive evaluation: "What am I feeling right now? Is this emotion providing useful information or is it producing an impulsive response?"

---

### Differentiating Useful Emotion from Noise

Not all trading-related emotion is noise to be filtered out. Some emotional responses carry genuine information:

**A persistent sense of unease about a position:** this can reflect pre-cognitive pattern recognition — your experience is flagging something that your analytical review hasn't yet made explicit. When you feel persistent unease about a position, the useful response is to re-examine it more carefully, not to immediately close it or to dismiss the feeling.

**Excitement about a setup:** moderate excitement can reflect genuine confidence in a well-analyzed setup. Excessive excitement — the feeling that "this one is certain" — is more likely overconfidence and should be treated with additional scrutiny.

**Reluctance before an entry on a valid setup:** this is frequently loss aversion, not useful caution. The question to ask: "Does my hesitation reflect a specific analytical concern I can articulate?" If yes, address the concern. If no, the hesitation is loss aversion and the appropriate response is to follow the plan.

The EdgeFlow behavioral check-in asks you to rate your current emotional state before each trading session. Over time, this self-assessment becomes more accurate as you build the vocabulary and awareness to distinguish states. The early check-ins will feel imprecise — that's expected. The skill improves with practice.
`.trim()
  },

  {
    slug: 'practical-emotional-regulation-techniques-for-traders',
    content: `
Emotional regulation is a skill set, not a character trait. It is learned through practice, and the specific techniques that work best vary by individual. This lesson provides a toolkit — tested approaches that systematic traders use to maintain decision quality under the emotional pressure of real-money trading.

---

### Technique 1: The Pre-Session Mental Preparation Ritual

The most effective emotional regulation happens before the trading session, not during it. Starting a session with a defined mental preparation routine reduces the probability of reactive decisions during the session.

**A 5-minute pre-session ritual:**

1. **Review yesterday's outcomes without judgment.** Open the journal and read yesterday's entries. Note what happened factually. Do not evaluate whether you were "good" or "bad." The goal is to bring yesterday's context into conscious awareness rather than letting it operate as unconscious emotional residue.

2. **Set today's objective.** Write one sentence about today's trading goal. Not a P&L target — a process goal. "Today I will complete all 12 gates on every potential trade." "Today I will enter exit orders immediately after every fill." A process goal orients attention toward what you can control.

3. **Identify today's risk.** Specifically: "What emotional state am I most likely to experience today that could impair my decisions?" If yesterday was a loss day, the risk is frustration leading to revenge trading. If yesterday was a win day, the risk is overconfidence leading to oversized positions. Naming the specific risk in advance increases the probability of recognizing it when it arrives.

4. **Commit to one response.** "If I notice [specific emotional state], I will [specific behavioral response]." If frustrated: take a 20-minute break before entering any new position. If experiencing FOMO: review the 12-gate checklist before acting. If overconfident: check that position size calculation is correct before submitting.

This ritual takes 5 minutes. Its benefit is significant: starting each session with explicit emotional awareness rather than letting yesterday's residue drive today's behavior.

---

### Technique 2: The Mid-Session Check-In

During the session, at natural break points (after a fill, after a close, during the midday lull), conduct a 60-second emotional check-in:

- "What am I feeling right now?"
- "Is this feeling about something specific that happened, or is it a general state?"
- "Does this feeling make me want to do anything that isn't in my plan?"

If the answer to the third question is yes, the check-in has done its job: it has created awareness before the impulsive action. The awareness itself is often sufficient — knowing that you want to make an impulsive trade because you're frustrated is frequently enough to prevent doing it.

---

### Technique 3: The 20-Minute Rule

After any significant emotional event during a trading session — a large loss, a missed entry that then moved significantly in the right direction, a fill at an unexpectedly bad price — enforce a mandatory 20-minute break before making any new trading decisions.

During the 20 minutes: step away from the screens. The purpose is physical separation from the feedback loop that is generating the emotional state. The brain's cortisol response to a loss begins to dissipate within 15–20 minutes of the triggering event.

This technique is the trading equivalent of "counting to ten before responding." It's not complex, but it requires pre-commitment: decide before the session that emotional events will trigger a 20-minute break, and honor that decision even when the impulse to immediately re-engage is strong.

---

### Technique 4: Physical State Management

Trading performance is significantly affected by physical state. The research is clear: sleep deprivation, poor nutrition, dehydration, and excessive stimulant intake all impair the prefrontal cortex function that supports disciplined trading decisions.

**The minimum physical standards for trading:**
- 7+ hours of sleep the prior night
- No alcohol within 18 hours of a trading session
- Adequate hydration throughout the session
- No trading when experiencing significant physical illness

These are not lifestyle recommendations — they're performance requirements. Trading while sleep-deprived is the equivalent of trading while impaired. The consequences show up in your journal data as increased stop violations, increased early closes, and increased impulsive trades.

The EdgeFlow readiness score incorporates self-reported physical state as one component. Consistently low readiness scores correlated with specific physical state deficits are a signal worth addressing at the physical level, not just at the behavioral level.

---

### Technique 5: Writing as Emotional Processing

The journal entries required by the EdgeFlow system serve double duty: they create the data record that enables performance analysis, and they serve as an emotional processing mechanism.

Writing about a difficult trade experience — the loss, the mistake, the frustrating reversal after a stop — converts diffuse emotional experience into cognitive narrative. This conversion from emotional to cognitive processing is well-documented as an effective regulation strategy in psychological research.

The specific instruction: write about difficult trades with specificity and without evaluation. Not "I made a terrible decision and I'm frustrated with myself" — but "SPY fell through my short strike at 2:15 PM on higher volume than I expected. I held past the stop by 12 minutes. I felt reluctant to close because the day's trend had been upward and I expected recovery. I was wrong."

Specific, factual, non-judgmental writing about difficult events processes the emotional content while creating the cognitive record needed for learning. Both outcomes are valuable.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 4: Discipline and Consistency
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'building-trading-discipline-systems-over-willpower',
    content: `
Willpower is a depletable resource. Every decision made during a trading session — each evaluation, each temptation resisted, each plan adhered to under pressure — draws from a finite reservoir. By the end of a demanding session, willpower reserves are lower, making behavioral errors more likely in the final hours.

Discipline systems replace willpower with structure. Instead of relying on the availability of willpower in the moment, systems create conditions where the correct behavior is automatic or structurally required. This is not a workaround for weak character — it's the approach that professional traders use because it works better than willpower for everyone, including those with strong character.

---

### The Five Discipline Systems

**System 1: The pre-committed exit order**

Entering stop-loss and profit-target orders immediately after every fill means the exit decision is made before the emotional investment of holding a live position begins. The exit executes automatically without requiring a willpower-depleting decision under pressure.

Implementation: the EdgeFlow platform requires exit orders before the execution panel opens. For external platforms, develop the habit of entering both exit orders within 30 seconds of every fill — before doing anything else.

**System 2: The position size calculator**

Position size is calculated mathematically from account equity and risk percentage on every trade. There are no subjective position size decisions. "How big should this position be?" has one answer: the mathematical output of the risk calculation.

Implementation: the Trade Planner calculates position size automatically. For any trades not running through the planner, maintain a physical calculator or spreadsheet that you use for every position size determination.

**System 3: The daily loss limit**

A predefined maximum dollar loss for a single session, after which all positions are closed and no new trades are entered. This system prevents the escalating loss pattern — where a bad session becomes catastrophic through increased risk-taking and impulsive revenge trading.

Implementation: write the daily loss limit at the top of the session's trading log before the open. When the limit is reached, close all positions and walk away. No exceptions.

**System 4: The signal threshold**

Only trading signals above the defined threshold score (typically 65 for signal score, 60 for alignment). This system prevents the boredom and FOMO-driven trades that don't meet the strategic standard.

Implementation: the EdgeFlow terminal only presents signals above threshold in the actionable feed. For independent analysis outside the terminal, the self-imposed standard requires completing the 12-gate checklist before entering any position that is not based on a valid signal.

**System 5: The consecutive loss pause**

After 3 consecutive losing trades in a single session, mandatory 30-minute break before any new entries. This system interrupts the frustration-revenge trading cycle at exactly the point where it's most likely to begin.

Implementation: track trade outcomes in real time. When the third consecutive loss occurs, set a timer for 30 minutes. During the timer period, no new orders, no plan modifications on existing positions (unless a stop is triggered), no trading activity.

---

### Building Habits, Not Rules

Systems only work when they're internalized as habits — automatic behaviors that don't require decision-making to activate. The transition from "rule I'm trying to follow" to "automatic habit" takes time and deliberate repetition.

**The habit formation sequence:**
1. Decide on the system
2. Execute it consistently for 30 consecutive trading days
3. Track the execution rate in the journal (did I follow this system today? yes/no)
4. After 30 days of consistent execution, it begins to become automatic

Tracking the execution rate is essential. Without measurement, "I mostly followed the system" becomes a self-assessment that's more charitable than reality. The binary journal entry — did I follow the system or not? — creates the accountability that makes habit formation faster.

---

### The Discipline of Not Trading

One of the most important discipline behaviors in systematic trading is not trading — recognizing when conditions don't meet the standard and refraining from activity.

In a session where no signals above threshold are generated, the correct behavior is to do nothing. Not to find a trade that's "close enough." Not to adjust the threshold because you feel like you should be doing something. Not to take a position based on a directional gut feeling.

This is genuinely difficult for most traders, particularly those with high energy and a strong drive for activity. The experience of doing nothing while the market moves feels like missing out, incompetence, or wasted time.

The reframe: not trading on subthreshold conditions is a profitable decision. Every trade not taken in unfavorable conditions is a transaction cost, a risk, and a position monitoring burden that doesn't exist. The discipline of not trading on bad days is as valuable as the discipline of following the plan on good days.

The Mental Edge system tracks not just your trading activity but your non-trading periods — the days you were present but chose not to trade. Over time, comparing outcomes of active days versus restrained days reveals the value of the non-trading discipline in your specific case.
`.trim()
  },

  {
    slug: 'consistency-over-time-monthly-cycles-and-avoiding-drift',
    content: `
Consistency is the compounding of discipline over time. A trading system that produces positive expected value works only when applied consistently — when the conditions for edge are present, the system is activated; when they're absent, the system stays inactive. Drift from this consistency — small deviations that accumulate over weeks and months — is how most eventually-profitable strategies become unprofitable in practice.

---

### How Drift Happens

Drift is rarely dramatic. It's the accumulation of small compromises:

- The signal threshold is 65, but you took that trade at 62 because it "looked really good."
- The 2% maximum risk rule was 2.1% that one time because the position size came out to 2.3 contracts and you rounded up.
- The 21 DTE time stop was 18 DTE this month because "the position looked good and I didn't want to give up the remaining premium."
- The consecutive loss pause rule was "just 15 minutes instead of 30 because the setup looked too good to miss."

Each individual compromise is minor. Six months of minor compromises produces a system that is meaningfully different from the one that was designed and tested.

---

### Detecting Drift in Your Data

The monthly performance review is designed to detect drift before it becomes entrenched. The specific drift indicators to check:

**Average signal score at entry (trailing 3 months):** should be consistently above your stated threshold (65). If the trailing average is 61–63, you're regularly taking trades below the stated threshold.

**Position size relative to plan (trailing 3 months):** should average 100% of the calculated position size. If it's 115% or higher, you're consistently sizing up beyond the calculation. If it's 75% or lower, loss aversion is causing you to consistently undersize relative to the plan.

**Average DTE at close (trailing 3 months):** should align with your stated time stop (typically 21 DTE for credit spreads). If the average is 16 DTE, you're closing earlier than the plan specifies. If it's 25 DTE, you're holding longer than the plan specifies.

**Plan adherence rate (trailing 3 months):** the percentage of trades where all plan elements were followed. Should be 90% or above. Below 80% indicates systematic deviation rather than occasional slippage.

---

### The Monthly Reset

At the start of each month, perform a brief "system reset" — a conscious recommitment to the specific parameters of the system:

1. State the current parameters explicitly: signal threshold, position size rule, exit rules, time stops.
2. Compare to last month's execution data: which parameters were followed consistently and which showed drift?
3. Make one specific commitment: "This month I will follow the 21 DTE time stop without exception" (if that's where last month showed drift).

The monthly reset is a recommitment ritual, not a strategy redesign. The same system is being reinstituted — not a new system. Changing the system monthly in response to monthly variance is a different problem (recency bias driving strategy changes) and is counterproductive.

---

### The Consistency-Performance Relationship

The relationship between consistency and performance is not linear. Below a consistency threshold (approximately 80% plan adherence), the strategy's edge is significantly reduced because the systematic application that generates the edge is absent. Above 90% consistency, incremental improvements in the underlying strategy (better signals, better strike selection) begin to compound.

This is the sequencing that matters: consistency first, optimization second. A strategy applied with 95% consistency and 90% win rate will outperform a "better" strategy applied with 70% consistency and 85% win rate. The execution quality determines how much of the theoretical edge is captured.

The students who spend months refining their strategy selection while applying any strategy inconsistently will systematically underperform students who select a reasonable strategy and apply it with high consistency. Get the consistency right first. The refinements compound on top of a consistent foundation.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 5: Loss Recovery
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'processing-losses-without-self-sabotage',
    content: `
Losses are inevitable in trading. No strategy has a 100% win rate. No trader, however skilled, avoids losing periods. What separates traders who survive and improve from those who don't is not the absence of losses — it's the process of responding to losses in a way that doesn't compound their damage.

---

### The Three Dangerous Loss Responses

**Response 1: Revenge trading**

Immediately after a significant loss, entering a new position to "make it back." The revenge trade is not based on systematic analysis — it's based on the emotional need to recover the loss as quickly as possible.

Why it typically makes things worse: the emotional state that produces revenge trading — frustration, urgency, the need to prove the loss was an anomaly — also impairs the analytical quality of the new trade. The revenge trade is often taken in worse conditions (a reacting market that just moved against you), with inadequate preparation (the pre-market checklist was skipped), at a larger size than the plan specifies ("I need to recover faster").

The result: the revenge trade frequently adds a second loss on top of the first, turning a manageable bad day into a damaging one.

**Response 2: Withdrawal**

After a significant loss, becoming risk-averse beyond what the situation warrants — reducing position sizes dramatically, skipping valid setups, increasing the number of self-imposed conditions beyond the original system's requirements.

This response feels like caution, but it prevents the statistical recovery that the strategy's positive expected value provides. If a strategy has a 70% win rate and positive expected value, the correct response to losses is to continue applying it at the same position size — not to reduce exposure at exactly the point when the law of large numbers says recovery is due.

**Response 3: Strategy abandonment**

After a string of losses, concluding that the strategy is broken and switching to a different approach. As discussed in the cognitive biases module, this is recency bias driving strategy change at the worst possible time.

The specific danger: the abandoned strategy might have been about to recover. The new strategy enters its trial period at a psychological low point — any losses in the new strategy compound the frustration. The result is a cycle of strategy-hopping that prevents any strategy from ever accumulating enough consistent application to manifest its statistical edge.

---

### The Productive Loss Response

**Step 1: Process before evaluating.**

Immediately after a significant loss, the first priority is not analysis — it's processing. The 20-minute rule (covered in the emotional regulation module) applies here: take a physical break, step away from the screens, and allow the initial emotional response to pass before making any evaluations or decisions.

**Step 2: Separate the outcome from the process.**

When review is possible, the first question is not "why did I lose?" but "did I follow the process?" A loss on a trade that followed all plan elements is a different category than a loss on a trade where the plan was violated.

Loss on a valid, plan-following trade: this is expected variance. The appropriate response is to log the trade accurately, note what market conditions produced the loss, and continue applying the system.

Loss on a trade where the plan was violated: this is behavioral feedback. The appropriate response is to identify specifically which element was violated and what behavioral state produced the violation. This is the information that improves the system.

**Step 3: Return to the process.**

After a loss, the path to recovery runs through the same process that generated the strategy's edge — not through special recovery measures, increased size, or urgent new approaches. The fastest recovery from a drawdown is consistent, disciplined application of a positive expected value strategy at standard position sizes.

The traders who recover most quickly from drawdowns are not the ones who take the most aggressive recovery measures. They're the ones who return most quickly to systematic, unemotional process application — treating the loss period as any other period rather than as a special emergency requiring special responses.
`.trim()
  },

  {
    slug: 'drawdown-management-and-when-to-step-back',
    content: `
A drawdown is a peak-to-trough decline in account equity. Every strategy has drawdowns — they are the expected variance of a probabilistic process. The question is not whether drawdowns will occur but how large they will be and how they will be managed.

---

### Drawdown Thresholds and Responses

Different drawdown levels call for different responses. The thresholds below are based on a standard systematic premium-selling book with appropriate position sizing and a hedge program in place.

**5% drawdown: normal variance — continue without change**

At 5%, you are within the expected variance of the strategy. No changes to position size, no changes to strategy. Log the drawdown start date in the journal. Continue applying the system.

**10% drawdown: elevated attention — reduce position size to 75%**

At 10%, the drawdown exceeds normal expected variance for most monthly periods. Continue the strategy, but reduce all position sizes to 75% of standard until account equity recovers to within 5% of the prior peak. This reduction is not panic — it's risk management that prevents a 10% drawdown from becoming a 20% drawdown through continued full-size positioning.

Review the trades in the drawdown period: is the underperformance concentrated in a specific strategy, a specific market condition, or a specific behavioral pattern? If a pattern is identifiable, address it. If results appear to be random variance, continue the process at reduced size.

**15% drawdown: significant — reduce to 50% and conduct full system review**

At 15%, something has gone meaningfully wrong — either the market environment has shifted in a way that reduces the strategy's edge, behavioral issues are producing systematic underperformance, or both.

At this threshold: reduce all positions to 50% of standard size, pause entering new positions for 2–3 trading days, and conduct a comprehensive review of the last 30+ trades. The review questions:
- What was the IVR at entry for losing trades vs. the historical average?
- What was the regime at entry for losing trades?
- What was the plan adherence rate during the drawdown period?
- Has the drawdown been concentrated in specific underlyings or strategies?

The answers guide the specific adjustments to make before returning to full activity.

**20% drawdown: critical — stop trading, seek external review**

At 20%, the drawdown requires a pause. This is not a temporary dip — it's a significant account impairment that warrants careful evaluation before resuming. At this threshold: close all positions, stop all new trading, and conduct a full system review with external perspective if possible.

The external review is important because behavioral issues often cannot be self-diagnosed from within the emotional state that produced them. A fresh perspective — from a mentor, a trading colleague, or even a structured self-reflection process using the EdgeFlow journal data — is valuable at this threshold.

---

### The Breakeven Fallacy

After a drawdown, the impulse to "get back to breakeven" produces the exact wrong behavior. Trying to recover to a specific account value quickly leads to:
- Increased position size (to recover faster)
- Lower quality trade selection (to generate more opportunities)
- Reduced stop discipline (to give more room for the position to recover)

All three reduce expected value and increase risk — making the drawdown worse, not better.

The correct orientation: forget the drawdown amount. Focus only on the current account equity, apply the position sizing rule to the current equity, and execute the strategy at the quality level the system specifies. The drawdown recovers as the natural consequence of consistent positive-expected-value trading — not as the result of aggressive recovery attempts.

A $50,000 account that lost 15% ($7,500) now has $42,500. Position size is calculated based on $42,500 (at 50% of standard size, then graduated back to standard as equity recovers). The goal is not to "get back to $50,000" — it's to apply the process correctly to the $42,500 that exists today.

---

### Knowing When to Step Back Entirely

Beyond the 20% threshold, or in conditions where behavioral issues are severe and recurring, stepping back entirely from trading — for a period of deliberate study, system rebuilding, and behavioral work — is the right decision.

The signals that a step back is warranted:
- The daily loss limit has been violated more than twice in the past month
- Plan adherence rate has fallen below 60% in the past month
- The trailing 3-month performance is significantly below expected value on a statistical basis (not just 1 bad month)
- The emotional cost of trading has become significant enough to affect other areas of life

Stepping back is not failure. It is the decision to preserve capital and mental health while rebuilding the foundations that make sustainable trading possible. Trading with a damaged system or in a poor behavioral state consistently produces worse outcomes than taking a disciplined break.

Use the step-back period for specific, structured activity: reading the S5 curriculum again carefully, reviewing 3–6 months of journal data for patterns, practicing the pre-session routine in paper trading, rebuilding the 12-gate discipline in a lower-stakes environment. Return to live trading with a specific readiness assessment rather than returning because the break "feels long enough."
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 6: The Behavioral Check-In System
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'the-pre-trade-behavioral-check-in-what-it-measures-and-why',
    content: `
The behavioral check-in is the most EdgeFlow-specific element of School 5 — it's where the general principles of trading psychology become a live, integrated system that influences your trading in real time. Understanding what the check-in measures and why each element matters makes the difference between treating it as a formality and using it as the powerful tool it's designed to be.

---

### The Four Check-In Dimensions

**Dimension 1: Physical readiness (0–10)**

A self-assessed score for current physical state. This incorporates: sleep quality and duration from the prior night, current energy level, presence of illness or physical discomfort, and sobriety.

Why physical readiness matters: as covered in the emotional regulation module, prefrontal cortex function — the cognitive resource that supports disciplined trading decisions — is directly impaired by sleep deprivation, illness, and other physical stressors. A physical readiness score below 6 is a genuine warning that decision quality is compromised.

The physical readiness score is the most objective of the four dimensions. A trader who slept 5 hours due to stress, is mildly ill, and consumed multiple energy drinks to compensate should score themselves at 3–4, not at 7 because "I feel like I can trade." The physical data is the data — the subjective feeling of being ready is itself potentially impaired.

**Dimension 2: Emotional readiness (0–10)**

A self-assessed score for current emotional state. This incorporates: current stress level from non-trading sources (personal life, work, health), current emotional residue from prior trading sessions (frustration from yesterday's losses, overconfidence from yesterday's wins), and general mood.

The emotional readiness score is the most subject to the biases it's trying to measure — overconfident traders will score themselves too high; loss-averse traders will score themselves too low. The journal data, over time, provides calibration: comparing self-assessed emotional readiness to subsequent behavior and outcomes reveals systematic biases in self-assessment.

**Dimension 3: Preparation (0–10)**

A self-assessed score for session preparation. This incorporates: completion of the pre-market checklist (key levels identified, economic calendar reviewed, overnight session analyzed), review of active positions, and review of the prior session's journal entries.

The preparation score is the most controllable of the four dimensions. A score below 7 should always trigger the question: "What preparation do I still need to complete?" rather than "Can I trade anyway?" A 5/10 preparation score on an otherwise good physical and emotional day is fixable in 15 minutes.

**Dimension 4: Focus quality (0–10)**

A self-assessed score for current cognitive focus quality. This incorporates: ability to concentrate without distraction, clarity of thinking when analyzing charts or signals, and absence of competing priorities (urgent work tasks, family demands, other cognitive loads).

---

### The Composite Readiness Score

The four dimensions are combined into a composite readiness score (0–100) with specific thresholds:

**70–100: Trade at standard size.** All dimensions are within acceptable ranges. Execute the day's plan at standard position sizes.

**60–69: Trade at 75% size.** One or more dimensions are slightly below optimal. The edge is present but cognitive and emotional performance may be slightly impaired. Reduce position size by 25%.

**50–59: Trade at 50% size if any trade is taken at all.** Multiple dimensions are below optimal. The day's trading should be limited to the highest-quality setups (signal score 80+, all 12 gates passing). Position size at 50%.

**Below 50: Do not trade today.** The composite of physical, emotional, and preparation deficits is too large to justify live trading. Use the session for journal review, preparation work, or education.

---

### Honest Self-Assessment: The Challenge

The check-in system only works if the self-assessments are honest. The most common failure: traders rate themselves higher than the evidence warrants because they want to trade and a high score permits trading.

Three practices that improve self-assessment accuracy:

**1. Score before reading yesterday's results.** If you rate your emotional readiness after seeing that yesterday was a winning day, your assessment is already contaminated by the positive news. Score before looking at any performance data.

**2. Use behavioral evidence, not feelings.** "How would I normally behave right now compared to my best trading state?" is a better question than "How do I feel?" Behavioral evidence (did I rush the pre-market checklist? did I feel an urge to trade before checking the economic calendar?) is more reliable than subjective feelings.

**3. Track assessment accuracy over time.** In the monthly review, compare readiness scores to subsequent trading outcomes. If your 7/10 readiness days consistently produce worse outcomes than your 8/10 days, your 7/10 threshold is too generous. Calibrate your assessment standards to your actual outcome data.
`.trim()
  },

  {
    slug: 'tilt-detection-and-the-circuit-breaker-protocol',
    content: `
Tilt is a poker term that has been adopted in trading to describe a specific state: the deterioration of decision quality following a significant adverse event, characterized by increasingly impulsive, emotionally-driven trading behavior.

Tilt is different from simply having a bad day. A bad day produces losses. Tilt produces losses that compound — each emotionally-driven trade creates the conditions for the next, escalating the behavioral failure into potentially account-damaging territory.

---

### The Four Tilt Indicators

The EdgeFlow Mental Edge engine monitors four behavioral signals that are correlated with tilt onset:

**1. Consecutive losses (threshold: 3)**

Three consecutive losses in a single session trigger a tilt warning. This is the most direct indicator — repeated adverse outcomes are the most common tilt trigger.

Why three is the threshold: at one loss, the probability of a string of losses has barely changed from baseline. At two, it's elevated but within normal variance. At three consecutive losses in one session, the probability of behavioral impairment is high enough that a systematic pause is warranted.

**2. Position size increase (threshold: +50% of normal)**

If the position size on any trade in the session is more than 50% above the calculated standard size, the system flags it as a potential tilt signal. Oversizing after losses is the most common expression of tilt — the attempt to recover losses quickly by increasing exposure.

A 1-contract ES position increasing to 2 contracts is within normal scaling. A 2-contract position increasing to 5 contracts mid-session without a corresponding increase in account equity is flagged.

**3. Trade frequency spike (threshold: 2× the 30-day average for this session time)**

If the number of trades in the first two hours of a session is more than double the historical average for comparable sessions, it suggests urgency-driven over-trading — a behavioral pattern consistent with tilt.

Some high-frequency trading sessions are legitimate (a clear trend day with multiple valid signals). The frequency flag is a prompt to review whether the trades are signal-based (in which case the flag may be a false positive) or urgency-based (tilt).

**4. Daily loss threshold approach (threshold: 80% of daily limit)**

When cumulative session losses approach 80% of the daily loss limit, the system alerts. This creates awareness before the limit is actually hit — allowing a voluntary decision to reduce activity before the mandatory stop.

---

### The Circuit Breaker Protocol

When two or more tilt indicators are active simultaneously, the circuit breaker protocol engages:

**Level 1 circuit breaker (2 indicators):** 
- Mandatory 20-minute break immediately
- Reduce all pending order sizes to 50% of standard before re-engaging
- Complete a brief check-in reassessment (5-question self-assessment) before any new entries

**Level 2 circuit breaker (3 indicators):**
- Session ends for new entries
- Existing positions are monitored but no new positions are opened for the remainder of the session
- A full post-session check-in is required before the next session

**Level 3 circuit breaker (4 indicators active, or daily loss limit hit):**
- All positions closed
- No trading for the remainder of the day
- Required full check-in and journal completion before the next session opens

---

### Accepting the Circuit Breaker

The circuit breaker protocol works only if it is accepted rather than fought. The most common failure: a trader in tilt argues with the system's assessment, finds reasons why the indicators are false positives, and overrides the protocol to continue trading.

The arguments will feel compelling. "Those three losses were all valid trades that just had adverse outcomes — I'm not in tilt." "My position sizes are larger because this is an especially good setup." "The frequency is high because there have been a lot of valid signals today." These arguments may even be partially correct. But in the tilt state, you are not a reliable evaluator of your own state — that's the definition of the tilt state.

The circuit breaker is not a judgment about whether the current situation is an exception. It is a system that operates independently of the in-tilt evaluation. Trust the system when it fires, just as you trust the stop-loss order you placed before the emotional investment of holding the position began.

Post-session, with the benefit of emotional distance, you can evaluate whether the circuit breaker was appropriate. If it was a false positive — if the indicators fired but your actual performance would have been fine — note that in the journal. Over many occurrences, you'll have data on the circuit breaker's accuracy for your specific patterns. But in the moment the breaker fires, honor it.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 7: Using Your Mental Edge Data
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'reading-your-behavioral-score-history',
    content: `
After 30 or more completed trades with full check-in data and journal entries, the Mental Edge engine has enough data to begin surfacing meaningful patterns specific to you. This lesson explains how to read the behavioral score history and what the patterns in your data reveal.

---

### The Behavioral Score Dashboard

The Mental Edge dashboard displays your historical data across several dimensions:

**Readiness score distribution:** a histogram showing how often you've traded at each readiness level. A distribution skewed toward the high end (70+) indicates consistent preparation. A flat distribution indicates inconsistent preparation. A distribution with a peak at 50–60 and another at 80–90 may indicate context-dependent readiness — you're well-prepared on some days and poorly prepared on others.

**Readiness vs. P&L correlation:** a scatter plot showing readiness scores on the x-axis and trade outcomes on the y-axis. A positive correlation (higher readiness → better outcomes) validates the check-in system's predictive value for you specifically. The strength of the correlation varies by individual — for some traders it's very strong, for others it's moderate.

**Dimension breakdown:** the contribution of each check-in dimension (physical, emotional, preparation, focus) to your readiness score over time. This reveals which dimension most frequently limits your composite score — and which to prioritize improving.

**Streak effects:** the behavioral data around winning and losing streaks — how your check-in scores change following multi-win or multi-loss sequences. This reveals your specific pattern of overconfidence or withdrawal following streaks.

---

### The Three Most Common Patterns

**Pattern 1: The Monday problem**

Many traders show systematically lower readiness scores and worse trading outcomes on Mondays. The cause: the weekend creates emotional residue (reviewing the prior week's results, processing losses, building up anticipation), which manifests as either excessive eagerness (overconfidence from a winning week) or excessive caution (residual frustration from a losing week). The market also has specific Monday behavioral characteristics (gap open, institutional rebalancing flows) that don't always match the prior week's context.

If your data shows Monday underperformance: either develop a specific Monday preparation ritual that addresses the weekend residue, or reduce Monday trading activity to high-quality setups only (85+ signal score, all 12 gates).

**Pattern 2: The afternoon deterioration**

For many traders, the quality of decision-making shows measurable decline in the afternoon relative to the morning. This is consistent with the research on decision fatigue — willpower and cognitive resources deplete over the course of a demanding morning session. The afternoon trades systematically underperform morning trades.

If your data shows afternoon deterioration: implement a firm cutoff for new entries (no new positions after 1:00 PM ET, for example), use the afternoon exclusively for monitoring existing positions, and consider whether the current session schedule (trading all day) is appropriate for your specific performance profile.

**Pattern 3: The recovery trade problem**

Some traders show a specific pattern: the trade immediately following a losing trade has a significantly lower win rate than average. This is the revenge trading pattern at a granular level — the first trade after a loss is systematically worse than other trades.

If your data shows this pattern: implement a mandatory wait period (the 20-minute rule or longer) between any loss and the next entry, specifically for positions in the same underlying or similar strategy. The wait period doesn't apply to positions already being monitored — it applies to new entries that might be motivated by the prior loss.

---

### Using Pattern Data to Customize Your System

The behavioral data doesn't just reveal patterns — it enables customization. The standard system (2% risk per trade, 65 signal threshold, 21 DTE time stop) is appropriate as a starting point. Your behavioral data may reveal that a customized system is more appropriate for your specific patterns.

**Example customization based on pattern data:**

A trader whose data shows:
- Strong performance correlation with readiness scores above 75
- Significant performance deterioration when readiness is below 65
- Strong Monday underperformance

Customized rules:
- No trading when readiness score is below 70 (vs. the standard 60 threshold)
- No new entries on Mondays before 10:30 AM ET (after the opening volatility has settled)
- Increase signal threshold to 70 on Mondays (higher quality standard on the underperforming day)

These customizations are derived from the individual's data, not from general trading psychology recommendations. They're tailored to the specific patterns that appear in the data and are therefore more likely to be effective than general rules applied uniformly.
`.trim()
  },

  {
    slug: 'predictive-risk-scoring-and-how-the-system-uses-your-patterns',
    content: `
The predictive risk score is the most sophisticated output of the Mental Edge engine. Rather than simply describing your current state (which the readiness score does), it forecasts the probability that your decision quality will be impaired in the current session based on patterns in your historical data.

---

### How Predictive Risk Is Calculated

The predictive risk score draws from multiple data sources:

**Current session context:**
- Current readiness score (today's check-in)
- Recent session outcomes (last 3–5 trading days)
- Time since last significant adverse event (major loss, extended drawdown)
- Day of week (incorporating any systematic day-of-week patterns in your data)

**Historical behavioral patterns:**
- Your historical readiness-to-outcome correlation
- Your identified streak effect profile (do you systematically overconfide after wins or withdraw after losses?)
- Your tilt pattern (how many consecutive losses typically precede a behavioral breakdown for you specifically?)
- Your post-loss recovery timeline (how many sessions after a significant loss do outcomes return to baseline for you?)

**Market context:**
- Current VIX level relative to your historical trading distribution (do you underperform in high-volatility environments?)
- Current market regime
- Recent unusual market events (earnings season, major macro releases)

The combination of these factors produces a risk level: LOW, MODERATE, HIGH, or CRITICAL.

---

### The Four Risk Levels and Their Meaning

**LOW risk:** your historical patterns suggest that the current combination of factors is associated with above-average decision quality. Trade at standard parameters.

**MODERATE risk:** one or more factors in your historical profile suggest slightly elevated risk. Trade at standard parameters but be more deliberate about the 12-gate check and the pre-session preparation.

**HIGH risk:** multiple factors in your historical profile suggest elevated probability of behavioral impairment. Trade at 75% position size. Apply the consecutive loss pause rule at 2 losses instead of 3. Consider limiting today's activity to the highest-quality signals only (80+).

**CRITICAL risk:** your historical pattern strongly suggests the current conditions are associated with significant behavioral impairment. The system recommends not trading. If you choose to trade: 50% position size maximum, first loss immediately triggers the 20-minute pause, second loss ends the session.

---

### The Personalization Advantage

The predictive risk score's value comes from its personalization. Generic trading psychology advice says "be careful after losses." Your predictive risk score says "for you specifically, the third session after a significant loss is historically your highest-risk period, and your current readiness score of 71 combined with two consecutive prior-day losses puts you in your personal HIGH risk profile."

This specificity — your patterns, your historical data, your behavioral profile — is what makes the system practically useful rather than generically advisory. Two traders can have identical current readiness scores and receive different predictive risk levels because their historical patterns differ.

---

### Acting on the Predictive Risk Score

The predictive risk score is advisory, not mandatory. The system recommends a response at each risk level, but the decision remains yours.

Over time, the appropriate relationship with the score develops through evidence: comparing your predictive risk levels to subsequent session outcomes reveals whether the score is predictively accurate for you. Most traders who use the system for 3+ months discover that HIGH and CRITICAL risk sessions — taken against the score's recommendation — produce measurably worse outcomes than sessions at LOW or MODERATE risk.

That evidence, specific to you and drawn from your own trading history, is the strongest possible argument for trusting the score. It's not a generic claim about trading psychology. It's your own data telling you that when the system says HIGH risk, your outcomes are worse. That's the foundation for the behavioral change that makes the score practically valuable.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 8: The Performance Blueprint
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'trader-dna-identifying-your-edge-and-your-blind-spots',
    content: `
After 100 or more trades with complete data — signal scores, check-in data, outcomes, plan adherence records — the Mental Edge engine generates your Trader DNA profile: a data-driven characterization of your specific strengths, weaknesses, behavioral patterns, and optimal trading conditions.

---

### What Trader DNA Measures

**Optimal conditions profile:**
The market conditions in which your historical win rate and average P&L most exceed the theoretical baseline. This might show that you perform best in RANGING regimes with IVR above 55%, or that your directional trades systematically outperform your market-neutral trades, or that you generate the most edge on high-signal-score setups and underperform on borderline signals.

This is your optimal deployment zone — the conditions where your edge is greatest. Understanding it allows you to concentrate trading activity in these conditions and reduce activity in conditions where your edge is below the strategy's theoretical baseline.

**Behavioral vulnerabilities:**
The specific conditions correlated with your behavioral failures. Common profiles:
- Monday morning underperformance (systematic readiness deficit on the first day of the week)
- Post-win overconfidence (measurable decline in decision quality following strong win sequences)
- FOMO pattern (systematic entry on lower-quality signals when markets have been moving without you)
- Loss aversion at the close (systematic tendency to close positions early in the final hour to "secure" gains)

These vulnerabilities are not character flaws — they're identifiable patterns that can be addressed with specific structural modifications.

**Recovery timeline:**
How many sessions after a significant adverse event (large loss, extended drawdown) your performance returns to baseline. For some traders, recovery is 1–2 sessions. For others, it extends to 5–7 sessions. Knowing your personal recovery timeline allows you to apply reduced position sizing for the appropriate period rather than returning to full size too quickly.

---

### Using Trader DNA for System Customization

The Trader DNA profile produces recommendations for customizing the standard EdgeFlow system parameters:

**Signal threshold adjustment:** if your data shows that your win rate on signals in the 65–72 range is below 50% while your win rate on signals above 75 is 80%+, your optimal threshold is higher than the standard 65. The DNA profile may recommend a personal threshold of 75+.

**Regime restriction:** if your data shows consistent underperformance in TRENDING_DOWN regimes (as a premium seller), the DNA profile may recommend suspending new put selling in this regime and relying exclusively on bear call spreads.

**Day-of-week adjustment:** if Monday shows persistent underperformance, the DNA profile may recommend no new entries before 10:30 AM ET on Mondays.

**Expiration preference:** if your data shows that positions closed at 21 DTE outperform those held to 18 DTE or to 25 DTE, the DNA profile calibrates your personal optimal closing window.

These are not guesses or general recommendations. They're derived from your specific historical data with sufficient sample size to be statistically meaningful.

---

### The Blind Spots

Every trader has blind spots — systematic biases so consistent that they don't produce awareness in the moment because they feel normal. The Trader DNA profile is particularly valuable for identifying blind spots because it measures what you actually did versus what you intended to do, across hundreds of data points.

Common blind spots revealed by the DNA profile:

**The "good feeling" trade:** a systematic tendency to enter trades with slightly below-threshold signal scores when your subjective assessment is very bullish or bearish. The data shows that "good feeling" trades (identifiable by lower-than-average signal scores combined with above-average position sizes) produce below-average outcomes.

**The size ratchet:** a systematic pattern of gradually increasing position sizes over multi-week winning periods. The position sizes never dramatically exceed the plan in any single trade, but they drift 10–20% above the calculated size over 4–6 week periods. This drift is invisible in any individual trade but visible in the aggregate data.

**The selective adherence:** perfect stop-loss adherence on losing positions in unfavorable regimes but inconsistent adherence when the position is "close" to the profit target and has been working well. The data shows that positions held past the profit target "just a little longer" systematically underperform the standard profit-target-close approach.

When your DNA profile reveals a blind spot, the appropriate response is structural, not motivational: add a specific rule that addresses the blind spot mechanically rather than trying to remember to notice it through willpower.
`.trim()
  },

  {
    slug: 'the-performance-blueprint-your-personalized-trading-system',
    content: `
The Performance Blueprint is the culminating output of the Mental Edge school — your personalized trading system, built from your behavioral data and calibrated to your specific patterns. It is the document that integrates everything from Schools 1–5 into a single, personalized operating framework.

---

### The Blueprint Components

**1. Your optimal deployment conditions**

Based on your Trader DNA profile: the specific market conditions (regime, IVR range, time of day, day of week) in which your historical performance is at its best. These are the conditions where you should be operating at standard or increased activity levels.

Example: "Trade at full size and standard activity when: market regime is RANGING or TRENDING_UP, IVR is 45–75%, session time is 9:45 AM–12:30 PM ET, day of week is Tuesday–Thursday."

**2. Your risk reduction triggers**

The specific conditions (from your data, not general recommendations) that call for reduced activity or smaller size. These are your personal behavioral risk factors.

Example: "Reduce to 75% size when: third session after any loss exceeding 3% of account, IVR is below 30%, Monday before 10:30 AM ET."

**3. Your customized system parameters**

The specific modifications to the standard EdgeFlow system that your data supports:
- Personal signal threshold
- Personal readiness threshold for trading
- Personal position size calculation (any modifications from the standard 2% rule based on your historical risk tolerance and recovery data)
- Personal time stops and profit targets if your data shows deviations from the standard produce better outcomes for you

**4. Your known behavioral vulnerabilities and their structural protections**

A list of your identified vulnerabilities and the specific rule modifications that address each:

"Vulnerability: overconfidence after 3+ consecutive wins. Structural protection: position size re-calculates fresh after any winning streak of 3+, ignoring recent win rate."

"Vulnerability: revenge trading after daily losses exceeding $800. Structural protection: mandatory 30-minute break (not 20) after any single-session loss exceeding $600."

**5. Your review schedule and improvement targets**

The specific review cadence (weekly, monthly) and the specific metrics you're tracking for improvement. The improvement targets are realistic, measurable, and time-bound:

"By the end of the next 90 days: raise plan adherence rate from 82% to 90%. Specific focus: entering exit orders within 30 seconds of every fill (currently the most common adherence failure)."

---

### The Blueprint as a Living Document

The Performance Blueprint is not written once and filed. It is reviewed monthly and updated as new data accumulates. Each monthly update is a small refinement, not a redesign:

**What changes:**
- Optimal condition definitions, refined by additional data
- Structural protections, adjusted as vulnerabilities evolve or new ones emerge
- System parameters, tuned based on recent performance data
- Improvement targets, updated as prior targets are achieved

**What doesn't change:**
- The core strategy (the strategies from School 2 and 3 that form the foundation)
- The fundamental risk framework (the 2% rule, the stop-loss discipline)
- The principle of systematic, process-based trading

The Blueprint is the personal layer on top of the universal foundation. The foundation doesn't change. The personal layer evolves with data.

---

### School 5 Complete: The Integration

School 5 has covered the full behavioral layer:

The psychology (M1): why behavior matters and what makes it difficult.

The biases (M2): loss aversion, disposition effect, overconfidence, recency bias, anchoring, confirmation bias, sunk cost.

Emotional regulation (M3): recognizing states, practical techniques, the pre-session ritual.

Discipline (M4): systems over willpower, the five discipline systems, the discipline of not trading.

Loss recovery (M5): the three dangerous responses, the productive response, drawdown management.

The check-in system (M6): what it measures, how to self-assess honestly, tilt detection and circuit breakers.

Using your data (M7): behavioral score history, predictive risk scoring, pattern identification.

The blueprint (M8): Trader DNA, customization, the personalized operating framework.

The integration of these schools — technical knowledge (S1–S3), execution process (S4), and behavioral system (S5) — is the complete EdgeFlow approach to professional trading.

School 6 — Professional Business — addresses the final dimension: managing trading as a business, including tax strategy, entity structure, wealth building, and the professional systems that protect and grow the capital that the trading generates.
`.trim()
  }

];

const MODULE_UPGRADES = [
  ["Discipline & Consistency", "The Psychology of Trading", 1],
  ["Decision Making Under Pressure", "Cognitive Biases in Trading", 2],
  ["Cognitive Biases in Trading", "Emotional Regulation", 3],
  ["Emotional Control", "Discipline and Consistency", 4],
  ["Confidence Calibration", "Loss Recovery", 5],
  ["Routines & Preparation", "The Behavioral Check-In System", 6],
  ["Recovery After Losses", "Using Your Mental Edge Data", 7],
  ["Performance Reviews", "The Performance Blueprint", 8],
];

const OLD_LESSON_SLUGS = [
  "mental-discipline-what-it-is",
  "mental-consistency-process",
  "mental-pressure-stress-response",
  "mental-pressure-pre-decision",
  "mental-bias-recency",
  "mental-bias-confirmation",
  "mental-bias-loss-aversion",
  "mental-bias-gamblers-fallacy",
  "mental-emotions-fomo",
  "mental-emotions-revenge-trading",
  "mental-confidence-overconfidence",
  "mental-confidence-calibration",
  "mental-routines-pre-market",
  "mental-routines-post-session",
  "mental-recovery-drawdown",
  "mental-recovery-reset",
  "mental-performance-monthly",
];

const LESSON_META = {
  "why-psychology-determines-trading-outcomes": {
    moduleTitle: "The Psychology of Trading",
    title: "Why Psychology Determines Trading Outcomes",
    description: "Why behavioral failures, not knowledge gaps, explain most preventable trading losses and how stress changes execution.",
    sortOrder: 1,
    estimatedMinutes: 30,
    difficultyLevel: 2,
    conceptTags: ["trading-psychology", "behavior", "stress", "execution", "mental-edge"],
  },
  "the-trader-identity-and-how-it-shapes-decisions": {
    moduleTitle: "The Psychology of Trading",
    title: "The Trader Identity and How It Shapes Decisions",
    description: "How shifting from results identity to process identity changes risk, recovery, and discipline.",
    sortOrder: 2,
    estimatedMinutes: 28,
    difficultyLevel: 2,
    conceptTags: ["identity", "process", "discipline", "psychology", "self-assessment"],
  },
  "loss-aversion-and-the-disposition-effect": {
    moduleTitle: "Cognitive Biases in Trading",
    title: "Loss Aversion and the Disposition Effect",
    description: "Why traders hold losers, cut winners, and how pre-committed exit orders solve the structural problem.",
    sortOrder: 1,
    estimatedMinutes: 30,
    difficultyLevel: 2,
    conceptTags: ["loss-aversion", "disposition-effect", "bias", "exit-rules", "risk-management"],
  },
  "overconfidence-and-recency-bias": {
    moduleTitle: "Cognitive Biases in Trading",
    title: "Overconfidence and Recency Bias",
    description: "How streaks distort confidence, why size drifts before major losses, and how to detect the pattern in your journal.",
    sortOrder: 2,
    estimatedMinutes: 30,
    difficultyLevel: 2,
    conceptTags: ["overconfidence", "recency-bias", "position-sizing", "journal-patterns", "calibration"],
  },
  "anchoring-confirmation-bias-and-the-sunk-cost-fallacy": {
    moduleTitle: "Cognitive Biases in Trading",
    title: "Anchoring, Confirmation Bias, and the Sunk Cost Fallacy",
    description: "Three biases that depend on irrelevant information, and the single structural correction that counters them.",
    sortOrder: 3,
    estimatedMinutes: 32,
    difficultyLevel: 3,
    conceptTags: ["anchoring", "confirmation-bias", "sunk-cost", "bias", "decision-quality"],
  },
  "recognizing-your-emotional-states-and-their-trading-impact": {
    moduleTitle: "Emotional Regulation",
    title: "Recognizing Your Emotional States and Their Trading Impact",
    description: "Fear, frustration, euphoria, and boredom as actionable information rather than states to suppress.",
    sortOrder: 1,
    estimatedMinutes: 30,
    difficultyLevel: 2,
    conceptTags: ["emotions", "fear", "frustration", "euphoria", "boredom", "self-awareness"],
  },
  "practical-emotional-regulation-techniques-for-traders": {
    moduleTitle: "Emotional Regulation",
    title: "Practical Emotional Regulation Techniques for Traders",
    description: "Five concrete regulation practices with implementation steps for real trading sessions.",
    sortOrder: 2,
    estimatedMinutes: 34,
    difficultyLevel: 2,
    conceptTags: ["emotional-regulation", "breathing", "routine", "reset", "discipline"],
  },
  "building-trading-discipline-systems-over-willpower": {
    moduleTitle: "Discipline and Consistency",
    title: "Building Trading Discipline: Systems Over Willpower",
    description: "Why discipline comes from systems, not heroic self-control, and the five systems that make rule-following easier.",
    sortOrder: 1,
    estimatedMinutes: 34,
    difficultyLevel: 2,
    conceptTags: ["discipline", "systems", "willpower", "rules", "consistency"],
  },
  "consistency-over-time-monthly-cycles-and-avoiding-drift": {
    moduleTitle: "Discipline and Consistency",
    title: "Consistency Over Time: Monthly Cycles and Avoiding Drift",
    description: "How disciplined traders maintain process quality over long periods and treat not trading as an active decision.",
    sortOrder: 2,
    estimatedMinutes: 30,
    difficultyLevel: 2,
    conceptTags: ["consistency", "process-drift", "monthly-review", "not-trading", "discipline"],
  },
  "processing-losses-without-self-sabotage": {
    moduleTitle: "Loss Recovery",
    title: "Processing Losses Without Self-Sabotage",
    description: "The dangerous responses to loss, the productive response, and why recovery begins with correct attribution.",
    sortOrder: 1,
    estimatedMinutes: 30,
    difficultyLevel: 3,
    conceptTags: ["loss-recovery", "self-sabotage", "revenge-trading", "attribution", "drawdown"],
  },
  "drawdown-management-and-when-to-step-back": {
    moduleTitle: "Loss Recovery",
    title: "Drawdown Management and When to Step Back",
    description: "The 5%, 10%, 15%, and 20% drawdown response ladder and why the breakeven fallacy damages recovery.",
    sortOrder: 2,
    estimatedMinutes: 34,
    difficultyLevel: 3,
    conceptTags: ["drawdown", "loss-recovery", "breakeven-fallacy", "risk-reduction", "step-back"],
  },
  "the-pre-trade-behavioral-check-in-what-it-measures-and-why": {
    moduleTitle: "The Behavioral Check-In System",
    title: "The Pre-Trade Behavioral Check-In: What It Measures and Why",
    description: "The four check-in dimensions, composite thresholds, and why honest self-assessment is the entire point.",
    sortOrder: 1,
    estimatedMinutes: 30,
    difficultyLevel: 2,
    conceptTags: ["behavioral-check-in", "readiness", "self-assessment", "mental-edge", "pre-trade"],
  },
  "tilt-detection-and-the-circuit-breaker-protocol": {
    moduleTitle: "The Behavioral Check-In System",
    title: "Tilt Detection and the Circuit Breaker Protocol",
    description: "How the system detects tilt, what circuit breakers do, and how to respond before damage compounds.",
    sortOrder: 2,
    estimatedMinutes: 30,
    difficultyLevel: 3,
    conceptTags: ["tilt", "circuit-breaker", "risk-control", "behavioral-data", "self-control"],
  },
  "reading-your-behavioral-score-history": {
    moduleTitle: "Using Your Mental Edge Data",
    title: "Reading Your Behavioral Score History",
    description: "How to interpret behavioral score history and identify recurring patterns like the Monday problem or afternoon deterioration.",
    sortOrder: 1,
    estimatedMinutes: 30,
    difficultyLevel: 3,
    conceptTags: ["behavioral-data", "score-history", "patterns", "analytics", "mental-edge"],
  },
  "predictive-risk-scoring-and-how-the-system-uses-your-patterns": {
    moduleTitle: "Using Your Mental Edge Data",
    title: "Predictive Risk Scoring and How the System Uses Your Patterns",
    description: "How EdgeFlow turns check-ins, trade history, and behavioral patterns into forward-looking risk warnings.",
    sortOrder: 2,
    estimatedMinutes: 32,
    difficultyLevel: 3,
    conceptTags: ["predictive-risk", "behavioral-patterns", "risk-warning", "mental-edge", "analytics"],
  },
  "trader-dna-identifying-your-edge-and-your-blind-spots": {
    moduleTitle: "The Performance Blueprint",
    title: "Trader DNA: Identifying Your Edge and Your Blind Spots",
    description: "How to identify your strongest trading conditions, weakest patterns, and behavioral profile from accumulated data.",
    sortOrder: 1,
    estimatedMinutes: 32,
    difficultyLevel: 3,
    conceptTags: ["trader-dna", "edge", "blind-spots", "performance-blueprint", "self-knowledge"],
  },
  "the-performance-blueprint-your-personalized-trading-system": {
    moduleTitle: "The Performance Blueprint",
    title: "The Performance Blueprint: Your Personalized Trading System",
    description: "The five-part personal blueprint that adapts monthly while preserving the core strategy and risk foundation.",
    sortOrder: 2,
    estimatedMinutes: 36,
    difficultyLevel: 4,
    conceptTags: ["performance-blueprint", "personal-system", "monthly-update", "trader-dna", "process"],
  },
};

async function getSchool() {
  const school = await prisma.academySchool.findUnique({ where: { slug: SCHOOL_SLUG } });
  if (!school) throw new Error("MENTAL_EDGE school not found. Run prisma/seed-academy.ts first.");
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
  console.log("Loading School 5 Mental Edge content...\n");
  const school = await getSchool();
  const moduleMap = await upgradeModules(school.id);

  let loaded = 0;
  for (const lesson of LESSONS) {
    await upsertLesson(lesson, moduleMap);
    console.log(`  Loaded ${lesson.slug}`);
    loaded++;
  }

  await disableOldLessons();

  console.log(`\nDone. ${loaded}/${LESSONS.length} School 5 lessons loaded.`);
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
