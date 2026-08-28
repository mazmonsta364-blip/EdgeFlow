// ============================================================
// EdgeFlow Signal Registry — Type Definitions
// Phase 3.5 — The data backbone everything references
// ============================================================
// Every webhook, journal entry, replay, debrief, trader score,
// statistic, and leaderboard references a signal_id.
// ============================================================

// ─────────────────────────────────────────────────────────────
// ENUMS
// ─────────────────────────────────────────────────────────────

export type AssetClass   = "OPTIONS" | "EQUITY" | "FUTURES";
export type SignalType   = "CALL" | "PUT";
export type SignalGrade  = "A+" | "A" | "B+" | "B" | "C+" | "C";
export type SignalQuality = "ELITE" | "STRONG" | "MODERATE" | "WEAK" | "SKIP";

export type MarketRegime =
  | "TREND_DAY"
  | "MOMENTUM"
  | "RANGE_DAY"
  | "VOL_EXPANSION"
  | "VOL_COMPRESSION";

export type SignalStatus =
  | "PENDING"      // created, not yet confirmed
  | "OPEN"         // confirmed, waiting for execution
  | "EXECUTED"     // position opened
  | "TP1"          // first target hit
  | "TP2"          // second target hit
  | "TP3"          // third target hit (runner)
  | "STOPPED"      // stop loss hit
  | "EXPIRED"      // signal expired without action
  | "CLOSED";      // manually closed

export type ExecutionStatus = "OPEN" | "PARTIAL" | "CLOSED" | "CANCELLED";

export type ContractProfile = "CONSERVATIVE" | "BALANCED" | "AGGRESSIVE";

export type Broker = "TASTYTRADE" | "TRADIER" | "IBKR" | "MANUAL";

export type JournalMood = "CONFIDENT" | "NEUTRAL" | "ANXIOUS" | "FEARFUL" | "GREEDY";

export type CycleStage =
  | "EARLY_ACCUMULATION"
  | "EXPANSION"
  | "LATE_EXPANSION"
  | "EUPHORIA"
  | "DISTRIBUTION"
  | "CONTRACTION"
  | "CAPITULATION"
  | "RECOVERY";

// ─────────────────────────────────────────────────────────────
// SIGNAL  — core object, primary key of the EdgeFlow universe
// ─────────────────────────────────────────────────────────────

export interface Signal {
  // Identity
  id: string;                    // "EF-20260616-SPY-001"
  createdAt: Date;
  updatedAt: Date;
  traderId: string;              // FK → users.id

  // Asset
  ticker: string;                // "SPY"
  assetClass: AssetClass;

  // Direction
  signalType: SignalType;        // "CALL" | "PUT"

  // Intelligence scores
  score: number;                 // 0–100 Smart Money Confluence Score™
  grade: SignalGrade;            // "A+" | "A" | "B+" …
  quality: SignalQuality;        // "ELITE" | "STRONG" …

  // Market context
  regime: MarketRegime;
  pattern: string;               // "BOS Break" | "Engulfing" | "Pin Bar" …
  mtfScore: string;              // "3/3" | "2/3"
  volumeMultiplier: number;      // 1.6 (× average volume)

  // Price levels
  entry: number;
  stopLoss: number;
  tp1: number;
  tp2: number;
  tp3: number;

  // Status tracking
  status: SignalStatus;
  statusUpdatedAt?: Date;

  // Smart Money Alignment Score™ (Phase 8 — populated later)
  technicalScore?: number;       // = score (same as above)
  flowScore?: number;
  congressScore?: number;
  institutionalScore?: number;
  behavioralScore?: number;      // from Mental Edge
  alignmentScore?: number;       // weighted average of all five
  alignmentGrade?: SignalGrade;

  // Market Cycle Intelligence™ (Phase 8)
  cycleStage?: CycleStage;
  bubbleProbability?: number;    // 0–100
  historicalAnalog?: string;     // "Dot-Com 1999"
  suggestedRiskPct?: number;     // 0.5 | 1.0 | 2.0

  // Relations
  contractRecommendationIds?: string[];  // FK → contract_recommendations
  executionId?: string;                  // FK → executions
  journalId?: string;                    // FK → journals

  // Source metadata
  source: "PINE_SCRIPT_V2" | "MANUAL" | "API";
  webhookPayload?: Record<string, unknown>; // raw TradingView payload stored
}

// ─────────────────────────────────────────────────────────────
// CONTRACT RECOMMENDATION  — Smart Strike Selector™ output
// Three tiers auto-generated per signal
// ─────────────────────────────────────────────────────────────

export interface ContractRecommendation {
  id: string;
  signalId: string;              // FK → signals.id
  createdAt: Date;

