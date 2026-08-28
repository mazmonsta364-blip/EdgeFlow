-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserTier" AS ENUM ('FREE', 'BETA', 'PRO', 'ELITE', 'ADMIN');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('MEMBER', 'ADMIN');

-- CreateEnum
CREATE TYPE "Plan" AS ENUM ('FREE', 'PRO', 'ELITE');

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('INACTIVE', 'TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELED');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'REFUNDED', 'CANCELED');

-- CreateEnum
CREATE TYPE "TradingStyle" AS ENUM ('SCALPER', 'DAY_TRADER', 'SWING', 'POSITION', 'OPTIONS_INCOME', 'MIXED');

-- CreateEnum
CREATE TYPE "MentalEdgeTier" AS ENUM ('CORE', 'PRO', 'ELITE');

-- CreateEnum
CREATE TYPE "RuleCategory" AS ENUM ('RISK', 'SETUP', 'BEHAVIORAL', 'PROCESS');

-- CreateEnum
CREATE TYPE "RuleSeverity" AS ENUM ('CRITICAL', 'MAJOR', 'MINOR');

-- CreateEnum
CREATE TYPE "RuleSource" AS ENUM ('CUSTOM', 'TEMPLATE', 'AI_SUGGESTED');

-- CreateEnum
CREATE TYPE "BetaApplicationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'REVOKED');

-- CreateEnum
CREATE TYPE "AssetClass" AS ENUM ('OPTIONS', 'EQUITY', 'FUTURES');

-- CreateEnum
CREATE TYPE "SignalType" AS ENUM ('CALL', 'PUT');

-- CreateEnum
CREATE TYPE "SignalGrade" AS ENUM ('A_PLUS', 'A', 'B_PLUS', 'B', 'C_PLUS', 'C');

-- CreateEnum
CREATE TYPE "SignalQuality" AS ENUM ('ELITE', 'STRONG', 'MODERATE', 'WEAK', 'SKIP');

-- CreateEnum
CREATE TYPE "MarketRegime" AS ENUM ('TREND_DAY', 'MOMENTUM', 'RANGE_DAY', 'VOL_EXPANSION', 'VOL_COMPRESSION');

-- CreateEnum
CREATE TYPE "SignalStatus" AS ENUM ('PENDING', 'OPEN', 'EXECUTED', 'TP1', 'TP2', 'TP3', 'STOPPED', 'EXPIRED', 'CLOSED');

