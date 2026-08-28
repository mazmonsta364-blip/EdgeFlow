"use client";

import { useCallback, useEffect, useState, type CSSProperties } from "react";

interface ReportMeta {
  taxYear: number;
  generatedAt: string;
  filingStatus: string;
  stateCode: string | null;
  dataCompleteness: number;
  unresolvedTradeCount: number;
  estimateDisclaimer: string;
  summary: {
    shortTermNetGain: number;
    longTermNetGain: number;
    section1256Net: number;
    ordinaryTradingIncome: number;
    deferredWashSaleLosses: number;
    totalRealizedGain: number;
    feesAndExpenses: number;
  };
  liability: {
    totalFederalTax: number;
    stateTax: number;
    totalTax: number;
    effectiveTotalRate: number;
    marginalFederalRate: number;
    fundingGap: number;
  };
  brokerSummary: { broker: string; lotCount: number; totalRealizedGain: number }[];
  washSales: { ticker: string; potentialDisallowedLoss: number }[];
  shortTermLots: unknown[];
  longTermLots: unknown[];
  section1256Lots: unknown[];
  ordinaryIncomeLots: unknown[];
}

export function ReportingCenter({ initialYear }: { initialYear?: number }) {
  const [year, setYear] = useState(initialYear ?? new Date().getFullYear());
  const [data, setData] = useState<ReportMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/tax/report?year=${year}&format=json`);
      if (!res.ok) throw new Error("Failed to load report");
      setData(await res.json());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => { load(); }, [load]);

  const completeness = data ? Math.round(data.dataCompleteness * 100) : 0;
  const readyColor = completeness === 100 ? "#00C48C" : completeness > 80 ? "#FAAD14" : "#FF4D4F";

  return (
    <div style={styles.root}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>CPA Export Center</h1>
          <p style={styles.subtitle}>Tax year {year} reports for planning and CPA review</p>
        </div>
        <select value={year} onChange={event => setYear(Number.parseInt(event.target.value, 10))} style={styles.yearPicker}>
          {[2024, 2025, 2026].map(item => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>

      {loading ? <State message="Building report..." /> : null}
      {error ? <State message={error} action={load} /> : null}

      {data && !loading ? (
        <>
          <div style={styles.completenessWrap}>
            <div style={styles.completenessHeader}>
              <span style={styles.completenessLabel}>Report completeness</span>
              <span style={{ ...styles.completenessValue, color: readyColor }}>{completeness}%</span>
            </div>
            <div style={styles.track}>
              <div style={{ ...styles.bar, width: `${completeness}%`, background: readyColor }} />
            </div>
            {data.unresolvedTradeCount > 0 ? (
              <p style={styles.warningText}>
                {data.unresolvedTradeCount} unresolved trade{data.unresolvedTradeCount === 1 ? "" : "s"} excluded from totals.
              </p>
            ) : null}
          </div>

          <div style={styles.liabGrid}>
            <Metric label="Federal tax" value={usd(data.liability.totalFederalTax)} />
            <Metric label={data.stateCode ? `State tax (${data.stateCode})` : "State tax"} value={usd(data.liability.stateTax)} />
            <Metric label="Total estimate" value={usd(data.liability.totalTax)} accent="#FF4D4F" />
            <Metric label="Effective rate" value={pct(data.liability.effectiveTotalRate)} />
          </div>

          <div style={styles.sectionsGrid}>
            <SectionCard title="Short-Term" count={data.shortTermLots.length} amount={data.summary.shortTermNetGain} formNote="Form 8949 Part I" color="#FF9966" />
            <SectionCard title="Long-Term" count={data.longTermLots.length} amount={data.summary.longTermNetGain} formNote="Form 8949 Part II" color="#00C48C" />
            <SectionCard title="Section 1256" count={data.section1256Lots.length} amount={data.summary.section1256Net} formNote="Form 6781" color="#6C8EF5" />
            <SectionCard title="Ordinary Income" count={data.ordinaryIncomeLots.length} amount={data.summary.ordinaryTradingIncome} formNote="Schedule 1" color="#FAAD14" />
          </div>

          {data.washSales.length ? (
            <div style={styles.washCallout}>
              <strong>{data.washSales.length} wash sale{data.washSales.length === 1 ? "" : "s"} need CPA review</strong>
              <span>
                {usd(data.washSales.reduce((sum, item) => sum + item.potentialDisallowedLoss, 0))} in deferred losses included in the export.
              </span>
            </div>
          ) : null}

          {data.brokerSummary.length ? (
            <div style={styles.brokerBox}>
              <span style={styles.boxTitle}>Broker Summary</span>
              {data.brokerSummary.map(broker => (
                <div key={broker.broker} style={styles.brokerRow}>
                  <span>{broker.broker}</span>
                  <span>{broker.lotCount} trades</span>
                  <strong style={{ color: broker.totalRealizedGain >= 0 ? "#FF4D4F" : "#00C48C" }}>
                    {broker.totalRealizedGain >= 0 ? "+" : ""}{usd(broker.totalRealizedGain)}
                  </strong>
                </div>
              ))}
            </div>
          ) : null}

          <div style={styles.exportBox}>
            <span style={styles.boxTitle}>Download</span>
            <div style={styles.exportGrid}>
              <ExportButton label="PDF Report" format="pdf" year={year} />
              <ExportButton label="CSV Export" format="csv" year={year} />
              <ExportButton label="JSON Data" format="json" year={year} />
            </div>
            <p style={styles.note}>PDF may require Python/reportlab on the host. CSV and JSON are ready now.</p>
          </div>

          <p style={styles.disclaimer}>{data.estimateDisclaimer}</p>
        </>
      ) : null}
    </div>
  );
}

function Metric({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div style={styles.metric}>
      <span style={styles.metricLabel}>{label}</span>
      <span style={{ ...styles.metricValue, color: accent ?? "#E8E9F0" }}>{value}</span>
    </div>
  );
}

function SectionCard({ title, count, amount, color, formNote }: { title: string; count: number; amount: number; color: string; formNote: string }) {
  return (
    <div style={{ ...styles.sectionCard, borderLeftColor: color }}>
      <div style={styles.sectionHead}>
        <span>{title}</span>
        <strong style={{ color }}>{count}</strong>
      </div>
      <span style={{ ...styles.sectionAmount, color: amount >= 0 ? "#FF4D4F" : "#00C48C" }}>
        {amount >= 0 ? "+" : ""}{usd(amount)}
      </span>
      <span style={styles.sectionNote}>{formNote}</span>
    </div>
  );
}

function ExportButton({ label, format, year }: { label: string; format: "csv" | "pdf" | "json"; year: number }) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  async function download() {
    if (state === "loading") return;
    setState("loading");
    try {
      const res = await fetch(`/api/tax/report?year=${year}&format=${format}`);
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `edgeflow-tax-${year}.${format}`;
      link.click();
      URL.revokeObjectURL(url);
      setState("done");
    } catch {
      setState("error");
    } finally {
      setTimeout(() => setState("idle"), 2500);
    }
  }
  const text = state === "loading" ? "Generating..." : state === "done" ? "Downloaded" : state === "error" ? "Not ready" : label;
  return <button type="button" onClick={download} style={styles.exportButton}>{text}</button>;
}

function State({ message, action }: { message: string; action?: () => void }) {
  return <div style={styles.state}><span>{message}</span>{action ? <button type="button" onClick={action} style={styles.retry}>Retry</button> : null}</div>;
}

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

const styles: Record<string, CSSProperties> = {
  root: { background: "#0F1117", minHeight: "100vh", color: "#E8E9F0", fontFamily: "'Inter', system-ui, sans-serif", padding: "24px 28px", maxWidth: 1000, margin: "0 auto" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 },
  title: { fontSize: 22, fontWeight: 700, margin: 0 },
  subtitle: { fontSize: 12, color: "#8B8FA8", margin: "4px 0 0" },
  yearPicker: { background: "#1E2130", border: "1px solid #2C2F45", color: "#E8E9F0", borderRadius: 6, padding: "6px 10px", fontSize: 13 },
  completenessWrap: { background: "#141720", border: "1px solid #1E2130", borderRadius: 10, padding: "16px 18px", marginBottom: 16 },
  completenessHeader: { display: "flex", justifyContent: "space-between", marginBottom: 8 },
  completenessLabel: { fontSize: 12, color: "#8B8FA8", fontWeight: 600 },
  completenessValue: { fontSize: 14, fontWeight: 800, fontFamily: "monospace" },
  track: { height: 6, background: "#1E2130", borderRadius: 4, overflow: "hidden" },
  bar: { height: "100%", borderRadius: 4 },
  warningText: { color: "#FAAD14", fontSize: 11, margin: "8px 0 0" },
  liabGrid: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 16 },
  metric: { background: "#141720", border: "1px solid #1E2130", borderRadius: 10, padding: "14px 16px" },
  metricLabel: { display: "block", color: "#8B8FA8", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 },
  metricValue: { fontSize: 17, fontWeight: 800, fontFamily: "monospace" },
  sectionsGrid: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 16 },
  sectionCard: { background: "#141720", border: "1px solid #1E2130", borderLeft: "3px solid", borderRadius: "0 10px 10px 0", padding: "14px 16px" },
  sectionHead: { display: "flex", justifyContent: "space-between", fontSize: 12, color: "#E8E9F0", marginBottom: 6 },
  sectionAmount: { display: "block", fontSize: 16, fontWeight: 800, fontFamily: "monospace" },
  sectionNote: { color: "#8B8FA8", fontSize: 10 },
  washCallout: { display: "flex", flexDirection: "column", gap: 3, color: "#FF4D4F", background: "#FF4D4F0A", border: "1px solid #FF4D4F28", borderRadius: 8, padding: "12px 14px", marginBottom: 16, fontSize: 12 },
  brokerBox: { background: "#141720", border: "1px solid #1E2130", borderRadius: 10, padding: "14px 18px", marginBottom: 16 },
  boxTitle: { display: "block", color: "#8B8FA8", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 12, fontWeight: 700 },
  brokerRow: { display: "grid", gridTemplateColumns: "1fr 120px 140px", gap: 12, padding: "6px 0", color: "#E8E9F0", fontSize: 13 },
  exportBox: { background: "#141720", border: "1px solid #1E2130", borderRadius: 10, padding: "18px 20px", marginBottom: 20 },
  exportGrid: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 },
  exportButton: { background: "#0F1117", border: "1px solid #2C2F45", borderRadius: 8, color: "#E8E9F0", padding: "12px 14px", cursor: "pointer", fontWeight: 700 },
  note: { color: "#8B8FA8", fontSize: 11, margin: "12px 0 0" },
  disclaimer: { color: "#4B4F6A", fontSize: 10, lineHeight: 1.5 },
  state: { display: "flex", alignItems: "center", justifyContent: "center", minHeight: 220, gap: 12, color: "#8B8FA8" },
  retry: { background: "#1E2130", border: "1px solid #2C2F45", color: "#E8E9F0", borderRadius: 6, padding: "7px 16px", cursor: "pointer" },
};
