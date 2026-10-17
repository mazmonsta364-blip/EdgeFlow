"use client";

import { useEffect, useState } from "react";

import { OpportunityCard } from "./OpportunityCard";
import { DEFAULT_ASSUMPTIONS, type Assumptions } from "@/lib/money/opportunity";
import { fetchWithSupabaseAuth } from "@/lib/supabase/auth-fetch";

interface RecurringSeries {
  merchantKey: string;
  displayName: string;
  cadence: string;
  averageAmount: number;
  monthlyEquivalent: number;
  lastAmount: number;
  nextExpected: string | null;
  priceChange: { from: number; to: number; percent: number } | null;
}

interface RecurringPayload {
  active: RecurringSeries[];
  lapsed: RecurringSeries[];
  totalMonthly: number;
  priceIncreases: RecurringSeries[];
  overlaps: Array<{ categorySlug: string; combinedMonthly: number; services: RecurringSeries[] }>;
}

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function RecurringPanel() {
  const [payload, setPayload] = useState<RecurringPayload | null>(null);
  const [assumptions, setAssumptions] = useState<Assumptions>(DEFAULT_ASSUMPTIONS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetchWithSupabaseAuth("/api/money/recurring").then((response) => response.json()),
      fetchWithSupabaseAuth("/api/money/assumptions").then((response) => response.json()),
    ])
      .then(([recurring, assumptionPayload]) => {
        setPayload(recurring);
        setAssumptions(assumptionPayload.assumptions ?? DEFAULT_ASSUMPTIONS);
      })
      .catch(() => {
        setPayload(null);
        setAssumptions(DEFAULT_ASSUMPTIONS);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <div>
          <h2 className="text-sm font-medium text-white">Recurring Charges</h2>
          <p className="text-xs text-neutral-500">Subscriptions, renewals, utilities, and recurring bills.</p>
        </div>
        <div className="text-right">
          <div className="text-lg font-semibold tabular-nums text-white">
            {payload ? money.format(payload.totalMonthly) : "--"}
          </div>
          <div className="text-xs text-neutral-500">monthly</div>
        </div>
      </div>

      {loading && <div className="h-24 animate-pulse rounded-lg bg-neutral-950" />}

      {!loading && (!payload || payload.active.length === 0) && (
        <p className="rounded-lg border border-dashed border-neutral-800 p-4 text-sm text-neutral-500">
          Import a few months of statements and recurring charges will appear here.
        </p>
      )}

      {payload && payload.active.length > 0 && (
        <div className="space-y-3">
          {payload.priceIncreases.length > 0 && (
            <div className="rounded-lg border border-amber-900/50 bg-amber-950/25 p-3 text-sm text-amber-100">
              {payload.priceIncreases.length} recurring charge has increased recently.
            </div>
          )}
          <OpportunityCard
            displayName={payload.active[0].displayName}
            monthlyEquivalent={payload.active[0].monthlyEquivalent}
            isActive
            assumptions={assumptions}
          />
          <ul className="space-y-2">
            {payload.active.slice(0, 8).map((item) => (
              <li key={item.merchantKey} className="flex items-center justify-between gap-4 rounded-lg bg-neutral-950 px-3 py-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-neutral-200">{item.displayName}</div>
                  <div className="text-xs text-neutral-500">
                    {item.cadence.toLowerCase()} {item.nextExpected ? `* next ${item.nextExpected}` : ""}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold tabular-nums text-white">{money.format(item.lastAmount)}</div>
                  <div className="text-xs text-neutral-500">{money.format(item.monthlyEquivalent)}/mo</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
