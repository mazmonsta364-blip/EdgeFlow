"use client";

import { useCallback, useEffect, useState } from "react";

import { fetchWithSupabaseAuth } from "@/lib/supabase/auth-fetch";

export interface DateRange {
  start: string;
  end: string;
}

interface TimelinePeriod {
  period: {
    start: string;
    end?: string;
    startDate?: string;
    endDate?: string;
    month?: string;
    label: string;
  };
  inflow: number;
  outflow: number;
  net: number;
  savingsRate: number | null;
  discretionary?: number;
  essential?: number;
  transactionCount: number;
  isCurrent?: boolean;
  isLive: boolean;
}

interface TimelineSummary {
  totalInflow: number;
  totalOutflow: number;
  totalNet: number;
  avgSavingsRate: number | null;
  monthCount: number;
}

interface TimelineResponse {
  months: number;
  timeline: TimelinePeriod[];
  summary: TimelineSummary;
}

interface SpendingTimelineProps {
  months?: number;
  onRangeChange?: (range: DateRange) => void;
  activeRange?: DateRange | null;
  selectedStart?: string;
  selectedEnd?: string;
  onSelect?: (range: DateRange) => void;
}

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function pct(value: number | null): string {
  if (value === null) return "-";
  return `${Math.round(value * 100)}%`;
}

function getRange(period: TimelinePeriod): DateRange {
  return {
    start: period.period.startDate ?? period.period.start,
    end: period.period.endDate ?? period.period.end ?? period.period.start,
  };
}

function SpendingTimeline({
  months = 12,
  onRangeChange,
  activeRange,
  selectedStart,
  selectedEnd,
  onSelect,
}: SpendingTimelineProps) {
  const [data, setData] = useState<TimelineResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const selectedRange = activeRange ?? (selectedStart && selectedEnd ? { start: selectedStart, end: selectedEnd } : null);
  const handleRangeChange = onRangeChange ?? onSelect;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchWithSupabaseAuth(`/api/money/timeline?months=${months}`);
      if (!response.ok) throw new Error("Could not load timeline.");
      setData(await response.json());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load timeline.");
    } finally {
      setLoading(false);
    }
  }, [months]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div
        className="h-44 animate-pulse rounded-xl border border-neutral-800 bg-neutral-900/60"
        aria-busy="true"
        aria-label="Loading timeline"
      />
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-900/60 bg-red-950/40 p-4">
        <p className="text-sm text-red-200">{error}</p>
        <button type="button" onClick={() => void load()} className="mt-2 text-xs text-red-300 underline-offset-2 hover:underline">
          Try again
        </button>
      </div>
    );
  }

  if (!data || data.timeline.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-800 bg-neutral-900/30 p-6 text-center">
        <p className="text-sm text-neutral-500">Import at least one month of history to see your timeline.</p>
      </div>
    );
  }

  const { timeline, summary } = data;
  const maxValue = Math.max(1, ...timeline.map((period) => Math.max(period.inflow, period.outflow)));

  function isSelected(period: TimelinePeriod): boolean {
    if (!selectedRange) return false;
    const range = getRange(period);
    return selectedRange.start === range.start && selectedRange.end === range.end;
  }

  function handleSelect(period: TimelinePeriod) {
    handleRangeChange?.(getRange(period));
  }

  return (
    <section className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-sm font-medium text-white">Monthly overview</h2>
        <p className="text-xs text-neutral-500">
          {summary.monthCount} {summary.monthCount === 1 ? "month" : "months"} - click to drill in
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3 text-center">
        <div>
          <p className="text-xs text-neutral-500">Total in</p>
          <p className="text-sm tabular-nums text-emerald-400">{currency.format(summary.totalInflow)}</p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">Total out</p>
          <p className="text-sm tabular-nums text-neutral-300">{currency.format(summary.totalOutflow)}</p>
        </div>
        <div>
          <p className="text-xs text-neutral-500">Avg saved</p>
          <p className={`text-sm tabular-nums ${(summary.avgSavingsRate ?? 0) >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
            {pct(summary.avgSavingsRate)}
          </p>
        </div>
      </div>

      <div className="flex items-end gap-1" style={{ height: 100 }}>
        {timeline.map((period) => {
          const inflowHeight = (period.inflow / maxValue) * 100;
          const outflowHeight = (period.outflow / maxValue) * 100;
          const selected = isSelected(period);
          const positive = period.net >= 0;

          return (
            <button
              key={period.period.month ?? period.period.start}
              type="button"
              onClick={() => handleSelect(period)}
              aria-pressed={selected}
              aria-label={`${period.period.label}: ${currency.format(period.outflow)} spent`}
              className={`group relative flex h-full flex-1 flex-col items-center gap-0.5 rounded-sm transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                selected ? "opacity-100" : selectedRange ? "opacity-50 hover:opacity-100" : "hover:opacity-80"
              }`}
            >
              <div className="flex w-full flex-1 items-end gap-px">
                <div
                  className={`flex-1 rounded-t-sm transition-colors ${selected ? "bg-emerald-400" : "bg-emerald-600/70 group-hover:bg-emerald-500"}`}
                  style={{ height: `${Math.max(period.inflow ? 2 : 0, inflowHeight)}%` }}
                />
                <div
                  className={`flex-1 rounded-t-sm transition-colors ${
                    period.isLive
                      ? "bg-sky-600/70 group-hover:bg-sky-500"
                      : selected
                        ? "bg-neutral-400"
                        : "bg-neutral-600/70 group-hover:bg-neutral-500"
                  }`}
                  style={{ height: `${Math.max(period.outflow ? 2 : 0, outflowHeight)}%` }}
                />
              </div>

              <div
                className="pointer-events-none absolute bottom-full z-10 mb-2 hidden rounded-lg border border-neutral-700 bg-neutral-900 p-2 text-xs shadow-xl group-hover:block"
                style={{ minWidth: 130, left: "50%", transform: "translateX(-50%)" }}
              >
                <p className="font-medium text-neutral-200">
                  {period.period.label}
                  {period.isLive && <span className="ml-1 text-sky-400">live</span>}
                </p>
                <p className="mt-1 text-emerald-400">In: {currency.format(period.inflow)}</p>
                <p className="text-neutral-400">Out: {currency.format(period.outflow)}</p>
                <p className={positive ? "text-emerald-400" : "text-rose-400"}>Net: {currency.format(period.net)}</p>
                <p className="text-neutral-500">Saved: {pct(period.savingsRate)}</p>
                <p className="text-neutral-600">{period.transactionCount} transactions</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex gap-1">
        {timeline.map((period) => (
          <div
            key={period.period.month ?? period.period.start}
            className={`flex-1 truncate text-center text-[10px] transition-colors ${
              isSelected(period) ? "text-neutral-300" : "text-neutral-600"
            }`}
          >
            {period.period.label.split(" ")[0]}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-4 border-t border-neutral-800 pt-2 text-xs text-neutral-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-emerald-600/70" /> Money in
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-neutral-600/70" /> Money out
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-sky-600/70" /> Current month (live)
        </span>
      </div>
    </section>
  );
}

export { SpendingTimeline };
export default SpendingTimeline;
