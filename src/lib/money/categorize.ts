import { AMBIGUOUS_MERCHANTS, matchMcc, matchMerchantRule } from "./rules";
import type { CategorySource } from "./types";

export interface CategorizableTransaction {
  id: string;
  normalizedName: string;
  mcc?: string | null;
  merchantId?: string | null;
  isTransfer?: boolean;
}

export interface MerchantProfileLite {
  id: string;
  normalizedName: string;
  defaultCategoryId: string | null;
  isVerified: boolean;
}

export interface CategorizationDeps {
  categoryIdBySlug: Map<string, string>;
  userOverrides: Map<string, string>;
  merchants: Map<string, MerchantProfileLite>;
  classifyUnknown?: (names: string[]) => Promise<Map<string, string>>;
}

export interface CategorizationOptions {
  disableAi?: boolean;
  maxAiMerchants?: number;
}

export interface CategorizedTransaction {
  id: string;
  categoryId: string | null;
  categorySource: CategorySource;
  confidence: number | null;
  needsReview: boolean;
}

export interface CategorizationResult {
  transactions: CategorizedTransaction[];
  learnedMerchants: Array<{ normalizedName: string; categoryId: string }>;
  stats: Record<CategorySource | "aiCalls", number>;
}

export async function categorizeTransactions(
  transactions: CategorizableTransaction[],
  deps: CategorizationDeps,
  options: CategorizationOptions = {},
): Promise<CategorizationResult> {
  const results = new Map<string, CategorizedTransaction>();
  const stats: CategorizationResult["stats"] = {
    RULE: 0,
    MERCHANT_MAP: 0,
    USER_OVERRIDE: 0,
    AI: 0,
    UNCATEGORIZED: 0,
    aiCalls: 0,
  };
  const unresolved: CategorizableTransaction[] = [];

  for (const transaction of transactions) {
    if (transaction.isTransfer) {
      results.set(transaction.id, {
        id: transaction.id,
        categoryId: deps.categoryIdBySlug.get("transfer") ?? null,
        categorySource: "RULE",
        confidence: 1,
        needsReview: false,
      });
      stats.RULE++;
      continue;
    }

    const name = transaction.normalizedName;
    const override = deps.userOverrides.get(name);
    if (override) {
      results.set(transaction.id, {
        id: transaction.id,
        categoryId: override,
        categorySource: "USER_OVERRIDE",
        confidence: 1,
        needsReview: false,
      });
      stats.USER_OVERRIDE++;
      continue;
    }

    const mcc = matchMcc(transaction.mcc);
    if (mcc) {
      const categoryId = deps.categoryIdBySlug.get(mcc.slug);
      if (categoryId) {
        results.set(transaction.id, {
          id: transaction.id,
          categoryId,
          categorySource: "RULE",
          confidence: mcc.confidence,
          needsReview: false,
        });
        stats.RULE++;
        continue;
      }
    }

    const profile = deps.merchants.get(name);
    if (profile?.isVerified && profile.defaultCategoryId) {
      results.set(transaction.id, {
        id: transaction.id,
        categoryId: profile.defaultCategoryId,
        categorySource: "MERCHANT_MAP",
        confidence: 0.9,
        needsReview: false,
      });
      stats.MERCHANT_MAP++;
      continue;
    }

    const rule = matchMerchantRule(name);
    if (rule) {
      const categoryId = deps.categoryIdBySlug.get(rule.slug);
      if (categoryId) {
        results.set(transaction.id, {
          id: transaction.id,
          categoryId,
          categorySource: "RULE",
          confidence: rule.confidence,
          needsReview: rule.needsReview,
        });
        stats.RULE++;
        continue;
      }
    }

    if (profile?.defaultCategoryId) {
      results.set(transaction.id, {
        id: transaction.id,
        categoryId: profile.defaultCategoryId,
        categorySource: "MERCHANT_MAP",
        confidence: 0.7,
        needsReview: false,
      });
      stats.MERCHANT_MAP++;
      continue;
    }

    unresolved.push(transaction);
  }

  const learnedMerchants: CategorizationResult["learnedMerchants"] = [];
  const uniqueNames = [...new Set(unresolved.map((transaction) => transaction.normalizedName))]
    .filter((name) => name.length > 0 && !AMBIGUOUS_MERCHANTS.has(name));

  let aiMap = new Map<string, string>();
  if (!options.disableAi && deps.classifyUnknown && uniqueNames.length > 0) {
    const batch = uniqueNames.slice(0, options.maxAiMerchants ?? 100);
    try {
      aiMap = await deps.classifyUnknown(batch);
      stats.aiCalls = batch.length;
    } catch {
      aiMap = new Map();
    }
  }

  for (const transaction of unresolved) {
    const slug = aiMap.get(transaction.normalizedName);
    const categoryId = slug ? deps.categoryIdBySlug.get(slug) : undefined;
    if (categoryId) {
      results.set(transaction.id, {
        id: transaction.id,
        categoryId,
        categorySource: "AI",
        confidence: 0.6,
        needsReview: true,
      });
      stats.AI++;
      if (!learnedMerchants.some((merchant) => merchant.normalizedName === transaction.normalizedName)) {
        learnedMerchants.push({ normalizedName: transaction.normalizedName, categoryId });
      }
      continue;
    }

    results.set(transaction.id, {
      id: transaction.id,
      categoryId: null,
      categorySource: "UNCATEGORIZED",
      confidence: null,
      needsReview: true,
    });
    stats.UNCATEGORIZED++;
  }

  return {
    transactions: transactions.map((transaction) => results.get(transaction.id)!),
    learnedMerchants,
    stats,
  };
}
