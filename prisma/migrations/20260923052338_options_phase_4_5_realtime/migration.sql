-- AlterTable
ALTER TABLE "contract_recommendations" ADD COLUMN     "liquidityOk" BOOLEAN,
ADD COLUMN     "mid" DOUBLE PRECISION,
ADD COLUMN     "reasoning" JSONB,
ADD COLUMN     "selectorScore" INTEGER,
ADD COLUMN     "tier" TEXT,
ADD COLUMN     "warnings" JSONB;

-- AlterTable
ALTER TABLE "executions" ADD COLUMN     "replayViewed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "replayViewedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "market_snapshots" ADD COLUMN     "breadthScore" INTEGER,
ADD COLUMN     "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "data" JSONB DEFAULT '{}',
ADD COLUMN     "marketRegime" TEXT,
ADD COLUMN     "putCallRatio" DOUBLE PRECISION,
ADD COLUMN     "vixIvr" DOUBLE PRECISION,
ADD COLUMN     "vixLevel" DOUBLE PRECISION,
ALTER COLUMN "signalId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "body" TEXT,
ADD COLUMN     "data" JSONB,
ADD COLUMN     "isRead" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "title" TEXT;

-- AlterTable
ALTER TABLE "signals" ADD COLUMN     "feedPublishedAt" TIMESTAMP(3),
ADD COLUMN     "firstViewedAt" TIMESTAMP(3),
ADD COLUMN     "notificationStatus" TEXT DEFAULT 'PENDING';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "notificationPreferences" JSONB DEFAULT '{}';

-- CreateTable
CREATE TABLE "push_subscriptions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "p256dhKey" TEXT NOT NULL,
    "authKey" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "push_subscriptions_endpoint_key" ON "push_subscriptions"("endpoint");

-- CreateIndex
CREATE INDEX "push_subscriptions_userId_idx" ON "push_subscriptions"("userId");

-- CreateIndex
CREATE INDEX "market_snapshots_capturedAt_idx" ON "market_snapshots"("capturedAt");

-- AddForeignKey
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
