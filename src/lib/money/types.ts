export type Cents = number;
export type IsoDate = string;

export type DataSource = "MANUAL" | "CSV" | "PLAID" | "INTERNAL";

export type CategorySource =
  | "RULE"
  | "MERCHANT_MAP"
  | "USER_OVERRIDE"
  | "AI"
  | "UNCATEGORIZED";

export interface ParsedTransaction {
  rowNumber: number;
  accountId: string;
  postedOn: IsoDate;
  amountCents: Cents;
  rawDescription: string;
  normalizedName: string;
  sourceCategory?: string;
  ordinal: number;
  dedupeHash: string;
}

export interface RowError {
  rowNumber: number;
  field: string;
  message: string;
  raw?: string;
}

export interface TransferCandidate {
  id: string;
  accountId: string;
  postedOn: IsoDate;
  amountCents: Cents;
  normalizedName: string;
}

export interface SummaryTransaction {
  id: string;
  accountId: string;
  postedOn: IsoDate;
  amountCents: Cents;
  normalizedName: string;
  merchantId: string | null;
  merchantDisplayName: string | null;
  categoryId: string | null;
  categorySlug: string | null;
  categoryName: string | null;
  isDiscretionary: boolean | null;
  isSpendingCategory: boolean;
  isTransfer: boolean;
  excludedFromSpending: boolean;
}

export interface DateRange {
  start: IsoDate;
  end: IsoDate;
}

export interface CategoryBreakdown {
  categoryId: string | null;
  slug: string | null;
  name: string;
  isDiscretionary: boolean;
  outflow: number;
  share: number;
  transactionCount: number;
}

export interface MerchantBreakdown {
  merchantId: string | null;
  displayName: string;
  outflow: number;
  transactionCount: number;
}

export interface SpendingPeriodSummary {
  period: {
    start: IsoDate;
    end: IsoDate;
    days: number;
  };
  totals: {
    inflow: number;
    outflow: number;
    net: number;
    savingsRate: number | null;
    transactionCount: number;
  };
  discretionary: { outflow: number; share: number };
  essential: { outflow: number; share: number };
  uncategorized: { outflow: number; share: number; transactionCount: number };
  byCategory: CategoryBreakdown[];
  topMerchants: MerchantBreakdown[];
  taxReserve: { contributed: number } | null;
  coverage: {
    accountCount: number;
    earliestTransaction: IsoDate | null;
    latestTransaction: IsoDate | null;
    isThin: boolean;
  };
  meta: {
    generatedAt: string;
    excludedTransfers: number;
    excludedByUser: number;
    excludedNonSpendingCategory: number;
  };
}
