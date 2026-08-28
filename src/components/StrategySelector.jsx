"use client";

import { useState } from "react";
import { EmptyState, Field, Metric, Panel, PrimaryButton, StatusPill } from "./edgeflow-ui";

export default function StrategySelector({ initialSignalId = "" }) {
  const [signalId, setSignalId] = useState(initialSignalId);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function runSelector() {
    if (!signalId) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/signals/${signalId}/strategy`, { method: "POST" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error ?? "Strategy selector failed");
      setResult(payload);
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Panel title="Strategy Selector" eyebrow="Options engine" action={<StatusPill value={result?.strategy ?? "Ready"} />}>
      <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
        <Field label="Signal ID" value={signalId} onChange={setSignalId} placeholder="EF-20260617-SPY-001" />
        <PrimaryButton onClick={runSelector} disabled={loading || !signalId}>Select Strategy</PrimaryButton>
      </div>
      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      {result ? (
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <Metric label="Strategy" value={result.strategy ?? result.recommendation?.strategy} tone="blue" />
          <Metric label="Max loss" value={result.maxLoss ?? result.recommendation?.maxLoss ?? "-"} tone="amber" />
          <Metric label="Probability" value={result.profitProbability ?? result.recommendation?.profitProbability ?? "-"} tone="green" />
        </div>
      ) : (
        <div className="mt-4"><EmptyState title="No strategy selected" detail="Run the selector after the signal registry has a target signal." /></div>
      )}
    </Panel>
  );
}
