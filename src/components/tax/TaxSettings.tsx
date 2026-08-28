"use client";

import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from "react";

interface SettingsData {
  taxYear: number;
  filingStatus: string;
  stateCode: string | null;
  estimatedOtherIncome: number;
  priorYearTotalTax: number | null;
  priorYearAGI: number | null;
  withholdingYTD: number;
  predictionMarketTreatment: string;
  isTraderTaxStatus: boolean;
  reservedBalance: number;
  safeHarborVariant: "100" | "110";
  hasPriorYearData: boolean;
}

const FILING_STATUS_LABELS: Record<string, string> = {
  SINGLE: "Single",
  MARRIED_JOINT: "Married filing jointly",
  MARRIED_SEPARATE: "Married filing separately",
  HEAD_OF_HOUSEHOLD: "Head of household",
};

const PM_TREATMENTS: Record<string, { label: string; desc: string }> = {
  ORDINARY_INCOME: {
    label: "Ordinary income",
    desc: "Conservative default for prediction-market gains.",
  },
  CAPITAL_GAIN: {
    label: "Capital gains",
    desc: "Use only if this matches your CPA's guidance.",
  },
  CPA_MANAGED: {
    label: "CPA managed",
    desc: "Excluded from finalized projections until reviewed.",
  },
};

const STATES = [
  ["", "No state income tax / not applicable"],
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"],
  ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"], ["DC", "Washington DC"], ["FL", "Florida"],
  ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"], ["IN", "Indiana"],
  ["IA", "Iowa"], ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"], ["ME", "Maine"],
  ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"], ["MS", "Mississippi"],
  ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"], ["NH", "New Hampshire"],
  ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"], ["NC", "North Carolina"],
  ["ND", "North Dakota"], ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"], ["PA", "Pennsylvania"],
  ["RI", "Rhode Island"], ["SC", "South Carolina"], ["SD", "South Dakota"], ["TN", "Tennessee"],
  ["TX", "Texas"], ["UT", "Utah"], ["VT", "Vermont"], ["VA", "Virginia"], ["WA", "Washington"],
  ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"],
] as const;

