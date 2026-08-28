"use client";

import { useCallback, useEffect, useState } from "react";

interface TaxLotRow {
  id: string;
  ticker: string;
  underlyingSymbol: string | null;
  assetClass: string;
  treatment: string;
  status: string;
  reviewReason: string | null;
  openedAt: string | null;
  closedAt: string;
  holdingDays: number | null;
  quantity: number;
  realizedGain: number;
  fees: number;
  washSaleStatus: string;
  washSaleNote: string | null;
  potentialDisallowedLoss: number | null;
  broker: string | null;
  ytdRunningGain: number | null;
}

interface TradesResponse {
  page: number;
  totalPages: number;
  total: number;
  lots: TaxLotRow[];
}

const TREATMENT_META: Record<string, { label: string; color: string; bg: string }> = {
  SHORT_TERM: { label: "ST", color: "#FF9966", bg: "#FF996620" },
  LONG_TERM: { label: "LT", color: "#00C48C", bg: "#00C48C20" },
  SIXTY_FORTY: { label: "1256", color: "#6C8EF5", bg: "#6C8EF520" },
  ORDINARY_INCOME: { label: "OI", color: "#FAAD14", bg: "#FAAD1420" },
  QUALIFIED_DIVIDEND: { label: "QD", color: "#00C48C", bg: "#00C48C20" },
};

const STATUS_TABS = [
  { value: "ALL", label: "All trades" },
  { value: "CLASSIFIED", label: "Classified" },
  { value: "UNRESOLVED", label: "Needs review" },
  { value: "CPA_PENDING", label: "CPA pending" },
];

