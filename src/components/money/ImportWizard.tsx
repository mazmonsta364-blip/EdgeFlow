"use client";

import { useEffect, useState } from "react";
import { fetchWithSupabaseAuth } from "@/lib/supabase/auth-fetch";

interface Account {
  id: string;
  name: string;
  mask?: string | null;
}

interface Mapping {
  date: string;
  description: string;
  amount?: string;
  debit?: string;
  credit?: string;
  invertAmountSign?: boolean;
}

type Step = "account" | "file" | "mapping" | "preview" | "done";

export function ImportWizard({ onImported }: { onImported?: () => void }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountName, setAccountName] = useState("Checking");
  const [accountId, setAccountId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Mapping>({ date: "", description: "" });
  const [step, setStep] = useState<Step>("account");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Record<string, any> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchWithSupabaseAuth("/api/money/accounts")
      .then((response) => response.json())
      .then((data) => {
        const next = data.accounts ?? [];
        setAccounts(next);
        if (next[0]) {
          setAccountId(next[0].id);
          setStep("file");
        }
      })
      .catch(() => setAccounts([]));
  }, []);

  async function createAccount() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetchWithSupabaseAuth("/api/money/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: accountName, type: "CHECKING" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not create account.");
      setAccounts([data.account]);
      setAccountId(data.account.id);
      setStep("file");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account.");
    } finally {
      setBusy(false);
    }
  }

  async function submitFile() {
    if (!file || !accountId) return;
    setBusy(true);
    setError(null);
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("accountId", accountId);
      const response = await fetchWithSupabaseAuth("/api/money/import", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not read file.");
      setHeaders(data.headers ?? []);
      setMapping({ date: "", description: "", ...(data.suggested ?? {}) });
      setStep("mapping");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read file.");
    } finally {
      setBusy(false);
    }
  }

  async function runImport(dryRun: boolean) {
    if (!file || !accountId) return;
    setBusy(true);
    setError(null);
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("accountId", accountId);
      body.set("mapping", JSON.stringify(mapping));
      body.set("dryRun", String(dryRun));
      body.set("disableAi", "true");
      const response = await fetchWithSupabaseAuth("/api/money/import", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Import failed.");
      setResult(data);
      setStep(dryRun ? "preview" : "done");
      if (!dryRun) onImported?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import failed.");
    } finally {
      setBusy(false);
    }
  }

  const mappingReady = mapping.date && mapping.description && (mapping.amount || mapping.debit || mapping.credit);

  return (
    <section className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
      <h2 className="text-sm font-medium text-white">Import Statement</h2>
      <p className="mt-1 text-xs text-neutral-500">Start with AI disabled so we can measure the rule coverage honestly.</p>
      {error && <p className="mt-3 rounded-lg border border-red-900/50 bg-red-950/40 p-3 text-sm text-red-200">{error}</p>}

      {step === "account" && (
        <div className="mt-4 space-y-3">
          <input value={accountName} onChange={(e) => setAccountName(e.target.value)} className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-white" />
          <Button onClick={createAccount} disabled={busy || !accountName}>Create first account</Button>
        </div>
      )}

      {step === "file" && (
        <div className="mt-4 space-y-3">
          <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-white">
            {accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
          </select>
          <input type="file" accept=".csv,text/csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="w-full text-sm text-neutral-400 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-800 file:px-3 file:py-2 file:text-sm file:text-neutral-200" />
          <Button onClick={submitFile} disabled={busy || !file}>Continue</Button>
        </div>
      )}

      {step === "mapping" && (
        <div className="mt-4 grid gap-3">
          <Column label="Date" headers={headers} value={mapping.date} onChange={(value) => setMapping({ ...mapping, date: value })} />
          <Column label="Description" headers={headers} value={mapping.description} onChange={(value) => setMapping({ ...mapping, description: value })} />
          <Column label="Amount" headers={headers} value={mapping.amount ?? ""} onChange={(value) => setMapping({ ...mapping, amount: value || undefined })} optional />
          <Column label="Debit" headers={headers} value={mapping.debit ?? ""} onChange={(value) => setMapping({ ...mapping, debit: value || undefined })} optional />
          <Column label="Credit" headers={headers} value={mapping.credit ?? ""} onChange={(value) => setMapping({ ...mapping, credit: value || undefined })} optional />
          <label className="flex items-center gap-2 text-sm text-neutral-300">
            <input type="checkbox" checked={mapping.invertAmountSign ?? false} onChange={(e) => setMapping({ ...mapping, invertAmountSign: e.target.checked })} />
            Purchases are positive numbers in this file
          </label>
          <Button onClick={() => runImport(true)} disabled={busy || !mappingReady}>Preview import</Button>
        </div>
      )}

      {step === "preview" && result && (
        <div className="mt-4 space-y-3 text-sm text-neutral-300">
          <div className="grid grid-cols-3 gap-2">
            <MiniStat label="Will import" value={result.imported} />
            <MiniStat label="Duplicates" value={result.skippedDuplicates} />
            <MiniStat label="Errors" value={result.errors?.length ?? 0} />
          </div>
          {result.errors?.length > 0 && (
            <div className="rounded-lg border border-amber-900/50 bg-amber-950/25 p-3">
              <div className="text-xs font-medium uppercase tracking-wide text-amber-200">
                First rejected rows
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-amber-100">
                {result.errors.slice(0, 8).map((item: { rowNumber: number; field: string; message: string; raw?: string }, index: number) => (
                  <li key={`${item.rowNumber}-${item.field}-${index}`}>
                    Row {item.rowNumber}, {item.field}: {item.message}
                    {item.raw ? ` (${item.raw})` : ""}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button
            type="button"
            onClick={() => setStep("mapping")}
            className="rounded-lg border border-neutral-700 px-4 py-2 text-sm font-medium text-neutral-200"
          >
            Back to column mapping
          </button>
          <Button onClick={() => runImport(false)} disabled={busy || !result.imported}>Import {result.imported} transactions</Button>
        </div>
      )}

      {step === "done" && result && (
        <div className="mt-4 space-y-2 text-sm text-neutral-300">
          <p>
            Imported {result.imported} transactions.{" "}
            {result.needsReview ? (
              <>
                <a href="/money/review" className="text-emerald-400 underline-offset-2 hover:underline">
                  {result.needsReview} need review
                </a>
                .
              </>
            ) : (
              "No review items from this batch."
            )}
          </p>
          <Button onClick={() => { setFile(null); setResult(null); setStep("file"); }}>Import another file</Button>
        </div>
      )}
    </section>
  );
}

function Column({ label, headers, value, onChange, optional }: { label: string; headers: string[]; value: string; onChange: (value: string) => void; optional?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs uppercase tracking-wide text-neutral-500">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-white">
        <option value="">{optional ? "Not in file" : "Choose column"}</option>
        {headers.map((header) => <option key={header} value={header}>{header}</option>)}
      </select>
    </label>
  );
}

function MiniStat({ label, value }: { label: string; value: unknown }) {
  return <div className="rounded-lg bg-neutral-950 p-3"><div className="text-xs text-neutral-500">{label}</div><div className="font-semibold text-white">{String(value)}</div></div>;
}

function Button({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} disabled={disabled} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-40">{children}</button>;
}
