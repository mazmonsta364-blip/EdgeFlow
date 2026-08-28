"use client";

import { Panel, PrimaryButton, StatusPill, useApiResource } from "./edgeflow-ui";

const jobs = [
  ["nightly-intelligence", "Congress, insider, 13F, pension sync"],
  ["intraday-flow", "Options flow and dark pool pulse"],
  ["market-close-rollup", "End-of-day ticker rollup"],
];

export default function MarketIntelligenceNetwork() {
  const { data, loading, error, refresh } = useApiResource("/api/stream/health");

  return (
    <Panel title="Market Intelligence Network" eyebrow="Data jobs" action={<PrimaryButton onClick={refresh} disabled={loading}>Check</PrimaryButton>}>
      <div className="grid gap-3">
        {jobs.map(([id, detail]) => (
          <div key={id} className="flex items-center justify-between gap-3 rounded-md border border-slate-200 p-3">
            <div>
              <p className="font-semibold text-slate-950">{id}</p>
              <p className="text-sm text-slate-500">{detail}</p>
            </div>
            <StatusPill value="cron-ready" />
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-slate-600">
        Stream health: {error ?? data?.status ?? data?.streamStatus ?? "waiting for provider signals"}
      </p>
    </Panel>
  );
}
