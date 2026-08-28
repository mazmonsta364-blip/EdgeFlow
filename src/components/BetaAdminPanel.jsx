"use client";

import { EmptyState, Metric, Panel, PrimaryButton, StatusPill, useApiResource } from "./edgeflow-ui";

export default function BetaAdminPanel() {
  const { data, loading, error, refresh } = useApiResource("/api/admin/users");
  const users = data?.users ?? [];

  async function approve(userId) {
    await fetch(`/api/admin/users/${userId}/approve`, { method: "POST" });
    await refresh();
  }

  return (
    <Panel title="Beta Admin Panel" eyebrow="Access control" action={<PrimaryButton onClick={refresh} disabled={loading}>Refresh</PrimaryButton>}>
      <div className="grid gap-3 md:grid-cols-4">
        <Metric label="Users" value={data?.total ?? 0} />
        <Metric label="Pending" value={data?.pendingApplications ?? 0} tone="amber" />
        <Metric label="Beta" value={data?.byTier?.BETA ?? 0} tone="blue" />
        <Metric label="Admin" value={data?.byTier?.ADMIN ?? 0} />
      </div>
      <div className="mt-4 grid gap-2">
        {users.length ? users.slice(0, 8).map(user => (
          <div key={user.id} className="grid gap-3 rounded-md border border-slate-200 p-3 text-sm md:grid-cols-[1fr_auto_auto] md:items-center">
            <div>
              <p className="font-semibold text-slate-950">{user.email}</p>
              <p className="text-slate-500">{user.name ?? "Unnamed"} | executions {user._count?.executions ?? 0}</p>
            </div>
            <StatusPill value={user.liveApproved ? "live-approved" : user.tier} />
            <button type="button" onClick={() => approve(user.id)} className="rounded-md border border-slate-300 px-3 py-2 font-semibold">
              Approve
            </button>
          </div>
        )) : <EmptyState title="Admin data unavailable" detail={error ?? "Sign in as an admin user to review beta access."} />}
      </div>
    </Panel>
  );
}
