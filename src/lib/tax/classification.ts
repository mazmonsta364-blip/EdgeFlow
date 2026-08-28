import { Prisma } from "@prisma/client";
import type {
  ClassificationStatus,
  PredictionMarketTreatment,
  TaxAssetClass,
  TaxTreatment,
} from "@prisma/client";

export type NormalizedInstrumentType =
  | "EQUITY"
  | "EQUITY_OPTION"
  | "INDEX_OPTION"
  | "FUTURE"
  | "FUTURE_OPTION"
  | "CRYPTO"
  | "PREDICTION_MARKET"
  | "UNKNOWN";

export interface TaxExecutionInput {
  executionId: string;
  userId: string;
  accountId?: string;
  broker?: string;
  symbol: string;
  underlyingSymbol?: string;
  instrumentType: NormalizedInstrumentType;
  openedAt: Date | null;
  closedAt: Date;
  quantity: number;
  costBasis: number;
  proceeds: number;
  fees?: number;
  side?: "LONG" | "SHORT";
  contractMetadata?: {
    isFuturesProduct?: boolean;
    isBroadBasedIndex?: boolean;
    multiplier?: number;
    expiration?: string;
  };
  externalTradeId?: string;
}

const SEED_1256_SYMBOLS = [
  "SPX",
  "SPXW",
  "XSP",
  "NDX",
  "NDXP",
  "RUT",
  "RUTW",
  "VIX",
  "VIXW",
] as const;

export const SECTION_1256_SEED = SEED_1256_SYMBOLS.map(symbol => ({
  symbol,
  description: "Broad-based index option (seeded TW-1.1)",
}));

let cache1256: { symbols: Set<string>; loadedAt: number } | null = null;
const CACHE_TTL_MS = 5 * 60_000;
const WASH_WINDOW_MS = 30 * 86_400_000;
const MISSING_OPEN_DATE =
  "Opening date is missing. Defaulted to short-term (conservative) pending review; long-term treatment requires a verified holding period.";

async function getPrisma() {
  const { prisma } = await import("@/lib/db/client");
  return prisma;
}

interface ResolvedClassification {
  assetClass: TaxAssetClass;
  treatment: TaxTreatment;
  status: ClassificationStatus;
  reviewReason: string | null;
}

export function normalizeTickerForTax(raw: string): string {
  return raw.trim().replace(/^[/^]/, "").toUpperCase();
}

export async function getSection1256Symbols(): Promise<Set<string>> {
  if (cache1256 && Date.now() - cache1256.loadedAt < CACHE_TTL_MS) {
    return cache1256.symbols;
  }

  try {
    const prisma = await getPrisma();
    const rows = await prisma.section1256Config.findMany({
      where: { active: true },
      select: { symbol: true },
    });
    const symbols = rows.length
      ? new Set(rows.map(row => row.symbol.toUpperCase()))
      : new Set<string>(SEED_1256_SYMBOLS);
    cache1256 = { symbols, loadedAt: Date.now() };
    return symbols;
  } catch {
    return new Set<string>(SEED_1256_SYMBOLS);
  }
}

