"use client";

import { EmptyState, Metric, Panel, SecondaryButton, StatusPill, useApiResource } from "./edgeflow-ui";

export default function LiveReadinessDashboard() {
  const { data, loading, error, refresh } = useApiResource("/api/sandbox/checklist");
  const checks = data?.checks ?? data?.results ?? [];
  const failed = checks.filter(check => check.status === "FAIL").length;
  const warned = checks.filter(check => check.status === "WARN").length;
  const passed = checks.filter(check => check.status === "PASS").length;

  return (
    <Panel title="Live Readiness Dashboard" eyebrow="Release gate" action={<SecondaryButton onClick={refresh} disabled={loading}>Run Checks</SecondaryButton>}>
      <div className="grid gap-3 md:grid-cols-4">
        <Metric label="Passed" value={passed} tone="green" />
        <Metric label="Warnings" value={warned} tone="amber" />
        <Metric label="Failures" value={failed} tone={failed ? "red" : "green"} />
        <Metric label="Status" value={failed ? "Blocked" : "Review"} />
      </div>
      <div className="mt-4 grid gap-2">
        {checks.length ? checks.slice(0, 12).map(check => (
          <div key={check.id} className="flex items-start justify-between gap-3 rounded-md border border-slate-200 p-3 text-sm">
            <div>
              <p className="font-semibold text-slate-950">{check.name}</p>
              <p className="text-slate-600">{check.message}</p>
            </div>
            <StatusPill value={check.status} />
          </div>
        )) : <EmptyState title="Readiness checks waiting" detail={error ?? "Run the checklist after migrations and sandbox credentials are configured."} />}
      </div>
    </Panel>
  );
}
