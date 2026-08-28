"use client";

import { useState } from "react";
import { EmptyState, formatMoney, formatPct, PrimaryButton, SecondaryButton, StatusPill } from "./edgeflow-ui";

const urgencyText = {
  MONITOR: "Position is inside normal drawdown.",
  CONSIDER: "Position is stressed. Review repair choices before it worsens.",
  ACT_NOW: "Position needs attention. Pick a repair or close.",
  CLOSE: "Stop or thesis break detected. Closing is the cleanest repair.",
};

function HealthBar({ position }) {
  const isCall = position.signalType === "CALL";
  const low = isCall ? position.stopLoss : position.tp1;
  const high = isCall ? position.tp1 : position.stopLoss;
  const range = high - low;
  if (!Number.isFinite(range) || range <= 0) return null;

  const entryPct = Math.max(0, Math.min(100, ((position.signalEntry - low) / range) * 100));
  const nowPct = Math.max(0, Math.min(100, ((position.liveUnderlyingPrice - low) / range) * 100));
  const danger = isCall ? position.liveUnderlyingPrice <= position.stopLoss : position.liveUnderlyingPrice >= position.stopLoss;
  const fill = danger ? "bg-red-500" : nowPct < 35 ? "bg-amber-500" : "bg-emerald-500";

  return (
    <div className="rounded-md border border-slate-200 bg-white p-3">
      <div className="mb-2 flex justify-between text-xs text-slate-500">
        <span>Stop {formatMoney(position.stopLoss)}</span>
        <span>Now {formatMoney(position.liveUnderlyingPrice)}</span>
        <span>TP1 {formatMoney(position.tp1)}</span>
      </div>
      <div className="relative h-3 rounded-full bg-slate-200">
        <div className={`h-3 rounded-full ${fill}`} style={{ width: `${nowPct}%` }} />
        <span className="absolute -top-1 h-5 w-0.5 bg-sky-500" style={{ left: `${entryPct}%` }} />
        <span className="absolute -top-1 h-5 w-1 rounded bg-slate-950" style={{ left: `${nowPct}%` }} />
      </div>
      <div className="mt-2 text-xs text-slate-500">Blue marker is original entry. Dark marker is current underlying price.</div>
    </div>
  );
}

function RepairCard({ repair, selected, onSelect }) {
  const costLabel = repair.netCreditDebit > 0
    ? `Credit ${formatMoney(repair.netCreditDebit)}`
    : repair.netCreditDebit < 0
      ? `Debit ${formatMoney(Math.abs(repair.netCreditDebit))}`
      : "No cost";

  return (
    <button
      type="button"
      onClick={() => onSelect(repair)}
      className={`w-full rounded-md border p-3 text-left transition ${selected ? "border-slate-950 bg-slate-50" : "border-slate-200 bg-white hover:bg-slate-50"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-slate-950">{repair.label}</p>
          <p className="mt-1 text-sm text-slate-600">{repair.rationale}</p>
        </div>
        <StatusPill value={costLabel} />
      </div>
      {repair.legs?.length ? (
        <div className="mt-3 grid gap-1 border-t border-slate-200 pt-3">
          {repair.legs.map((leg, index) => (
            <p key={`${leg.action}-${leg.strike}-${index}`} className="text-xs text-slate-600">
              {leg.action}: {leg.contracts}x {leg.optionType} {leg.strike} {leg.expiration} near {formatMoney(leg.estimatedFill)}
            </p>
          ))}
        </div>
      ) : null}
      <details className="mt-3 text-xs text-slate-600">
        <summary className="cursor-pointer font-semibold text-slate-700">Why?</summary>
        <p className="mt-2">Use when: {repair.idealWhen}</p>
        <p className="mt-1">Avoid when: {repair.doNotUseWhen}</p>
        <p className="mt-1">Tradeoff: {repair.tradeoff}</p>
      </details>
    </button>
  );
}

export default function TradeFixerPanel({ position, onRepairComplete }) {
  const [analysis, setAnalysis] = useState(null);
  const [coachNarrative, setCoachNarrative] = useState(null);
  const [selectedRepair, setSelectedRepair] = useState(null);
  const [executionMode, setExecutionMode] = useState("PAPER");
  const [includeNarrative, setIncludeNarrative] = useState(false);
  const [loading, setLoading] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function runAnalysis() {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const params = new URLSearchParams({
        underlyingPrice: String(position.liveUnderlyingPrice),
        markPrice: String(position.liveOptionPrice),
        narrative: String(includeNarrative),
      });
      const response = await fetch(`/api/executions/${position.executionId}/repair?${params}`);
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error ?? "Trade repair analysis failed");
      setAnalysis(payload.analysis);
      setCoachNarrative(payload.coachNarrative);
      setSelectedRepair(payload.analysis?.topRecommendation ?? null);
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setLoading(false);
    }
  }

  async function executeRepair() {
    if (!selectedRepair) return;
    setExecuting(true);
    setError("");
    try {
      const response = await fetch(`/api/executions/${position.executionId}/repair/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: selectedRepair.action,
          executionMode,
          legs: selectedRepair.legs,
          currentMarkPrice: position.liveOptionPrice,
          notes: selectedRepair.rationale,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error ?? "Repair execution failed");
      setResult(payload);
      onRepairComplete?.(payload);
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setExecuting(false);
    }
  }

  return (
    <div className="mt-3 rounded-lg border border-slate-300 bg-slate-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-950">Trade Fixer</p>
          <p className="text-xs text-slate-500">{position.ticker} {position.signalType} {position.strike} | P/L {formatPct(position.livePnLPct)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={includeNarrative} onChange={event => setIncludeNarrative(event.target.checked)} />
            AI note
          </label>
          <SecondaryButton onClick={runAnalysis} disabled={loading}>{loading ? "Analyzing" : "Analyze"}</SecondaryButton>
        </div>
      </div>

      <div className="mt-3">
        <HealthBar position={position} />
      </div>

      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      {analysis ? (
        <div className="mt-3 grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-white p-3">
            <div>
              <p className="font-semibold text-slate-950">{analysis.urgency}</p>
              <p className="text-sm text-slate-600">{urgencyText[analysis.urgency]}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusPill value={analysis.currentStatus} />
              <StatusPill value={`${formatMoney(analysis.unrealizedPnl)} / ${formatPct(analysis.unrealizedPnlPct)}`} />
            </div>
          </div>

          {coachNarrative ? (
            <div className="rounded-md border-l-4 border-violet-500 bg-white p-3 text-sm text-slate-700">
              {coachNarrative}
            </div>
          ) : null}

          <div className="grid gap-2">
            {analysis.repairs.map(repair => (
              <RepairCard
                key={repair.action}
                repair={repair}
                selected={selectedRepair?.action === repair.action}
                onSelect={setSelectedRepair}
              />
            ))}
          </div>

          {selectedRepair ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-white p-3">
              <select
                value={executionMode}
                onChange={event => setExecutionMode(event.target.value)}
                className="min-h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="PAPER">Paper</option>
                <option value="MANUAL">Manual</option>
                <option value="BROKER_API">Broker API</option>
              </select>
              <PrimaryButton onClick={executeRepair} disabled={executing}>
                {executing ? "Executing" : `Execute ${selectedRepair.label}`}
              </PrimaryButton>
            </div>
          ) : null}

          {result ? <StatusPill value={result.closed ? "repair logged and closed" : "repair logged"} /> : null}
        </div>
      ) : (
        <div className="mt-3">
          <EmptyState title="Trade repair not analyzed yet" detail="Run analysis when a position moves against the plan." />
        </div>
      )}
    </div>
  );
}
