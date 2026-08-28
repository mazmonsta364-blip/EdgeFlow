"use client";

import { useCallback, useEffect, useState } from "react";
import { ReportingCenter } from "./ReportingCenter";
import { TaxSettings } from "./TaxSettings";
import { TaxTimeline } from "./TaxTimeline";

interface QuarterRow {
  quarter: number;
  dueDate: string;
  projectedAmount: number;
  cumulativeTarget: number;
  status: string;
  paidAmount: number | null;
  paidAt: string | null;
}

interface SnapshotPoint {
  date: string;
  totalTax: number;
  reserved: number;
  healthScore: number;
}

interface DashboardData {
  taxYear: number;
  summary: {
    shortTermNetGain: number;
    longTermNetGain: number;
    section1256Net: number;
    ordinaryTradingIncome: number;
    deferredWashSaleLosses: number;
    todayRealized: number;
    estimatedDataCompleteness: number;
    unresolvedTradeCount: number;
  };
  liability: {
    totalFederalTax: number;
    stateTax: number;
    totalTax: number;
    effectiveTotalRate: number;
    marginalFederalRate: number;
    bracketHeadroom: number | null;
    safeHarborTarget: number | null;
    safeHarborVariant: "100" | "110" | null;
    fundingGap: number;
    onTrack: boolean;
    healthScore: number;
    nextPaymentDue: { quarter: number; dueDate: string; projectedAmount: number } | null;
  };
  reservedBalance: number;
  quarterlySchedule: QuarterRow[];
  snapshotSeries: SnapshotPoint[];
  profile: {
    filingStatus: string;
    stateCode: string | null;
    hasPriorYearData: boolean;
  };
  meta: {
    estimateDisclaimer: string;
    dataCompleteness: number;
    unresolvedCount: number;
  };
}