export async function resolveClassification(
  input: TaxExecutionInput,
  pmTreatment: PredictionMarketTreatment
): Promise<ResolvedClassification> {
  const meta = input.contractMetadata ?? {};
  const normalized = normalizeTickerForTax(input.symbol);
  const lookupSymbol = input.underlyingSymbol
    ? normalizeTickerForTax(input.underlyingSymbol)
    : normalized;

  const isFuturesType =
    input.instrumentType === "FUTURE" || input.instrumentType === "FUTURE_OPTION";
  if (isFuturesType || meta.isFuturesProduct === true) {
    return classified("FUTURE_1256", "SIXTY_FORTY");
  }

  if (input.symbol.trim().startsWith("/")) {
    return {
      assetClass: "OTHER",
      treatment: shortOrLong(input),
      status: "UNRESOLVED",
      reviewReason:
        "Symbol has futures prefix '/' but instrument type and broker metadata do not confirm a futures product. Defaulted to standard treatment pending review.",
    };
  }

  if (input.instrumentType === "INDEX_OPTION" || input.instrumentType === "EQUITY_OPTION") {
    const allowlist = await getSection1256Symbols();
    const isBroadBased = meta.isBroadBasedIndex === true || allowlist.has(lookupSymbol);
    if (isBroadBased) return classified("INDEX_OPTION_1256", "SIXTY_FORTY");
    return {
      assetClass: "EQUITY_OPTION",
      treatment: shortOrLong(input),
      status: input.openedAt ? "CLASSIFIED" : "UNRESOLVED",
      reviewReason: input.openedAt ? null : MISSING_OPEN_DATE,
    };
  }

  if (input.instrumentType === "PREDICTION_MARKET") {
    if (pmTreatment === "CPA_MANAGED") {
      return {
        assetClass: "PREDICTION_MARKET",
        treatment: "ORDINARY_INCOME",
        status: "CPA_PENDING",
        reviewReason:
          "Prediction-market treatment is CPA-managed for this tax year. Included in reports, excluded from finalized projections until confirmed.",
      };
    }
    if (pmTreatment === "CAPITAL_GAIN") {
      return {
        assetClass: "PREDICTION_MARKET",
        treatment: shortOrLong(input),
        status: input.openedAt ? "CLASSIFIED" : "UNRESOLVED",
        reviewReason: input.openedAt ? null : MISSING_OPEN_DATE,
      };
    }
    return classified("PREDICTION_MARKET", "ORDINARY_INCOME");
  }

  if (input.instrumentType === "EQUITY" || input.instrumentType === "CRYPTO") {
    return {
      assetClass: input.instrumentType === "EQUITY" ? "EQUITY" : "CRYPTO",
      treatment: shortOrLong(input),
      status: input.openedAt ? "CLASSIFIED" : "UNRESOLVED",
      reviewReason: input.openedAt ? null : MISSING_OPEN_DATE,
    };
  }

  return {
    assetClass: "OTHER",
    treatment: shortOrLong(input),
    status: "UNRESOLVED",
    reviewReason: `Unknown instrument type "${input.instrumentType}". Defaulted to standard treatment pending review.`,
  };
}

export function isLongTerm(openedAt: Date, closedAt: Date): boolean {
  const oneYearLater = new Date(openedAt);
  oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);
  return closedAt > oneYearLater;
}

export function holdingDays(openedAt: Date, closedAt: Date): number {
  return Math.max(0, Math.floor((closedAt.getTime() - openedAt.getTime()) / 86_400_000));
}

export interface WashSaleResult {
  flagged: boolean;
  potentialDisallowedLoss: number;
  replacementTradeId?: string;
  note?: string;
}

export async function detectWashSale(params: {
  userId: string;
  normalizedTicker: string;
  assetClass: TaxAssetClass;
  realizedGain: number;
  closedAt: Date;
  excludeExecutionId?: string;
}): Promise<WashSaleResult> {
  const { userId, normalizedTicker, assetClass, realizedGain, closedAt } = params;

  if (realizedGain >= 0) return notFlagged();
  if (assetClass === "FUTURE_1256" || assetClass === "INDEX_OPTION_1256") return notFlagged();
  if (assetClass === "PREDICTION_MARKET") return notFlagged();
  if (assetClass === "CRYPTO") return notFlagged();

  const windowStart = new Date(closedAt.getTime() - WASH_WINDOW_MS);
  const windowEnd = new Date(closedAt.getTime() + WASH_WINDOW_MS);
  const prisma = await getPrisma();
  const replacement = await prisma.tradeExecution.findFirst({
    where: {
      traderId: userId,
      id: params.excludeExecutionId ? { not: params.excludeExecutionId } : undefined,
      entryTime: { gte: windowStart, lte: windowEnd },
      ticker: normalizedTicker,
    },
    select: { id: true },
  });

  if (!replacement) return notFlagged();

  return {
    flagged: true,
    potentialDisallowedLoss: Math.abs(realizedGain),
    replacementTradeId: replacement.id,
    note:
      `Replacement acquisition within 30 days (execution ${replacement.id}). ` +
      "Loss conservatively excluded from estimated deductible losses; no basis adjustment applied in TW-1.",
  };
}

