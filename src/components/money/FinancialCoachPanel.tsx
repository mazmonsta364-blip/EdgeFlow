"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchWithSupabaseAuth } from "@/lib/supabase/auth-fetch";

type Severity = "INFO" | "NOTABLE" | "ATTENTION";

interface Insight {
  kind: string;
  dependency: string;
  severity: Severity;
  headline: string;
  facts: Record<string, string | number>;
}

interface CoachResponse {
  period: { start: string; end: string };
  narration: string;
  narrationSource: "model" | "fallback";
  insights: Insight[];
  suppressed: Array<{ kind: string; dependency: string; reason: string }>;
  dataQuality: {
    uncategorizedShare: number;
    hasIncome: boolean;
    hasPriorPeriod: boolean;
    hasRecurring: boolean;
    isThin: boolean;
    categoryClaimsAllowed: boolean;
  };
}

const severityStyle: Record<Severity, string> = {
  ATTENTION: "border-l-2 border-amber-500/70 pl-3",
  NOTABLE: "border-l-2 border-sky-500/70 pl-3",
  INFO: "border-l-2 border-neutral-700 pl-3",
};

export function FinancialCoachPanel({ start, end }: { start?: string; end?: string }) {
  const [data, setData] = useState<CoachResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showGaps, setShowGaps] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = start && end ? `?start=${start}&end=${end}` : "";
      const response = await fetchWithSupabaseAuth(`/api/money/coach${params}`);
      if (!response.ok) throw new Error("Could not load your summary.");
      setData(await response.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your summary.");
    } finally {
      setLoading(false);
    }
  }, [start, end]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div
        className="h-40 animate-pulse rounded-xl border border-neutral-800 bg-neutral-900/60"
        aria-busy="true"
        aria-label="Loading your summary"
      />
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-900/60 bg-red-950/40 p-4">
        <p className="text-sm text-red-200">{error}</p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-3 rounded-lg bg-red-900/60 px-3 py-1.5 text-sm text-red-100 transition hover:bg-red-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!data || (data.insights.length === 0 && data.suppressed.length === 0)) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-800 bg-neutral-900/30 p-8 text-center">
        <p className="text-sm font-medium text-neutral-200">Nothing to report yet</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-neutral-500">
          Import a couple of months of history and this fills in.
        </p>
      </div>
    );
  }

  const dataQualityInsights = data.insights.filter((insight) => insight.kind === "DATA_QUALITY");
  const realInsights = data.insights.filter((insight) => insight.kind !== "DATA_QUALITY");

  return (
    <section className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-medium text-white">What changed</h2>
          <p className="mt-1 text-xs text-neutral-500">
            Deterministic financial insights with optional guarded narration.
          </p>
        </div>
        <span className="rounded-md border border-neutral-800 px-2 py-1 text-[10px] uppercase tracking-wide text-neutral-500">
          {data.narrationSource}
        </span>
      </div>

      {data.narration && (
        <p className="mt-3 text-sm leading-relaxed text-neutral-300">{data.narration}</p>
      )}

      {realInsights.length > 0 && (
        <ul className="mt-4 space-y-3">
          {realInsights.map((insight, index) => (
            <li
              key={`${insight.kind}-${index}`}
              className={`text-sm text-neutral-300 ${severityStyle[insight.severity]}`}
            >
              {insight.headline}
            </li>
          ))}
        </ul>
      )}

      {dataQualityInsights.map((insight, index) => (
        <div
          key={`data-quality-${index}`}
          className="mt-4 rounded-lg border border-amber-900/50 bg-amber-950/25 p-3"
        >
          <p className="text-sm text-amber-100">{insight.headline}</p>
          {!data.dataQuality.categoryClaimsAllowed && (
            <a
              href="/money/review"
              className="mt-2 inline-block text-xs text-amber-200 underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              Review uncategorized transactions
            </a>
          )}
        </div>
      ))}

      {data.suppressed.length > 0 && (
        <div className="mt-4 border-t border-neutral-800 pt-3">
          <button
            type="button"
            onClick={() => setShowGaps((value) => !value)}
            aria-expanded={showGaps}
            className="text-xs text-neutral-500 underline-offset-2 hover:text-neutral-300 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            {showGaps
              ? "Hide what I can't tell you yet"
              : `${data.suppressed.length} things I can't tell you yet`}
          </button>

          {showGaps && (
            <ul className="mt-2 space-y-1.5">
              {data.suppressed.map((item, index) => (
                <li key={`${item.kind}-${index}`} className="text-xs leading-relaxed text-neutral-500">
                  {item.reason}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