export function TaxDashboard({ initialYear }: { initialYear?: number }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "timeline" | "report" | "settings">("overview");
  const [year, setYear] = useState(initialYear ?? new Date().getFullYear());

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/tax/summary?year=${year}`);
      if (!res.ok) throw new Error("Failed to load tax summary");
      setData(await res.json());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <State message="Loading Tax Wallet..." />;
  if (error || !data) return <State message={error ?? "Tax Wallet failed to load"} action={load} />;

  const { liability, summary, reservedBalance, quarterlySchedule, snapshotSeries, meta } = data;
  const completeness = Math.round(meta.dataCompleteness * 100);
  const remainingNeeded = Math.max(0, liability.totalTax - reservedBalance);

  return (
    <div style={styles.root}>
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Tax Wallet</h1>
          <p style={styles.subtitle}>
            {data.taxYear} | {data.profile.filingStatus.replace("_", " ")}
            {data.profile.stateCode ? ` | ${data.profile.stateCode}` : ""}
          </p>
        </div>
        <div style={styles.headerRight}>
          {meta.unresolvedCount > 0 ? <span style={styles.unresolvedBadge}>{meta.unresolvedCount} need review</span> : null}
          <select value={year} onChange={event => setYear(Number.parseInt(event.target.value, 10))} style={styles.yearPicker}>
            {[2024, 2025, 2026].map(item => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
      </div>

      <div style={styles.tabs}>
        <button type="button" onClick={() => setActiveTab("overview")} style={{ ...styles.tab, ...(activeTab === "overview" ? styles.tabActive : {}) }}>Overview</button>
        <button type="button" onClick={() => setActiveTab("timeline")} style={{ ...styles.tab, ...(activeTab === "timeline" ? styles.tabActive : {}) }}>Trade Timeline</button>
        <button type="button" onClick={() => setActiveTab("report")} style={{ ...styles.tab, ...(activeTab === "report" ? styles.tabActive : {}) }}>Reports</button>
        <button type="button" onClick={() => setActiveTab("settings")} style={{ ...styles.tab, ...(activeTab === "settings" ? styles.tabActive : {}) }}>Settings</button>
      </div>

      {activeTab === "settings" ? <TaxSettings initialYear={year} /> : activeTab === "report" ? <ReportingCenter initialYear={year} /> : activeTab === "timeline" ? <TaxTimeline year={year} /> : (
        <>
          <div style={styles.heroRow}>
            <HeroBlock label="Total Estimated Tax" value={usd(liability.totalTax)} meta={`Federal ${usd(liability.totalFederalTax)}${liability.stateTax > 0 ? ` | State ${usd(liability.stateTax)}` : ""}`} />
            <div style={styles.heroDivider} />
            <HeroBlock label="Reserved" value={usd(reservedBalance)} meta={`${usd(remainingNeeded)} still needed`} accent="#00C48C" />
            <div style={styles.heroDivider} />
            <div style={{ ...styles.heroBlock, alignItems: "center" }}>
              <span style={styles.heroLabel}>Health Score</span>
              <HealthRing score={liability.healthScore} />
              <span style={{ ...styles.statusBadge, background: liability.onTrack ? "#00C48C22" : "#FF4D4F22", color: liability.onTrack ? "#00C48C" : "#FF4D4F" }}>
                {liability.onTrack ? "ON TRACK" : "NEEDS ATTENTION"}
              </span>
            </div>
          </div>

          <div style={styles.metricsGrid}>
            <MetricCard label="Short-Term Gains" value={usd(summary.shortTermNetGain)} sub="Taxed as ordinary income" accent={summary.shortTermNetGain >= 0 ? "red" : "green"} />
            <MetricCard label="Long-Term Gains" value={usd(summary.longTermNetGain)} sub="Preferential LTCG rates" accent={summary.longTermNetGain >= 0 ? "amber" : "green"} />
            <MetricCard label="Section 1256" value={usd(summary.section1256Net)} sub="60% LT / 40% ST split" />
            <MetricCard label="Effective Rate" value={pct(liability.effectiveTotalRate)} sub={`Marginal federal ${pct(liability.marginalFederalRate)}`} />
            <MetricCard label="Bracket Headroom" value={liability.bracketHeadroom != null ? usd(liability.bracketHeadroom) : "Top bracket"} sub="Until next bracket" accent={liability.bracketHeadroom == null ? "red" : liability.bracketHeadroom < 10_000 ? "amber" : "green"} />
            <MetricCard label="Wash Sales Deferred" value={usd(summary.deferredWashSaleLosses)} sub="Excluded from estimates" accent={summary.deferredWashSaleLosses > 0 ? "amber" : "neutral"} />
            <MetricCard label="Today's Realized" value={usd(summary.todayRealized)} sub="Today's tax impact" accent={summary.todayRealized >= 0 ? "red" : "green"} />
            <MetricCard label="Data Completeness" value={`${completeness}%`} sub={meta.unresolvedCount > 0 ? `${meta.unresolvedCount} unresolved` : "All trades classified"} accent={completeness === 100 ? "green" : completeness > 80 ? "amber" : "red"} />
          </div>

          <ForecastChart series={snapshotSeries} />

          <section style={styles.section}>
            <div style={styles.sectionHeader}>
              <span style={styles.sectionTitle}>Quarterly Estimates</span>
              {liability.nextPaymentDue ? <span style={styles.nextDue}>Next: {usd(liability.nextPaymentDue.projectedAmount)} due {fmtDate(liability.nextPaymentDue.dueDate)}</span> : null}
            </div>
            <div style={styles.quarterGrid}>
              {quarterlySchedule.map(quarter => <QuarterCard key={quarter.quarter} quarter={quarter} />)}
            </div>
          </section>

          {liability.safeHarborTarget ? (
            <div style={styles.safeHarborBar}>
              <span style={styles.safeHarborLabel}>Safe harbor target ({liability.safeHarborVariant}% of prior-year tax)</span>
              <span style={styles.safeHarborValue}>{usd(liability.safeHarborTarget)}</span>
            </div>
          ) : null}
          <p style={styles.disclaimer}>{data.meta.estimateDisclaimer}</p>
        </>
      )}
    </div>
  );
}

function HeroBlock({ label, value, meta, accent }: { label: string; value: string; meta: string; accent?: string }) {
  return <div style={styles.heroBlock}><span style={styles.heroLabel}>{label}</span><span style={{ ...styles.heroValue, color: accent ?? "#E8E9F0" }}>{value}</span><span style={styles.heroMeta}>{meta}</span></div>;
}

function MetricCard({ label, value, sub, accent = "neutral" }: { label: string; value: string; sub?: string; accent?: "green" | "red" | "amber" | "neutral" }) {
  const color = { green: "#00C48C", red: "#FF4D4F", amber: "#FAAD14", neutral: "#8B8FA8" }[accent];
  return <div style={styles.card}><span style={styles.cardLabel}>{label}</span><span style={{ ...styles.cardValue, color }}>{value}</span>{sub ? <span style={styles.cardSub}>{sub}</span> : null}</div>;
}

function HealthRing({ score }: { score: number }) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const fill = (score / 100) * circumference;
  const color = score >= 75 ? "#00C48C" : score >= 50 ? "#FAAD14" : "#FF4D4F";
  return (
    <div style={styles.healthRingWrap}>
      <svg width={92} height={92} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={46} cy={46} r={radius} fill="none" stroke="#1E2130" strokeWidth={8} />
        <circle cx={46} cy={46} r={radius} fill="none" stroke={color} strokeWidth={8} strokeDasharray={`${fill} ${circumference - fill}`} strokeLinecap="round" />
      </svg>
      <div style={styles.healthRingInner}><span style={{ ...styles.healthScore, color }}>{score}</span><span style={styles.healthLabel}>/ 100</span></div>
    </div>
  );
}

function ForecastChart({ series }: { series: SnapshotPoint[] }) {
  if (series.length < 2) return <div style={styles.chartEmpty}>Tax liability chart builds after your first few trading days.</div>;
  const maxTax = Math.max(...series.map(point => point.totalTax), 1);
  const width = 600;
  const height = 120;
  const points = series.map((point, index) => ({
    x: 8 + (index / (series.length - 1)) * (width - 16),
    y: 8 + (1 - point.totalTax / maxTax) * (height - 32),
    ...point,
  }));
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
  return <div style={styles.chartWrap}><div style={styles.chartHeader}><span style={styles.chartTitle}>Tax Liability Trend</span><span style={styles.chartSub}>Last {series.length} days</span></div><svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height }}><path d={path} fill="none" stroke="#00C48C" strokeWidth={1.5} />{points.map(point => <circle key={point.date} cx={point.x} cy={point.y} r={2.5} fill="#00C48C" />)}</svg></div>;
}

function QuarterCard({ quarter }: { quarter: QuarterRow }) {
  const color = { PAID: "#00C48C", UPCOMING: "#FAAD14", PROJECTED: "#8B8FA8", OVERDUE: "#FF4D4F" }[quarter.status] ?? "#8B8FA8";
  return <div style={styles.quarterCard}><span style={styles.quarterLabel}>Q{quarter.quarter}</span><span style={{ ...styles.quarterStatus, color }}>{quarter.status}</span><span style={styles.quarterAmount}>{usd(quarter.paidAmount ?? quarter.projectedAmount)}</span><span style={styles.quarterDue}>{fmtDate(quarter.dueDate)}</span></div>;
}

function State({ message, action }: { message: string; action?: () => void }) {
  return <div style={styles.stateWrap}><span style={styles.stateText}>{message}</span>{action ? <button type="button" onClick={action} style={styles.retryBtn}>Retry</button> : null}</div>;
}

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

const styles: Record<string, React.CSSProperties> = {
  root: { background: "#0F1117", minHeight: "100vh", color: "#E8E9F0", fontFamily: "'Inter', system-ui, sans-serif", padding: "24px 28px", maxWidth: 1100, margin: "0 auto" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 },
  headerRight: { display: "flex", alignItems: "center", gap: 12 },
  title: { fontSize: 22, fontWeight: 600, margin: 0, letterSpacing: "-0.3px" },
  subtitle: { fontSize: 12, color: "#8B8FA8", margin: "4px 0 0", letterSpacing: "0.4px", textTransform: "uppercase" },
  unresolvedBadge: { background: "#FAAD1422", color: "#FAAD14", fontSize: 11, padding: "4px 10px", borderRadius: 4, fontWeight: 500 },
  yearPicker: { background: "#1E2130", border: "1px solid #2C2F45", color: "#E8E9F0", borderRadius: 6, padding: "6px 10px", fontSize: 13 },
  tabs: { display: "flex", gap: 4, marginBottom: 24, borderBottom: "1px solid #1E2130" },
  tab: { background: "none", border: "none", color: "#8B8FA8", fontSize: 13, fontWeight: 500, padding: "8px 16px 10px", cursor: "pointer", borderBottom: "2px solid transparent" },
  tabActive: { color: "#E8E9F0", borderBottom: "2px solid #00C48C" },
  heroRow: { display: "flex", background: "#141720", borderRadius: 12, border: "1px solid #1E2130", marginBottom: 20, overflow: "hidden" },
  heroBlock: { flex: 1, padding: "22px 28px", display: "flex", flexDirection: "column", gap: 4 },
  heroDivider: { width: 1, background: "#1E2130", margin: "16px 0" },
  heroLabel: { fontSize: 11, color: "#8B8FA8", textTransform: "uppercase", letterSpacing: "0.6px", fontWeight: 500 },
  heroValue: { fontSize: 30, fontWeight: 700, fontFamily: "'JetBrains Mono','Fira Code',monospace", letterSpacing: "-0.5px", lineHeight: 1.1 },
  heroMeta: { fontSize: 12, color: "#8B8FA8", marginTop: 2 },
  healthRingWrap: { position: "relative", width: 92, height: 92, margin: "4px 0" },
  healthRingInner: { position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" },
  healthScore: { fontSize: 22, fontWeight: 700, fontFamily: "monospace", lineHeight: 1 },
  healthLabel: { fontSize: 10, color: "#8B8FA8" },
  statusBadge: { fontSize: 10, fontWeight: 600, letterSpacing: "0.8px", padding: "3px 8px", borderRadius: 4, marginTop: 6, alignSelf: "center" },
  metricsGrid: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 20 },
  card: { background: "#141720", border: "1px solid #1E2130", borderRadius: 10, padding: "16px 18px", display: "flex", flexDirection: "column", gap: 4 },
  cardLabel: { fontSize: 11, color: "#8B8FA8", textTransform: "uppercase", letterSpacing: "0.5px", fontWeight: 500 },
  cardValue: { fontSize: 18, fontWeight: 700, fontFamily: "'JetBrains Mono',monospace" },
  cardSub: { fontSize: 11, color: "#8B8FA8" },
  chartWrap: { background: "#141720", border: "1px solid #1E2130", borderRadius: 10, padding: "16px 20px 10px", marginBottom: 20 },
  chartHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  chartTitle: { fontSize: 12, fontWeight: 600, color: "#E8E9F0", textTransform: "uppercase", letterSpacing: "0.5px" },
  chartSub: { fontSize: 11, color: "#8B8FA8" },
  chartEmpty: { background: "#141720", border: "1px solid #1E2130", borderRadius: 10, padding: "32px 20px", marginBottom: 20, textAlign: "center", color: "#8B8FA8", fontSize: 13 },
  section: { marginBottom: 20 },
  sectionHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  sectionTitle: { fontSize: 12, fontWeight: 600, color: "#E8E9F0", textTransform: "uppercase", letterSpacing: "0.5px" },
  nextDue: { fontSize: 12, color: "#FAAD14" },
  quarterGrid: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 },
  quarterCard: { background: "#141720", border: "1px solid #1E2130", borderRadius: 10, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 4 },
  quarterLabel: { fontSize: 11, color: "#8B8FA8", textTransform: "uppercase", letterSpacing: "0.5px", fontWeight: 600 },
  quarterStatus: { fontSize: 12, fontWeight: 600 },
  quarterAmount: { fontSize: 16, fontWeight: 700, fontFamily: "monospace", color: "#E8E9F0" },
  quarterDue: { fontSize: 11, color: "#8B8FA8" },
  safeHarborBar: { display: "flex", justifyContent: "space-between", alignItems: "center", background: "#141720", border: "1px solid #1E2130", borderRadius: 8, padding: "12px 18px", marginBottom: 20 },
  safeHarborLabel: { fontSize: 12, color: "#8B8FA8" },
  safeHarborValue: { fontSize: 14, fontWeight: 600, fontFamily: "monospace", color: "#E8E9F0" },
  disclaimer: { fontSize: 11, color: "#4B4F6A", lineHeight: 1.5, marginTop: 8 },
  stateWrap: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 320, gap: 16, background: "#0F1117", color: "#8B8FA8" },
  stateText: { fontSize: 14, color: "#8B8FA8" },
  retryBtn: { background: "#1E2130", border: "1px solid #2C2F45", color: "#E8E9F0", borderRadius: 6, padding: "8px 20px", cursor: "pointer", fontSize: 13 },
};