export async function classifyClosedTrade(input: TaxExecutionInput) {
  const taxYear = input.closedAt.getFullYear();
  const prisma = await getPrisma();
  const profile = await prisma.taxYearProfile.upsert({
    where: { userId_taxYear: { userId: input.userId, taxYear } },
    create: { userId: input.userId, taxYear },
    update: {},
  });
  const normalizedTicker = normalizeTickerForTax(input.symbol);
  const resolved = await resolveClassification(input, profile.predictionMarketTreatment);
  const fees = input.fees ?? 0;
  const realizedGain = round2(input.proceeds - input.costBasis - fees);
  const wash = await detectWashSale({
    userId: input.userId,
    normalizedTicker,
    assetClass: resolved.assetClass,
    realizedGain,
    closedAt: input.closedAt,
    excludeExecutionId: input.executionId,
  });
  const is1256 = resolved.treatment === "SIXTY_FORTY";

  try {
    const lot = await prisma.taxLot.create({
      data: {
        userId: input.userId,
        taxYearProfileId: profile.id,
        tradeExecutionId: input.executionId,
        externalTradeId: input.externalTradeId ?? null,
        taxYear,
        ticker: input.symbol,
        normalizedTicker,
        underlyingSymbol: input.underlyingSymbol ?? null,
        accountId: input.accountId ?? null,
        broker: input.broker ?? null,
        side: input.side ?? null,
        assetClass: resolved.assetClass,
        treatment: resolved.treatment,
        status: resolved.status,
        reviewReason: resolved.reviewReason,
        openedAt: input.openedAt,
        closedAt: input.closedAt,
        holdingDays: input.openedAt ? holdingDays(input.openedAt, input.closedAt) : null,
        quantity: new Prisma.Decimal(input.quantity),
        proceeds: new Prisma.Decimal(round2(input.proceeds)),
        costBasis: new Prisma.Decimal(round2(input.costBasis)),
        fees: new Prisma.Decimal(round2(fees)),
        realizedGain: new Prisma.Decimal(realizedGain),
        gainLongPortion: is1256 ? new Prisma.Decimal(round2(realizedGain * 0.6)) : null,
        gainShortPortion: is1256 ? new Prisma.Decimal(round2(realizedGain * 0.4)) : null,
        washSaleStatus: wash.flagged ? "FLAGGED" : "NONE",
        washSaleNote: wash.note ?? null,
        potentialDisallowedLoss: wash.flagged
          ? new Prisma.Decimal(wash.potentialDisallowedLoss)
          : null,
        replacementTradeId: wash.replacementTradeId ?? null,
        resolutionMethod: wash.flagged ? "CONSERVATIVE_EXCLUSION" : "NONE",
        source: "EDGEFLOW",
      },
    });
    return { lot, created: true as const };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const existing = await prisma.taxLot.findUnique({
        where: { tradeExecutionId: input.executionId },
      });
      return { lot: existing, created: false as const };
    }
    throw error;
  }
}

export async function reclassifyExecution(input: TaxExecutionInput) {
  const prisma = await getPrisma();
  await prisma.taxLot.deleteMany({ where: { tradeExecutionId: input.executionId } });
  return classifyClosedTrade(input);
}

export async function voidExecutionTaxLot(executionId: string) {
  const prisma = await getPrisma();
  return prisma.taxLot.updateMany({
    where: { tradeExecutionId: executionId, voidedAt: null },
    data: { status: "VOIDED", voidedAt: new Date() },
  });
}

function classified(assetClass: TaxAssetClass, treatment: TaxTreatment): ResolvedClassification {
  return { assetClass, treatment, status: "CLASSIFIED", reviewReason: null };
}

function shortOrLong(input: TaxExecutionInput): TaxTreatment {
  if (!input.openedAt) return "SHORT_TERM";
  return isLongTerm(input.openedAt, input.closedAt) ? "LONG_TERM" : "SHORT_TERM";
}

function notFlagged(): WashSaleResult {
  return { flagged: false, potentialDisallowedLoss: 0 };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
