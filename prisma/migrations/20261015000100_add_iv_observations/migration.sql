CREATE TABLE "IVObservation" (
  "id" TEXT NOT NULL,
  "ticker" TEXT NOT NULL,
  "iv" DOUBLE PRECISION NOT NULL,
  "observedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "sessionDate" DATE NOT NULL,
  "expiration" TEXT NOT NULL,
  "environment" TEXT NOT NULL,
  "method" TEXT NOT NULL DEFAULT 'ATM_CALL_30D_V1',
  CONSTRAINT "IVObservation_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "IVObservation_iv_positive" CHECK ("iv" > 0)
);
CREATE UNIQUE INDEX "IVObservation_ticker_sessionDate_environment_method_key" ON "IVObservation"("ticker", "sessionDate", "environment", "method");
CREATE INDEX "IVObservation_ticker_environment_method_observedAt_idx" ON "IVObservation"("ticker", "environment", "method", "observedAt");
