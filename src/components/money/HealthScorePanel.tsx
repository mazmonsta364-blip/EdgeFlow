"use client";

import { useCallback, useEffect, useState } from "react";

import { fetchWithSupabaseAuth } from "@/lib/supabase/auth-fetch";

type HealthBand = "CRITICAL" | "AT_RISK" | "BUILDING" | "HEALTHY" | "OPTIMIZED";

interface SubScore {
  key: string;
  label: string;
  score: number;
  band: HealthBand;
  primaryAction: string;
  rationale: string;
}

interface HealthScore {
  composite: number;
  band: HealthBand;
  subScores: SubScore[];
  suppressed: Array<{ key: string; label: string; reason: string }>;
  isInsufficient: boolean;
  insufficientReason: string | null;
}

const BAND_COLOR: Record<HealthBand, string> = {
  CRITICAL: "text-rose-400",
  AT_RISK: "text-amber-400",
  BUILDING: "text-yellow-300",
  HEALTHY: "text-emerald-400",
  OPTIMIZED: "text-emerald-300",
};

const BAND_RING: Record<HealthBand, string> = {
  CRITICAL: "ring-rose-500/50",
  AT_RISK: "ring-amber-500/50",
  BUILDING: "ring-yellow-500/50",
  HEALTHY: "ring-emerald-500/50",
  OPTIMIZED: "ring-emerald-400/60",
};

const BAND_TRACK: Record<HealthBand, string> = {
  CRITICAL: "bg-rose-500",
  AT_RISK: "bg-amber-500",
  BUILDING: "bg-yellow-400",
  HEALTHY: "bg-emerald-500",
  OPTIMIZED: "bg-emerald-400",
};

const BAND_LABEL: Record<HealthBand, string> = {
  CRITICAL: "Critical",
  AT_RISK: "At Risk",
  BUILDING: "Building",
  HEALTHY: "Healthy",
  OPTIMIZED: "Optimized",
};

export function HealthScorePanel({ start, end }: { start?: string; end?: string }) {
  const [score, setScore] = useState<HealthScore | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showGaps, setShowGaps] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    const query = start && end ? `?start=${start}&end=${end}` : "";
    fetchWithSupabaseAuth(`/api/money/score${query}`)
      .then((response) => {
        if (!response.ok) throw new Error("Could not load your Financial Health Score.");
        return response.json();
      })
      .then((data) => setScore(data))
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load score."))
      .finally(() => setLoading(false));
  }, [start, end]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl border border-neutral-800 bg-neutral-900/60" aria-busy="true" />;
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-900/60 bg-red-950/40 p-4">
        <p className="text-sm text-red-200">{error}</p>
        <button type="button" onClick={load} className="mt-2 text-xs text-red-300 underline-offset-2 hover:underline">
          Try again
        </button>
      </div>
    );
  }

  if (!score) return null;

  if (score.isInsufficient) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-800 bg-neutral-900/30 p-8 text-center">
        <p className="text-sm font-medium text-neutral-200">Financial Health Score</p>
        <p className="mx-auto mt-2 max-w-xs text-sm text-neutral-500">{score.insufficientReason}</p>
      </div>
    );
  }

  return (
    <section className="space-y-5 rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
      <div className="flex items-center gap-5">
        <div className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full ring-2 ${BAND_RING[score.band]}`}>
          <span className={`text-3xl font-bold tabular-nums leading-none ${BAND_COLOR[score.band]}`}>
            {score.composite}
          </span>
          <span className="mt-0.5 text-[10px] uppercase tracking-wide text-neutral-500">/ 100</span>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wide text-neutral-500">Financial Health</p>
          <p className={`text-lg font-semibold ${BAND_COLOR[score.band]}`}>{BAND_LABEL[score.band]}</p>
          <p className="text-xs text-neutral-500">{score.subScores.length} areas measured</p>
        </div>
      </div>

      <ul className="space-y-3">
        {score.subScores.map((subScore) => (
          <li key={subScore.key}>
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <span className="text-sm text-neutral-300">{subScore.label}</span>
              <span className={`text-sm font-medium tabular-nums ${BAND_COLOR[subScore.band]}`}>{subScore.score}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-neutral-800">
              <div className={`h-full rounded-full ${BAND_TRACK[subScore.band]}`} style={{ width: `${subScore.score}%` }} />
            </div>
            <p className="mt-1 text-xs text-neutral-500">{subScore.rationale}</p>
            {subScore.score < 70 && <p className="mt-0.5 text-xs text-neutral-400">{subScore.primaryAction}</p>}
          </li>
        ))}
      </ul>

      {score.suppressed.length > 0 && (
        <div className="border-t border-neutral-800 pt-3">
          <button
            type="button"
            onClick={() => setShowGaps((value) => !value)}
            aria-expanded={showGaps}
            className="text-xs text-neutral-500 underline-offset-2 hover:text-neutral-300 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            {showGaps ? "Hide" : `${score.suppressed.length} areas not yet measured`}
          </button>
          {showGaps && (
            <ul className="mt-2 space-y-1.5">
              {score.suppressed.map((suppressed) => (
                <li key={suppressed.key} className="text-xs text-neutral-500">
                  <span className="font-medium text-neutral-400">{suppressed.label}:</span> {suppressed.reason}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
