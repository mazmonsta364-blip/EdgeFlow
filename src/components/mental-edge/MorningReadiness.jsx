"use client";

import { useState } from "react";
import { Field, Metric, Panel, PrimaryButton, StatusPill } from "@/components/edgeflow-ui";

export default function MorningReadiness({ latestCheckin, onSaved }) {
  const [form, setForm] = useState({
    sleepRating: "7",
    energyRating: "7",
    stressRating: "3",
    focusRating: "7",
    confidenceRating: "7",
    emotionalState: "FOCUSED",
  });
  const [result, setResult] = useState(latestCheckin);
  const [loading, setLoading] = useState(false);

  function setField(key, value) {
    setForm(previous => ({ ...previous, [key]: value }));
  }

  async function submit() {
    setLoading(true);
    const response = await fetch("/api/mental-edge/checkins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const payload = await response.json();
    setResult(payload.checkin);
    setLoading(false);
    onSaved?.();
  }

  return (
    <Panel title="Morning Readiness" eyebrow="Daily gate" action={<StatusPill value={result?.riskLevel ?? "Not checked"} />}>
      <div className="grid gap-3 md:grid-cols-5">
        <Field label="Sleep" value={form.sleepRating} onChange={value => setField("sleepRating", value)} type="number" />
        <Field label="Energy" value={form.energyRating} onChange={value => setField("energyRating", value)} type="number" />
        <Field label="Stress" value={form.stressRating} onChange={value => setField("stressRating", value)} type="number" />
        <Field label="Focus" value={form.focusRating} onChange={value => setField("focusRating", value)} type="number" />
        <Field label="Confidence" value={form.confidenceRating} onChange={value => setField("confidenceRating", value)} type="number" />
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <Field label="Emotion" value={form.emotionalState} onChange={value => setField("emotionalState", value)} />
        <PrimaryButton onClick={submit} disabled={loading}>{loading ? "Saving" : "Save Check-In"}</PrimaryButton>
      </div>
      {result ? (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Metric label="Readiness" value={Math.round(result.readinessScore)} tone={result.riskLevel === "RED" ? "red" : result.riskLevel === "ORANGE" ? "amber" : "green"} />
          <Metric label="Risk Level" value={result.riskLevel} />
        </div>
      ) : null}
    </Panel>
  );
}
