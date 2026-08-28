"use client";

import { EmptyState, Metric, Panel, SecondaryButton, StatusPill, useApiResource } from "./edgeflow-ui";

export default function SignalRegistryDashboard() {
  const { data, loading, error, refresh } = useApiResource("/api/signals?limit=12");
  const signals = data?.data ?? [];

  return (
    <Panel title="Signal Registry Dashboard" eyebrow="Signal core" action={<SecondaryButton onClick={refresh} disabled={loading}>Refresh</SecondaryButton>}>
      <div className="grid gap-3 md:grid-cols-3">
        <Metric label="Visible signals" value={signals.length} />
        <Metric label="Total" value={data?.pagination?.total ?? 0} />
        <Metric label="Pages" value={data?.pagination?.totalPages ?? 0} />
      </div>
      <div className="mt-4 grid gap-2">
        {signals.length ? signals.map(signal => (
          <div key={signal.id} className="grid gap-3 rounded-md border border-slate-200 p-3 text-sm md:grid-cols-[1fr_auto_auto_auto] md:items-center">
            <div>
              <p className="font-semibold text-slate-950">{signal.ticker} {signal.signalType}</p>
              <p className="text-slate-500">{signal.id}</p>
            </div>
            <StatusPill value={signal.status} />
            <span className="font-semibold text-slate-900">{signal.grade}</span>
            <span className="text-slate-600">{signal.signalStrategy ?? "strategy pending"}</span>
          </div>
        )) : <EmptyState title="No signals loaded" detail={error ?? "Signals will appear after TradingView/webhook or seed data creates them."} />}
      </div>
    </Panel>
  );
}