  profile: ContractProfile;      // "CONSERVATIVE" | "BALANCED" | "AGGRESSIVE"

  // Contract details
  strike: number;
  expiration: string;            // "2026-06-16" (ISO date)
  dte: number;                   // days to expiry
  delta: number;                 // 0.20–0.65

  // Pricing (populated after Tradier/Polygon integration)
  premium?: number;              // estimated premium per contract
  bid?: number;
  ask?: number;
  midpoint?: number;
  iv?: number;                   // implied volatility
  ivRank?: number;               // 0–100

  // Risk
  riskAmount: number;            // premium × 100 × contracts
  contracts: number;             // based on account risk %

  // Greeks (Phase 5)
  gamma?: number;
  theta?: number;
  vega?: number;

  // Expected outcomes
  breakEven?: number;
  expectedMove?: number;
  probabilityProfit?: number;    // 0–100
}

// ─────────────────────────────────────────────────────────────
// TRADE EXECUTION  — what actually happened in the broker
// ─────────────────────────────────────────────────────────────

export interface TradeExecution {
  id: string;
  signalId: string;              // FK → signals.id
  contractRecommendationId?: string; // FK → contract_recommendations.id
  traderId: string;              // FK → users.id
  createdAt: Date;
  updatedAt: Date;

  // Broker
  broker: Broker;
  brokerOrderId?: string;        // external broker order ID

  // Position
  ticker: string;
  strike: number;
  expiration: string;
  signalType: SignalType;
  contracts: number;

  // Prices
  entryPrice: number;            // actual fill price
  exitPrice?: number;
  entryTime: Date;
  exitTime?: Date;

  // Outcomes
  pnl?: number;                  // realized P&L
  pnlPct?: number;               // as % of risk
  exitReason?: SignalStatus;     // "TP1" | "TP2" | "STOPPED" | "CLOSED"

  // Status
  status: ExecutionStatus;

  // Slippage tracking
  plannedEntry?: number;         // signal entry price
  slippage?: number;             // entryPrice - plannedEntry
}

// ─────────────────────────────────────────────────────────────
// TRADE JOURNAL  — what the trader recorded
// Linked to both Signal and Execution
// ─────────────────────────────────────────────────────────────

export interface TradeJournal {
  id: string;
  signalId: string;              // FK → signals.id
  executionId?: string;          // FK → executions.id
  traderId: string;              // FK → users.id
  createdAt: Date;

  // Pre-trade mental state (from Mental Edge check-in)
  preTradeReadiness?: number;    // 1–10
  preTradeSleep?: number;        // hours
  preTradeConfidence?: number;   // 1–10
  preTradeStress?: number;       // 1–10
  preTradeMood?: JournalMood;

  // Trade notes
  thesis?: string;               // "SPY breaking above VWAP, 3/3 TFs bullish"
  executionNotes?: string;       // "Entered slightly late, paid ask"
  exitNotes?: string;            // "Exited at TP1, left TP2 on table"

  // Post-trade self-assessment
  followedPlan?: boolean;
  followedSizing?: boolean;
  followedStopLoss?: boolean;
  tookTP1?: boolean;
  tookTP2?: boolean;
  mistakes?: string[];           // ["Chased entry", "Moved stop loss"]
  lessons?: string;

  // AI Debrief (generated post-close)
  aiDebrief?: string;
  aiDebriefGeneratedAt?: Date;

  // Scores (populated by Mental Edge engine)
  disciplineScore?: number;      // 0–100
  executionScore?: number;       // 0–100
  patienceScore?: number;        // 0–100
  riskScore?: number;            // 0–100
}

// ─────────────────────────────────────────────────────────────
// MENTAL EDGE SCORE  — per-trade behavioral scoring
// Aggregated into Trader DNA
// ─────────────────────────────────────────────────────────────

export interface MentalEdgeScore {
  id: string;
  signalId: string;              // FK → signals.id
  journalId: string;             // FK → journals.id
  traderId: string;              // FK → users.id
  createdAt: Date;

  // Four behavioral sub-scores (0–100 each)
  disciplineScore: number;       // followed the rules?
  executionScore: number;        // entered/exited cleanly?
  riskScore: number;             // sized correctly?
  consistencyScore: number;      // consistent with recent behavior?

  overallScore: number;          // weighted average

  // Context
  regime: MarketRegime;
  signalQuality: SignalQuality;
  outcome: SignalStatus;         // what actually happened
  pnl?: number;

  // AI observations
  strengths?: string[];
  weaknesses?: string[];
  pattern?: string;              // "Cuts winners early on Trend Day"
}

// ─────────────────────────────────────────────────────────────
// TRADER DNA  — aggregated profile, built over 100+ trades
// ─────────────────────────────────────────────────────────────

