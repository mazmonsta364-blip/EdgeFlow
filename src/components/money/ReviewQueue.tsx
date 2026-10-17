"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchWithSupabaseAuth } from "@/lib/supabase/auth-fetch";

interface ReviewTransaction {
  id: string;
  postedOn: string;
  amount: number;
  description: string;
  rawDescription: string;
  categoryId: string | null;
  categoryName: string | null;
  categorySource: string;
  confidence: number | null;
  account: string;
}

interface Category {
  id: string;
  slug: string;
  name: string;
  parentId: string | null;
  isSpending: boolean;
  sortOrder: number;
}

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function ReviewQueue() {
  const [transactions, setTransactions] = useState<ReviewTransaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (cursor?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const [txResponse, catResponse] = await Promise.all([
        fetchWithSupabaseAuth(`/api/money/transactions?needsReview=true${cursor ? `&cursor=${cursor}` : ""}`),
        categories.length ? Promise.resolve(null) : fetchWithSupabaseAuth("/api/money/categories"),
      ]);

      const txPayload = await txResponse.json();
      if (!txResponse.ok) throw new Error(txPayload.error ?? "Could not load review queue.");

      if (catResponse) {
        const catPayload = await catResponse.json();
        if (!catResponse.ok) throw new Error(catPayload.error ?? "Could not load categories.");
        setCategories(catPayload.categories ?? []);
      }

      setTransactions((current) =>
        cursor ? [...current, ...(txPayload.transactions ?? [])] : txPayload.transactions ?? [],
      );
      setNextCursor(txPayload.nextCursor ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load review queue.");
    } finally {
      setLoading(false);
    }
  }, [categories.length]);

  useEffect(() => {
    void load(null);
  }, [load]);

  const selectableCategories = useMemo(
    () => categories.filter((category) => category.isSpending && category.slug !== "uncategorized"),
    [categories],
  );

  async function assignCategory(transactionId: string, categoryId: string) {
    if (!categoryId) return;
    setSavingId(transactionId);
    setMessage(null);
    setError(null);
    try {
      const response = await fetchWithSupabaseAuth(`/api/money/transactions/${transactionId}/category`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Could not update category.");

      setTransactions((current) => current.filter((transaction) => transaction.id !== transactionId));
      setMessage(
        payload.updated > 1
          ? `Updated ${payload.updated} matching transactions from this merchant.`
          : "Updated this transaction.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update category.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-white">Review Transactions</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Sort low-confidence and uncategorized rows. Merchant matches update together.
          </p>
        </div>
        <a href="/money" className="rounded-lg border border-neutral-800 px-3 py-2 text-sm text-neutral-300 hover:text-white">
          Back to Money
        </a>
      </div>

      {message && <p className="mt-4 rounded-lg border border-emerald-900/50 bg-emerald-950/30 p-3 text-sm text-emerald-100">{message}</p>}
      {error && <p className="mt-4 rounded-lg border border-red-900/50 bg-red-950/40 p-3 text-sm text-red-200">{error}</p>}

      {loading && transactions.length === 0 && (
        <div className="mt-5 h-32 animate-pulse rounded-lg bg-neutral-950" />
      )}

      {!loading && transactions.length === 0 && (
        <div className="mt-5 rounded-lg border border-dashed border-neutral-800 p-8 text-center">
          <p className="text-sm font-medium text-neutral-200">No review items</p>
          <p className="mt-1 text-sm text-neutral-500">New ambiguous merchants will appear here after import.</p>
        </div>
      )}

      {transactions.length > 0 && (
        <div className="mt-5 overflow-hidden rounded-lg border border-neutral-800">
          <div className="grid grid-cols-[1fr_120px_220px] gap-3 border-b border-neutral-800 bg-neutral-950 px-4 py-2 text-xs uppercase tracking-wide text-neutral-500">
            <span>Transaction</span>
            <span className="text-right">Amount</span>
            <span>Category</span>
          </div>
          <ul className="divide-y divide-neutral-800">
            {transactions.map((transaction) => (
              <li key={transaction.id} className="grid grid-cols-[1fr_120px_220px] gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-neutral-200">{transaction.description}</div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-neutral-500">
                    <span>{transaction.postedOn}</span>
                    <span>{transaction.account}</span>
                    <span>{transaction.categoryName ?? "Uncategorized"}</span>
                    {transaction.confidence !== null && <span>{Math.round(transaction.confidence * 100)}% confidence</span>}
                  </div>
                </div>
                <div className={transaction.amount < 0 ? "text-right text-sm tabular-nums text-rose-300" : "text-right text-sm tabular-nums text-emerald-300"}>
                  {money.format(transaction.amount)}
                </div>
                <select
                  value=""
                  disabled={savingId === transaction.id}
                  onChange={(event) => void assignCategory(transaction.id, event.target.value)}
                  className="h-10 rounded-lg border border-neutral-800 bg-neutral-950 px-3 text-sm text-white disabled:opacity-50"
                >
                  <option value="">Choose category</option>
                  {selectableCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        </div>
      )}

      {nextCursor && (
        <button
          type="button"
          onClick={() => void load(nextCursor)}
          disabled={loading}
          className="mt-4 rounded-lg bg-neutral-800 px-4 py-2 text-sm font-medium text-neutral-200 disabled:opacity-50"
        >
          Load more
        </button>
      )}
    </section>
  );
}