export function TaxTimeline({ year }: { year: number }) {
  const [data, setData] = useState<TradesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("ALL");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/tax/trades?year=${year}&page=${page}&limit=50&status=${statusFilter}`);
      if (!res.ok) throw new Error("Failed to load trades");
      setData(await res.json());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [year, page, statusFilter]);

  useEffect(() => setPage(1), [statusFilter]);
  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <div style={styles.filterRow}>
        {STATUS_TABS.map(tab => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setStatusFilter(tab.value)}
            style={{ ...styles.filterTab, ...(statusFilter === tab.value ? styles.filterTabActive : {}) }}
          >
            {tab.label}
          </button>
        ))}
        {data ? <span style={styles.totalCount}>{data.total} trade{data.total === 1 ? "" : "s"}</span> : null}
      </div>

      <div style={styles.colHeaders}>
        <span style={{ flex: "0 0 160px" }}>Instrument</span>
        <span style={{ flex: "0 0 100px" }}>Treatment</span>
        <span style={{ flex: "0 0 180px" }}>Dates / Holding</span>
        <span style={{ flex: "0 0 110px", textAlign: "right" }}>Realized</span>
        <span style={{ flex: "0 0 110px", textAlign: "right" }}>YTD total</span>
      </div>

      {loading ? (
        <div style={styles.emptyState}>Loading...</div>
      ) : error ? (
        <div style={styles.emptyState}>{error}</div>
      ) : data?.lots.length === 0 ? (
        <div style={styles.emptyState}>{statusFilter === "ALL" ? "No closed trades yet this year." : "No trades with this status."}</div>
      ) : (
        <div style={styles.rowList}>
          {data?.lots.map(lot => <LotRow key={lot.id} lot={lot} />)}
        </div>
      )}

      {data && data.totalPages > 1 ? (
        <div style={styles.pagination}>
          <button type="button" style={styles.pageBtn} disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
          <span style={styles.pageInfo}>{page} / {data.totalPages}</span>
          <button type="button" style={styles.pageBtn} disabled={page === data.totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      ) : null}
    </div>
  );
}

function LotRow({ lot }: { lot: TaxLotRow }) {
  const gainColor = lot.realizedGain >= 0 ? "#FF4D4F" : "#00C48C";
  const isWash = lot.washSaleStatus === "FLAGGED" || lot.washSaleStatus === "CONFIRMED";
  return (
    <div style={styles.row}>
      <div style={styles.rowTicker}>
        <span style={styles.tickerName}>{lot.underlyingSymbol ?? lot.ticker}</span>
        <span style={styles.tickerSub}>{lot.assetClass.replace("_1256", " 1256").replace("_", " ")}</span>
        {lot.broker ? <span style={styles.brokerTag}>{lot.broker}</span> : null}
      </div>
      <div style={styles.rowBadges}>
        <TreatmentBadge treatment={lot.treatment} />
        {lot.status !== "CLASSIFIED" ? <span style={styles.statusBadge}>{lot.status.replace("_", " ")}</span> : null}
      </div>
      <div style={styles.rowDates}>
        <span style={styles.dateValue}>{lot.openedAt ? fmtDate(lot.openedAt) : "--"} to {fmtDate(lot.closedAt)}</span>
        {lot.holdingDays != null ? <span style={styles.dateSub}>{lot.holdingDays}d held</span> : null}
      </div>
      <div style={styles.rowPnl}>
        <span style={{ ...styles.gainValue, color: gainColor }}>{lot.realizedGain >= 0 ? "+" : ""}{usd(lot.realizedGain)}</span>
        {lot.fees > 0 ? <span style={styles.gainSub}>Fees {usd(lot.fees)}</span> : null}
      </div>
      <div style={styles.rowYtd}>
        {lot.ytdRunningGain != null ? (
          <>
            <span style={styles.ytdLabel}>YTD</span>
            <span style={{ ...styles.ytdValue, color: lot.ytdRunningGain >= 0 ? "#FF9966" : "#00C48C" }}>
              {lot.ytdRunningGain >= 0 ? "+" : ""}{usd(lot.ytdRunningGain)}
            </span>
          </>
        ) : null}
      </div>
      {isWash ? (
        <div style={styles.washChip} title={lot.washSaleNote ?? undefined}>
          Wash sale {lot.potentialDisallowedLoss != null ? <span style={styles.washAmount}>{usd(lot.potentialDisallowedLoss)}</span> : null}
        </div>
      ) : null}
      {lot.status === "UNRESOLVED" && lot.reviewReason ? <div style={styles.reviewReason}>{lot.reviewReason}</div> : null}
    </div>
  );
}

function TreatmentBadge({ treatment }: { treatment: string }) {
  const meta = TREATMENT_META[treatment] ?? { label: treatment.slice(0, 4), color: "#8B8FA8", bg: "#8B8FA820" };
  return <span style={{ ...styles.treatmentBadge, color: meta.color, background: meta.bg }}>{meta.label}</span>;
}

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "2-digit" });

const styles: Record<string, React.CSSProperties> = {
  filterRow: { display: "flex", gap: 4, alignItems: "center", marginBottom: 16 },
  filterTab: { background: "none", border: "1px solid #1E2130", color: "#8B8FA8", fontSize: 12, fontWeight: 500, padding: "5px 12px", borderRadius: 6, cursor: "pointer" },
  filterTabActive: { background: "#1E2130", color: "#E8E9F0", borderColor: "#2C2F45" },
  totalCount: { marginLeft: "auto", fontSize: 12, color: "#8B8FA8" },
  colHeaders: { display: "flex", gap: 8, padding: "6px 14px", fontSize: 10, color: "#4B4F6A", textTransform: "uppercase", letterSpacing: "0.6px", fontWeight: 600, borderBottom: "1px solid #1E2130" },
  rowList: { display: "flex", flexDirection: "column", gap: 2 },
  row: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: "12px 14px", background: "#141720", borderRadius: 8, border: "1px solid #1E2130" },
  rowTicker: { flex: "0 0 160px", display: "flex", flexDirection: "column", gap: 2 },
  tickerName: { fontSize: 14, fontWeight: 600, fontFamily: "monospace", color: "#E8E9F0" },
  tickerSub: { fontSize: 10, color: "#8B8FA8", textTransform: "uppercase", letterSpacing: "0.4px" },
  brokerTag: { fontSize: 10, color: "#4B4F6A" },
  rowBadges: { flex: "0 0 100px", display: "flex", flexDirection: "column", gap: 4 },
  treatmentBadge: { display: "inline-block", padding: "2px 7px", borderRadius: 4, fontSize: 10, fontWeight: 700, letterSpacing: "0.6px", fontFamily: "monospace" },
  statusBadge: { fontSize: 11, color: "#FAAD14", fontWeight: 500 },
  rowDates: { flex: "0 0 180px", display: "flex", flexDirection: "column", gap: 2 },
  dateValue: { fontSize: 12, fontFamily: "monospace", color: "#E8E9F0" },
  dateSub: { fontSize: 11, color: "#8B8FA8" },
  rowPnl: { flex: "0 0 110px", textAlign: "right", display: "flex", flexDirection: "column", gap: 2 },
  gainValue: { fontSize: 14, fontWeight: 700, fontFamily: "monospace" },
  gainSub: { fontSize: 11, color: "#8B8FA8" },
  rowYtd: { flex: "0 0 110px", textAlign: "right", display: "flex", flexDirection: "column", gap: 2 },
  ytdLabel: { fontSize: 10, color: "#4B4F6A", textTransform: "uppercase", letterSpacing: "0.5px" },
  ytdValue: { fontSize: 12, fontFamily: "monospace", fontWeight: 600 },
  washChip: { width: "100%", background: "#FAAD1415", border: "1px solid #FAAD1430", color: "#FAAD14", fontSize: 11, padding: "4px 10px", borderRadius: 4, fontWeight: 500, marginTop: 4 },
  washAmount: { fontFamily: "monospace", fontWeight: 700 },
  reviewReason: { width: "100%", fontSize: 11, color: "#8B8FA8", borderLeft: "2px solid #FAAD14", paddingLeft: 8, marginTop: 4, lineHeight: 1.4 },
  emptyState: { textAlign: "center", padding: "48px 0", fontSize: 14, color: "#4B4F6A" },
  pagination: { display: "flex", justifyContent: "center", alignItems: "center", gap: 16, marginTop: 20 },
  pageBtn: { background: "#1E2130", border: "1px solid #2C2F45", color: "#E8E9F0", borderRadius: 6, padding: "7px 16px", cursor: "pointer", fontSize: 13 },
  pageInfo: { fontSize: 13, color: "#8B8FA8", fontFamily: "monospace" },
};
