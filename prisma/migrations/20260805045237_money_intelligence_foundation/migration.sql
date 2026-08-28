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

-- CreateTable
CREATE TABLE "MoneyAssumptions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "savingsApy" DOUBLE PRECISION NOT NULL DEFAULT 0.04,
    "etfAnnualReturn" DOUBLE PRECISION NOT NULL DEFAULT 0.07,
    "debtApr" DOUBLE PRECISION NOT NULL DEFAULT 0.22,
    "inflationRate" DOUBLE PRECISION NOT NULL DEFAULT 0.03,
    "horizonsYears" INTEGER[] DEFAULT ARRAY[1, 5, 10, 20]::INTEGER[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MoneyAssumptions_pkey" PRIMARY KEY ("id")
);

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

-- CreateIndex
CREATE UNIQUE INDEX "MoneyAssumptions_userId_key" ON "MoneyAssumptions"("userId");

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

-- AddForeignKey
ALTER TABLE "MoneyAssumptions" ADD CONSTRAINT "MoneyAssumptions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
