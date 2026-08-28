"use client";

import { useState } from "react";
import { EmptyState, Field, Metric, Panel, PrimaryButton, SecondaryButton, StatusPill } from "./edgeflow-ui";

export default function SmartMoneyAlignmentPanel() {
  const [signalId, setSignalId] = useState("");
  const [alignment, setAlignment] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function load(method = "GET") {
    if (!signalId) return;
    setLoading(true);
    setError("");
    try {
      const path = method === "POST" ? `/api/signals/${signalId}/alignment/refresh` : `/api/signals/${signalId}/alignment`;
      const response = await fetch(path, { method });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error ?? "Alignment request failed");
      setAlignment(payload);
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setLoading(false);
    }
  }

  const result = alignment?.alignment ?? alignment;

  return (
    <Panel title="Smart Money Alignment" eyebrow="Signal score" action={<StatusPill value={result?.grade ?? alignment?.alignmentGrade ?? "Idle"} />}>
      <div className="grid gap-3 md:grid-cols-[1fr_auto_auto] md:items-end">
        <Field label="Signal ID" value={signalId} onChange={setSignalId} placeholder="EF-..." />
        <SecondaryButton onClick={() => load("GET")} disabled={!signalId || loading}>Load</SecondaryButton>
        <PrimaryButton onClick={() => load("POST")} disabled={!signalId || loading}>Refresh</PrimaryButton>
      </div>
      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      {result ? (
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <Metric label="Alignment" value={alignment?.alignmentScore ?? result.finalScore ?? "-"} tone="blue" />
          <Metric label="Permission" value={result.permission ?? "-"} />
          <Metric label="Risk" value={result.suggestedRiskPct ? `${result.suggestedRiskPct}%` : "-"} tone="green" />
          <Metric label="Completeness" value={result.dataCompleteness ?? "-"} tone="amber" />
        </div>
      ) : (
        <div className="mt-4"><EmptyState title="No alignment loaded" detail="Load stored alignment or force a refresh for a signal." /></div>
      )}
    </Panel>
  );
}
