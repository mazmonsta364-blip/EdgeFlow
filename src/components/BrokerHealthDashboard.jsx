"use client";

import { EmptyState, formatMoney, Metric, Panel, SecondaryButton, StatusPill, useApiResource } from "./edgeflow-ui";

export default function BrokerHealthDashboard() {
  const { data, loading, error, refresh } = useApiResource("/api/broker/health");
  const accounts = data?.accounts ?? [];

  return (
    <Panel title="Broker Health Dashboard" eyebrow="Safety and audit" action={<SecondaryButton onClick={refresh} disabled={loading}>Refresh</SecondaryButton>}>
      <div className="grid gap-3 md:grid-cols-4">
        <Metric label="Execution" value={data?.killSwitch?.enabled ? "Enabled" : "Blocked"} tone={data?.killSwitch?.enabled ? "green" : "red"} />
        <Metric label="Accounts" value={accounts.length} />
        <Metric label="Streaming" value={data?.streaming?.length ?? 0} tone="blue" />
        <Metric label="Window" value={`${data?.windowMinutes ?? 60}m`} />
      </div>
      <div className="mt-4 grid gap-2">
        {accounts.length ? accounts.map(account => (
          <div key={account.brokerAccountId} className="rounded-md border border-slate-200 p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold text-slate-950">{account.broker} {account.accountNumber}</p>
              <StatusPill value={account.overallStatus} />
            </div>
            <p className="mt-1 text-sm text-slate-600">
              NLV {formatMoney(account.snapshot?.netLiquidatingValue)} | P95 {account.metrics?.p95LatencyMs ?? "-"}ms | Errors {account.metrics?.failedCalls ?? 0}
            </p>
          </div>
        )) : <EmptyState title="No broker health rows" detail={error ?? "Connect a broker account to populate latency and reconciliation metrics."} />}
      </div>
    </Panel>
  );
}