-- CreateEnum
CREATE TYPE "ExecutionStatus" AS ENUM ('PENDING_FILL', 'OPEN', 'PARTIAL', 'CLOSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ContractProfile" AS ENUM ('CONSERVATIVE', 'BALANCED', 'AGGRESSIVE');

-- CreateEnum
CREATE TYPE "OptionStrategy" AS ENUM ('DIRECTIONAL_CALL', 'DIRECTIONAL_PUT', 'BULL_CALL_SPREAD', 'BEAR_PUT_SPREAD', 'BULL_PUT_SPREAD', 'BEAR_CALL_SPREAD', 'IRON_CONDOR', 'IRON_BUTTERFLY', 'CALENDAR_SPREAD', 'DIAGONAL_SPREAD');

-- CreateEnum
CREATE TYPE "SpreadLegType" AS ENUM ('LONG_CALL', 'SHORT_CALL', 'LONG_PUT', 'SHORT_PUT');

-- CreateEnum
CREATE TYPE "Broker" AS ENUM ('TASTYTRADE', 'TRADIER', 'IBKR', 'MANUAL');

-- CreateEnum
CREATE TYPE "SignalSource" AS ENUM ('PINE_SCRIPT_V2', 'MANUAL', 'API');

-- CreateEnum
CREATE TYPE "CycleStage" AS ENUM ('EARLY_ACCUMULATION', 'EXPANSION', 'LATE_EXPANSION', 'EUPHORIA', 'DISTRIBUTION', 'CONTRACTION', 'CAPITULATION', 'RECOVERY');

-- CreateEnum
CREATE TYPE "SignalEventType" AS ENUM ('SIGNAL_CREATED', 'CONTRACTS_GENERATED', 'NOTIFICATION_SENT', 'NOTIFICATION_FAILED', 'SIGNAL_VIEWED', 'TRADE_EXECUTED', 'TP1_HIT', 'TP2_HIT', 'TP3_HIT', 'STOP_HIT', 'TRADE_CLOSED', 'JOURNAL_CREATED', 'AI_DEBRIEF_GENERATED', 'MENTAL_EDGE_SCORED', 'STATUS_CHANGED', 'ALIGNMENT_UPDATED', 'EXPIRED', 'EXECUTION_FAILED', 'RECONCILIATION_CLOSED', 'KILL_SWITCH_ENGAGED', 'KILL_SWITCH_DISENGAGED');

-- CreateEnum
CREATE TYPE "ExecutionMode" AS ENUM ('PAPER', 'MANUAL', 'BROKER_API');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('PUSH', 'EMAIL', 'SMS', 'IN_APP');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('QUEUED', 'SENT', 'DELIVERED', 'FAILED');

-- CreateEnum
CREATE TYPE "TradeDirection" AS ENUM ('BUY', 'SELL');

-- CreateEnum
CREATE TYPE "Sentiment" AS ENUM ('BULLISH', 'BEARISH', 'NEUTRAL');

-- CreateEnum
CREATE TYPE "Chamber" AS ENUM ('HOUSE', 'SENATE');

-- CreateEnum
CREATE TYPE "InsiderRole" AS ENUM ('CEO', 'CFO', 'COO', 'DIRECTOR', 'OFFICER_OTHER', 'TEN_PCT_OWNER');

-- CreateEnum
CREATE TYPE "OptionsFlowType" AS ENUM ('SWEEP', 'BLOCK', 'SPLIT');

-- CreateEnum
CREATE TYPE "SectorDirection" AS ENUM ('IN', 'OUT');

-- CreateEnum
CREATE TYPE "DataSource" AS ENUM ('QUIVER_QUANT', 'CAPITOL_TRADES', 'SEC_EDGAR', 'WHALE_WISDOM', 'UNUSUAL_WHALES', 'ORATS', 'TRADIER', 'POLYGON', 'MANUAL');

-- CreateEnum
CREATE TYPE "ConfidenceLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "CycleEventType" AS ENUM ('STAGE_CHANGE', 'BUBBLE_THRESHOLD', 'ANALOG_MATCH_NEW', 'RISK_ADJUSTMENT_CHANGE', 'DIVERGENCE_ALERT');

-- CreateEnum
CREATE TYPE "BrokerName" AS ENUM ('TASTYTRADE', 'TRADIER', 'IBKR', 'PAPER');

-- CreateEnum
CREATE TYPE "BrokerAccountStatus" AS ENUM ('CONNECTED', 'DISCONNECTED', 'TOKEN_EXPIRED', 'AUTH_ERROR', 'ERROR');

-- CreateEnum
CREATE TYPE "BrokerOrderStatus" AS ENUM ('RECEIVED', 'ROUTED', 'IN_FLIGHT', 'CONTINGENT', 'LIVE', 'FILLED', 'CANCELLED', 'CANCEL_REQUESTED', 'REPLACE_REQUESTED', 'REJECTED', 'EXPIRED', 'REMOVED', 'PARTIALLY_REMOVED');

-- CreateEnum
CREATE TYPE "OrderType" AS ENUM ('LIMIT', 'MARKET', 'STOP', 'STOP_LIMIT');

-- CreateEnum
CREATE TYPE "TimeInForce" AS ENUM ('DAY', 'GTC', 'GTD', 'IOC', 'FOK');

-- CreateEnum
CREATE TYPE "CheckInType" AS ENUM ('PRE_TRADE', 'POST_TRADE', 'SESSION_START', 'SESSION_END');

-- CreateEnum
CREATE TYPE "EmotionalState" AS ENUM ('SHARP', 'CALM', 'NERVOUS', 'EXCITED', 'FRUSTRATED', 'FATIGUED', 'OVERCONFIDENT');

-- CreateEnum
CREATE TYPE "TiltType" AS ENUM ('REVENGE', 'SIZE_CREEP', 'FOMO', 'EARLY_EXIT', 'PARALYSIS', 'OVERTRADING');

-- CreateEnum
CREATE TYPE "TiltSeverity" AS ENUM ('MILD', 'MODERATE', 'SEVERE');

-- CreateEnum
CREATE TYPE "MentalEdgeRiskLevel" AS ENUM ('GREEN', 'YELLOW', 'RED');

-- CreateEnum
CREATE TYPE "CoachMode" AS ENUM ('PRE_TRADE', 'POST_TRADE', 'SESSION_REVIEW');

-- CreateEnum
CREATE TYPE "BioSyncProvider" AS ENUM ('WHOOP', 'GARMIN', 'APPLE_HEALTH', 'OURA');

-- CreateEnum
CREATE TYPE "BlueprintStatus" AS ENUM ('PENDING', 'GENERATING', 'COMPLETE', 'UPDATING');

-- CreateEnum
CREATE TYPE "TaxAssetClass" AS ENUM ('EQUITY', 'EQUITY_OPTION', 'INDEX_OPTION_1256', 'FUTURE_1256', 'CRYPTO', 'PREDICTION_MARKET', 'DIVIDEND', 'INTEREST', 'OTHER');

-- CreateEnum
CREATE TYPE "TaxTreatment" AS ENUM ('SHORT_TERM', 'LONG_TERM', 'SIXTY_FORTY', 'ORDINARY_INCOME', 'QUALIFIED_DIVIDEND');

-- CreateEnum
CREATE TYPE "ClassificationStatus" AS ENUM ('CLASSIFIED', 'UNRESOLVED', 'CPA_PENDING', 'VOIDED');

-- CreateEnum
CREATE TYPE "WashSaleStatus" AS ENUM ('NONE', 'FLAGGED', 'CONFIRMED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "WashSaleResolutionMethod" AS ENUM ('NONE', 'CONSERVATIVE_EXCLUSION', 'BASIS_ADJUSTED', 'CPA_OVERRIDE', 'DISMISSED');

-- CreateEnum
CREATE TYPE "FilingStatus" AS ENUM ('SINGLE', 'MARRIED_JOINT', 'MARRIED_SEPARATE', 'HEAD_OF_HOUSEHOLD');

-- CreateEnum
CREATE TYPE "QuarterStatus" AS ENUM ('PAID', 'UPCOMING', 'PROJECTED', 'OVERDUE');

-- CreateEnum
CREATE TYPE "LedgerEntryType" AS ENUM ('RESERVE', 'RELEASE', 'QUARTERLY_PAYMENT', 'MANUAL_ADJUSTMENT');

-- CreateEnum
CREATE TYPE "RecommendationStatus" AS ENUM ('ACTIVE', 'ACCEPTED', 'DISMISSED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "PredictionMarketTreatment" AS ENUM ('ORDINARY_INCOME', 'CAPITAL_GAIN', 'CPA_MANAGED');

-- CreateEnum
CREATE TYPE "FinancialAccountType" AS ENUM ('CHECKING', 'SAVINGS', 'CREDIT_CARD', 'BROKERAGE', 'LOAN', 'MORTGAGE', 'CASH', 'OTHER');

-- CreateEnum
CREATE TYPE "MoneyDataSource" AS ENUM ('MANUAL', 'CSV', 'PLAID', 'INTERNAL');

-- CreateEnum
CREATE TYPE "CategorySource" AS ENUM ('RULE', 'MERCHANT_MAP', 'USER_OVERRIDE', 'AI', 'UNCATEGORIZED');

-- CreateEnum
CREATE TYPE "ImportStatus" AS ENUM ('PENDING', 'COMMITTED', 'REVERTED', 'FAILED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "image" TEXT,
    "tier" "UserTier" NOT NULL DEFAULT 'FREE',
    "liveApproved" BOOLEAN NOT NULL DEFAULT false,
    "liveApprovedAt" TIMESTAMP(3),
    "liveApprovedBy" TEXT,
    "betaStartedAt" TIMESTAMP(3),
    "sandboxOnly" BOOLEAN NOT NULL DEFAULT true,
    "accountSize" DOUBLE PRECISION NOT NULL DEFAULT 25000,
    "defaultRiskPct" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "defaultAccountRiskBudget" DOUBLE PRECISION,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "beta_applications" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "traderId" TEXT NOT NULL,
    "status" "BetaApplicationStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedAt" TIMESTAMP(3),
    "reviewedBy" TEXT,
    "reviewNotes" TEXT,
    "tradingExperience" TEXT,
    "intendedUseCase" TEXT,
    "acknowledgedRisks" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "beta_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "beta_session_logs" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "traderId" TEXT NOT NULL,
    "sessionDate" TEXT NOT NULL,
    "ordersPlaced" INTEGER NOT NULL DEFAULT 0,
    "ordersCancelled" INTEGER NOT NULL DEFAULT 0,
    "ordersFilled" INTEGER NOT NULL DEFAULT 0,
    "totalRisk" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "realizedPnl" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sandboxMode" BOOLEAN NOT NULL DEFAULT true,
    "limitBreaches" TEXT[],

    CONSTRAINT "beta_session_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Profile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "username" TEXT,
    "avatarUrl" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'MEMBER',
    "bio" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stripeCustomerId" TEXT,
    "stripeSubscriptionId" TEXT,
    "plan" "Plan" NOT NULL DEFAULT 'FREE',
    "status" "AccountStatus" NOT NULL DEFAULT 'INACTIVE',
    "currentPeriodStart" TIMESTAMP(3),
    "currentPeriodEnd" TIMESTAMP(3),
    "cancelAtPeriodEnd" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stripeSessionId" TEXT,
    "type" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
    "amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'usd',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_tokens" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "label" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "lastUsed" TIMESTAMP(3),
    "useCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "webhook_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "signals" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "traderId" TEXT NOT NULL,
    "ticker" TEXT NOT NULL,
    "assetClass" "AssetClass" NOT NULL DEFAULT 'OPTIONS',
    "signalType" "SignalType" NOT NULL,
    "score" INTEGER NOT NULL,
    "grade" "SignalGrade" NOT NULL,
    "quality" "SignalQuality" NOT NULL,
    "regime" "MarketRegime" NOT NULL,
    "pattern" TEXT NOT NULL,
    "mtfScore" TEXT NOT NULL,
    "volumeMultiplier" DOUBLE PRECISION NOT NULL,
    "entry" DOUBLE PRECISION NOT NULL,
    "stopLoss" DOUBLE PRECISION NOT NULL,
    "tp1" DOUBLE PRECISION NOT NULL,
    "tp2" DOUBLE PRECISION NOT NULL,
    "tp3" DOUBLE PRECISION NOT NULL,
    "status" "SignalStatus" NOT NULL DEFAULT 'OPEN',
    "statusUpdatedAt" TIMESTAMP(3),
    "technicalScore" INTEGER,
    "flowScore" INTEGER,
    "congressScore" INTEGER,
    "institutionalScore" INTEGER,
    "behavioralScore" INTEGER,
    "alignmentScore" INTEGER,
    "alignmentGrade" "SignalGrade",
    "alignmentPayload" JSONB,
    "cycleStage" "CycleStage",
    "bubbleProbability" INTEGER,
    "historicalAnalog" TEXT,
    "analogMatches" JSONB,
    "suggestedRiskPct" DOUBLE PRECISION,
    "signalStrategy" "OptionStrategy",
    "ivRank" INTEGER,
    "ivPercentile" INTEGER,
    "earningsWithinDays" INTEGER,
    "isEarningsWeek" BOOLEAN,
    "source" "SignalSource" NOT NULL DEFAULT 'PINE_SCRIPT_V2',
    "webhookPayload" JSONB,
    "idempotencyKey" TEXT NOT NULL,

    CONSTRAINT "signals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "signal_events" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "signalId" TEXT NOT NULL,
    "eventType" "SignalEventType" NOT NULL,
    "fromStatus" "SignalStatus",
    "toStatus" "SignalStatus",
    "price" DOUBLE PRECISION,
    "notes" TEXT,
    "metadata" JSONB,

    CONSTRAINT "signal_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contract_recommendations" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "signalId" TEXT NOT NULL,
    "profile" "ContractProfile" NOT NULL,
    "strike" DOUBLE PRECISION NOT NULL,
    "expiration" TEXT NOT NULL,
    "dte" INTEGER NOT NULL,
    "delta" DOUBLE PRECISION NOT NULL,
    "premium" DOUBLE PRECISION,
    "bid" DOUBLE PRECISION,
    "ask" DOUBLE PRECISION,
    "midpoint" DOUBLE PRECISION,
    "iv" DOUBLE PRECISION,
    "ivRank" INTEGER,
    "riskAmount" DOUBLE PRECISION NOT NULL,
    "contracts" INTEGER NOT NULL,
    "gamma" DOUBLE PRECISION,
    "theta" DOUBLE PRECISION,
    "vega" DOUBLE PRECISION,
    "breakEven" DOUBLE PRECISION,
    "expectedMove" DOUBLE PRECISION,
    "probabilityProfit" INTEGER,

    CONSTRAINT "contract_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "spread_recommendations" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "signalId" TEXT NOT NULL,
    "strategy" "OptionStrategy" NOT NULL,
    "profile" "ContractProfile" NOT NULL,
    "rationale" TEXT NOT NULL,
    "ivRankAtSelect" INTEGER,
    "regimeAtSelect" "MarketRegime" NOT NULL,
    "estimatedDebit" DOUBLE PRECISION,
    "estimatedCredit" DOUBLE PRECISION,
    "maxProfit" DOUBLE PRECISION,
    "maxLoss" DOUBLE PRECISION,
    "breakeven1" DOUBLE PRECISION,
    "breakeven2" DOUBLE PRECISION,
    "profitProbability" DOUBLE PRECISION,

    CONSTRAINT "spread_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "spread_legs" (
    "id" TEXT NOT NULL,
    "spreadRecommendationId" TEXT NOT NULL,
    "legType" "SpreadLegType" NOT NULL,
    "strike" DOUBLE PRECISION NOT NULL,
    "expiration" TEXT NOT NULL,
    "dte" INTEGER NOT NULL,
    "delta" DOUBLE PRECISION,
    "premium" DOUBLE PRECISION,
    "contracts" INTEGER NOT NULL DEFAULT 1,
    "openAction" TEXT NOT NULL,

    CONSTRAINT "spread_legs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "executions" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "signalId" TEXT NOT NULL,
    "contractRecommendationId" TEXT,
    "traderId" TEXT NOT NULL,
    "executionMode" "ExecutionMode" NOT NULL DEFAULT 'MANUAL',
    "broker" "Broker" NOT NULL,
    "brokerOrderId" TEXT,
    "ticker" TEXT NOT NULL,
    "strike" DOUBLE PRECISION NOT NULL,
    "expiration" TEXT NOT NULL,
    "signalType" "SignalType" NOT NULL,
    "contracts" INTEGER NOT NULL,
    "entryPrice" DOUBLE PRECISION NOT NULL,
    "exitPrice" DOUBLE PRECISION,
    "entryTime" TIMESTAMP(3) NOT NULL,
    "exitTime" TIMESTAMP(3),
    "pnl" DOUBLE PRECISION,
    "pnlPct" DOUBLE PRECISION,
    "exitReason" "SignalStatus",
    "status" "ExecutionStatus" NOT NULL DEFAULT 'OPEN',
    "plannedEntry" DOUBLE PRECISION,
    "slippage" DOUBLE PRECISION,

    CONSTRAINT "executions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journals" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "signalId" TEXT NOT NULL,
    "executionId" TEXT,
    "traderId" TEXT NOT NULL,
    "preTradeReadiness" INTEGER,
    "preTradeSleep" DOUBLE PRECISION,
    "preTradeConfidence" INTEGER,
    "preTradeStress" INTEGER,
    "preTradeMood" TEXT,
    "thesis" TEXT,
    "executionNotes" TEXT,
    "exitNotes" TEXT,
    "followedPlan" BOOLEAN,
    "followedSizing" BOOLEAN,
    "followedStopLoss" BOOLEAN,
    "tookTP1" BOOLEAN,
    "tookTP2" BOOLEAN,
    "mistakes" TEXT[],
    "lessons" TEXT,
    "aiDebrief" TEXT,
    "aiDebriefGeneratedAt" TIMESTAMP(3),
    "disciplineScore" INTEGER,
    "executionScore" INTEGER,
    "patienceScore" INTEGER,
    "riskScore" INTEGER,

    CONSTRAINT "journals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mental_edge_scores" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "signalId" TEXT NOT NULL,
    "traderId" TEXT NOT NULL,
    "disciplineScore" INTEGER NOT NULL,
    "executionScore" INTEGER NOT NULL,
    "riskScore" INTEGER NOT NULL,
    "consistencyScore" INTEGER NOT NULL,
    "overallScore" INTEGER NOT NULL,
    "regime" "MarketRegime" NOT NULL,
    "signalQuality" "SignalQuality" NOT NULL,
    "outcome" "SignalStatus" NOT NULL,
    "pnl" DOUBLE PRECISION,
    "strengths" TEXT[],
    "weaknesses" TEXT[],
    "pattern" TEXT,

    CONSTRAINT "mental_edge_scores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trader_dna" (
    "traderId" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "tradeCount" INTEGER NOT NULL DEFAULT 0,
    "winRateByRegime" JSONB NOT NULL,
    "avgPnlByRegime" JSONB NOT NULL,
    "winRateByQuality" JSONB NOT NULL,
    "avgPnlByQuality" JSONB NOT NULL,
    "topTickers" JSONB NOT NULL,
    "bestRegime" "MarketRegime",
    "bestSignalType" "SignalType",
    "bestScoreRange" TEXT,
    "bestTimeOfDay" TEXT,
    "avgDisciplineScore" INTEGER NOT NULL DEFAULT 0,
    "avgExecutionScore" INTEGER NOT NULL DEFAULT 0,
    "avgRiskScore" INTEGER NOT NULL DEFAULT 0,
    "avgConsistencyScore" INTEGER NOT NULL DEFAULT 0,
    "behavioralPatterns" TEXT[],
    "personalRiskRecommendation" DOUBLE PRECISION,
    "personalDtePreference" INTEGER,
    "personalDeltaPreference" DOUBLE PRECISION,
    "dominantTiltType" "TiltType",
    "optimalSessionStart" TEXT,
    "optimalSessionEnd" TEXT,
    "avgWinConfidence" DECIMAL(65,30),
    "avgLossConfidence" DECIMAL(65,30),
    "bestDayOfWeek" TEXT,
    "worstDayOfWeek" TEXT,
    "patternSummary" JSONB,
    "generatedAt" TIMESTAMP(3),
    "tradeCountAtGeneration" INTEGER,

    CONSTRAINT "trader_dna_pkey" PRIMARY KEY ("traderId")
);

-- CreateTable
CREATE TABLE "market_intelligence" (
    "id" TEXT NOT NULL,
    "signalId" TEXT NOT NULL,
    "ticker" TEXT NOT NULL,
    "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unusualCallsDetected" BOOLEAN,
    "unusualPutsDetected" BOOLEAN,
    "darkPoolPrintSize" DOUBLE PRECISION,
    "callPutRatio" DOUBLE PRECISION,
    "gammaExposure" DOUBLE PRECISION,
    "hedgeFundSentiment" TEXT,
    "insiderActivity" TEXT,
    "congressionalBias" TEXT,
    "pensionFlowBias" TEXT,
    "flowScore" INTEGER NOT NULL,
    "congressScore" INTEGER NOT NULL,
    "institutionalScore" INTEGER NOT NULL,
    "cycleStage" "CycleStage",
    "bubbleProbability" INTEGER,
    "historicalAnalog" TEXT,
    "analogMatches" JSONB,
    "sectorRotation" JSONB,

    CONSTRAINT "market_intelligence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "market_snapshots" (
    "id" TEXT NOT NULL,
    "signalId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "spyPrice" DOUBLE PRECISION,
    "qqqPrice" DOUBLE PRECISION,
    "iwmPrice" DOUBLE PRECISION,
    "vix" DOUBLE PRECISION,
    "dxy" DOUBLE PRECISION,
    "tenYear" DOUBLE PRECISION,
    "oil" DOUBLE PRECISION,
    "breadth" DOUBLE PRECISION,
    "putCallRatioSpx" DOUBLE PRECISION,

    CONSTRAINT "market_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "signalId" TEXT NOT NULL,
    "traderId" TEXT NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "status" "NotificationStatus" NOT NULL DEFAULT 'QUEUED',
    "sentAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "errorReason" TEXT,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historical_analogs" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "name" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "assetClass" TEXT NOT NULL,
    "features" JSONB NOT NULL,
    "description" TEXT,
    "cycleStage" "CycleStage",
    "forwardReturn1m" DOUBLE PRECISION,
    "forwardReturn3m" DOUBLE PRECISION,
    "forwardReturn12m" DOUBLE PRECISION,

    CONSTRAINT "historical_analogs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "signal_sequences" (
    "id" TEXT NOT NULL,
    "current" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "signal_sequences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_log" (
    "id" TEXT NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "idempotencyKey" TEXT NOT NULL,
    "ticker" TEXT NOT NULL,
    "signalType" TEXT NOT NULL,
    "entry" DOUBLE PRECISION NOT NULL,
    "score" INTEGER NOT NULL,
    "accepted" BOOLEAN NOT NULL,
    "rejectedReason" TEXT,
    "signalId" TEXT,

    CONSTRAINT "webhook_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "congressional_trades" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ticker" TEXT NOT NULL,
    "representative" TEXT NOT NULL,
    "chamber" "Chamber" NOT NULL,
    "party" TEXT,
    "direction" "TradeDirection" NOT NULL,
    "amountRangeLow" DOUBLE PRECISION,
    "amountRangeHigh" DOUBLE PRECISION,
    "transactionDate" TIMESTAMP(3) NOT NULL,
    "disclosureDate" TIMESTAMP(3) NOT NULL,
    "disclosureLagDays" INTEGER,
    "sourceUrl" TEXT,
    "dataSource" "DataSource" NOT NULL DEFAULT 'QUIVER_QUANT',

    CONSTRAINT "congressional_trades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insider_activity" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ticker" TEXT NOT NULL,
    "insiderName" TEXT NOT NULL,
    "role" "InsiderRole" NOT NULL,
    "direction" "TradeDirection" NOT NULL,
    "shares" INTEGER NOT NULL,
    "pricePerShare" DOUBLE PRECISION,
    "totalValue" DOUBLE PRECISION,
    "transactionDate" TIMESTAMP(3) NOT NULL,
    "filingDate" TIMESTAMP(3) NOT NULL,
    "isPlanTrade" BOOLEAN,
    "sourceUrl" TEXT,
    "dataSource" "DataSource" NOT NULL DEFAULT 'SEC_EDGAR',

    CONSTRAINT "insider_activity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institutional_holdings" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ticker" TEXT NOT NULL,
    "institutionName" TEXT NOT NULL,
    "sharesHeld" BIGINT NOT NULL,
    "sharesChange" BIGINT,
    "pctChange" DOUBLE PRECISION,
    "marketValue" DOUBLE PRECISION,
    "quarterEndDate" TIMESTAMP(3) NOT NULL,
    "filingDate" TIMESTAMP(3) NOT NULL,
    "isNewPosition" BOOLEAN NOT NULL DEFAULT false,
    "isClosedPosition" BOOLEAN NOT NULL DEFAULT false,
    "sourceUrl" TEXT,
    "dataSource" "DataSource" NOT NULL DEFAULT 'SEC_EDGAR',

    CONSTRAINT "institutional_holdings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pension_flows" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ticker" TEXT NOT NULL,
    "fundName" TEXT NOT NULL,
    "sharesHeld" BIGINT NOT NULL,
    "sharesChange" BIGINT,
    "marketValue" DOUBLE PRECISION,
    "quarterEndDate" TIMESTAMP(3) NOT NULL,
    "filingDate" TIMESTAMP(3) NOT NULL,
    "sourceUrl" TEXT,
    "dataSource" "DataSource" NOT NULL DEFAULT 'SEC_EDGAR',

    CONSTRAINT "pension_flows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "options_flow_events" (
    "id" TEXT NOT NULL,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ticker" TEXT NOT NULL,
    "type" "OptionsFlowType" NOT NULL,
    "optionType" "SignalType" NOT NULL,
    "strike" DOUBLE PRECISION NOT NULL,
    "expiration" TEXT NOT NULL,
    "dte" INTEGER NOT NULL,
    "premium" DOUBLE PRECISION NOT NULL,
    "contractCount" INTEGER NOT NULL,
    "impliedVol" DOUBLE PRECISION,
    "atAsk" BOOLEAN,
    "sentiment" "Sentiment",
    "sourceUrl" TEXT,
    "dataSource" "DataSource" NOT NULL DEFAULT 'UNUSUAL_WHALES',

    CONSTRAINT "options_flow_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dark_pool_prints" (
    "id" TEXT NOT NULL,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ticker" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "shares" INTEGER NOT NULL,
    "totalValue" DOUBLE PRECISION NOT NULL,
    "pctOfDailyVolume" DOUBLE PRECISION,
    "sourceUrl" TEXT,
    "dataSource" "DataSource" NOT NULL DEFAULT 'UNUSUAL_WHALES',

    CONSTRAINT "dark_pool_prints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sector_rotation_snapshots" (
    "id" TEXT NOT NULL,
    "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sector" TEXT NOT NULL,
    "direction" "SectorDirection" NOT NULL,
    "strength" INTEGER NOT NULL,
    "relativeStrength5d" DOUBLE PRECISION,
    "relativeStrength20d" DOUBLE PRECISION,
    "fundFlow5dEstimate" DOUBLE PRECISION,
    "dataSource" "DataSource" NOT NULL DEFAULT 'POLYGON',

    CONSTRAINT "sector_rotation_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "market_mover_snapshots" (
    "id" TEXT NOT NULL,
    "ticker" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "congressionalBias30d" "Sentiment",
    "congressionalBuyCount30d" INTEGER NOT NULL DEFAULT 0,
    "congressionalSellCount30d" INTEGER NOT NULL DEFAULT 0,
    "insiderBias30d" "Sentiment",
    "insiderBuyCount30d" INTEGER NOT NULL DEFAULT 0,
    "insiderSellCount30d" INTEGER NOT NULL DEFAULT 0,
    "insiderNetValue30d" DOUBLE PRECISION,
    "institutionalBias90d" "Sentiment",
    "institutionalNewPositions90d" INTEGER NOT NULL DEFAULT 0,
    "institutionalClosedPositions90d" INTEGER NOT NULL DEFAULT 0,
    "institutionalNetSharesChange90d" BIGINT,
    "pensionBias90d" "Sentiment",
    "unusualCallVolume5d" INTEGER NOT NULL DEFAULT 0,
    "unusualPutVolume5d" INTEGER NOT NULL DEFAULT 0,
    "callPutRatio5d" DOUBLE PRECISION,
    "netPremiumFlow5d" DOUBLE PRECISION,
    "darkPoolPrintCount5d" INTEGER NOT NULL DEFAULT 0,
    "darkPoolNetValue5d" DOUBLE PRECISION,
    "largestPrintPct5d" DOUBLE PRECISION,
    "flowScore" INTEGER,
    "congressScore" INTEGER,
    "institutionalScore" INTEGER,
    "flowConfidence" "ConfidenceLevel",
    "congressConfidence" "ConfidenceLevel",
    "institutionalConfidence" "ConfidenceLevel",
    "overallConfidence" "ConfidenceLevel",

    CONSTRAINT "market_mover_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bubble_snapshots" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "bubbleProbability" INTEGER NOT NULL,
    "valuationScore" INTEGER NOT NULL,
    "technicalScore" INTEGER NOT NULL,
    "sentimentScore" INTEGER NOT NULL,
    "momentumScore" INTEGER NOT NULL,
    "macroScore" INTEGER NOT NULL,
    "fundingScore" INTEGER NOT NULL,
    "cycleStage" "CycleStage" NOT NULL,
    "cycleStageConfidence" INTEGER NOT NULL,
    "topAnalogName" TEXT,
    "topAnalogSimilarity" INTEGER,
    "riskMultiplier" DOUBLE PRECISION NOT NULL,
    "suggestedRiskPct" DOUBLE PRECISION NOT NULL,
    "baselineRiskPct" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "aiNarrative" TEXT,

    CONSTRAINT "bubble_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analog_matches" (
    "id" TEXT NOT NULL,
    "snapshotId" TEXT NOT NULL,
    "historicalAnalogId" TEXT NOT NULL,
    "similarity" INTEGER NOT NULL,
    "valuationSim" INTEGER,
    "technicalSim" INTEGER,
    "sentimentSim" INTEGER,
    "momentumSim" INTEGER,
    "macroSim" INTEGER,
    "matchingFactors" JSONB,
    "divergingFactors" JSONB,
    "analogCycleStage" "CycleStage",
    "forwardReturn1m" DOUBLE PRECISION,
    "forwardReturn3m" DOUBLE PRECISION,
    "forwardReturn12m" DOUBLE PRECISION,

    CONSTRAINT "analog_matches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cycle_events" (
    "id" TEXT NOT NULL,
    "snapshotId" TEXT NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "eventType" "CycleEventType" NOT NULL,
    "fromValue" TEXT,
    "toValue" TEXT,
    "note" TEXT,

    CONSTRAINT "cycle_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "broker_accounts" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "traderId" TEXT NOT NULL,
    "broker" "BrokerName" NOT NULL,
    "status" "BrokerAccountStatus" NOT NULL DEFAULT 'CONNECTED',
    "brokerAccountNumber" TEXT NOT NULL,
    "brokerAccountName" TEXT,
    "brokerUserId" TEXT,
    "brokerEmail" TEXT,
    "isMargined" BOOLEAN NOT NULL DEFAULT true,
    "isIra" BOOLEAN NOT NULL DEFAULT false,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "lastConnectedAt" TIMESTAMP(3),
    "lastErrorAt" TIMESTAMP(3),
    "lastErrorMsg" TEXT,

    CONSTRAINT "broker_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "broker_credentials" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "brokerAccountId" TEXT NOT NULL,
    "encryptedSessionToken" TEXT NOT NULL,
    "encryptedRememberToken" TEXT,
    "sessionTokenExpiresAt" TIMESTAMP(3),
    "rememberTokenExpiresAt" TIMESTAMP(3),

    CONSTRAINT "broker_credentials_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "broker_account_snapshots" (
    "id" TEXT NOT NULL,
    "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "brokerAccountId" TEXT NOT NULL,
    "traderId" TEXT NOT NULL,
    "netLiquidatingValue" DOUBLE PRECISION,
    "totalCash" DOUBLE PRECISION,
    "totalEquity" DOUBLE PRECISION,
    "derivativeBuyingPower" DOUBLE PRECISION,
    "cashBuyingPower" DOUBLE PRECISION,
    "dayTradingBuyingPower" DOUBLE PRECISION,
    "maintenanceExcess" DOUBLE PRECISION,
    "realizedDayGain" DOUBLE PRECISION,
    "unrealizedDayGain" DOUBLE PRECISION,
    "unrealizedGain" DOUBLE PRECISION,
    "netDelta" DOUBLE PRECISION,
    "netGamma" DOUBLE PRECISION,
    "netTheta" DOUBLE PRECISION,
    "netVega" DOUBLE PRECISION,
    "openPositionCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "broker_account_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "broker_orders" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "brokerAccountId" TEXT NOT NULL,
    "signalId" TEXT,
    "executionId" TEXT,
    "brokerOrderId" TEXT NOT NULL,
    "brokerLegIds" TEXT[],
    "ticker" TEXT NOT NULL,
    "orderType" "OrderType" NOT NULL,
    "timeInForce" "TimeInForce" NOT NULL DEFAULT 'DAY',
    "status" "BrokerOrderStatus" NOT NULL DEFAULT 'RECEIVED',
    "submittedAt" TIMESTAMP(3),
    "filledAt" TIMESTAMP(3),
    "filledPrice" DOUBLE PRECISION,
    "filledQty" INTEGER,
    "remainingQty" INTEGER,
    "brokerResponsePayload" JSONB,

    CONSTRAINT "broker_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kill_switch" (
    "id" TEXT NOT NULL DEFAULT 'global',
    "engaged" BOOLEAN NOT NULL DEFAULT false,
    "engagedAt" TIMESTAMP(3),
    "engagedBy" TEXT,
    "reason" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "kill_switch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kill_switch_events" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "engaged" BOOLEAN NOT NULL,
    "triggeredBy" TEXT,
    "reason" TEXT,
    "source" TEXT NOT NULL DEFAULT 'admin_ui',
    "killSwitchId" TEXT NOT NULL DEFAULT 'global',

    CONSTRAINT "kill_switch_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reconciliation_logs" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "brokerAccountId" TEXT,
    "accountsChecked" INTEGER NOT NULL DEFAULT 0,
    "ghostsFound" INTEGER NOT NULL DEFAULT 0,
    "ghostsRepaired" INTEGER NOT NULL DEFAULT 0,
    "phantomsFound" INTEGER NOT NULL DEFAULT 0,
    "driftFound" INTEGER NOT NULL DEFAULT 0,
    "driftRepaired" INTEGER NOT NULL DEFAULT 0,
    "errors" TEXT[],
    "durationMs" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "reconciliation_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "broker_api_logs" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "brokerAccountId" TEXT,
    "broker" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "requestBody" JSONB,
    "responseBody" JSONB,
    "httpStatus" INTEGER,
    "latencyMs" INTEGER NOT NULL,
    "success" BOOLEAN NOT NULL,
    "errorMessage" TEXT,
    "orderId" TEXT,
    "signalId" TEXT,

    CONSTRAINT "broker_api_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trader_risk_configs" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "traderId" TEXT NOT NULL,
    "maxDailyLossUsd" DOUBLE PRECISION NOT NULL DEFAULT 500,
    "maxOpenPositions" INTEGER NOT NULL DEFAULT 10,
    "minBuyingPower" DOUBLE PRECISION NOT NULL DEFAULT 500,
    "blockDuplicates" BOOLEAN NOT NULL DEFAULT true,
    "defaultRiskPct" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "maxRiskPct" DOUBLE PRECISION NOT NULL DEFAULT 2.0,
    "requireLiveConfirm" BOOLEAN NOT NULL DEFAULT true,
    "confirmAboveUsd" DOUBLE PRECISION NOT NULL DEFAULT 200,
    "alertOnFill" BOOLEAN NOT NULL DEFAULT true,
    "alertOnDailyLoss" DOUBLE PRECISION NOT NULL DEFAULT 0.5,

    CONSTRAINT "trader_risk_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mental_edge_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "onboardingCompleted" BOOLEAN NOT NULL DEFAULT false,
    "tradingStyle" "TradingStyle" NOT NULL DEFAULT 'MIXED',
    "mentalEdgeTier" "MentalEdgeTier" NOT NULL DEFAULT 'CORE',
    "biosyncConnected" BOOLEAN NOT NULL DEFAULT false,
    "biosyncSource" TEXT NOT NULL DEFAULT 'NONE',
    "totalScoredTrades" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "mental_edge_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trader_rules" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "category" "RuleCategory" NOT NULL,
    "ruleType" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "unit" TEXT NOT NULL,
    "severity" "RuleSeverity" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "activeSince" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deactivatedAt" TIMESTAMP(3),
    "source" "RuleSource" NOT NULL DEFAULT 'CUSTOM',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "trader_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rule_revisions" (
    "id" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "previousValue" JSONB NOT NULL,
    "newValue" JSONB NOT NULL,
    "reason" TEXT,
    "revisedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rule_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pre_trade_checklists" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "items" JSONB NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pre_trade_checklists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "me_trading_sessions" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "sessionStart" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sessionEnd" TIMESTAMP(3),
    "tradesTaken" INTEGER NOT NULL DEFAULT 0,
    "totalPnl" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "dailyLossLimitHit" BOOLEAN NOT NULL DEFAULT false,
    "maxDrawdownIntraday" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "readinessCheckinId" TEXT,
    "marketEnvironment" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "me_trading_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_checkins" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sleepRating" INTEGER NOT NULL,
    "energyRating" INTEGER NOT NULL,
    "stressRating" INTEGER NOT NULL,
    "focusRating" INTEGER NOT NULL,
    "confidenceRating" INTEGER NOT NULL,
    "emotionalState" TEXT NOT NULL,
    "notes" TEXT,
    "readinessScore" DOUBLE PRECISION NOT NULL,
    "riskLevel" TEXT NOT NULL,
    "bioData" JSONB,

    CONSTRAINT "daily_checkins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mental_edge_trades" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "sessionId" TEXT,
    "executionId" TEXT,
    "signalId" TEXT,
    "openedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMP(3),
    "instrument" TEXT NOT NULL,
    "assetClass" TEXT NOT NULL DEFAULT 'OPTIONS',
    "direction" TEXT NOT NULL,
    "entryPrice" DOUBLE PRECISION NOT NULL,
    "exitPrice" DOUBLE PRECISION,
    "positionSize" DOUBLE PRECISION NOT NULL,
    "positionValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "riskAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "riskPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "accountBalanceAtEntry" DOUBLE PRECISION NOT NULL DEFAULT 25000,
    "stopLossPrice" DOUBLE PRECISION,
    "takeProfitPrice" DOUBLE PRECISION,
    "plannedRiskReward" DOUBLE PRECISION,
    "actualRiskReward" DOUBLE PRECISION,
    "pnl" DOUBLE PRECISION,
    "pnlPercent" DOUBLE PRECISION,
    "outcome" TEXT NOT NULL DEFAULT 'OPEN',
    "checklistCompleted" BOOLEAN NOT NULL DEFAULT false,
    "checklistItemsChecked" INTEGER NOT NULL DEFAULT 0,
    "checklistItemsTotal" INTEGER NOT NULL DEFAULT 0,
    "tradePlanDocumented" BOOLEAN NOT NULL DEFAULT false,
    "tradePlanText" TEXT,
    "confidenceRating" INTEGER,
    "setupGrade" INTEGER,
    "confluenceCount" INTEGER,
    "confluences" JSONB,
    "marketContextGrade" INTEGER,
    "riskRewardGrade" INTEGER,
    "emotionalStateAtEntry" TEXT,
    "journalCompleted" BOOLEAN NOT NULL DEFAULT false,
    "journalCompletedAt" TIMESTAMP(3),
    "journalText" TEXT,
    "postTradeReflection" JSONB,
    "ruleViolations" JSONB,
    "violationCountCritical" INTEGER NOT NULL DEFAULT 0,
    "violationCountMajor" INTEGER NOT NULL DEFAULT 0,
    "violationCountMinor" INTEGER NOT NULL DEFAULT 0,
    "decisionQualityScore" DOUBLE PRECISION,
    "executionQualityScore" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mental_edge_trades_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evening_reflections" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "sessionId" TEXT,
    "date" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "followedProcess" BOOLEAN NOT NULL,
    "emotionalTriggers" TEXT,
    "improvementFocus" TEXT,
    "bestDecision" TEXT,
    "worstDecision" TEXT,
    "overallGrade" INTEGER,
    "notes" TEXT,

    CONSTRAINT "evening_reflections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mental_edge_score_snapshots" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "tradeId" TEXT,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "windowSize" INTEGER NOT NULL DEFAULT 20,
    "disciplineScore" DOUBLE PRECISION NOT NULL,
    "processScore" DOUBLE PRECISION NOT NULL,
    "patienceScore" DOUBLE PRECISION NOT NULL,
    "consistencyScore" DOUBLE PRECISION NOT NULL,
    "behavioralHealthScore" DOUBLE PRECISION NOT NULL,
    "decisionQualityScore" DOUBLE PRECISION NOT NULL,
    "confidenceCalibrationScore" DOUBLE PRECISION,
    "readinessScore" DOUBLE PRECISION,
    "mentalEdgeScore" DOUBLE PRECISION NOT NULL,
    "details" JSONB,
    "scoreWeights" JSONB,

    CONSTRAINT "mental_edge_score_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "behavioral_alerts" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "alertType" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "evidence" JSONB,
    "message" TEXT NOT NULL,
    "recommendation" TEXT,
    "relatedTrades" JSONB,
    "acknowledged" BOOLEAN NOT NULL DEFAULT false,
    "acknowledgedAt" TIMESTAMP(3),
    "dismissed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "behavioral_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coach_memories" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "evidence" JSONB,

    CONSTRAINT "coach_memories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "predictive_risks" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "riskLevel" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "drivers" JSONB,
    "recommendation" TEXT,

    CONSTRAINT "predictive_risks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weekly_reviews" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "weekStart" TIMESTAMP(3) NOT NULL,
    "weekEnd" TIMESTAMP(3) NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tradesTaken" INTEGER NOT NULL DEFAULT 0,
    "totalPnl" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "avgDisciplineScore" DOUBLE PRECISION,
    "avgProcessScore" DOUBLE PRECISION,
    "avgDecisionQuality" DOUBLE PRECISION,
    "scoreDeltas" JSONB,
    "violationsSummary" JSONB,
    "alertsFired" INTEGER NOT NULL DEFAULT 0,
    "patternsDetected" JSONB,
    "focusArea" TEXT,
    "coachSummary" TEXT,
    "streakData" JSONB,

    CONSTRAINT "weekly_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "behavioral_checkins" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "CheckInType" NOT NULL,
    "sessionId" TEXT,
    "emotionalState" "EmotionalState" NOT NULL,
    "confidenceRating" INTEGER NOT NULL,
    "energyLevel" INTEGER NOT NULL,
    "focusLevel" INTEGER NOT NULL,
    "planConfirmed" BOOLEAN,
    "signalId" TEXT,
    "followedPlan" BOOLEAN,
    "executionRating" INTEGER,
    "emotionImpacted" BOOLEAN,
    "notes" TEXT,
    "tradeExecutionId" TEXT,
    "actualOutcome" TEXT,
    "pnl" DECIMAL(65,30),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "behavioral_checkins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tilt_events" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "TiltType" NOT NULL,
    "severity" "TiltSeverity" NOT NULL,
    "sessionId" TEXT,
    "evidenceTradeIds" JSONB NOT NULL,
    "description" TEXT NOT NULL,
    "acknowledgedAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tilt_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coach_sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "mode" "CoachMode" NOT NULL,
    "sessionId" TEXT,
    "contextSnapshot" JSONB NOT NULL,
    "modelId" TEXT NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "response" JSONB NOT NULL,
    "isDeterministicFallback" BOOLEAN NOT NULL DEFAULT false,
    "signalId" TEXT,
    "tradeExecutionId" TEXT,
    "inputFingerprint" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coach_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trade_journal_entries" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionId" TEXT,
    "tradeExecutionId" TEXT,
    "signalId" TEXT,
    "ticker" TEXT NOT NULL,
    "strategy" TEXT,
    "entryPrice" DECIMAL(65,30),
    "exitPrice" DECIMAL(65,30),
    "pnl" DECIMAL(65,30),
    "result" TEXT,
    "preTradeState" JSONB,
    "postTradeState" JSONB,
    "followedPlan" BOOLEAN,
    "executionRating" INTEGER,
    "notes" TEXT,
    "lessons" TEXT,
    "tags" JSONB,
    "coachAnnotation" TEXT,
    "tradeDate" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "trade_journal_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "confidence_calibration_points" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tradeExecutionId" TEXT NOT NULL,
    "ticker" TEXT NOT NULL,
    "statedConfidence" INTEGER NOT NULL,
    "actualOutcome" TEXT NOT NULL,
    "pnl" DECIMAL(65,30) NOT NULL,
    "returnPct" DECIMAL(65,30) NOT NULL,
    "calibrationDelta" DECIMAL(65,30) NOT NULL,
    "tradeDate" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "confidence_calibration_points_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "biosync_devices" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" "BioSyncProvider" NOT NULL,
    "externalUserId" TEXT,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "tokenExpiresAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "biosync_devices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "biometric_readings" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "readingDate" TIMESTAMP(3) NOT NULL,
    "hrv" DECIMAL(65,30),
    "restingHR" DECIMAL(65,30),
    "sleepScore" INTEGER,
    "recoveryScore" INTEGER,
    "strainScore" DECIMAL(65,30),
    "riskAdjustment" INTEGER,
    "readingQuality" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "biometric_readings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "performance_blueprints" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "BlueprintStatus" NOT NULL DEFAULT 'PENDING',
    "executiveSummary" TEXT,
    "strengths" JSONB,
    "improvementAreas" JSONB,
    "recommendedRituals" JSONB,
    "positionSizingGuide" JSONB,
    "optimalTradingWindow" JSONB,
    "rulesPersonalized" JSONB,
    "tradeCountAtGeneration" INTEGER,
    "generatedAt" TIMESTAMP(3),
    "nextRefreshAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "performance_blueprints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mental_edge_replays" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionDate" DATE NOT NULL,
    "timeline" JSONB NOT NULL,
    "sessionSummary" JSONB NOT NULL,
    "coachAnnotations" JSONB NOT NULL,
    "keyMoments" JSONB NOT NULL,
    "buildStatus" TEXT NOT NULL DEFAULT 'COMPLETE',
    "builtAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mental_edge_replays_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mental_edge_alerts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "alertType" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "relatedTiltId" TEXT,
    "relatedSessionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mental_edge_alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trading_sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionDate" DATE NOT NULL,
    "sessionStart" TIMESTAMP(3) NOT NULL,
    "sessionEnd" TIMESTAMP(3),
    "tradeCount" INTEGER NOT NULL DEFAULT 0,
    "winCount" INTEGER NOT NULL DEFAULT 0,
    "lossCount" INTEGER NOT NULL DEFAULT 0,
    "totalPnl" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "disciplineScore" DECIMAL(65,30),
    "behavioralScore" DECIMAL(65,30),
    "tiltEventCount" INTEGER NOT NULL DEFAULT 0,
    "peakRiskLevel" "MentalEdgeRiskLevel" NOT NULL DEFAULT 'GREEN',

    CONSTRAINT "trading_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "section_1256_config" (
    "id" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "section_1256_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tax_year_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "taxYear" INTEGER NOT NULL,
    "filingStatus" "FilingStatus" NOT NULL DEFAULT 'SINGLE',
    "stateCode" TEXT,
    "estimatedOtherIncome" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "priorYearTotalTax" DECIMAL(14,2),
    "priorYearAGI" DECIMAL(14,2),
    "withholdingYTD" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "predictionMarketTreatment" "PredictionMarketTreatment" NOT NULL DEFAULT 'ORDINARY_INCOME',
    "isTraderTaxStatus" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tax_year_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tax_lots" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "taxYearProfileId" TEXT NOT NULL,
    "tradeExecutionId" TEXT,
    "externalTradeId" TEXT,
    "taxYear" INTEGER NOT NULL,
    "ticker" TEXT NOT NULL,
    "normalizedTicker" TEXT NOT NULL,
    "underlyingSymbol" TEXT,
    "accountId" TEXT,
    "broker" TEXT,
    "side" TEXT,
    "assetClass" "TaxAssetClass" NOT NULL,
    "treatment" "TaxTreatment" NOT NULL,
    "status" "ClassificationStatus" NOT NULL DEFAULT 'CLASSIFIED',
    "reviewReason" TEXT,
    "openedAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3) NOT NULL,
    "holdingDays" INTEGER,
    "quantity" DECIMAL(14,4) NOT NULL,
    "proceeds" DECIMAL(14,2) NOT NULL,
    "costBasis" DECIMAL(14,2) NOT NULL,
    "fees" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "realizedGain" DECIMAL(14,2) NOT NULL,
    "gainLongPortion" DECIMAL(14,2),
    "gainShortPortion" DECIMAL(14,2),
    "washSaleStatus" "WashSaleStatus" NOT NULL DEFAULT 'NONE',
    "washSaleNote" TEXT,
    "potentialDisallowedLoss" DECIMAL(14,2),
    "replacementTradeId" TEXT,
    "replacementLotId" TEXT,
    "basisAdjustmentAmount" DECIMAL(14,2),
    "resolutionMethod" "WashSaleResolutionMethod" NOT NULL DEFAULT 'NONE',
    "resolvedAt" TIMESTAMP(3),
    "source" TEXT NOT NULL DEFAULT 'EDGEFLOW',
    "voidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tax_lots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tax_liability_snapshots" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "taxYearProfileId" TEXT NOT NULL,
    "taxYear" INTEGER NOT NULL,
    "shortTermNetGain" DECIMAL(14,2) NOT NULL,
    "longTermNetGain" DECIMAL(14,2) NOT NULL,
    "ordinaryTradingIncome" DECIMAL(14,2) NOT NULL,
    "section1256NetGain" DECIMAL(14,2) NOT NULL,
    "deferredWashSaleLosses" DECIMAL(14,2) NOT NULL,
    "unresolvedTradeCount" INTEGER NOT NULL DEFAULT 0,
    "dataCompleteness" DECIMAL(5,4) NOT NULL,
    "estFederalTax" DECIMAL(14,2) NOT NULL,
    "estStateTax" DECIMAL(14,2) NOT NULL,
    "estTotalTax" DECIMAL(14,2) NOT NULL,
    "effectiveRate" DECIMAL(6,4) NOT NULL,
    "marginalFederalRate" DECIMAL(6,4) NOT NULL,
    "bracketHeadroom" DECIMAL(14,2),
    "safeHarborTarget" DECIMAL(14,2),
    "reservedBalance" DECIMAL(14,2) NOT NULL,
    "fundingGap" DECIMAL(14,2) NOT NULL,
    "healthScore" INTEGER NOT NULL,
    "onTrack" BOOLEAN NOT NULL,
    "triggerType" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tax_liability_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tax_wallet_ledger" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "taxYear" INTEGER NOT NULL,
    "entryType" "LedgerEntryType" NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "relatedLotId" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tax_wallet_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quarterly_payments" (
    "id" TEXT NOT NULL,
    "taxYearProfileId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "quarter" INTEGER NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "projectedAmount" DECIMAL(14,2) NOT NULL,
    "paidAmount" DECIMAL(14,2),
    "paidAt" TIMESTAMP(3),
    "status" "QuarterStatus" NOT NULL DEFAULT 'PROJECTED',

    CONSTRAINT "quarterly_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tax_recommendations" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "taxYear" INTEGER NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "estimatedSavings" DECIMAL(14,2),
    "deadline" TIMESTAMP(3),
    "requiresCpaReview" BOOLEAN NOT NULL DEFAULT true,
    "status" "RecommendationStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tax_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancialAccount" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "FinancialAccountType" NOT NULL,
    "institution" TEXT,
    "mask" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "currentBalance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "balanceAsOf" TIMESTAMP(3),
    "source" "MoneyDataSource" NOT NULL DEFAULT 'MANUAL',
    "externalId" TEXT,
    "invertAmountSign" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinancialAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpendingCategory" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "parentId" TEXT,
    "isDiscretionary" BOOLEAN NOT NULL DEFAULT true,
    "isSpending" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 100,
    "icon" TEXT,
    "colorToken" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "SpendingCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MerchantProfile" (
    "id" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "mcc" TEXT,
    "logoUrl" TEXT,
    "website" TEXT,
    "defaultCategoryId" TEXT,
    "confirmations" INTEGER NOT NULL DEFAULT 0,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MerchantProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MerchantCategoryOverride" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "merchantId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MerchantCategoryOverride_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FinancialTransaction" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "postedAt" DATE NOT NULL,
    "amount" DECIMAL(18,2) NOT NULL,
    "rawDescription" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "merchantId" TEXT,
    "categoryId" TEXT,
    "categorySource" "CategorySource" NOT NULL DEFAULT 'UNCATEGORIZED',
    "confidence" DOUBLE PRECISION,
    "isRecurring" BOOLEAN NOT NULL DEFAULT false,
    "isTransfer" BOOLEAN NOT NULL DEFAULT false,
    "transferPairId" TEXT,
    "excludedFromSpending" BOOLEAN NOT NULL DEFAULT false,
    "source" "MoneyDataSource" NOT NULL,
    "externalId" TEXT,
    "importBatchId" TEXT,
    "dedupeHash" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FinancialTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportBatch" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "source" "MoneyDataSource" NOT NULL,
    "status" "ImportStatus" NOT NULL DEFAULT 'PENDING',
    "filename" TEXT,
    "rowCount" INTEGER NOT NULL DEFAULT 0,
    "importedCount" INTEGER NOT NULL DEFAULT 0,
    "skippedCount" INTEGER NOT NULL DEFAULT 0,
    "errorCount" INTEGER NOT NULL DEFAULT 0,
    "columnMapping" JSONB,
    "errors" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "committedAt" TIMESTAMP(3),
    "revertedAt" TIMESTAMP(3),

    CONSTRAINT "ImportBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpendingSnapshot" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "inflow" DECIMAL(18,2) NOT NULL,
    "outflow" DECIMAL(18,2) NOT NULL,
    "net" DECIMAL(18,2) NOT NULL,
    "savingsRate" DOUBLE PRECISION,
    "discretionaryOutflow" DECIMAL(18,2) NOT NULL,
    "essentialOutflow" DECIMAL(18,2) NOT NULL,
    "transactionCount" INTEGER NOT NULL,
    "byCategory" JSONB NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SpendingSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "beta_applications_traderId_key" ON "beta_applications"("traderId");

-- CreateIndex
CREATE INDEX "beta_session_logs_traderId_idx" ON "beta_session_logs"("traderId");

-- CreateIndex
CREATE INDEX "beta_session_logs_sessionDate_idx" ON "beta_session_logs"("sessionDate");

-- CreateIndex
CREATE UNIQUE INDEX "beta_session_logs_traderId_sessionDate_key" ON "beta_session_logs"("traderId", "sessionDate");

-- CreateIndex
CREATE UNIQUE INDEX "Profile_userId_key" ON "Profile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Profile_username_key" ON "Profile"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Account_userId_key" ON "Account"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Account_stripeCustomerId_key" ON "Account"("stripeCustomerId");

-- CreateIndex
CREATE UNIQUE INDEX "Account_stripeSubscriptionId_key" ON "Account"("stripeSubscriptionId");

-- CreateIndex
CREATE INDEX "Account_plan_idx" ON "Account"("plan");

-- CreateIndex
CREATE INDEX "Account_status_idx" ON "Account"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Order_stripeSessionId_key" ON "Order"("stripeSessionId");

-- CreateIndex
CREATE INDEX "Order_userId_idx" ON "Order"("userId");

-- CreateIndex
CREATE INDEX "Order_status_idx" ON "Order"("status");

-- CreateIndex
CREATE UNIQUE INDEX "webhook_tokens_token_key" ON "webhook_tokens"("token");

-- CreateIndex
CREATE UNIQUE INDEX "signals_idempotencyKey_key" ON "signals"("idempotencyKey");

-- CreateIndex
CREATE INDEX "signals_traderId_idx" ON "signals"("traderId");

-- CreateIndex
CREATE INDEX "signals_ticker_idx" ON "signals"("ticker");

-- CreateIndex
CREATE INDEX "signals_status_idx" ON "signals"("status");

-- CreateIndex
CREATE INDEX "signals_regime_idx" ON "signals"("regime");

-- CreateIndex
CREATE INDEX "signals_grade_idx" ON "signals"("grade");

-- CreateIndex
CREATE INDEX "signals_createdAt_idx" ON "signals"("createdAt");

-- CreateIndex
CREATE INDEX "signals_idempotencyKey_idx" ON "signals"("idempotencyKey");

-- CreateIndex
CREATE INDEX "signal_events_signalId_idx" ON "signal_events"("signalId");

-- CreateIndex
CREATE INDEX "signal_events_eventType_idx" ON "signal_events"("eventType");

-- CreateIndex
CREATE INDEX "signal_events_createdAt_idx" ON "signal_events"("createdAt");

-- CreateIndex
CREATE INDEX "contract_recommendations_signalId_idx" ON "contract_recommendations"("signalId");

-- CreateIndex
CREATE UNIQUE INDEX "contract_recommendations_signalId_profile_key" ON "contract_recommendations"("signalId", "profile");

-- CreateIndex
CREATE INDEX "spread_recommendations_signalId_idx" ON "spread_recommendations"("signalId");

-- CreateIndex
CREATE INDEX "spread_legs_spreadRecommendationId_idx" ON "spread_legs"("spreadRecommendationId");

-- CreateIndex
CREATE UNIQUE INDEX "executions_signalId_key" ON "executions"("signalId");

-- CreateIndex
CREATE INDEX "executions_traderId_idx" ON "executions"("traderId");

-- CreateIndex
CREATE INDEX "executions_status_idx" ON "executions"("status");

-- CreateIndex
CREATE INDEX "executions_executionMode_idx" ON "executions"("executionMode");

-- CreateIndex
CREATE INDEX "executions_createdAt_idx" ON "executions"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "journals_signalId_key" ON "journals"("signalId");

-- CreateIndex
CREATE UNIQUE INDEX "journals_executionId_key" ON "journals"("executionId");

-- CreateIndex
CREATE INDEX "journals_traderId_idx" ON "journals"("traderId");

-- CreateIndex
CREATE INDEX "journals_createdAt_idx" ON "journals"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "mental_edge_scores_signalId_key" ON "mental_edge_scores"("signalId");

-- CreateIndex
CREATE INDEX "mental_edge_scores_traderId_idx" ON "mental_edge_scores"("traderId");

-- CreateIndex
CREATE INDEX "mental_edge_scores_createdAt_idx" ON "mental_edge_scores"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "market_intelligence_signalId_key" ON "market_intelligence"("signalId");

-- CreateIndex
CREATE INDEX "market_intelligence_ticker_idx" ON "market_intelligence"("ticker");

-- CreateIndex
CREATE UNIQUE INDEX "market_snapshots_signalId_key" ON "market_snapshots"("signalId");

-- CreateIndex
CREATE INDEX "notifications_signalId_idx" ON "notifications"("signalId");

-- CreateIndex
CREATE INDEX "notifications_traderId_idx" ON "notifications"("traderId");

-- CreateIndex
CREATE INDEX "notifications_status_idx" ON "notifications"("status");

-- CreateIndex
CREATE UNIQUE INDEX "historical_analogs_name_key" ON "historical_analogs"("name");

-- CreateIndex
CREATE UNIQUE INDEX "webhook_log_idempotencyKey_key" ON "webhook_log"("idempotencyKey");

-- CreateIndex
CREATE INDEX "webhook_log_idempotencyKey_idx" ON "webhook_log"("idempotencyKey");

-- CreateIndex
CREATE INDEX "webhook_log_receivedAt_idx" ON "webhook_log"("receivedAt");

-- CreateIndex
CREATE INDEX "congressional_trades_ticker_idx" ON "congressional_trades"("ticker");

-- CreateIndex
CREATE INDEX "congressional_trades_transactionDate_idx" ON "congressional_trades"("transactionDate");

-- CreateIndex
CREATE INDEX "congressional_trades_representative_idx" ON "congressional_trades"("representative");

-- CreateIndex
CREATE INDEX "insider_activity_ticker_idx" ON "insider_activity"("ticker");

-- CreateIndex
CREATE INDEX "insider_activity_transactionDate_idx" ON "insider_activity"("transactionDate");

-- CreateIndex
CREATE INDEX "institutional_holdings_ticker_idx" ON "institutional_holdings"("ticker");

-- CreateIndex
CREATE INDEX "institutional_holdings_quarterEndDate_idx" ON "institutional_holdings"("quarterEndDate");

-- CreateIndex
CREATE INDEX "institutional_holdings_institutionName_idx" ON "institutional_holdings"("institutionName");

-- CreateIndex
CREATE INDEX "pension_flows_ticker_idx" ON "pension_flows"("ticker");

-- CreateIndex
CREATE INDEX "pension_flows_quarterEndDate_idx" ON "pension_flows"("quarterEndDate");

-- CreateIndex
CREATE INDEX "options_flow_events_ticker_idx" ON "options_flow_events"("ticker");

-- CreateIndex
CREATE INDEX "options_flow_events_detectedAt_idx" ON "options_flow_events"("detectedAt");

-- CreateIndex
CREATE INDEX "options_flow_events_type_idx" ON "options_flow_events"("type");

-- CreateIndex
CREATE INDEX "dark_pool_prints_ticker_idx" ON "dark_pool_prints"("ticker");

-- CreateIndex
CREATE INDEX "dark_pool_prints_detectedAt_idx" ON "dark_pool_prints"("detectedAt");

-- CreateIndex
CREATE INDEX "sector_rotation_snapshots_sector_idx" ON "sector_rotation_snapshots"("sector");

-- CreateIndex
CREATE INDEX "sector_rotation_snapshots_capturedAt_idx" ON "sector_rotation_snapshots"("capturedAt");

-- CreateIndex
CREATE INDEX "market_mover_snapshots_ticker_idx" ON "market_mover_snapshots"("ticker");

-- CreateIndex
CREATE INDEX "market_mover_snapshots_date_idx" ON "market_mover_snapshots"("date");

-- CreateIndex
CREATE UNIQUE INDEX "market_mover_snapshots_ticker_date_key" ON "market_mover_snapshots"("ticker", "date");

-- CreateIndex
CREATE UNIQUE INDEX "bubble_snapshots_date_key" ON "bubble_snapshots"("date");

-- CreateIndex
CREATE INDEX "bubble_snapshots_date_idx" ON "bubble_snapshots"("date");

-- CreateIndex
CREATE INDEX "analog_matches_snapshotId_idx" ON "analog_matches"("snapshotId");

-- CreateIndex
CREATE UNIQUE INDEX "analog_matches_snapshotId_historicalAnalogId_key" ON "analog_matches"("snapshotId", "historicalAnalogId");

-- CreateIndex
CREATE INDEX "cycle_events_snapshotId_idx" ON "cycle_events"("snapshotId");

-- CreateIndex
CREATE INDEX "cycle_events_occurredAt_idx" ON "cycle_events"("occurredAt");

-- CreateIndex
CREATE INDEX "cycle_events_eventType_idx" ON "cycle_events"("eventType");

-- CreateIndex
CREATE INDEX "broker_accounts_traderId_idx" ON "broker_accounts"("traderId");

-- CreateIndex
CREATE INDEX "broker_accounts_broker_idx" ON "broker_accounts"("broker");

-- CreateIndex
CREATE INDEX "broker_accounts_status_idx" ON "broker_accounts"("status");

-- CreateIndex
CREATE UNIQUE INDEX "broker_accounts_traderId_brokerAccountNumber_key" ON "broker_accounts"("traderId", "brokerAccountNumber");

-- CreateIndex
CREATE UNIQUE INDEX "broker_credentials_brokerAccountId_key" ON "broker_credentials"("brokerAccountId");

-- CreateIndex
CREATE INDEX "broker_account_snapshots_brokerAccountId_idx" ON "broker_account_snapshots"("brokerAccountId");

-- CreateIndex
CREATE INDEX "broker_account_snapshots_traderId_idx" ON "broker_account_snapshots"("traderId");

-- CreateIndex
CREATE INDEX "broker_account_snapshots_capturedAt_idx" ON "broker_account_snapshots"("capturedAt");

-- CreateIndex
CREATE INDEX "broker_orders_brokerAccountId_idx" ON "broker_orders"("brokerAccountId");

-- CreateIndex
CREATE INDEX "broker_orders_status_idx" ON "broker_orders"("status");

-- CreateIndex
CREATE INDEX "broker_orders_brokerOrderId_idx" ON "broker_orders"("brokerOrderId");

-- CreateIndex
CREATE INDEX "broker_orders_signalId_idx" ON "broker_orders"("signalId");

-- CreateIndex
CREATE INDEX "kill_switch_events_createdAt_idx" ON "kill_switch_events"("createdAt");

-- CreateIndex
CREATE INDEX "reconciliation_logs_createdAt_idx" ON "reconciliation_logs"("createdAt");

-- CreateIndex
CREATE INDEX "reconciliation_logs_brokerAccountId_idx" ON "reconciliation_logs"("brokerAccountId");

-- CreateIndex
CREATE INDEX "broker_api_logs_brokerAccountId_idx" ON "broker_api_logs"("brokerAccountId");

-- CreateIndex
CREATE INDEX "broker_api_logs_createdAt_idx" ON "broker_api_logs"("createdAt");

-- CreateIndex
CREATE INDEX "broker_api_logs_success_idx" ON "broker_api_logs"("success");

-- CreateIndex
CREATE INDEX "broker_api_logs_orderId_idx" ON "broker_api_logs"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "trader_risk_configs_traderId_key" ON "trader_risk_configs"("traderId");

-- CreateIndex
CREATE UNIQUE INDEX "mental_edge_profiles_userId_key" ON "mental_edge_profiles"("userId");

-- CreateIndex
CREATE INDEX "trader_rules_profileId_idx" ON "trader_rules"("profileId");

-- CreateIndex
CREATE INDEX "trader_rules_ruleType_idx" ON "trader_rules"("ruleType");

-- CreateIndex
CREATE INDEX "trader_rules_active_idx" ON "trader_rules"("active");

-- CreateIndex
CREATE INDEX "rule_revisions_ruleId_idx" ON "rule_revisions"("ruleId");

-- CreateIndex
CREATE INDEX "rule_revisions_profileId_idx" ON "rule_revisions"("profileId");

-- CreateIndex
CREATE INDEX "pre_trade_checklists_profileId_idx" ON "pre_trade_checklists"("profileId");

-- CreateIndex
CREATE INDEX "pre_trade_checklists_active_idx" ON "pre_trade_checklists"("active");

-- CreateIndex
CREATE INDEX "me_trading_sessions_profileId_idx" ON "me_trading_sessions"("profileId");

-- CreateIndex
CREATE INDEX "me_trading_sessions_date_idx" ON "me_trading_sessions"("date");

-- CreateIndex
CREATE UNIQUE INDEX "me_trading_sessions_profileId_date_key" ON "me_trading_sessions"("profileId", "date");

-- CreateIndex
CREATE INDEX "daily_checkins_profileId_idx" ON "daily_checkins"("profileId");

-- CreateIndex
CREATE INDEX "daily_checkins_date_idx" ON "daily_checkins"("date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_checkins_profileId_date_key" ON "daily_checkins"("profileId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "mental_edge_trades_executionId_key" ON "mental_edge_trades"("executionId");

-- CreateIndex
CREATE INDEX "mental_edge_trades_profileId_idx" ON "mental_edge_trades"("profileId");

-- CreateIndex
CREATE INDEX "mental_edge_trades_sessionId_idx" ON "mental_edge_trades"("sessionId");

-- CreateIndex
CREATE INDEX "mental_edge_trades_executionId_idx" ON "mental_edge_trades"("executionId");

-- CreateIndex
CREATE INDEX "mental_edge_trades_openedAt_idx" ON "mental_edge_trades"("openedAt");

-- CreateIndex
CREATE INDEX "evening_reflections_profileId_idx" ON "evening_reflections"("profileId");

-- CreateIndex
CREATE INDEX "evening_reflections_date_idx" ON "evening_reflections"("date");

-- CreateIndex
CREATE INDEX "mental_edge_score_snapshots_profileId_idx" ON "mental_edge_score_snapshots"("profileId");

-- CreateIndex
CREATE INDEX "mental_edge_score_snapshots_computedAt_idx" ON "mental_edge_score_snapshots"("computedAt");

-- CreateIndex
CREATE INDEX "behavioral_alerts_profileId_idx" ON "behavioral_alerts"("profileId");

-- CreateIndex
CREATE INDEX "behavioral_alerts_detectedAt_idx" ON "behavioral_alerts"("detectedAt");

-- CreateIndex
CREATE INDEX "behavioral_alerts_acknowledged_idx" ON "behavioral_alerts"("acknowledged");

-- CreateIndex
CREATE INDEX "coach_memories_profileId_idx" ON "coach_memories"("profileId");

-- CreateIndex
CREATE INDEX "coach_memories_status_idx" ON "coach_memories"("status");

-- CreateIndex
CREATE INDEX "predictive_risks_profileId_idx" ON "predictive_risks"("profileId");

-- CreateIndex
CREATE INDEX "predictive_risks_date_idx" ON "predictive_risks"("date");

-- CreateIndex
CREATE UNIQUE INDEX "predictive_risks_profileId_date_key" ON "predictive_risks"("profileId", "date");

-- CreateIndex
CREATE INDEX "weekly_reviews_profileId_idx" ON "weekly_reviews"("profileId");

-- CreateIndex
CREATE INDEX "weekly_reviews_weekStart_idx" ON "weekly_reviews"("weekStart");

-- CreateIndex
CREATE UNIQUE INDEX "weekly_reviews_profileId_weekStart_key" ON "weekly_reviews"("profileId", "weekStart");

-- CreateIndex
CREATE INDEX "behavioral_checkins_userId_type_idx" ON "behavioral_checkins"("userId", "type");

-- CreateIndex
CREATE INDEX "behavioral_checkins_userId_createdAt_idx" ON "behavioral_checkins"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "behavioral_checkins_signalId_idx" ON "behavioral_checkins"("signalId");

-- CreateIndex
CREATE INDEX "tilt_events_userId_createdAt_idx" ON "tilt_events"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "tilt_events_userId_type_idx" ON "tilt_events"("userId", "type");

-- CreateIndex
CREATE INDEX "coach_sessions_userId_mode_idx" ON "coach_sessions"("userId", "mode");

-- CreateIndex
CREATE INDEX "coach_sessions_userId_createdAt_idx" ON "coach_sessions"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "coach_sessions_inputFingerprint_idx" ON "coach_sessions"("inputFingerprint");

-- CreateIndex
CREATE UNIQUE INDEX "trade_journal_entries_tradeExecutionId_key" ON "trade_journal_entries"("tradeExecutionId");

-- CreateIndex
CREATE INDEX "trade_journal_entries_userId_tradeDate_idx" ON "trade_journal_entries"("userId", "tradeDate");

-- CreateIndex
CREATE INDEX "trade_journal_entries_ticker_idx" ON "trade_journal_entries"("ticker");

-- CreateIndex
CREATE UNIQUE INDEX "confidence_calibration_points_tradeExecutionId_key" ON "confidence_calibration_points"("tradeExecutionId");

-- CreateIndex
CREATE INDEX "confidence_calibration_points_userId_tradeDate_idx" ON "confidence_calibration_points"("userId", "tradeDate");

-- CreateIndex
CREATE UNIQUE INDEX "biosync_devices_userId_key" ON "biosync_devices"("userId");

-- CreateIndex
CREATE INDEX "biosync_devices_userId_idx" ON "biosync_devices"("userId");

-- CreateIndex
CREATE INDEX "biometric_readings_userId_readingDate_idx" ON "biometric_readings"("userId", "readingDate");

-- CreateIndex
CREATE INDEX "biometric_readings_deviceId_idx" ON "biometric_readings"("deviceId");

-- CreateIndex
CREATE UNIQUE INDEX "performance_blueprints_userId_key" ON "performance_blueprints"("userId");

-- CreateIndex
CREATE INDEX "performance_blueprints_userId_idx" ON "performance_blueprints"("userId");

-- CreateIndex
CREATE INDEX "mental_edge_replays_userId_sessionDate_idx" ON "mental_edge_replays"("userId", "sessionDate");

-- CreateIndex
CREATE UNIQUE INDEX "mental_edge_replays_userId_sessionDate_key" ON "mental_edge_replays"("userId", "sessionDate");

-- CreateIndex
CREATE INDEX "mental_edge_alerts_userId_isRead_idx" ON "mental_edge_alerts"("userId", "isRead");

-- CreateIndex
CREATE INDEX "mental_edge_alerts_userId_createdAt_idx" ON "mental_edge_alerts"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "trading_sessions_userId_sessionDate_idx" ON "trading_sessions"("userId", "sessionDate");

-- CreateIndex
CREATE UNIQUE INDEX "trading_sessions_userId_sessionDate_key" ON "trading_sessions"("userId", "sessionDate");

-- CreateIndex
CREATE UNIQUE INDEX "section_1256_config_symbol_key" ON "section_1256_config"("symbol");

-- CreateIndex
CREATE INDEX "tax_year_profiles_userId_idx" ON "tax_year_profiles"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "tax_year_profiles_userId_taxYear_key" ON "tax_year_profiles"("userId", "taxYear");

-- CreateIndex
CREATE UNIQUE INDEX "tax_lots_tradeExecutionId_key" ON "tax_lots"("tradeExecutionId");

-- CreateIndex
CREATE INDEX "tax_lots_userId_taxYear_status_idx" ON "tax_lots"("userId", "taxYear", "status");

-- CreateIndex
CREATE INDEX "tax_lots_userId_normalizedTicker_closedAt_idx" ON "tax_lots"("userId", "normalizedTicker", "closedAt");

-- CreateIndex
CREATE INDEX "tax_liability_snapshots_userId_taxYear_createdAt_idx" ON "tax_liability_snapshots"("userId", "taxYear", "createdAt");

-- CreateIndex
CREATE INDEX "tax_wallet_ledger_userId_taxYear_createdAt_idx" ON "tax_wallet_ledger"("userId", "taxYear", "createdAt");

-- CreateIndex
CREATE INDEX "quarterly_payments_userId_dueDate_idx" ON "quarterly_payments"("userId", "dueDate");

-- CreateIndex
CREATE UNIQUE INDEX "quarterly_payments_taxYearProfileId_quarter_key" ON "quarterly_payments"("taxYearProfileId", "quarter");

-- CreateIndex
CREATE INDEX "tax_recommendations_userId_taxYear_status_idx" ON "tax_recommendations"("userId", "taxYear", "status");

-- CreateIndex
CREATE INDEX "FinancialAccount_userId_isActive_idx" ON "FinancialAccount"("userId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialAccount_source_externalId_key" ON "FinancialAccount"("source", "externalId");

-- CreateIndex
CREATE UNIQUE INDEX "SpendingCategory_slug_key" ON "SpendingCategory"("slug");

-- CreateIndex
CREATE INDEX "SpendingCategory_parentId_sortOrder_idx" ON "SpendingCategory"("parentId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "MerchantProfile_normalizedName_key" ON "MerchantProfile"("normalizedName");

-- CreateIndex
CREATE INDEX "MerchantProfile_defaultCategoryId_idx" ON "MerchantProfile"("defaultCategoryId");

-- CreateIndex
CREATE INDEX "MerchantCategoryOverride_merchantId_idx" ON "MerchantCategoryOverride"("merchantId");

-- CreateIndex
CREATE UNIQUE INDEX "MerchantCategoryOverride_userId_merchantId_key" ON "MerchantCategoryOverride"("userId", "merchantId");

-- CreateIndex
CREATE UNIQUE INDEX "FinancialTransaction_dedupeHash_key" ON "FinancialTransaction"("dedupeHash");

-- CreateIndex
CREATE INDEX "FinancialTransaction_userId_postedAt_idx" ON "FinancialTransaction"("userId", "postedAt");

-- CreateIndex
CREATE INDEX "FinancialTransaction_accountId_postedAt_idx" ON "FinancialTransaction"("accountId", "postedAt");

-- CreateIndex
CREATE INDEX "FinancialTransaction_userId_categoryId_postedAt_idx" ON "FinancialTransaction"("userId", "categoryId", "postedAt");

-- CreateIndex
CREATE INDEX "FinancialTransaction_userId_merchantId_idx" ON "FinancialTransaction"("userId", "merchantId");

-- CreateIndex
CREATE INDEX "FinancialTransaction_importBatchId_idx" ON "FinancialTransaction"("importBatchId");

-- CreateIndex
CREATE INDEX "ImportBatch_userId_createdAt_idx" ON "ImportBatch"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "SpendingSnapshot_userId_periodStart_idx" ON "SpendingSnapshot"("userId", "periodStart");

-- CreateIndex
CREATE UNIQUE INDEX "SpendingSnapshot_userId_periodStart_periodEnd_key" ON "SpendingSnapshot"("userId", "periodStart", "periodEnd");

-- AddForeignKey
ALTER TABLE "beta_applications" ADD CONSTRAINT "beta_applications_traderId_fkey" FOREIGN KEY ("traderId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_tokens" ADD CONSTRAINT "webhook_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "signals" ADD CONSTRAINT "signals_traderId_fkey" FOREIGN KEY ("traderId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "signal_events" ADD CONSTRAINT "signal_events_signalId_fkey" FOREIGN KEY ("signalId") REFERENCES "signals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_recommendations" ADD CONSTRAINT "contract_recommendations_signalId_fkey" FOREIGN KEY ("signalId") REFERENCES "signals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "spread_recommendations" ADD CONSTRAINT "spread_recommendations_signalId_fkey" FOREIGN KEY ("signalId") REFERENCES "signals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "spread_legs" ADD CONSTRAINT "spread_legs_spreadRecommendationId_fkey" FOREIGN KEY ("spreadRecommendationId") REFERENCES "spread_recommendations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "executions" ADD CONSTRAINT "executions_signalId_fkey" FOREIGN KEY ("signalId") REFERENCES "signals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "executions" ADD CONSTRAINT "executions_contractRecommendationId_fkey" FOREIGN KEY ("contractRecommendationId") REFERENCES "contract_recommendations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "executions" ADD CONSTRAINT "executions_traderId_fkey" FOREIGN KEY ("traderId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journals" ADD CONSTRAINT "journals_signalId_fkey" FOREIGN KEY ("signalId") REFERENCES "signals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journals" ADD CONSTRAINT "journals_executionId_fkey" FOREIGN KEY ("executionId") REFERENCES "executions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journals" ADD CONSTRAINT "journals_traderId_fkey" FOREIGN KEY ("traderId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mental_edge_scores" ADD CONSTRAINT "mental_edge_scores_signalId_fkey" FOREIGN KEY ("signalId") REFERENCES "signals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mental_edge_scores" ADD CONSTRAINT "mental_edge_scores_traderId_fkey" FOREIGN KEY ("traderId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trader_dna" ADD CONSTRAINT "trader_dna_traderId_fkey" FOREIGN KEY ("traderId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "market_intelligence" ADD CONSTRAINT "market_intelligence_signalId_fkey" FOREIGN KEY ("signalId") REFERENCES "signals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "market_snapshots" ADD CONSTRAINT "market_snapshots_signalId_fkey" FOREIGN KEY ("signalId") REFERENCES "signals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_signalId_fkey" FOREIGN KEY ("signalId") REFERENCES "signals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_traderId_fkey" FOREIGN KEY ("traderId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analog_matches" ADD CONSTRAINT "analog_matches_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "bubble_snapshots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analog_matches" ADD CONSTRAINT "analog_matches_historicalAnalogId_fkey" FOREIGN KEY ("historicalAnalogId") REFERENCES "historical_analogs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cycle_events" ADD CONSTRAINT "cycle_events_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "bubble_snapshots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broker_accounts" ADD CONSTRAINT "broker_accounts_traderId_fkey" FOREIGN KEY ("traderId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broker_credentials" ADD CONSTRAINT "broker_credentials_brokerAccountId_fkey" FOREIGN KEY ("brokerAccountId") REFERENCES "broker_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broker_account_snapshots" ADD CONSTRAINT "broker_account_snapshots_brokerAccountId_fkey" FOREIGN KEY ("brokerAccountId") REFERENCES "broker_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "broker_orders" ADD CONSTRAINT "broker_orders_brokerAccountId_fkey" FOREIGN KEY ("brokerAccountId") REFERENCES "broker_accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kill_switch_events" ADD CONSTRAINT "kill_switch_events_killSwitchId_fkey" FOREIGN KEY ("killSwitchId") REFERENCES "kill_switch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trader_risk_configs" ADD CONSTRAINT "trader_risk_configs_traderId_fkey" FOREIGN KEY ("traderId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mental_edge_profiles" ADD CONSTRAINT "mental_edge_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trader_rules" ADD CONSTRAINT "trader_rules_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "mental_edge_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rule_revisions" ADD CONSTRAINT "rule_revisions_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "trader_rules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pre_trade_checklists" ADD CONSTRAINT "pre_trade_checklists_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "mental_edge_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "me_trading_sessions" ADD CONSTRAINT "me_trading_sessions_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "mental_edge_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_checkins" ADD CONSTRAINT "daily_checkins_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "mental_edge_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mental_edge_trades" ADD CONSTRAINT "mental_edge_trades_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "mental_edge_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mental_edge_trades" ADD CONSTRAINT "mental_edge_trades_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "me_trading_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evening_reflections" ADD CONSTRAINT "evening_reflections_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "mental_edge_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evening_reflections" ADD CONSTRAINT "evening_reflections_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "me_trading_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mental_edge_score_snapshots" ADD CONSTRAINT "mental_edge_score_snapshots_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "mental_edge_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "behavioral_alerts" ADD CONSTRAINT "behavioral_alerts_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "mental_edge_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coach_memories" ADD CONSTRAINT "coach_memories_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "mental_edge_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "predictive_risks" ADD CONSTRAINT "predictive_risks_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "mental_edge_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weekly_reviews" ADD CONSTRAINT "weekly_reviews_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "mental_edge_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "biometric_readings" ADD CONSTRAINT "biometric_readings_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "biosync_devices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tax_year_profiles" ADD CONSTRAINT "tax_year_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tax_lots" ADD CONSTRAINT "tax_lots_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tax_lots" ADD CONSTRAINT "tax_lots_taxYearProfileId_fkey" FOREIGN KEY ("taxYearProfileId") REFERENCES "tax_year_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tax_lots" ADD CONSTRAINT "tax_lots_tradeExecutionId_fkey" FOREIGN KEY ("tradeExecutionId") REFERENCES "executions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tax_liability_snapshots" ADD CONSTRAINT "tax_liability_snapshots_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tax_liability_snapshots" ADD CONSTRAINT "tax_liability_snapshots_taxYearProfileId_fkey" FOREIGN KEY ("taxYearProfileId") REFERENCES "tax_year_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tax_wallet_ledger" ADD CONSTRAINT "tax_wallet_ledger_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quarterly_payments" ADD CONSTRAINT "quarterly_payments_taxYearProfileId_fkey" FOREIGN KEY ("taxYearProfileId") REFERENCES "tax_year_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quarterly_payments" ADD CONSTRAINT "quarterly_payments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tax_recommendations" ADD CONSTRAINT "tax_recommendations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialAccount" ADD CONSTRAINT "FinancialAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpendingCategory" ADD CONSTRAINT "SpendingCategory_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "SpendingCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MerchantProfile" ADD CONSTRAINT "MerchantProfile_defaultCategoryId_fkey" FOREIGN KEY ("defaultCategoryId") REFERENCES "SpendingCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MerchantCategoryOverride" ADD CONSTRAINT "MerchantCategoryOverride_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MerchantCategoryOverride" ADD CONSTRAINT "MerchantCategoryOverride_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "MerchantProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MerchantCategoryOverride" ADD CONSTRAINT "MerchantCategoryOverride_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "SpendingCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "FinancialAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "MerchantProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "SpendingCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialTransaction" ADD CONSTRAINT "FinancialTransaction_importBatchId_fkey" FOREIGN KEY ("importBatchId") REFERENCES "ImportBatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportBatch" ADD CONSTRAINT "ImportBatch_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImportBatch" ADD CONSTRAINT "ImportBatch_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "FinancialAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpendingSnapshot" ADD CONSTRAINT "SpendingSnapshot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
