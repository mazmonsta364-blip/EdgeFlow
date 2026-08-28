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

-- CreateIndex
CREATE INDEX "behavioral_checkins_userId_type_idx" ON "behavioral_checkins"("userId", "type");
CREATE INDEX "behavioral_checkins_userId_createdAt_idx" ON "behavioral_checkins"("userId", "createdAt");
CREATE INDEX "behavioral_checkins_signalId_idx" ON "behavioral_checkins"("signalId");
CREATE INDEX "tilt_events_userId_createdAt_idx" ON "tilt_events"("userId", "createdAt");
CREATE INDEX "tilt_events_userId_type_idx" ON "tilt_events"("userId", "type");
CREATE INDEX "coach_sessions_userId_mode_idx" ON "coach_sessions"("userId", "mode");
CREATE INDEX "coach_sessions_userId_createdAt_idx" ON "coach_sessions"("userId", "createdAt");
CREATE INDEX "coach_sessions_inputFingerprint_idx" ON "coach_sessions"("inputFingerprint");
CREATE UNIQUE INDEX "trade_journal_entries_tradeExecutionId_key" ON "trade_journal_entries"("tradeExecutionId");
CREATE INDEX "trade_journal_entries_userId_tradeDate_idx" ON "trade_journal_entries"("userId", "tradeDate");
CREATE INDEX "trade_journal_entries_ticker_idx" ON "trade_journal_entries"("ticker");
CREATE UNIQUE INDEX "confidence_calibration_points_tradeExecutionId_key" ON "confidence_calibration_points"("tradeExecutionId");
CREATE INDEX "confidence_calibration_points_userId_tradeDate_idx" ON "confidence_calibration_points"("userId", "tradeDate");
CREATE UNIQUE INDEX "biosync_devices_userId_key" ON "biosync_devices"("userId");
CREATE INDEX "biosync_devices_userId_idx" ON "biosync_devices"("userId");
CREATE INDEX "biometric_readings_userId_readingDate_idx" ON "biometric_readings"("userId", "readingDate");
CREATE INDEX "biometric_readings_deviceId_idx" ON "biometric_readings"("deviceId");
CREATE UNIQUE INDEX "performance_blueprints_userId_key" ON "performance_blueprints"("userId");
CREATE INDEX "performance_blueprints_userId_idx" ON "performance_blueprints"("userId");
CREATE UNIQUE INDEX "mental_edge_replays_userId_sessionDate_key" ON "mental_edge_replays"("userId", "sessionDate");
CREATE INDEX "mental_edge_replays_userId_sessionDate_idx" ON "mental_edge_replays"("userId", "sessionDate");
CREATE INDEX "mental_edge_alerts_userId_isRead_idx" ON "mental_edge_alerts"("userId", "isRead");
CREATE INDEX "mental_edge_alerts_userId_createdAt_idx" ON "mental_edge_alerts"("userId", "createdAt");
CREATE UNIQUE INDEX "trading_sessions_userId_sessionDate_key" ON "trading_sessions"("userId", "sessionDate");
CREATE INDEX "trading_sessions_userId_sessionDate_idx" ON "trading_sessions"("userId", "sessionDate");

-- AddForeignKey
ALTER TABLE "biometric_readings" ADD CONSTRAINT "biometric_readings_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "biosync_devices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "trader_dna"
ADD COLUMN "dominantTiltType" "TiltType",
ADD COLUMN "optimalSessionStart" TEXT,
ADD COLUMN "optimalSessionEnd" TEXT,
ADD COLUMN "avgWinConfidence" DECIMAL(65,30),
ADD COLUMN "avgLossConfidence" DECIMAL(65,30),
ADD COLUMN "bestDayOfWeek" TEXT,
ADD COLUMN "worstDayOfWeek" TEXT,
ADD COLUMN "patternSummary" JSONB,
ADD COLUMN "generatedAt" TIMESTAMP(3),
ADD COLUMN "tradeCountAtGeneration" INTEGER;
