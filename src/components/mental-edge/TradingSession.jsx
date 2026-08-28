"use client";

import { useState } from "react";
import { Field, Panel, PrimaryButton, SecondaryButton } from "@/components/edgeflow-ui";
import CoachFeed from "./shared/CoachFeed";

export default function TradingSession({ alerts = [], onRefresh }) {
  const [form, setForm] = useState({ instrument: "SPY", entryPrice: "1.25", riskPercent: "1", checklistCompleted: true });
  const [coachMessage, setCoachMessage] = useState("");

  async function logTrade() {
    await fetch("/api/mental-edge/trades", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        direction: "LONG",
        positionSize: 1,
        stopLossPrice: Number(form.entryPrice) * 0.5,
        plannedRiskReward: 1.5,
        tradePlanDocumented: true,
        confidenceRating: 7,
        setupGrade: 7,
      }),
    });
    onRefresh?.();
  }

  async function runCoach() {
    const response = await fetch("/api/mental-edge/coach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "nudge", context: "Active trading session" }),
    });
    const payload = await response.json();
    setCoachMessage(payload.coach?.message ?? "");
  }

  return (
    <Panel title="Trading Session" eyebrow="Process gate" action={<SecondaryButton onClick={runCoach}>Coach</SecondaryButton>}>
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Instrument" value={form.instrument} onChange={value => setForm(previous => ({ ...previous, instrument: value }))} />
        <Field label="Entry Price" value={form.entryPrice} onChange={value => setForm(previous => ({ ...previous, entryPrice: value }))} type="number" />
        <Field label="Risk %" value={form.riskPercent} onChange={value => setForm(previous => ({ ...previous, riskPercent: value }))} type="number" />
      </div>
      <div className="mt-3">
        <PrimaryButton onClick={logTrade}>Log Mental Edge Trade</PrimaryButton>
      </div>
      <div className="mt-4">
        <CoachFeed alerts={alerts} coachMessage={coachMessage} />
      </div>
    </Panel>
  );
}
