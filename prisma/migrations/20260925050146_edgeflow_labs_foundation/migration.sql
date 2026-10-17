-- CreateTable
CREATE TABLE "labs_products" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "tier" TEXT NOT NULL,
    "pricingModel" TEXT NOT NULL,
    "priceOnetime" INTEGER,
    "priceMonthly" INTEGER,
    "whopProductId" TEXT,
    "stripePriceId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "features" JSONB NOT NULL,
    "platforms" JSONB NOT NULL,
    "metadata" JSONB,

    CONSTRAINT "labs_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "labs_licenses" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3),
    "whopOrderId" TEXT,
    "stripeSubId" TEXT,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "labs_licenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "labs_downloads" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "fileSlug" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT '1.0.0',
    "ip" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "labs_downloads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "whop_webhook_events" (
    "id" TEXT NOT NULL,
    "whopEventId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "processingStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "processedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "rawPayload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "whop_webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "labs_products_slug_key" ON "labs_products"("slug");

-- CreateIndex
CREATE INDEX "labs_licenses_userId_idx" ON "labs_licenses"("userId");

-- CreateIndex
CREATE INDEX "labs_licenses_status_idx" ON "labs_licenses"("status");

-- CreateIndex
CREATE UNIQUE INDEX "labs_licenses_userId_productId_key" ON "labs_licenses"("userId", "productId");

-- CreateIndex
CREATE INDEX "labs_downloads_userId_productId_idx" ON "labs_downloads"("userId", "productId");

-- CreateIndex
CREATE INDEX "labs_downloads_createdAt_idx" ON "labs_downloads"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "whop_webhook_events_whopEventId_key" ON "whop_webhook_events"("whopEventId");

-- CreateIndex
CREATE INDEX "whop_webhook_events_whopEventId_idx" ON "whop_webhook_events"("whopEventId");

-- CreateIndex
CREATE INDEX "whop_webhook_events_processingStatus_idx" ON "whop_webhook_events"("processingStatus");

-- AddForeignKey
ALTER TABLE "labs_licenses" ADD CONSTRAINT "labs_licenses_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "labs_licenses" ADD CONSTRAINT "labs_licenses_productId_fkey" FOREIGN KEY ("productId") REFERENCES "labs_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "labs_downloads" ADD CONSTRAINT "labs_downloads_productId_fkey" FOREIGN KEY ("productId") REFERENCES "labs_products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