export interface TraderDNA {
  traderId: string;              // FK → users.id (1:1)
  updatedAt: Date;
  tradeCount: number;

  // Performance by regime
  winRateByRegime: Record<MarketRegime, number>;       // 0–1
  avgPnlByRegime: Record<MarketRegime, number>;

  // Performance by signal quality
  winRateByQuality: Record<SignalQuality, number>;
  avgPnlByQuality: Record<SignalQuality, number>;

  // Performance by ticker
  topTickers: Array<{ ticker: string; winRate: number; avgPnl: number }>;

  // Best conditions
  bestRegime?: MarketRegime;
  bestSignalType?: SignalType;
  bestScoreRange?: string;       // "70–85"
  bestTimeOfDay?: string;        // "9:45–10:30"

  // Behavioral patterns
  avgDisciplineScore: number;
  avgExecutionScore: number;
  avgRiskScore: number;
  avgConsistencyScore: number;

  // Known weaknesses (AI-identified)
  behavioralPatterns: string[];  // ["Cuts winners early", "Overtrading after losses"]

  // Personalization blueprint
  personalRiskRecommendation?: number;  // % per trade
  personalDtePreference?: number;       // preferred DTE range
  personalDeltaPreference?: number;     // preferred delta range
}

// ─────────────────────────────────────────────────────────────
// MARKET INTELLIGENCE  — Phase 8 smart money inputs per signal
// ─────────────────────────────────────────────────────────────

export interface MarketIntelligence {
  id: string;
  signalId: string;              // FK → signals.id
  ticker: string;
  capturedAt: Date;

  // Options flow
  unusualCallsDetected?: boolean;
  unusualPutsDetected?: boolean;
  darkPoolPrintSize?: number;    // $ value
  callPutRatio?: number;
  gammaExposure?: number;

  // Institutional
  hedgeFundSentiment?: "BULLISH" | "BEARISH" | "NEUTRAL";
  insiderActivity?: "BUYING" | "SELLING" | "NEUTRAL";
  congressionalBias?: "BULLISH" | "BEARISH" | "NEUTRAL";
  pensionFlowBias?: "BULLISH" | "BEARISH" | "NEUTRAL";

  // Flow scores (0–100)
  flowScore: number;
  congressScore: number;
  institutionalScore: number;

  // Market Cycle Intelligence™
  cycleStage?: CycleStage;
  bubbleProbability?: number;
  historicalAnalog?: string;
  sectorRotation?: Array<{ sector: string; direction: "IN" | "OUT"; strength: number }>;
}

// ─────────────────────────────────────────────────────────────
// WEBHOOK PAYLOAD  — shape of incoming TradingView alert
// ─────────────────────────────────────────────────────────────

export interface TradingViewWebhookPayload {
  // Auth
  secret: string;                // validated server-side, never stored

  // Signal core
  ticker: string;
  signal: "CALL" | "PUT";
  score: number;
  grade: string;
  quality: string;
  regime: string;

  // Levels
  entry: number;
  sl: number;
  tp1: number;
  tp2: number;
  tp3?: number;

  // Context
  pattern: string;
  mtfScore: string;
  volumeMultiplier: number;
  rsi?: number;
  vwapAbove?: boolean;
  bosDetected?: boolean;

  // Meta
  timestamp: string;             // ISO 8601
  traderId?: string;             // optional if multi-user
}

// ─────────────────────────────────────────────────────────────
// SIGNAL REGISTRY STORE  — Zustand-compatible shape
// ─────────────────────────────────────────────────────────────

export interface SignalRegistryStore {
  signals: Signal[];
  contractRecommendations: ContractRecommendation[];
  executions: TradeExecution[];
  journals: TradeJournal[];
  mentalEdgeScores: MentalEdgeScore[];
  traderDNA: TraderDNA | null;

  // Actions
  addSignal: (signal: Signal) => void;
  updateSignalStatus: (signalId: string, status: SignalStatus) => void;
  addContractRecommendation: (rec: ContractRecommendation) => void;
  addExecution: (execution: TradeExecution) => void;
  closeExecution: (executionId: string, exitPrice: number, exitReason: SignalStatus) => void;
  addJournal: (journal: TradeJournal) => void;
  addMentalEdgeScore: (score: MentalEdgeScore) => void;
  updateTraderDNA: (dna: TraderDNA) => void;

  // Queries
  getSignalById: (id: string) => Signal | undefined;
  getSignalsByStatus: (status: SignalStatus) => Signal[];
  getSignalsByRegime: (regime: MarketRegime) => Signal[];
  getSignalsByGrade: (grade: SignalGrade) => Signal[];
  getExecutionForSignal: (signalId: string) => TradeExecution | undefined;
  getJournalForSignal: (signalId: string) => TradeJournal | undefined;
}