export function TaxSettings({ initialYear }: { initialYear?: number }) {
  const [year, setYear] = useState(initialYear ?? new Date().getFullYear());
  const [data, setData] = useState<SettingsData | null>(null);
  const [draft, setDraft] = useState<Partial<SettingsData>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setDraft({});
    try {
      const res = await fetch(`/api/tax/settings?year=${year}`);
      if (!res.ok) throw new Error("Failed to load settings");
      setData(await res.json());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => { load(); }, [load]);

  const merged = { ...data, ...draft } as SettingsData;
  const dirty = Object.keys(draft).length > 0;

  function set<K extends keyof SettingsData>(key: K, value: SettingsData[K]) {
    setDraft(current => ({ ...current, [key]: value }));
    setSaved(false);
  }

  async function save() {
    if (!dirty) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/tax/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year, ...draft }),
      });
      if (!res.ok) throw new Error("Save failed");
      setSaved(true);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={styles.root}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Tax Settings</h1>
          <p style={styles.subtitle}>Profile inputs for liability estimates, safe harbor, and prediction-market treatment.</p>
        </div>
        <select value={year} onChange={event => setYear(Number.parseInt(event.target.value, 10))} style={styles.yearPicker}>
          {[2024, 2025, 2026].map(item => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>

      {loading ? <State message="Loading settings..." /> : null}
      {error ? <div style={styles.error}>{error}</div> : null}

      {data && !loading ? (
        <>
          <Section title="Filing Information">
            <Field label="Filing status">
              <select value={merged.filingStatus} onChange={event => set("filingStatus", event.target.value)} style={styles.select}>
                {Object.entries(FILING_STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
            <Field label="State" hint="Used for state income tax estimates. No-tax states produce a zero state estimate.">
              <select value={merged.stateCode ?? ""} onChange={event => set("stateCode", event.target.value || null)} style={styles.select}>
                {STATES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
          </Section>

          <Section title="Income Outside Trading">
            <Field label="Estimated other income">
              <MoneyInput value={merged.estimatedOtherIncome} onChange={value => set("estimatedOtherIncome", value ?? 0)} />
            </Field>
            <Field label="Withholding YTD">
              <MoneyInput value={merged.withholdingYTD} onChange={value => set("withholdingYTD", value ?? 0)} />
            </Field>
          </Section>

          <Section title="Safe Harbor">
            <p style={styles.desc}>
              Enter prior-year figures to track the {merged.priorYearAGI && merged.priorYearAGI > 150_000 ? "110%" : "100%"} safe harbor target.
            </p>
            <Field label="Prior year total tax">
              <MoneyInput value={merged.priorYearTotalTax} onChange={value => set("priorYearTotalTax", value)} placeholder="Leave blank to skip" />
            </Field>
            <Field label="Prior year AGI">
              <MoneyInput value={merged.priorYearAGI} onChange={value => set("priorYearAGI", value)} placeholder="Leave blank to skip" />
            </Field>
            {merged.priorYearTotalTax ? (
              <div style={styles.preview}>
                <span>Safe harbor target</span>
                <strong>{usd(merged.priorYearTotalTax * (merged.priorYearAGI && merged.priorYearAGI > 150_000 ? 1.1 : 1))}</strong>
              </div>
            ) : null}
          </Section>

          <Section title="Prediction Markets">
            <p style={styles.desc}>Prediction-market treatment is still CPA-dependent. Pick the mode your tax professional wants reflected in estimates.</p>
            <div style={styles.pmGrid}>
              {Object.entries(PM_TREATMENTS).map(([value, meta]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => set("predictionMarketTreatment", value)}
                  style={{
                    ...styles.pmButton,
                    ...(merged.predictionMarketTreatment === value ? styles.pmButtonActive : {}),
                  }}
                >
                  <span style={styles.pmLabel}>{meta.label}</span>
                  <span style={styles.pmDesc}>{meta.desc}</span>
                </button>
              ))}
            </div>
          </Section>

          <Section title="Trader Tax Status">
            <p style={styles.desc}>This marks the profile for future business-mode logic. Full Section 475(f) handling is deferred.</p>
            <button
              type="button"
              onClick={() => set("isTraderTaxStatus", !merged.isTraderTaxStatus)}
              style={{
                ...styles.toggleButton,
                background: merged.isTraderTaxStatus ? "#00C48C" : "#1E2130",
                color: merged.isTraderTaxStatus ? "#00140e" : "#8B8FA8",
              }}
            >
              {merged.isTraderTaxStatus ? "Enabled" : "Disabled"}
            </button>
          </Section>

          <div style={styles.balance}>
            <span>Tax Wallet reserved balance</span>
            <strong>{usd(data.reservedBalance)}</strong>
          </div>

          <div style={styles.actions}>
            {dirty ? <button type="button" onClick={() => setDraft({})} style={styles.secondary}>Discard</button> : null}
            <button type="button" onClick={save} disabled={!dirty || saving} style={{ ...styles.primary, opacity: !dirty || saving ? 0.5 : 1 }}>
              {saving ? "Saving..." : saved ? "Saved" : "Save settings"}
            </button>
          </div>

          <p style={styles.disclaimer}>These inputs are used for planning estimates only. Review all tax decisions with a qualified CPA before filing.</p>
        </>
      ) : null}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section style={styles.section}><span style={styles.sectionTitle}>{title}</span>{children}</section>;
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label style={styles.field}><span style={styles.fieldLabel}>{label}</span>{hint ? <span style={styles.hint}>{hint}</span> : null}{children}</label>;
}

function MoneyInput({ value, onChange, placeholder }: { value: number | null; onChange: (value: number | null) => void; placeholder?: string }) {
  const [raw, setRaw] = useState(value != null ? String(value) : "");
  useEffect(() => { setRaw(value != null ? String(value) : ""); }, [value]);
  return (
    <input
      type="number"
      value={raw}
      placeholder={placeholder ?? "0"}
      min={0}
      onChange={event => {
        setRaw(event.target.value);
        const parsed = Number.parseFloat(event.target.value);
        onChange(Number.isFinite(parsed) ? parsed : null);
      }}
      style={styles.input}
    />
  );
}

function State({ message }: { message: string }) {
  return <div style={styles.state}>{message}</div>;
}

const usd = (value: number | null) =>
  value == null ? "-" : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);

const styles: Record<string, CSSProperties> = {
  root: { background: "#0F1117", minHeight: "100vh", color: "#E8E9F0", fontFamily: "'Inter', system-ui, sans-serif", padding: "24px 28px", maxWidth: 760, margin: "0 auto" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, marginBottom: 24 },
  title: { fontSize: 22, fontWeight: 700, margin: 0 },
  subtitle: { color: "#8B8FA8", fontSize: 12, lineHeight: 1.5, margin: "4px 0 0" },
  yearPicker: { background: "#1E2130", border: "1px solid #2C2F45", color: "#E8E9F0", borderRadius: 6, padding: "6px 10px", fontSize: 13 },
  section: { background: "#141720", border: "1px solid #1E2130", borderRadius: 12, padding: "18px 20px", marginBottom: 14, display: "flex", flexDirection: "column", gap: 14 },
  sectionTitle: { fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" },
  desc: { color: "#8B8FA8", fontSize: 12, lineHeight: 1.5, margin: 0 },
  field: { display: "flex", flexDirection: "column", gap: 5 },
  fieldLabel: { color: "#E8E9F0", fontSize: 12, fontWeight: 600 },
  hint: { color: "#8B8FA8", fontSize: 11, lineHeight: 1.4 },
  input: { background: "#0F1117", border: "1px solid #2C2F45", borderRadius: 8, color: "#E8E9F0", fontSize: 14, fontFamily: "monospace", padding: "9px 12px", width: "100%", boxSizing: "border-box" },
  select: { background: "#0F1117", border: "1px solid #2C2F45", borderRadius: 8, color: "#E8E9F0", fontSize: 13, padding: "9px 12px", width: "100%" },
  preview: { display: "flex", justifyContent: "space-between", background: "#0F1117", border: "1px solid #1E2130", borderRadius: 8, padding: "10px 14px", color: "#8B8FA8" },
  pmGrid: { display: "grid", gap: 8 },
  pmButton: { textAlign: "left", background: "#0F1117", border: "1px solid #2C2F45", borderRadius: 8, color: "#E8E9F0", padding: "12px 14px", cursor: "pointer", display: "flex", flexDirection: "column", gap: 4 },
  pmButtonActive: { borderColor: "#00C48C", background: "#00C48C0A" },
  pmLabel: { fontSize: 13, fontWeight: 700 },
  pmDesc: { fontSize: 11, color: "#8B8FA8", lineHeight: 1.4 },
  toggleButton: { alignSelf: "flex-start", border: "1px solid #2C2F45", borderRadius: 999, fontWeight: 800, padding: "8px 18px", cursor: "pointer" },
  balance: { display: "flex", justifyContent: "space-between", alignItems: "center", background: "#141720", border: "1px solid #1E2130", borderRadius: 10, padding: "14px 18px", marginBottom: 14, color: "#8B8FA8" },
  actions: { display: "flex", justifyContent: "flex-end", gap: 10, marginBottom: 16 },
  primary: { background: "#00C48C", border: "none", borderRadius: 8, color: "#00140e", fontSize: 13, fontWeight: 800, padding: "9px 22px", cursor: "pointer" },
  secondary: { background: "transparent", border: "1px solid #2C2F45", borderRadius: 8, color: "#8B8FA8", fontSize: 13, padding: "9px 18px", cursor: "pointer" },
  disclaimer: { color: "#4B4F6A", fontSize: 10, lineHeight: 1.6 },
  error: { color: "#FF4D4F", fontSize: 13, marginBottom: 12 },
  state: { color: "#8B8FA8", padding: "32px 0", textAlign: "center" },
};
