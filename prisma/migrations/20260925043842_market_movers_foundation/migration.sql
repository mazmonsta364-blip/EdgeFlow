/*
  Warnings:

  - A unique constraint covering the columns `[stripeCustomerId]` on the table `users` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "notifications" ALTER COLUMN "signalId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "stripeCustomerId" TEXT;

-- CreateTable
CREATE TABLE "add_on_products" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "stripePriceId" TEXT NOT NULL,
    "stripePriceIdTest" TEXT,
    "priceMonthly" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "features" JSONB NOT NULL,

    CONSTRAINT "add_on_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_add_on_subscriptions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "stripeSubscriptionId" TEXT NOT NULL,
    "stripeCustomerId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "currentPeriodStart" TIMESTAMP(3) NOT NULL,
    "currentPeriodEnd" TIMESTAMP(3) NOT NULL,
    "cancelAtPeriodEnd" BOOLEAN NOT NULL DEFAULT false,
    "gracePeriodEnd" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_add_on_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stripe_webhook_events" (
    "id" TEXT NOT NULL,
    "stripeEventId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "processingStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "processedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "rawPayload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stripe_webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "market_mover_signals" (
    "id" TEXT NOT NULL,
    "ticker" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "overallScore" INTEGER NOT NULL,
    "sourceBreakdown" JSONB NOT NULL,
    "signalType" TEXT NOT NULL,
    "confidence" TEXT NOT NULL,
    "dataWindowDays" INTEGER NOT NULL DEFAULT 7,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "market_mover_signals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "market_mover_watchlist" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ticker" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "market_mover_watchlist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "market_mover_alert_rules" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ticker" TEXT NOT NULL,
    "condition" TEXT NOT NULL,
    "threshold" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "cooldownMin" INTEGER NOT NULL DEFAULT 240,
    "lastFiredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "market_mover_alert_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "market_mover_alert_events" (
    "id" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ticker" TEXT NOT NULL,
    "triggeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "signalScore" INTEGER,
    "direction" TEXT,
    "delivered" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "market_mover_alert_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "add_on_products_slug_key" ON "add_on_products"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "user_add_on_subscriptions_stripeSubscriptionId_key" ON "user_add_on_subscriptions"("stripeSubscriptionId");

-- CreateIndex
CREATE INDEX "user_add_on_subscriptions_userId_idx" ON "user_add_on_subscriptions"("userId");

-- CreateIndex
CREATE INDEX "user_add_on_subscriptions_stripeSubscriptionId_idx" ON "user_add_on_subscriptions"("stripeSubscriptionId");

-- CreateIndex
CREATE INDEX "user_add_on_subscriptions_status_idx" ON "user_add_on_subscriptions"("status");

-- CreateIndex
CREATE UNIQUE INDEX "stripe_webhook_events_stripeEventId_key" ON "stripe_webhook_events"("stripeEventId");

-- CreateIndex
CREATE INDEX "stripe_webhook_events_stripeEventId_idx" ON "stripe_webhook_events"("stripeEventId");

-- CreateIndex
CREATE INDEX "stripe_webhook_events_processingStatus_idx" ON "stripe_webhook_events"("processingStatus");

-- CreateIndex
CREATE INDEX "stripe_webhook_events_type_idx" ON "stripe_webhook_events"("type");

-- CreateIndex
CREATE INDEX "market_mover_signals_ticker_createdAt_idx" ON "market_mover_signals"("ticker", "createdAt");

-- CreateIndex
CREATE INDEX "market_mover_signals_overallScore_idx" ON "market_mover_signals"("overallScore");

-- CreateIndex
CREATE INDEX "market_mover_signals_createdAt_idx" ON "market_mover_signals"("createdAt");

-- CreateIndex
CREATE INDEX "market_mover_watchlist_userId_idx" ON "market_mover_watchlist"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "market_mover_watchlist_userId_ticker_key" ON "market_mover_watchlist"("userId", "ticker");

-- CreateIndex
CREATE INDEX "market_mover_alert_rules_userId_idx" ON "market_mover_alert_rules"("userId");

-- CreateIndex
CREATE INDEX "market_mover_alert_rules_ticker_isActive_idx" ON "market_mover_alert_rules"("ticker", "isActive");

-- CreateIndex
CREATE INDEX "market_mover_alert_events_ruleId_idx" ON "market_mover_alert_events"("ruleId");

-- CreateIndex
CREATE INDEX "market_mover_alert_events_userId_triggeredAt_idx" ON "market_mover_alert_events"("userId", "triggeredAt");

-- CreateIndex
CREATE UNIQUE INDEX "users_stripeCustomerId_key" ON "users"("stripeCustomerId");

-- AddForeignKey
ALTER TABLE "user_add_on_subscriptions" ADD CONSTRAINT "user_add_on_subscriptions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_add_on_subscriptions" ADD CONSTRAINT "user_add_on_subscriptions_productId_fkey" FOREIGN KEY ("productId") REFERENCES "add_on_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "market_mover_watchlist" ADD CONSTRAINT "market_mover_watchlist_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "market_mover_alert_rules" ADD CONSTRAINT "market_mover_alert_rules_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "market_mover_alert_events" ADD CONSTRAINT "market_mover_alert_events_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "market_mover_alert_rules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "market_mover_alert_events" ADD CONSTRAINT "market_mover_alert_events_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
