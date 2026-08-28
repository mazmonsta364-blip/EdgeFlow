"use client";

import { Metric, Panel, StatusPill } from "./edgeflow-ui";

export default function MarketCycleIntelligence({ cycle = {} }) {
  const stage = cycle.stage ?? cycle.cycleStage ?? "ACCUMULATION";
  const bubbleProbability = cycle.bubbleProbability ?? 18;
  const regime = cycle.regime ?? "VOL_COMPRESSION";

  return (
    <Panel title="Market Cycle Intelligence" eyebrow="Regime context" action={<StatusPill value={stage} />}>
      <div className="grid gap-3 md:grid-cols-4">
        <Metric label="Cycle stage" value={stage} tone="blue" />
        <Metric label="Regime" value={regime} />
        <Metric label="Bubble risk" value={`${bubbleProbability}%`} tone={bubbleProbability > 65 ? "red" : bubbleProbability > 40 ? "amber" : "green"} />
        <Metric label="Playbook" value={cycle.playbook ?? "Defined risk"} />
      </div>
      <p className="mt-4 text-sm text-slate-600">
        Use this panel as the strategy context layer before expanding into live market-data providers.
      </p>
    </Panel>
  );
}
