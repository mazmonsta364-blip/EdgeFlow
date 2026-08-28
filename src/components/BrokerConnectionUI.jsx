"use client";

import { useState } from "react";
import { EmptyState, Field, Metric, Panel, PrimaryButton, SecondaryButton, StatusPill, useApiResource } from "./edgeflow-ui";

const TASTYTRADE_REFERRAL_URL = "https://tastytrade.com/open-account?referral=YOUR_CODE";

export default function BrokerConnectionUI() {
  const { data, loading, error, refresh } = useApiResource("/api/broker/status");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const accounts = data?.accounts ?? [];

  async function connect() {
    setSubmitting(true);
    try {
      await fetch("/api/broker/tastytrade/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      await refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function disconnect() {
    setSubmitting(true);
    try {
      await fetch("/api/broker/tastytrade/disconnect", { method: "POST" });
      await refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Panel
      title="Broker Connection"
      eyebrow="Execution gate"
      action={<SecondaryButton onClick={refresh} disabled={loading}>Refresh</SecondaryButton>}
    >
      <div className="grid gap-3 md:grid-cols-3">
        <Metric label="Accounts" value={accounts.length} tone={accounts.length ? "green" : "amber"} />
        <Metric label="Primary broker" value={accounts[0]?.broker ?? "Not connected"} />
        <Metric label="Mode" value={data?.sandbox ? "Sandbox" : "Configured"} tone="blue" />
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <Field label="Tastytrade username" value={username} onChange={setUsername} placeholder="sandbox username" />
        <Field label="Tastytrade password" value={password} onChange={setPassword} type="password" placeholder="sandbox password" />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <PrimaryButton onClick={connect} disabled={submitting || !username || !password}>Connect</PrimaryButton>
        <a
          href={TASTYTRADE_REFERRAL_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-9 items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
        >
          Open Tastytrade
        </a>
        <SecondaryButton onClick={disconnect} disabled={submitting || !accounts.length}>Disconnect</SecondaryButton>
      </div>

      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      <div className="mt-4 grid gap-2">
        {accounts.length ? accounts.map(account => (
          <div key={account.id ?? account.brokerAccountId ?? account.accountNumber} className="flex items-center justify-between rounded-md border border-slate-200 p-3 text-sm">
            <div>
              <p className="font-semibold text-slate-950">{account.broker} {account.accountNumber ?? account.brokerAccountNumber ?? ""}</p>
              <p className="text-slate-500">{account.accountName ?? account.brokerAccountName ?? "Broker account"}</p>
            </div>
            <StatusPill value={account.status ?? "Connected"} />
          </div>
        )) : <EmptyState title="No broker connected" detail="Use sandbox credentials here before testing live execution wiring." />}
      </div>
    </Panel>
  );
}
