"use client";

import { useCallback, useEffect, useState } from "react";
import { FinancialCoachPanel } from "./FinancialCoachPanel";
import { HealthScorePanel } from "./HealthScorePanel";
import { ImportWizard } from "./ImportWizard";
import { RecurringPanel } from "./RecurringPanel";
import { SpendingTimeline } from "./SpendingTimeline";
import { fetchWithSupabaseAuth } from "@/lib/supabase/auth-fetch";

interface Summary {
  period: { start: string; end: string };
  totals: { inflow: number; outflow: number; net: number; savingsRate: number | null; transactionCount: number };
  discretionary: { outflow: number; share: number };
  essential: { outflow: number; share: number };
  uncategorized: { outflow: number; share: number; transactionCount: number };
  byCategory: Array<{ categoryId: string | null; name: string; isDiscretionary: boolean; outflow: number; share: number; transactionCount: number }>;
  topMerchants: Array<{ merchantId: string | null; displayName: string; outflow: number; transactionCount: number }>;
  taxReserve: { contributed: number } | null;
  coverage: { accountCount: number; isThin: boolean };
  meta: { excludedTransfers: number; excludedByUser: number; excludedNonSpendingCategory: number };
}

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function currentMonth() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

export function MoneyDashboard() {
  const [range, setRange] = useState(currentMonth);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    fetchWithSupabaseAuth(`/api/money/summary?start=${range.start}&end=${range.end}`)
      .then((response) => response.json())
      .then((data) => setSummary(data.error ? null : data))
      .catch(() => setSummary(null))
      .finally(() => setLoading(false));
  }, [range]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <main className="min-h-screen bg-[#081020] p-6 text-white">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-emerald-400">EdgeFlow Financial</p>
            <h1 className="mt-1 text-2xl font-semibold">Money Intelligence</h1>
            <p className="mt-1 text-sm text-neutral-400">Import spending, categorize merchants, and catch recurring charges.</p>
          </div>
          <a href="/tax" className="rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-neutral-300 hover:text-white">Tax Wallet</a>
        </header>

        {loading && <div className="grid gap-4 sm:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-neutral-900" />)}</div>}

        {summary && !loading && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Card label="Money in" value={dollars.format(summary.totals.inflow)} tone="good" />
              <Card label="Money out" value={dollars.format(summary.totals.outflow)} tone="bad" />
              <Card label="Net" value={dollars.format(summary.totals.net)} tone={summary.totals.net >= 0 ? "good" : "bad"} />
              <Card label="Discretionary" value={dollars.format(summary.discretionary.outflow)} detail={`${Math.round(summary.discretionary.share * 100)}% of spend`} />
              {summary.taxReserve && <Card label="Tax reserve" value={dollars.format(summary.taxReserve.contributed)} detail="From Tax Wallet" />}
            </div>

            {summary.coverage.isThin && (
              <div className="rounded-xl border border-amber-900/50 bg-amber-950/30 p-4 text-sm text-amber-100">
                Thin data: only {summary.totals.transactionCount} transactions in this period. Import more history before trusting trends.
              </div>
            )}

            <SpendingTimeline selectedStart={range.start} selectedEnd={range.end} onSelect={setRange} />

            <HealthScorePanel start={range.start} end={range.end} />

            <FinancialCoachPanel start={range.start} end={range.end} />

            <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
              <CategoryPanel summary={summary} />
              <RecurringPanel />
            </div>
          </>
        )}

        {!summary && !loading && (
          <div className="rounded-xl border border-dashed border-neutral-800 bg-neutral-900/30 p-8 text-center text-sm text-neutral-400">
            Create an account and import a CSV statement to start Money Intelligence.
          </div>
        )}

        <ImportWizard onImported={load} />
      </div>
    </main>
  );
}

function Card({ label, value, detail, tone = "neutral" }: { label: string; value: string; detail?: string; tone?: "good" | "bad" | "neutral" }) {
  const color = tone === "good" ? "text-emerald-400" : tone === "bad" ? "text-rose-400" : "text-white";
  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
      <div className="text-xs uppercase tracking-wide text-neutral-500">{label}</div>
      <div className={`mt-1 text-2xl font-semibold tabular-nums ${color}`}>{value}</div>
      {detail && <div className="mt-1 text-xs text-neutral-500">{detail}</div>}
    </div>
  );
}

function CategoryPanel({ summary }: { summary: Summary }) {
  const categories = summary.byCategory.filter((category) => category.outflow > 0);
  const max = Math.max(1, ...categories.map((category) => category.outflow));
  return (
    <section className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
      <h2 className="mb-4 text-sm font-medium">Where it went</h2>
      <div className="space-y-3">
        {categories.length === 0 && <p className="text-sm text-neutral-500">No categorized spending yet.</p>}
        {categories.map((category) => (
          <div key={category.categoryId ?? "uncategorized"}>
            <div className="mb-1 flex justify-between gap-4 text-sm">
              <span className="text-neutral-300">{category.name}</span>
              <span className="tabular-nums text-neutral-400">{dollars.format(category.outflow)}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-neutral-800">
              <div className={category.categoryId ? "h-full rounded-full bg-emerald-500" : "h-full rounded-full bg-neutral-600"} style={{ width: `${Math.max(2, (category.outflow / max) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
