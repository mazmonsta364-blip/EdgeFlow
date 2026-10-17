// scripts/seed-academy-s6-content.js
// Reading content for School 6: Professional Business - All 7 Modules
// REVIEW GATE: reviewApproved = false on all lessons until CPA/attorney sign-off
// Modules:
//   M1: Trading as a Business (2 lessons)
//   M2: Tax Strategy for Traders (2 lessons)
//   M3: Entity Structure (2 lessons)
//   M4: Accounting and Record-Keeping (2 lessons)
//   M5: Wealth Building and Capital Allocation (2 lessons)
//   M6: Capital Protection (2 lessons)
//   M7: The Trading Business Plan (1 lesson)
// Load into DB field: readingContent

// DISCLAIMER: This content is educational only and does not constitute tax,
// legal, or financial advice. Consult a qualified CPA and attorney before making
// any entity, tax election, or financial planning decisions.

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

const SCHOOL_SLUG = "PROFESSIONAL_BUSINESS";
const REVIEW_APPROVED = false;
const SHOULD_PUBLISH = false;

const LESSONS = [

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 1: Trading as a Business
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'trading-as-a-business-the-professional-mindset-shift',
    content: `
⚠️ Educational content only — not tax, legal, or financial advice. Consult a qualified CPA and attorney before making any business, tax, or financial planning decisions.

---

Most traders treat trading as an activity. Professional traders treat it as a business. The distinction is not semantic — it has real consequences for tax liability, legal protection, capital allocation, and long-term wealth building.

This school is about making that shift deliberately and completely.

---

### What Treating Trading as a Business Actually Means

**Separation of capital.** A business has a balance sheet — assets and liabilities that are separate from the owner's personal finances. A professional trader maintains a clear separation between trading capital (the business asset) and personal funds. Trading capital is deployed according to a capital allocation plan. Personal living expenses are funded from a separate account that receives periodic transfers from the trading business. The accounts do not mix.

**Expense tracking.** A business tracks all expenses. A trading business has legitimate business expenses: platform subscriptions (EdgeFlow), data feeds (Unusual Whales, EODHD), charting software, trading education, a home office if used exclusively for trading, professional development, and relevant professional fees (CPA, attorney, financial advisor). These expenses reduce taxable income when properly documented. A trader who doesn't track them is overpaying taxes.

**Performance accounting.** A business tracks P&L by strategy, by instrument, by time period. A trading business does the same — not just the aggregate outcome but the attribution of results across strategies and market conditions. The performance attribution covered in School 4 is as much a business practice as a trading practice.

**Professional systems.** A business has systems: accounting software, record-keeping procedures, scheduled reviews, professional relationships. The trading business equivalent: the EdgeFlow journal and performance review system, the monthly review protocol, the professional relationships with a CPA and attorney who understand trading.

---

### The Hobbyist vs. Trader Distinction (IRS Framework)

The IRS distinguishes between hobbyists (who trade occasionally for personal interest) and traders (who trade with regularity, continuity, and profit-seeking intent as a business activity). This distinction — trader status — has significant tax implications.

**Trader status qualification (general IRS factors — verify with a CPA):**
- Trading is conducted with regularity and continuity (not occasional)
- The taxpayer seeks to profit from short-term market movements (not from dividends or long-term appreciation)
- Trading is the taxpayer's business activity, conducted in a businesslike manner

Trader status is not binary in application — it's a facts-and-circumstances determination that the IRS evaluates based on the specific taxpayer's activity level, holding periods, and business practices.

**Why trader status matters:**
Traders who qualify and make the Section 475(f) mark-to-market election (covered in the next module) can deduct trading expenses as ordinary business deductions rather than miscellaneous itemized deductions. Without trader status, trading losses are subject to the $3,000 capital loss limitation against ordinary income.

**The practical guidance:** if you're trading systematically with consistent activity (multiple trades per week, every week), consult a CPA who specializes in trader taxation to determine whether your activity qualifies for trader status and whether the Section 475(f) election is appropriate for your situation.

---

### The Professional Infrastructure

Building the professional infrastructure of a trading business involves establishing several systems before they're urgently needed:

**Professional relationships:**
- CPA specializing in trader taxation: not a general-practice accountant, but one who understands the Section 475(f) election, wash sale rules for traders, and entity structure options
- Attorney for entity formation if an entity is appropriate for your situation
- Financial planner for the wealth-building layer beyond the trading account

**Accounting system:**
- Dedicated accounting software (QuickBooks, Wave, or equivalent) for tracking business income, expenses, and transfers
- The EdgeFlow Tax Wallet for automated trade-by-trade tax lot tracking and estimated tax calculations
- Separate business bank account for trading-related expenses

**Record-keeping:**
- Monthly brokerage statements archived
- All trading journal data exported quarterly
- Business expenses documented with receipts
- Annual tax documents organized immediately upon receipt

Building this infrastructure in the first year of serious trading — before the scale of the activity makes disorganized records genuinely problematic — is the professional approach. Reconstructing records from incomplete sources at tax time is expensive in time and potentially in tax costs.
`.trim()
  },

  {
    slug: 'building-the-business-systems-that-support-consistent-trading',
    content: `
⚠️ Educational content only — not tax, legal, or financial advice. Consult a qualified CPA and attorney before making any business, tax, or financial planning decisions.

---

The business systems that support consistent trading are not glamorous. They're the administrative infrastructure that ensures trading activity translates into actual wealth building rather than just raw P&L. A trader whose business systems are in order spends less time on administrative tasks, pays less in taxes through proper deduction capture, and builds wealth more efficiently than an equally skilled trader with disorganized business systems.

---

### The Four Core Business Systems

**System 1: The Capital Ledger**

A simple document or spreadsheet maintained monthly that tracks:
- Starting capital (trading account balance at the beginning of each month)
- Net trading P&L for the month
- Business expenses incurred
- Transfers to personal accounts (your "salary" from the trading business)
- Ending capital

The capital ledger is the financial statement of the trading business. It answers the most important business question: "Is the business growing?"

Target metrics:
- Monthly net P&L (after expenses) as a percentage of starting capital
- Year-to-date cumulative return
- Capital growth rate (is the trading account growing net of all withdrawals and expenses?)

**System 2: The Expense Tracker**

Every legitimate business expense is documented with the amount, date, vendor, and business purpose. Common trading business expenses:

- Trading platform subscriptions (EdgeFlow, TastyTrade, TD Ameritrade Pro, etc.)
- Data and analytics subscriptions (market data feeds, options analytics)
- Educational materials (courses, books, seminars on trading topics)
- Home office (if a dedicated, exclusive space is used for trading)
- Professional fees (CPA, attorney, financial advisor fees attributable to trading business)
- Hardware and software used for trading
- Trading-related communication costs (internet, phone allocable to business use)

Deductibility depends on trader status and entity structure — consult a CPA. But the deduction is only available if the expense is documented. Tracking every expense ensures nothing is lost to inadequate record-keeping.

**System 3: The Tax Estimate System**

Traders with significant trading income face quarterly estimated tax obligations. The general rule: if you expect to owe more than $1,000 in federal tax for the year beyond withholding, quarterly estimated payments are required (due April, June, September, January).

The EdgeFlow Tax Wallet provides real-time estimated tax calculations based on current P&L, holding periods, and tax classification. Use it quarterly to determine whether estimated payments are appropriate and to size them correctly.

**Common estimated tax mistake:** waiting until December to realize significant trading income is due. At that point, underpayment penalties may already have accrued, and year-end strategies that could have reduced the liability are no longer available.

**System 4: The Annual Tax Calendar**

Specific dates that matter for a trading business:

- **January 31:** W-2s issued (if any employment income)
- **February 15:** Deadline for updating Section 475(f) election for the prior year (if applicable — consult CPA)
- **Late January–February:** Brokerage tax documents issued (1099-B, 1099-DIV)
- **March 15:** Extended deadline for certain business entity returns
- **April 15:** Individual tax return deadline (or extension)
- **June 15:** Q2 estimated tax payment due
- **September 15:** Q3 estimated tax payment due
- **October 15:** Extended individual return deadline
- **January 15:** Q4 estimated tax payment due

Mark each of these dates at the beginning of the year. The tax calendar is the operating cadence of the business administration — not as important as the trading cadence, but essential for avoiding penalties and missed opportunities.

---

### The Annual Business Review

Once per year (typically in January, after the prior year's data is complete), conduct a full annual review of the trading business:

**Trading performance:** annual net P&L, win rate by strategy, drawdown analysis, return on capital.

**Business financial:** total trading income, total legitimate business expenses, net taxable income, effective tax rate.

**Capital allocation:** how was capital deployed across strategies? What percentage was in the income book vs. directional positions vs. futures? Did the capital allocation match the plan?

**System quality:** were records kept consistently? Were estimated taxes paid on time? Were professional relationships maintained and used appropriately?

**Goals for the coming year:** what specific improvements are targeted? What new strategies or instruments are planned? What are the capital growth targets?

The annual business review is the capstone of the business system — the once-per-year perspective that reveals whether the trading business is functioning as designed or whether it needs structural improvement.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 2: Tax Strategy for Traders
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'understanding-trader-tax-rules-wash-sales-and-section-1256',
    content: `
⚠️ Educational content only — not tax, legal, or financial advice. Tax law is complex, changes frequently, and its application depends on your specific facts and circumstances. Consult a qualified CPA who specializes in trader taxation before making any tax decisions.

---

Trader taxation has specific rules that don't apply to ordinary investors. Understanding the framework — wash sales, Section 1256 contracts, and the holding period distinctions — allows you to make trading decisions that are tax-aware without letting tax considerations override sound trading decisions.

---

### Short-Term vs. Long-Term Capital Gains

The foundational distinction: positions held for more than one year produce long-term capital gains (taxed at preferential rates of 0%, 15%, or 20% for most taxpayers). Positions held for one year or less produce short-term capital gains, taxed at ordinary income rates (which can reach 37% federally for high earners).

**For most active options and futures traders:** the majority of positions are held for less than one year and produce short-term gains. The short-term rate is the relevant rate for most trading income.

**Implication for strategy:** holding a position for tax reasons beyond its optimal exit is rarely advisable. The expected annual return difference between selling at the right time (short-term gains) and holding for tax purposes (long-term gains) must exceed the tax benefit to justify the additional risk. For most active strategies, the trading decision and the tax-efficient decision are aligned: exit when the plan says to exit.

---

### The Wash Sale Rule

The wash sale rule disallows a tax loss when substantially identical securities are purchased within 30 days before or after the sale. It applies to stocks and ETFs. It also applies to options on those securities.

**How wash sales appear in options trading:**

You sell 5 SPY bull put spreads for a $400 loss. Within 30 days, you sell another 5 SPY bull put spreads. The IRS may view the new spreads as "substantially identical" to the ones that produced the loss, disallowing the $400 deduction. The disallowed loss is added to the cost basis of the new position.

**The complexity:** the "substantially identical" determination for options is not straightforward. Different strikes and expirations may or may not be considered substantially identical depending on the specific facts. The wash sale rule is one of the most complex areas of trader taxation — this is exactly why a CPA specializing in trader taxation is essential.

**Section 475(f) mark-to-market election:** traders who qualify for trader status and make the Section 475(f) election are exempt from the wash sale rule. Under mark-to-market accounting, all positions are treated as sold at market value on December 31 each year, and resulting gains and losses are treated as ordinary income and loss rather than capital gains and losses.

The Section 475(f) election has significant advantages (wash sale exemption, ordinary loss treatment allowing full deduction against other income) and disadvantages (all gains are ordinary income, not long-term capital gains). Whether the election is beneficial depends entirely on your specific tax situation — consult a CPA.

---

### Section 1256 Contracts: The 60/40 Rule

Section 1256 contracts — which include futures contracts (ES, NQ, CL, GC) and certain futures-style options (including broad-based index options like SPX and XSP) — receive special tax treatment:

**The 60/40 rule:** 60% of gains and losses are treated as long-term capital gains/losses and 40% are treated as short-term, regardless of how long the position was held. This blended treatment is often more favorable than the short-term rate that applies to stock and ETF options.

**Mark-to-market at year-end:** Section 1256 contracts are marked to market on December 31. Any unrealized gains or losses are recognized as if the position were closed on that date, then the position's cost basis is adjusted to the year-end mark.

**Net Section 1256 loss carryback:** unlike standard capital losses, net Section 1256 losses can be carried back three years and applied against prior-year Section 1256 gains. This carryback provision is a valuable tax planning tool in loss years.

**SPX vs. SPY tax treatment:**
- SPX options (broad-based index options on the S&P 500 index): Section 1256 treatment — 60/40 rule
- SPY options (options on the SPY ETF): standard options treatment — short-term capital gains if held less than one year

This difference is practically significant for traders who can choose between SPX and SPY for their index strategies. The 60/40 tax treatment of SPX can be more favorable than the all-short-term treatment of SPY. Consult a CPA to determine whether this difference is significant in your specific situation.
`.trim()
  },

  {
    slug: 'tax-optimization-strategies-for-active-traders',
    content: `
⚠️ Educational content only — not tax, legal, or financial advice. Tax optimization requires analysis of your specific facts and circumstances. Consult a qualified CPA who specializes in trader taxation before implementing any tax strategy.

---

Tax optimization for active traders is not about avoiding taxes — it's about paying the taxes you legally owe, structured in the most efficient way. The goal is to ensure that trading income generates the maximum after-tax wealth, using the legitimate tools the tax code makes available.

---

### The Tax-Aware Trading Calendar

Several tax-relevant events have predictable timing that can inform trading decisions without compromising the trading strategy.

**Year-end loss harvesting:** if the account has unrealized losses in positions that have become unfavorable, evaluating those losses before December 31 allows them to offset other gains in the same tax year. This is a legitimate and commonly used strategy — the key is that the trading decision (is this position worth holding?) and the tax decision (would realizing this loss now be beneficial?) should be evaluated together rather than making tax the sole driver.

**Estimated tax payments and trading intensity:** some traders adjust trading activity levels in Q4 based on their year-to-date tax position. A trader who has already generated significant taxable income in Q1–Q3 may be more tax-sensitive to Q4 gains. This doesn't mean stopping trading — it means understanding the after-tax cost of incremental gains at different income levels.

**The January effect for loss recognition:** realized losses can only offset gains in the same tax year. A significant loss in late December that cannot be fully offset by same-year gains may have carried-forward value in January. Understanding this timing can occasionally influence when to close a position that has become a clear loss — though the trading decision should still be primary.

---

### Qualified Business Income (QBI) Deduction Considerations

The 2017 Tax Cuts and Jobs Act created the Section 199A qualified business income (QBI) deduction, allowing certain business owners to deduct up to 20% of qualified business income. Whether trading income qualifies as QBI depends on entity structure, taxpayer status, and other factors that have generated significant debate and IRS guidance.

As of this curriculum's preparation, trading income under the Section 475(f) mark-to-market election may qualify for the QBI deduction in some circumstances for traders in appropriate entities. This is an area where specific, current professional advice is essential — the rules are complex, have evolved through IRS guidance, and depend heavily on your specific facts.

---

### Retirement Account Strategies

Trading in tax-advantaged retirement accounts (IRA, Roth IRA, SEP-IRA) eliminates the annual tax drag on trading gains, allowing compounding to work without tax interruption. However, retirement accounts also impose significant constraints that affect trading strategy:

**What's permitted:** most options strategies are available in IRAs at most brokers (long options, covered calls, cash-secured puts, defined-risk spreads). Naked short options with undefined risk are not permitted in IRAs. Futures trading is not available in most IRAs.

**The Roth IRA advantage:** in a Roth IRA, trading gains grow tax-free permanently — no capital gains tax at withdrawal for qualified distributions. For systematic options income strategies with long time horizons, the Roth IRA is an exceptionally powerful vehicle.

**Contribution limits:** IRA contributions are limited annually ($7,000 for 2024, with catch-up for age 50+). SEP-IRA contributions can be significantly higher for self-employed traders. The contribution limits mean that IRA accounts grow primarily through trading returns rather than new contributions.

**The catch:** capital losses in retirement accounts cannot be used to offset capital gains outside the account. A losing year in the IRA creates no tax benefit. This is the tax treatment trade-off of the tax-advantaged structure.

---

### Record-Keeping for Tax Purposes

The EdgeFlow Tax Wallet tracks trade-by-trade tax lots, automatically classifying each transaction, tracking holding periods, and producing estimated tax liability in real time. Annual export to tax preparation software or the CPA's preferred format is built into the Tax Wallet's export function.

Supplementing the Tax Wallet with direct brokerage records:
- Download and archive month-end statements from each brokerage account
- Download and archive annual 1099-B forms as soon as they're issued (typically late January–February)
- Keep records for at least 7 years (the IRS statute of limitations for tax audits is typically 3 years, but 6 years if substantial income is omitted)

The combination of EdgeFlow Tax Wallet data and archived brokerage records provides the complete documentation needed for both tax filing and any potential IRS inquiry.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 3: Entity Structure
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'entity-structure-options-for-traders-sole-prop-llc-and-s-corp',
    content: `
⚠️ Educational content only — not tax, legal, or financial advice. Entity structure decisions have significant legal and tax implications that depend entirely on your specific situation. Consult both a CPA specializing in trader taxation and a business attorney before forming any entity.

---

Entity structure is one of the most consequential business decisions a professional trader makes. The right structure depends on income level, state of residence, trading style, estate planning goals, and future business plans. There is no universally optimal structure — there is the right structure for your specific situation.

---

### Sole Proprietorship (No Entity)

The default for most individual traders: trading in your own name, reporting on Schedule C (for trader-status activity) or Schedule D (for investor-status activity).

**Advantages:**
- Simplest structure, no formation or maintenance costs
- No separate tax return required
- Full flexibility

**Disadvantages:**
- No liability separation: personal assets are exposed to any trading-related legal claims (rare but possible, particularly if managing others' funds or providing advice)
- Self-employment tax applies to Schedule C ordinary income
- Some tax optimization strategies require an entity

**When sole proprietorship is appropriate:** most individual traders trading their own capital, particularly those in early stages or with moderate income, are well-served by sole proprietorship with proper record-keeping. The complexity of an entity should only be added when the benefits clearly exceed the costs and administrative burden.

---

### Single-Member LLC (SMLLC)

A single-member LLC is a common progression from sole proprietorship. For federal tax purposes, a single-member LLC is a "disregarded entity" — it's taxed identically to a sole proprietorship (pass-through to Schedule C or Schedule D). The primary benefit is legal, not tax: the LLC provides a layer of liability protection.

**Advantages:**
- Liability protection: the LLC structure shields personal assets from entity-level liabilities in many (not all) circumstances
- Professional appearance: useful if opening accounts at institutional-grade brokers or interacting with fund administrators
- Foundation for future evolution: can be converted to a multi-member LLC or taxed as S-Corp with appropriate elections

**Disadvantages:**
- Formation and annual maintenance costs (state fees, registered agent, annual report)
- Additional complexity without automatic tax benefit (for single-member LLC taxed as sole prop)
- Liability protection is not absolute — piercing the corporate veil is possible if the entity is not maintained properly

**When SMLLC is appropriate:** traders who have meaningful personal assets to protect, who anticipate scaling their trading business, or who want the professional infrastructure of an entity even without immediate tax benefits.

---

### S-Corporation Election

An LLC or corporation can elect S-Corporation tax treatment (via Form 2553). The S-Corp structure requires the owner-employee to pay themselves a "reasonable salary" (subject to employment taxes) with the remainder of business profits distributed as dividends (not subject to self-employment tax).

**The potential benefit:** if trading income is substantial and the owner would otherwise pay self-employment tax on all net income, the S-Corp salary/dividend split can reduce the self-employment tax burden. The reduction only applies to the portion distributed as dividends (not salary) — the salary portion still bears employment taxes.

**The complexity and cost:** S-Corps require payroll processing, quarterly payroll tax filings, annual corporate returns (Form 1120-S), and increased accounting costs. The tax savings must exceed these incremental costs to make the S-Corp election worthwhile.

**The general guidance:** the S-Corp election typically becomes cost-effective when trading net income (after expenses) exceeds $100,000 annually. Below this threshold, the payroll and accounting costs typically exceed the self-employment tax savings. Above $150,000–$200,000 in net income, the savings are often substantial enough to clearly justify the costs.

**Important caveat:** the appropriateness of the S-Corp election for trading specifically depends on whether trading income is subject to self-employment tax in the first place — which depends on trader status and activity type. This is a complex, fact-specific analysis. Do not form an S-Corp for trading without specific professional guidance.

---

### The C-Corporation: Rarely Appropriate for Traders

C-Corporations pay corporate tax on income, and shareholders pay dividend tax on distributions — double taxation. For most individual traders, the C-Corp creates a tax disadvantage compared to pass-through structures. The C-Corp is rarely appropriate for traders trading their own capital.

**The exception:** traders who want to retain substantial earnings within the entity (not distribute them), who anticipate significant outside investment, or who are building toward a registered investment advisor (RIA) structure may have reasons to consider a C-Corp. These are specialized situations that require professional guidance.
`.trim()
  },

  {
    slug: 'choosing-and-maintaining-your-trading-entity',
    content: `
⚠️ Educational content only — not tax, legal, or financial advice. Entity selection and maintenance have legal implications that vary by state and depend on your specific circumstances. Consult a business attorney and CPA before forming or modifying any entity.

---

The decision to form an entity — and which entity to form — should be made once, carefully, with professional guidance, and then maintained properly. Poorly maintained entities provide neither the legal protection nor the tax benefits they're structured to provide.

---

### The Formation Decision Framework

Before forming any entity, answer these questions:

**1. What is the primary purpose of the entity?**

- Liability protection: an LLC provides this with relatively low cost and complexity
- Tax optimization: requires more specific analysis (S-Corp election, specific income levels)
- Managing outside capital: requires regulatory guidance (investment advisor registration)
- Estate planning: requires attorney involvement regardless of entity type

Each purpose points toward different structures. Clarity about the primary purpose prevents forming the wrong entity.

**2. What is the anticipated trading income?**

Below $75,000 net trading income: sole proprietorship or SMLLC is typically most appropriate.
$75,000–$150,000: SMLLC worth considering; S-Corp analysis appropriate.
Above $150,000: S-Corp analysis strongly recommended.

These thresholds are illustrative, not prescriptive — your specific situation (state, other income, expenses) changes the analysis.

**3. What state are you in?**

State business taxes, filing requirements, and LLC costs vary enormously. California's $800 annual minimum LLC franchise tax makes SMLLCs less cost-effective for small trading income than in states with no or low LLC fees. Nevada and Wyoming have no state income tax and low LLC fees, making them attractive for entity formation in some circumstances (though you must have a legitimate business presence in the state).

**4. Do you have other business activities?**

If trading is one activity among several business activities, the entity structure question becomes more complex — multiple entities may be appropriate. This is a multi-variable analysis for a CPA and attorney.

---

### Entity Maintenance: The Requirements

Forming an entity is the beginning, not the end. Entities require ongoing maintenance to remain valid and to preserve the liability protection and tax treatment they provide.

**LLC maintenance requirements (vary by state):**
- Annual report filed with the state
- Registered agent maintained (the address that receives legal documents)
- Annual fee paid to the state
- Separate bank account maintained for the entity
- No commingling of personal and entity funds
- Operating agreement maintained and updated when circumstances change

**The commingling prohibition:** the most common mistake that destroys LLC protection is using the entity bank account for personal expenses or depositing personal funds into the entity account without proper documentation. If the LLC's funds and personal funds are not clearly separated, a court can "pierce the corporate veil" — treating the entity as if it doesn't exist and exposing personal assets to entity liabilities.

**S-Corp maintenance requirements (additional to LLC requirements):**
- Payroll processed for the owner-employee salary (usually quarterly or monthly)
- Payroll tax forms filed quarterly (941) and annually (940, W-2)
- Annual corporate return filed (Form 1120-S) — separate from the owner's personal return
- Corporate minutes maintained (formal records of business decisions)

The S-Corp's maintenance burden is substantially higher than the SMLLC. The payroll processing alone requires either dedicated time or an outside payroll service ($50–$100/month for a single-employee payroll at most services).

---

### When to Add Professional Help

The entity formation and maintenance decision is one where the cost of professional advice is consistently justified. The cost of getting it wrong — in missed tax savings, penalty exposure, or destroyed liability protection — almost always exceeds the cost of proper professional guidance.

**Minimum professional team for a trading business:**
- CPA specializing in trader taxation: quarterly estimated tax review, annual return, strategic planning
- Business attorney for entity formation: one-time engagement to draft the operating agreement and advise on state filing
- Financial planner (optional, recommended above $500,000 in total assets): wealth management strategy beyond the trading account

The cost of this team (CPA: $2,000–$5,000/year; attorney: $1,000–$2,500 for initial formation) is a legitimate business expense and a small fraction of the tax savings and risk mitigation they provide at meaningful income and asset levels.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 4: Accounting and Record-Keeping
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'accounting-systems-for-active-traders',
    content: `
⚠️ Educational content only — not tax, legal, or financial advice. Accounting requirements vary by entity type, jurisdiction, and individual circumstances. Consult a CPA before establishing your accounting systems.

---

Accounting for a trading business is simpler than general business accounting in some ways (no inventory, no accounts receivable, no payroll in most cases) and more complex in others (trade-by-trade cost basis tracking, wash sale adjustments, multiple tax lot methods). The right accounting system captures all relevant data without creating unnecessary complexity.

---

### The Two Layers of Trading Accounting

**Layer 1: Trade accounting (the EdgeFlow Tax Wallet)**

Trade-by-trade accounting is handled by the Tax Wallet — every open and close of every position, with the tax lot assignment, holding period classification, wash sale analysis, and estimated gain/loss calculation. This layer operates in near-real time and produces the data that flows into tax returns.

The Tax Wallet is designed to be the primary system for this layer. At year-end, the Tax Wallet export reconciles with the brokerage 1099-B to catch any discrepancies.

**Layer 2: Business accounting (dedicated accounting software)**

Business-level accounting tracks the trading account as a single asset on the business balance sheet, records all business income and expenses, tracks transfers between accounts, and produces the financial statements the business review requires.

Recommended tools: QuickBooks Self-Employed (simple, integrates with tax software), QuickBooks Online (more robust, appropriate for S-Corps with payroll), Wave (free, adequate for simple structures). The specific tool matters less than consistency in using it.

---

### Setting Up the Chart of Accounts

A chart of accounts is the categorization system for all business transactions. For a trading business:

**Income accounts:**
- Trading gains (short-term)
- Trading gains (long-term)
- Trading gains (Section 1256, 60/40)
- Interest and dividends

**Expense accounts:**
- Platform and software subscriptions
- Market data and research subscriptions
- Education and professional development
- Professional fees (CPA, attorney, financial advisor)
- Home office (if applicable)
- Technology (hardware allocated to business use)
- Communication (internet, phone business allocation)
- Office supplies and miscellaneous

**Asset accounts:**
- Brokerage account(s) — trading capital
- Business bank account — operating funds
- Retirement accounts (if managed as part of trading business)

**Equity accounts:**
- Owner's equity (initial capital contribution)
- Owner's draws (withdrawals to personal accounts)
- Retained earnings

---

### Monthly Accounting Workflow

The monthly accounting close takes 30–60 minutes when done consistently:

1. **Download the brokerage month-end statement** and record the ending account value in the accounting system.

2. **Record all business expenses** incurred during the month — platform subscriptions, professional fees, education, etc. — with receipts saved to a cloud folder organized by year and month.

3. **Record the monthly net trading P&L** as the difference between month-end and month-start account values (adjusted for deposits and withdrawals).

4. **Record any transfers** between the trading account and the business bank account, and between the business account and personal accounts.

5. **Reconcile** the accounting records against the bank statement (for the business bank account) and the brokerage statement.

6. **Update the estimated tax calculation** — the Tax Wallet provides current year-to-date taxable income; use this to determine whether the next quarterly estimated payment needs adjustment.

This 30–60 minutes per month prevents the hours of reconstructive work at tax time that results from infrequent accounting — and it keeps your tax position current throughout the year.
`.trim()
  },

  {
    slug: 'performance-records-and-what-the-irs-may-ask-for',
    content: `
⚠️ Educational content only — not tax, legal, or financial advice. IRS audit procedures and record-keeping requirements are complex and fact-specific. Consult a CPA for guidance on record retention and audit preparedness.

---

Proper record-keeping serves two purposes: it gives you the data you need to manage the trading business effectively, and it provides the documentation to support your tax positions if the IRS requests substantiation. This lesson addresses both.

---

### What Records to Keep and for How Long

**Transaction records (keep permanently):**
- Every brokerage trade confirmation or electronic equivalent
- Monthly and annual brokerage statements
- Tax documents (1099-B, 1099-DIV, 1099-INT) for each year
- The EdgeFlow trading journal export for each year (the complete trade-by-trade record)

**Business expense records (keep 7 years minimum):**
- Receipts or invoices for every business expense claimed as a deduction
- Bank and credit card statements showing the expense payments
- Documentation of business purpose for each expense category

**Entity records (keep permanently):**
- LLC operating agreement and any amendments
- State formation documents (Articles of Organization)
- Annual report filings
- Any formal corporate resolutions or minutes (for S-Corps)

**Tax returns (keep permanently):**
- Complete copies of every year's filed tax return
- All supporting schedules and worksheets
- Any IRS correspondence

**The 7-year guidance:** the IRS statute of limitations for audit is generally 3 years from filing, 6 years if the IRS suspects substantial understatement of income (more than 25%), and unlimited for fraud. Keeping records for 7 years covers all standard scenarios.

---

### The Trader Status Audit Risk

Traders who claim trader status and take the associated deductions face an elevated audit risk relative to ordinary investors. The IRS has challenged trader status claims where the activity level doesn't clearly support the designation.

**Documentation that supports trader status:**
- Trade-by-trade records showing regular, continuous activity (the journal)
- Evidence of business infrastructure (dedicated trading space, professional subscriptions, systematic approach)
- Records showing the profit motive and business nature of the activity
- Professional qualifications or education (a strong trading curriculum like this one provides context)

**What the IRS looks for:**
- Are trades frequent and regular? (Multiple times per week, not occasional)
- Are trades relatively short-term? (Most positions closed within weeks or months, not held for long-term appreciation)
- Is this the taxpayer's principal business activity, or a secondary investment activity?

If your trading activity is genuine — systematic, regular, profit-seeking — the documentation requirement is simply to have evidence of what you're already doing. The EdgeFlow trading journal, the platform subscriptions, the systematic approach documented in your performance records all support the trader status claim.

---

### The Audit Response Process

If the IRS initiates an audit of trading activity, the general process:

1. Receive IRS correspondence identifying the issue (specific tax year, specific items)
2. Consult CPA immediately — do not respond to the IRS directly without professional representation
3. Gather all documentation relevant to the audited items
4. CPA prepares the response with supporting documentation
5. The audit resolves through correspondence or, less commonly, a meeting

The best audit preparation is the record-keeping you do before an audit is ever announced. A trader whose records are complete, organized, and consistent is in a significantly better position than one who must reconstruct records retroactively.

The EdgeFlow Tax Wallet's annual export, archived brokerage statements, organized expense receipts, and trading journal records constitute a comprehensive audit-ready package. Maintaining these records consistently throughout the year — not as a response to audit risk but as a professional business practice — is the appropriate approach.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 5: Wealth Building and Capital Allocation
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'beyond-the-trading-account-building-long-term-wealth',
    content: `
⚠️ Educational content only — not financial advice. Wealth building strategies involve complex decisions that depend on your individual circumstances, risk tolerance, and financial goals. Consult a qualified financial advisor before making significant wealth allocation decisions.

---

Trading income is one component of a complete financial picture. The most skilled traders who don't build lasting wealth typically share a common pattern: they treat the trading account as the entirety of their financial life, reinvesting all gains into trading capital and neglecting the broader wealth architecture that converts trading income into long-term financial security.

---

### The Wealth Architecture for Traders

A complete wealth architecture for a successful trader has five components:

**1. Trading capital (the growth engine)**

The trading account itself — sized appropriately for the strategies being run, with the risk management framework from School 4 properly applied. This capital is at risk and can grow or decline based on trading performance.

Target: the minimum capital required to run the income strategy at the scale the trader needs to meet income goals, plus a buffer above that minimum.

**2. Operating reserves (3–6 months of expenses)**

Liquid cash in a high-yield savings account or money market — not in the trading account, not in illiquid investments. This reserve covers living expenses during losing periods without requiring forced withdrawals from trading capital at the worst possible times.

The reserve also eliminates the psychological pressure of "needing" the trading account to cover expenses — which is one of the most common sources of behavioral impairment in trading. A trader who needs this month's trading income to pay rent cannot make purely analytical trading decisions.

**3. Tax reserve (25–35% of trading income)**

A dedicated account that receives a percentage of every trading P&L month as a tax reserve. Never touch this account except to make estimated tax payments and the annual tax payment.

Trading income at significant levels is taxed as ordinary income at federal and state rates that can exceed 40% combined. The tax reserve ensures the tax obligation is funded throughout the year rather than creating a cash crisis at tax time.

**4. Retirement accounts (tax-advantaged compounding)**

IRAs, Roth IRAs, SEP-IRAs funded to the maximum contribution each year. As covered in the tax module, the Roth IRA is particularly powerful for systematic options income strategies because gains compound permanently tax-free.

Consistent maximum contributions to retirement accounts — even when trading is going well and the temptation is to reinvest everything into trading capital — build the long-term wealth base that provides security independent of trading performance in any given year.

**5. Long-term investment portfolio (diversification beyond trading)**

Separate from the trading account: a long-term investment portfolio in low-cost index funds or similar instruments. This portfolio is not traded — it's held for the long term to capture broad market returns over decades.

The purpose of this portfolio is diversification: if trading performance is poor in a specific year or period, the long-term investment portfolio continues to grow (or recovers) independently. The trader who holds only trading capital has concentrated all their financial risk in a single activity.

---

### The Monthly Capital Allocation Decision

Each month, the trading business produces income (or a loss). The allocation decision — where does this month's net income go? — determines the long-term wealth trajectory.

**A systematic monthly allocation framework:**

- 30–35%: tax reserve (non-negotiable)
- 15–20%: operating reserve (until 6-month target is reached; then redirect)
- 10–15%: retirement accounts (maximize annual contributions)
- 15–20%: long-term investment portfolio
- 15–25%: trading capital reinvestment (if capital growth is needed) or personal spending

These percentages are illustrative. The appropriate allocation depends on your current financial position (whether reserves are already funded, whether retirement accounts are already maximized, whether trading capital is at the appropriate scale).

The key principle: trading income flows through a systematic allocation process, not into an account where it mingles and disappears into undefined spending. The allocation decision is made once, as a policy, and then followed monthly — not made fresh each month based on recent trading results and current desires.

---

### The Capital Scaling Question

When should trading capital be increased? The temptation after good months is to always reinvest more into trading capital. The disciplined answer: increase trading capital when the current capital level is not sufficient to run the strategy at the income level the plan requires — not simply because more capital is available.

A trader running a $100,000 systematic income book that generates $3,000/month in net income has made the strategy work. Reinvesting everything into the trading account to get to $200,000 increases income to perhaps $6,000/month — but also increases the maximum drawdown in dollar terms. The additional $100,000 needs to be deployed with the same risk discipline as the original $100,000.

The right question when considering capital increases: "Can I run the strategy at this capital level with the same discipline and risk management I've shown at the current level?" If yes, scale. If there's any doubt about the behavioral discipline question, build the reserves and diversified portfolio first.
`.trim()
  },

  {
    slug: 'salary-draws-reinvestment-and-the-capital-growth-plan',
    content: `
⚠️ Educational content only — not financial or tax advice. Capital allocation decisions are individual and depend on your specific financial situation, goals, and tax circumstances.

---

One of the most common financial planning failures among profitable traders is the absence of a systematic withdrawal strategy. Trading income that isn't deliberately directed into specific purposes tends to either sit in the trading account (creating temptation to deploy it in suboptimal trades) or drift into lifestyle inflation without building the wealth architecture described in the previous lesson.

---

### The Trader's Salary

A trader's "salary" is the regular transfer from the trading business to personal living expenses. Establishing a specific monthly transfer amount — and sticking to it regardless of whether that month was a winning or losing month — creates the financial stability that allows the trading business to operate professionally.

**Why a fixed monthly transfer regardless of trading results:**

If withdrawals are proportional to monthly trading income, personal finances become as volatile as trading P&L. A losing month produces personal financial stress that impairs the next month's trading. A winning month produces a large withdrawal that depletes reserves that should compound.

The fixed monthly transfer is funded by the trading capital base (which absorbs the month-to-month variance) and the operating reserves (which cover the fixed transfer in losing months). The stability of a fixed salary allows the trading capital base to grow through the statistical edge of the strategy — accumulated over many months — rather than being drained by variable, emotion-driven withdrawals.

**Setting the salary amount:**

Calculate your actual monthly living expenses (not a wish list — the actual bills, food, transportation, housing). Set the monthly transfer at or slightly above this number. The transfer is not a reward for good trading months — it's the business paying for its operator's living.

In the early stages when trading capital is small and monthly income is modest, the "salary" may be supplemented by external income sources (employment, spouse income, savings). As the trading business scales, the salary grows to reflect the business's capacity — through deliberate, planned increases based on sustained performance, not reactive increases based on good recent months.

---

### The Reinvestment Decision

The portion of monthly net income that is retained in the trading business after the salary transfer, tax reserve, and other allocations is the reinvestment pool. Where does it go?

**Option 1: Trading capital reinvestment**

Increases the trading account size, which allows the strategy to scale (more contracts, more simultaneous positions, potentially more strategies). The compounding effect of reinvestment is powerful: a 2% monthly return on $100,000 compounds to $127,000 in one year — but only if the capital is left to compound rather than withdrawn.

The reinvestment decision should be driven by the capital scaling question from the prior lesson: is the current capital level insufficient for the intended strategy, or is it at or above the optimal level for the current strategy size?

**Option 2: Long-term investment portfolio**

Directing reinvestment into the diversified long-term portfolio builds wealth outside the trading account. This reduces concentration risk — the risk that all wealth is dependent on trading performance — and captures long-term equity market returns that compound independently of trading results.

**Option 3: Reserve building**

If the operating reserve or tax reserve is not fully funded, priority goes to building those buffers before either reinvestment option.

**Option 4: Retirement accounts**

If retirement accounts are not yet at maximum contributions, directing available income to maximize contributions should be prioritized — the tax advantages compound for decades.

---

### The Capital Growth Plan

A formal capital growth plan is a document that specifies:

- Current trading capital level
- Target trading capital level (at which point the strategy is running at full intended scale)
- Monthly reinvestment target (percentage of net income designated for trading capital growth)
- Timeline to reach the capital target (based on expected trading income and reinvestment rate)
- Milestones (capital levels that trigger strategy expansions — adding a new instrument, adding a new expiration, etc.)

The capital growth plan converts the desire to "grow the account" into a specific, time-bound, measurable plan with defined milestones. It also creates the commitment that prevents impulsive capital withdrawals that reset the growth timeline.

The capital growth plan is reviewed annually in the annual business review and updated to reflect actual performance versus targets. Over 3–5 years of consistent execution, the plan becomes a financial history — documenting the growth of the trading business from its starting capital to its current scale.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 6: Capital Protection
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'protecting-trading-capital-insurance-legal-and-risk-frameworks',
    content: `
⚠️ Educational content only — not legal, insurance, or financial advice. Capital protection strategies involve complex legal and financial decisions specific to your situation. Consult an attorney and financial advisor.

---

Building trading capital is the focus of Schools 1–5. Protecting it — from legal claims, market catastrophes, and personal circumstances — is the focus of this module. Capital protection is not pessimism; it is the professional acknowledgment that risks exist beyond trading risk, and that protecting the capital base is as important as growing it.

---

### Legal Capital Protection

**Entity liability separation**

The primary legal protection for trading capital is proper entity structure, covered in Module 3. An LLC or corporation, properly maintained with no commingling of funds, provides a legal barrier between the trading business's liabilities and the trader's personal assets.

The practical relevance: while individual traders rarely face legal claims related to their own trading, the entity provides protection from:
- Unrelated personal liability claims that could reach business assets without entity protection
- Future business activities that may carry liability (if the entity expands beyond personal trading)
- Creditor claims in personal financial difficulty that could otherwise reach business assets

**Brokerage insurance (SIPC)**

The Securities Investor Protection Corporation (SIPC) provides limited protection — up to $500,000 per customer, including up to $250,000 in cash — if a SIPC-member brokerage fails. This is not protection against trading losses; it covers the loss of assets due to brokerage failure (which is rare but has occurred).

For accounts above the SIPC limit, some brokers provide supplemental private insurance. Verify your broker's specific coverage levels and whether supplemental coverage is provided for larger accounts.

**Diversification across brokers**

For trading capital substantially above $500,000, maintaining accounts at two or more brokers — each below the SIPC limit — provides additional protection against a single brokerage failure. This is a conservative measure for larger accounts and is less critical for accounts within SIPC coverage limits.

---

### Personal Insurance as Capital Protection

The trading account represents a significant asset that supports the trader's livelihood. Standard personal insurance — life insurance, disability insurance, health insurance — protects the human capital that generates the trading returns.

**Disability insurance:** if trading is the primary income source and you become unable to trade due to disability, the income stream stops while living expenses continue. Disability insurance covers this gap. For self-employed traders, own-occupation disability policies are the most relevant — they pay if you cannot perform your specific occupation (trading).

**Life insurance:** if others depend on your income from trading, life insurance ensures the financial obligations can be met if you die. Term life insurance is typically the most cost-effective option for pure income replacement.

**Health insurance:** self-employed traders are responsible for their own health insurance. The Affordable Care Act marketplace provides options; professional associations sometimes offer group rates. Budgeting health insurance as a business expense is appropriate when the entity structure supports it.

---

### The Catastrophic Loss Protocol

Despite best practices in position sizing and risk management, catastrophic losses can occur: flash crashes, options assignment errors, technological failures, geopolitical black swans. The catastrophic loss protocol defines what happens when the unthinkable occurs.

**Pre-defined maximum daily loss:** as covered throughout the curriculum, the daily loss limit is the absolute maximum the trading business can lose in a single session. This is defined, documented, and enforced before market open.

**Circuit breaker for extreme events:** for events that move markets 5%+ in minutes (the kind of move that happens once per decade), the protocol is to close all positions immediately regardless of current P&L, stop all trading for the day, and assess the damage calmly before the next session.

**Catastrophic loss reserve:** a separate, non-trading account that holds 3–6 months of living expenses. This reserve is never touched for trading purposes — it exists specifically to fund living expenses if the trading account suffers a severe loss that requires a rebuilding period.

The catastrophic loss protocol is not about expecting catastrophe — it's about having a plan so that the catastrophic event, if it occurs, doesn't produce cascading bad decisions in addition to the financial loss.
`.trim()
  },

  {
    slug: 'estate-planning-considerations-for-traders',
    content: `
⚠️ Educational content only — not legal or financial advice. Estate planning involves complex legal and tax considerations specific to your situation and jurisdiction. Consult an estate planning attorney before making any estate planning decisions.

---

Estate planning is often overlooked by traders, particularly younger traders. But trading accounts can represent a significant concentration of wealth, and without proper planning, that wealth may be distributed in ways the trader would not have chosen, and may face unnecessary tax exposure.

---

### The Trading Account in Your Estate

A trading account is a financial asset that passes through your estate at death. Without beneficiary designations or trust planning, the account passes according to your will (or state intestacy laws if there is no will) and may go through probate — a public, time-consuming, and often expensive legal process.

**Beneficiary designations:** most brokerage accounts allow Transfer on Death (TOD) beneficiary designations that allow the account to pass directly to named beneficiaries outside of probate. Review and set TOD beneficiaries for each brokerage account.

**Retirement accounts:** IRAs and similar accounts already have beneficiary designation mechanisms. Ensure these are current and correct — especially after major life events (marriage, divorce, birth of children).

---

### The Stepped-Up Basis

At death, inherited assets typically receive a "stepped-up" basis — the inheritor's cost basis becomes the fair market value at the date of death, eliminating any capital gains tax on appreciation that occurred during the decedent's lifetime. This is one of the most powerful wealth transfer mechanisms in the tax code.

**For a trading account:** if the account has appreciated significantly (the trader built capital through many years of profitable trading), the heirs who inherit the account receive it with a stepped-up basis. Gains that occurred during the trader's lifetime are never subject to capital gains tax.

**The planning implication:** if you're considering gifts of appreciated trading positions to heirs, consult a tax advisor first. Gifting during life may not be as tax-efficient as inheritance at death, due to the loss of the stepped-up basis on gifted assets.

---

### Basic Estate Planning Documents for Traders

At minimum, every trader should have:

**Will:** specifies how assets are distributed at death, names an executor, and (if applicable) names a guardian for minor children.

**Power of Attorney:** designates someone to manage financial affairs if you become incapacitated. For a trading business, the person given financial POA may need to manage or wind down the trading operation if you're unable to do so.

**Healthcare Directive / Living Will:** specifies medical treatment preferences if you're unable to communicate. Not directly related to trading, but part of the complete estate planning package.

**Beneficiary designations:** for each brokerage account and retirement account — the most immediately relevant estate planning step for traders.

**Revocable Living Trust (for larger estates or complex situations):** a trust can hold trading accounts, allow the trustee to continue or wind down trading activity, and distribute assets to beneficiaries outside of probate. For estates above the estate tax exemption threshold or with complex distribution wishes, a living trust is often appropriate.

---

### The Specific Challenge: A Business That Requires Daily Attention

Unlike a passive investment portfolio that can sit without intervention, a trading business requires daily attention to manage active positions. Estate planning for a trading business should specifically address:

**What happens to open positions if you become incapacitated?** The power of attorney document should explicitly grant the agent authority to manage and close trading positions.

**Who is authorized to access brokerage accounts in an emergency?** Ensure account access instructions are documented securely and available to the relevant person.

**Is there a trusted person who understands the trading system?** A spouse or trusted family member who understands the basic position management principles can execute the closure of open positions in an emergency without expertise in trading — but they need to know where the positions are and what the closure process involves.

A simple "emergency trading account protocol" document — where accounts are held, how to log in (with secure credential management), what to do with open positions (close them all to cash) — can prevent a medical emergency from compounding into a financial loss from unmanaged positions.
`.trim()
  },

  // ═══════════════════════════════════════════════════════════════════════
  // MODULE 7: The Trading Business Plan
  // ═══════════════════════════════════════════════════════════════════════

  {
    slug: 'writing-your-trading-business-plan-the-complete-framework',
    content: `
⚠️ Educational content only. The financial projections in a trading business plan are estimates subject to significant variance. Past performance, whether of trading strategies generally or your own trading history specifically, does not guarantee future results.

---

A trading business plan is the document that integrates everything from all six schools into a single, cohesive operating framework. It is the written record of your trading business: what you do, how you do it, what success looks like, and what the business's long-term trajectory is designed to achieve.

The trading business plan is not written for investors or lenders — it's written for you. It serves two purposes: it forces the clarity of thought that articulates your approach explicitly, and it provides the reference document for the annual review where the plan is measured against actual results and updated for the coming year.

---

### The Seven Components of the Trading Business Plan

**Component 1: The Business Overview**

A brief description of the trading business: what instruments you trade (options on equity indices, individual stocks, futures), what strategies you use (systematic premium selling, directional options, futures day trading), and what time commitment the business requires.

Example: "EdgeFlow Capital operates a systematic options income business focusing on short-dated premium selling on equity index ETFs (SPY, QQQ) and individual large-cap stocks. Strategies include bull put spreads, iron condors, and directional credit spreads, with selective use of futures for delta hedging. The business requires approximately 2 hours per day of active management during market hours."

**Component 2: The Capital Base and Funding Plan**

Current trading capital, source of capital, and the plan for capital growth.

Current capital: $X
Capital source: personal savings, prior investment portfolio, etc.
Growth plan: target capital of $Y in Z years, requiring $X monthly reinvestment at the expected return rate.

**Component 3: The Strategy Framework**

A description of the primary strategies — the ones in the income book — and the conditions under which each is deployed.

- Primary income strategy: credit spreads and iron condors at 30–45 DTE, deployed in RANGING regime with IVR above 40%
- Secondary strategy: PMCC diagonals as a structural position, running continuously
- Opportunistic: iron butterflies at high IVR, 0DTE in qualifying session conditions

**Component 4: The Risk Framework**

The specific risk rules that govern the trading business:

- Maximum loss per position: 2% of account equity
- Maximum daily loss: $X (or 3% of account)
- Minimum signal score for entry: 65
- Drawdown response thresholds (5%, 10%, 15%, 20% and the response at each level)
- Hedging program: rolling put program at X% of monthly income cost

**Component 5: The Financial Model**

A projection of expected performance, clearly labeled as estimates subject to significant variance:

Expected monthly theta income (based on capital level and strategy mix): $X
Expected win rate (based on delta tier used): X%
Expected monthly net P&L after losses and expenses: $X
Expected annual return on capital (net): X%

**Component 6: The Business Finances**

Monthly expense budget for business operations:
- Platform subscriptions: $X
- Data and analytics: $X
- Professional fees (annualized monthly): $X
- Total monthly expenses: $X

Monthly salary/draw target: $X
Tax reserve percentage: X%
Reinvestment target: X%

**Component 7: The Annual Review Process**

The specific metrics reviewed annually, the benchmarks used, and the process for updating the plan.

Metrics: net annual P&L, win rate by strategy, drawdown metrics, plan adherence rate, capital growth vs. target.
Benchmarks: comparison against the theoretical strategy performance, comparison against prior year.
Update process: annual review in January, one specific change per component if warranted by data.

---

### Using the Business Plan as a Management Tool

The business plan is a living document, reviewed and updated annually. The annual review compares actual results against every planned component:

- Did capital grow as planned? Why or why not?
- Were the deployed strategies consistent with the strategy framework?
- Were the risk rules followed consistently?
- Did the financial model's projections match reality? What assumptions need revision?

The plan's value is not in its prediction accuracy — no trading business plan will exactly match reality. Its value is in the discipline of explicit planning, the annual accountability of comparing plans to results, and the continuous improvement of planning accuracy over multiple years.

After 3–5 years of executing, reviewing, and updating the plan, the document becomes a history of the trading business — showing how the capital base grew, how the strategy mix evolved, how the risk framework was refined, and how the financial model improved in accuracy. That history is both professionally valuable and personally meaningful evidence of the systematic approach that makes trading a serious business rather than speculation.

---

### The Academy Capstone

This lesson is the final content in the EdgeFlow Trading Academy. You have now completed the full curriculum:

**School 1 — Foundations:** how markets work, who participates, what drives prices, the instruments you'll trade, and the financial analysis that underlies stock-specific decisions.

**School 2 — Professional Options:** the complete options curriculum from pricing theory through every major strategy, to portfolio management, earnings trading, 0DTE, and hedging.

**School 3 — Futures Trading:** the mechanics, the instruments (ES, NQ, CL, GC), position sizing, session analysis, and execution.

**School 4 — Trade Execution:** the trade plan, the 12-gate checklist, signal reading, entry mechanics, position monitoring, post-trade loop, and performance attribution.

**School 5 — Mental Edge:** the psychology, the biases, emotional regulation, discipline systems, loss recovery, the behavioral check-in, and the performance blueprint.

**School 6 — Professional Business:** the business systems, tax strategy, entity structure, accounting, wealth building, capital protection, and the trading business plan.

A student who has worked through all six schools has the complete professional toolkit. What follows is the work of applying it systematically, reviewing it consistently, and improving it continuously. The tools — EdgeFlow's terminal, journal, signal engine, Mental Edge system, and Tax Wallet — are built to support that ongoing work.

The academy is the starting point. The practice, across many years of disciplined application, is what makes it consequential.
`.trim()
  }

];

const MODULE_UPGRADES = [
  ["Record Keeping & Reporting", "Trading as a Business", 1],
  ["Tax Fundamentals for Traders", "Tax Strategy for Traders", 2],
  ["Entity Structures", "Entity Structure", 3],
  ["Capital Allocation", "Accounting and Record-Keeping", 4],
  ["Banking & Credit", "Wealth Building and Capital Allocation", 5],
  ["Retirement Planning", "Capital Protection", 6],
  ["Risk of Ruin & Long-Term Wealth", "The Trading Business Plan", 7],
];

const OLD_LESSON_SLUGS = [
  "business-record-keeping",
  "business-wash-sale",
  "business-section-1256",
  "business-trader-tax-status",
  "business-quarterly-taxes",
  "business-sole-prop",
  "business-llc",
  "business-capital-allocation",
  "business-banking-for-traders",
  "business-retirement-solo-401k",
  "business-financial-statement-advanced",
  "business-risk-of-ruin",
  "business-long-term-wealth",
];

const LESSON_META = {
  "trading-as-a-business-the-professional-mindset-shift": {
    moduleTitle: "Trading as a Business",
    title: "Trading as a Business: The Professional Mindset Shift",
    description: "Capital separation, expense tracking, performance accounting, and the framework shift from activity to business operations.",
    sortOrder: 1,
    estimatedMinutes: 30,
    difficultyLevel: 3,
    conceptTags: ["business", "professional-trading", "capital-separation", "systems", "tax-disclaimer"],
  },
  "building-the-business-systems-that-support-consistent-trading": {
    moduleTitle: "Trading as a Business",
    title: "Building the Business Systems That Support Consistent Trading",
    description: "The operating systems, documentation, and accounting habits that make trading function like a serious business.",
    sortOrder: 2,
    estimatedMinutes: 30,
    difficultyLevel: 3,
    conceptTags: ["business-systems", "record-keeping", "performance-accounting", "operations", "tax-disclaimer"],
  },
  "understanding-trader-tax-rules-wash-sales-and-section-1256": {
    moduleTitle: "Tax Strategy for Traders",
    title: "Understanding Trader Tax Rules: Wash Sales and Section 1256",
    description: "Wash sale concepts, Section 1256, SPX vs. SPY treatment, and the importance of CPA review.",
    sortOrder: 1,
    estimatedMinutes: 34,
    difficultyLevel: 3,
    conceptTags: ["tax", "wash-sale", "section-1256", "spx", "spy", "tax-disclaimer"],
  },
  "tax-optimization-strategies-for-active-traders": {
    moduleTitle: "Tax Strategy for Traders",
    title: "Tax Optimization Strategies for Active Traders",
    description: "Trader tax status, Section 475(f), quarterly estimated taxes, and conceptual tax strategy without personal advice.",
    sortOrder: 2,
    estimatedMinutes: 34,
    difficultyLevel: 4,
    conceptTags: ["tax", "trader-tax-status", "section-475", "quarterly-taxes", "tax-disclaimer"],
  },
  "entity-structure-options-for-traders-sole-prop-llc-and-s-corp": {
    moduleTitle: "Entity Structure",
    title: "Entity Structure Options for Traders: Sole Prop, LLC, and S-Corp",
    description: "The entity progression from sole proprietor to LLC, S-Corp, and C-Corp, with thresholds and tradeoffs.",
    sortOrder: 1,
    estimatedMinutes: 34,
    difficultyLevel: 4,
    conceptTags: ["entity-structure", "llc", "s-corp", "c-corp", "legal-disclaimer"],
  },
  "choosing-and-maintaining-your-trading-entity": {
    moduleTitle: "Entity Structure",
    title: "Choosing and Maintaining Your Trading Entity",
    description: "Maintenance requirements, commingling risk, operating discipline, and why entity protection depends on behavior.",
    sortOrder: 2,
    estimatedMinutes: 32,
    difficultyLevel: 4,
    conceptTags: ["entity-maintenance", "commingling", "liability", "business-operations", "legal-disclaimer"],
  },
  "accounting-systems-for-active-traders": {
    moduleTitle: "Accounting and Record-Keeping",
    title: "Accounting Systems for Active Traders",
    description: "The two-layer accounting model: trade accounting in Tax Wallet and business accounting in separate books.",
    sortOrder: 1,
    estimatedMinutes: 32,
    difficultyLevel: 3,
    conceptTags: ["accounting", "tax-wallet", "bookkeeping", "trade-records", "tax-disclaimer"],
  },
  "performance-records-and-what-the-irs-may-ask-for": {
    moduleTitle: "Accounting and Record-Keeping",
    title: "Performance Records and What the IRS May Ask For",
    description: "What records matter, what to keep, and how to maintain documentation without turning accounting into a full-time job.",
    sortOrder: 2,
    estimatedMinutes: 30,
    difficultyLevel: 3,
    conceptTags: ["records", "irs", "audit", "documentation", "tax-disclaimer"],
  },
  "beyond-the-trading-account-building-long-term-wealth": {
    moduleTitle: "Wealth Building and Capital Allocation",
    title: "Beyond the Trading Account: Building Long-Term Wealth",
    description: "The five-component wealth architecture that moves trading profits into durable financial stability.",
    sortOrder: 1,
    estimatedMinutes: 32,
    difficultyLevel: 3,
    conceptTags: ["wealth-building", "capital-allocation", "financial-planning", "stability", "financial-disclaimer"],
  },
  "salary-draws-reinvestment-and-the-capital-growth-plan": {
    moduleTitle: "Wealth Building and Capital Allocation",
    title: "Salary Draws, Reinvestment, and the Capital Growth Plan",
    description: "Why fixed monthly draws stabilize trader psychology and how to plan reinvestment without amplifying volatility.",
    sortOrder: 2,
    estimatedMinutes: 32,
    difficultyLevel: 3,
    conceptTags: ["salary-draw", "reinvestment", "capital-growth", "cash-flow", "financial-disclaimer"],
  },
  "protecting-trading-capital-insurance-legal-and-risk-frameworks": {
    moduleTitle: "Capital Protection",
    title: "Protecting Trading Capital: Insurance, Legal, and Risk Frameworks",
    description: "Legal protection, broker diversification, SIPC limits, personal insurance, and catastrophic loss protocols.",
    sortOrder: 1,
    estimatedMinutes: 34,
    difficultyLevel: 4,
    conceptTags: ["capital-protection", "insurance", "broker-risk", "sipc", "legal-disclaimer"],
  },
  "estate-planning-considerations-for-traders": {
    moduleTitle: "Capital Protection",
    title: "Estate Planning Considerations for Traders",
    description: "Estate planning concepts for traders, including emergency instructions for open positions and business continuity.",
    sortOrder: 2,
    estimatedMinutes: 30,
    difficultyLevel: 4,
    conceptTags: ["estate-planning", "business-continuity", "emergency-protocol", "legal-disclaimer"],
  },
  "writing-your-trading-business-plan-the-complete-framework": {
    moduleTitle: "The Trading Business Plan",
    title: "Writing Your Trading Business Plan: The Complete Framework",
    description: "The seven-component trading business plan and final Academy capstone that ties all six schools together.",
    sortOrder: 1,
    estimatedMinutes: 40,
    difficultyLevel: 4,
    conceptTags: ["business-plan", "capstone", "professional-trading", "academy-completion", "financial-disclaimer"],
  },
};

async function getSchool() {
  const school = await prisma.academySchool.findUnique({ where: { slug: SCHOOL_SLUG } });
  if (!school) throw new Error("PROFESSIONAL_BUSINESS school not found. Run prisma/seed-academy.ts first.");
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
          isPublished: false,
        },
      });
      console.log(`  Created module: ${newTitle}`);
      continue;
    }

    await prisma.academyModule.update({
      where: { id: existing.id },
      data: { title: newTitle, sortOrder, isPublished: false },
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
    data: { isPublished: false, reviewApproved: false, sortOrder: 99 },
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
      reviewApproved: REVIEW_APPROVED,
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
      reviewApproved: REVIEW_APPROVED,
    },
  });
}

async function main() {
  console.log("Loading School 6 Professional Business content...\n");
  const school = await getSchool();
  const moduleMap = await upgradeModules(school.id);

  let loaded = 0;
  for (const lesson of LESSONS) {
    await upsertLesson(lesson, moduleMap);
    console.log(`  Loaded ${lesson.slug}`);
    loaded++;
  }

  await disableOldLessons();

  console.log(`\nDone. ${loaded}/${LESSONS.length} School 6 lessons loaded.`);
  console.log("Published: no");
  console.log("Review approved: no - CPA/attorney review required before publishing.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
