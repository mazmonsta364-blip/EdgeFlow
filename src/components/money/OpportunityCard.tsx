"use client";

import { useMemo, useState } from "react";

import {
  DEFAULT_ASSUMPTIONS,
  redirectRecurring,
  type Assumptions,
  type ScenarioKind,
} from "@/lib/money/opportunity";

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const KIND_ORDER: ScenarioKind[] = ["ETF", "SAVINGS", "DEBT_PAYDOWN"];

export function OpportunityCard({
  displayName,
  monthlyEquivalent,
  isActive,
  assumptions = DEFAULT_ASSUMPTIONS,
}: {
  displayName: string;
  monthlyEquivalent: number;
  isActive: boolean;
  assumptions?: Assumptions;
}) {
  const result = useMemo(
    () => redirectRecurring({ displayName, monthlyEquivalent, isActive }, assumptions),
    [displayName, monthlyEquivalent, isActive, assumptions],
  );

  const horizons = assumptions.horizonsYears;
  const [horizon, setHorizon] = useState(horizons[horizons.length - 1]);
  const [showAssumptions, setShowAssumptions] = useState(false);

  if (!result) return null;

  const atHorizon = KIND_ORDER.map((kind) =>
    result.scenarios.find((scenario) => scenario.kind === kind && scenario.horizonYears === horizon),
  ).filter(Boolean);

  if (atHorizon.length === 0) return null;

  const contributed = atHorizon[0]!.contributed;

  return (
    <div className="rounded-xl border border-emerald-950/70 bg-emerald-950/20 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium text-white">If you redirected {displayName}</h3>
        <div className="flex gap-1" role="group" aria-label="Time horizon">
          {horizons.map((years) => (
            <button
              key={years}
              type="button"
              onClick={() => setHorizon(years)}
              aria-pressed={horizon === years}
              className={`rounded-md px-2 py-1 text-xs transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                horizon === years
                  ? "bg-emerald-500/20 text-emerald-100"
                  : "text-neutral-500 hover:text-neutral-300"
              }`}
            >
              {years}y
            </button>
          ))}
        </div>
      </div>

      <p className="mt-1 text-xs text-neutral-500">
        {currency.format(monthlyEquivalent)} a month, {currency.format(contributed)} put in over{" "}
        {horizon} {horizon === 1 ? "year" : "years"}.
      </p>

      <ul className="mt-4 space-y-3">
        {atHorizon.map((scenario) => (
          <li key={scenario!.kind}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm text-neutral-300">{scenario!.label}</span>
              <span className="text-sm tabular-nums text-white">
                {currency.format(scenario!.nominalValue)}
              </span>
            </div>
            <div className="mt-0.5 flex items-baseline justify-between gap-3 text-xs text-neutral-500">
              <span>at {(scenario!.rate * 100).toFixed(1)}% a year</span>
              <span className="tabular-nums">
                {currency.format(scenario!.realValue)} in today&apos;s money
              </span>
            </div>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => setShowAssumptions((value) => !value)}
        aria-expanded={showAssumptions}
        className="mt-4 text-xs text-neutral-500 underline-offset-2 hover:text-neutral-300 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      >
        {showAssumptions ? "Hide assumptions" : "What these numbers assume"}
      </button>

      {showAssumptions && (
        <div className="mt-3 space-y-2 border-t border-neutral-800 pt-3">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
            <Row label="Investment return" value={`${(assumptions.etfAnnualReturn * 100).toFixed(1)}%`} />
            <Row label="Savings rate" value={`${(assumptions.savingsApy * 100).toFixed(1)}%`} />
            <Row label="Debt rate" value={`${(assumptions.debtApr * 100).toFixed(1)}%`} />
            <Row label="Inflation" value={`${(assumptions.inflationRate * 100).toFixed(1)}%`} />
          </dl>
          <p className="text-xs leading-relaxed text-neutral-600">{result.disclaimer}</p>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-neutral-500">{label}</dt>
      <dd className="tabular-nums text-neutral-400">{value}</dd>
    </>
  );
}
