"use client";

import { Panel, PrimaryButton } from "@/components/edgeflow-ui";
import PostTradeCapture from "./PostTradeCapture";

export default function EndOfDayDebrief({ onRefresh }) {
  async function computeScores() {
    await fetch("/api/mental-edge/scores", { method: "POST" });
    await fetch("/api/mental-edge/alerts", { method: "POST" });
    onRefresh?.();
  }

  return (
    <div className="grid gap-4">
      <Panel title="End Of Day Debrief" eyebrow="Scores and alerts" action={<PrimaryButton onClick={computeScores}>Compute Scores</PrimaryButton>}>
        <p className="text-sm text-slate-600">Run scoring after trades and reflections are logged. Alerts are generated from recent behavior patterns.</p>
      </Panel>
      <PostTradeCapture onSaved={onRefresh} />
    </div>
  );
}
