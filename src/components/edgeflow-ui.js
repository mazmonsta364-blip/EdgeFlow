"use client";

import { useCallback, useEffect, useState } from "react";

export function Panel({ title, eyebrow, action, children, className = "" }) {
  return (
    <section className={`rounded-lg border border-slate-200 bg-white p-4 shadow-sm ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          {eyebrow ? <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{eyebrow}</p> : null}
          <h2 className="text-base font-semibold text-slate-950">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Metric({ label, value, tone = "slate" }) {
  const tones = {
    slate: "border-slate-200 bg-slate-50 text-slate-950",
    green: "border-emerald-200 bg-emerald-50 text-emerald-900",
    amber: "border-amber-200 bg-amber-50 text-amber-900",
    red: "border-red-200 bg-red-50 text-red-900",
    blue: "border-sky-200 bg-sky-50 text-sky-900",
  };

  return (
    <div className={`rounded-md border p-3 ${tones[tone] ?? tones.slate}`}>
      <p className="text-xs font-medium uppercase tracking-wide opacity-70">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value ?? "-"}</p>
    </div>
  );
}

export function StatusPill({ value }) {
  const normalized = String(value ?? "unknown").toLowerCase();
  const tone = normalized.includes("fail") || normalized.includes("critical") || normalized.includes("error")
    ? "bg-red-50 text-red-700 ring-red-200"
    : normalized.includes("warn") || normalized.includes("degraded") || normalized.includes("pending")
      ? "bg-amber-50 text-amber-800 ring-amber-200"
      : normalized.includes("live") || normalized.includes("pass") || normalized.includes("connected") || normalized.includes("healthy")
        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
        : "bg-slate-100 text-slate-700 ring-slate-200";

  return (
    <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-semibold ring-1 ${tone}`}>
      {String(value ?? "Unknown")}
    </span>
  );
}

export function EmptyState({ title = "Nothing to show yet", detail = "Connect data or run a refresh to populate this panel." }) {
  return (
    <div className="rounded-md border border-dashed border-slate-300 p-5 text-sm text-slate-600">
      <p className="font-semibold text-slate-800">{title}</p>
      <p className="mt-1">{detail}</p>
    </div>
  );
}

export function PrimaryButton({ children, onClick, disabled = false, type = "button" }) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex min-h-9 items-center justify-center rounded-md bg-slate-950 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}

export function SecondaryButton({ children, onClick, disabled = false, type = "button" }) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex min-h-9 items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}

export function Field({ label, value, onChange, type = "text", placeholder }) {
  return (
    <label className="grid gap-1 text-sm font-medium text-slate-700">
      {label}
      <input
        className="min-h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-950 outline-none ring-sky-200 transition focus:ring-2"
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={event => onChange(event.target.value)}
      />
    </label>
  );
}

export function useApiResource(url, { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(enabled));
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    if (!enabled || !url) return null;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(url);
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error ?? payload?.message ?? `HTTP ${response.status}`);
      setData(payload);
      return payload;
    } catch (nextError) {
      setError(nextError.message ?? "Request failed");
      return null;
    } finally {
      setLoading(false);
    }
  }, [enabled, url]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, loading, error, refresh };
}

export function formatMoney(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "-";
  return numeric.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 2 });
}

export function formatPct(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "-";
  return `${numeric.toFixed(1)}%`;
}
