"use client";

import { useState } from "react";
import { EmptyState, Field, Panel, PrimaryButton, StatusPill } from "./edgeflow-ui";

export default function EdgeFlowAICoachPanel() {
  const [signalId, setSignalId] = useState("");
  const [coach, setCoach] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function runCoach() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/signals/${signalId}/coach`, { method: "POST" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error ?? "Coach request failed");
      setCoach(payload.coach ?? payload);
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Panel title="AI Coach" eyebrow="Mental edge" action={<StatusPill value={coach?.permission ?? "Ready"} />}>
      <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
        <Field label="Signal ID" value={signalId} onChange={setSignalId} placeholder="EF-..." />
        <PrimaryButton onClick={runCoach} disabled={!signalId || loading}>Run Coach</PrimaryButton>
      </div>
      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      {coach ? (
        <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-4">
          <p className="font-semibold text-slate-950">{coach.headline ?? "Coach summary"}</p>
          <p className="mt-2 text-sm text-slate-700">{coach.summary ?? coach.message ?? "Coach payload received."}</p>
        </div>
      ) : (
        <div className="mt-4"><EmptyState title="Coach not run yet" detail="Enter a signal ID to generate a decision-support debrief." /></div>
      )}
    </Panel>
  );
}
