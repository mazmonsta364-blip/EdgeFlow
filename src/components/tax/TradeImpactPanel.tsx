"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

interface ImpactAlternative {
  label: string;
  description: string;
  estimatedTaxOnTrade: number;
  taxSavingVsNow: number;
}

interface ImpactData {
  grossGain: number;
  treatment: string;
  holdingDays: number;
  isSection1256: boolean;
  marginalFederalRate: number;
  combinedRate: number;
  estimatedTaxOnTrade: number;
  afterTaxGain: number;
  liabilityBefore: { totalTax: number; bracketHeadroom: number | null };
  liabilityAfter: { totalTax: number; bracketHeadroom: number | null };
  liabilityDelta: number;
  bracketWarning: { triggered: boolean; message: string | null };
  reservePrompt: { suggestedReserve: number; rateUsed: number } | null;
  alternatives: ImpactAlternative[];
  meta: { estimateDisclaimer: string };
}

export interface TradeImpactPanelProps {
  ticker: string;
  underlyingSymbol?: string;
  instrumentType: string;
  openedAt: string;
  quantity: number;
  costBasis: number;
  exitPrice: number;
  exitFees?: number;
  contractMultiplier?: number;
  year?: number;
  onReserveConfirm?: (amount: number) => Promise<void> | void;
}

const TREATMENTS: Record<string, { label: string; color: string }> = {
  SHORT_TERM: { label: "Short-term", color: "#FF9966" },
  LONG_TERM: { label: "Long-term", color: "#00C48C" },
  SIXTY_FORTY: { label: "Section 1256", color: "#6C8EF5" },
  ORDINARY_INCOME: { label: "Ordinary income", color: "#FAAD14" },
};

export function TradeImpactPanel({
  ticker,
  underlyingSymbol,
  instrumentType,
  openedAt,
  quantity,
  costBasis,
  exitPrice,
  exitFees,
  contractMultiplier,
  year,
  onReserveConfirm,
}: TradeImpactPanelProps) {
  const [data, setData] = useState<ImpactData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reserveConfirmed, setReserveConfirmed] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!exitPrice || exitPrice <= 0 || !costBasis || !quantity) return;

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      setError(null);
      setReserveConfirmed(false);
      try {
        const res = await fetch("/api/tax/estimate-close", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ticker,
            underlyingSymbol,
            instrumentType,
            openedAt,
            quantity,
            costBasis,
            hypotheticalExitPrice: exitPrice,
            hypotheticalExitFees: exitFees,
            contractMultiplier,
            year,
          }),
        });
        if (!res.ok) throw new Error("Tax estimate unavailable");
        setData(await res.json());
      } catch {
        setError("Tax estimate unavailable");
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [ticker, underlyingSymbol, instrumentType, openedAt, quantity, costBasis, exitPrice, exitFees, contractMultiplier, year]);

  if (!exitPrice || exitPrice <= 0) return null;

  const treatment = data ? TREATMENTS[data.treatment] ?? { label: data.treatment, color: "#8B8FA8" } : null;
  const gainColor = data && data.grossGain < 0 ? "#00C48C" : "#FF4D4F";

  return (
    <div style={styles.root}>
      <div style={styles.header}>
        <span style={styles.headerTitle}>Tax Impact</span>
        <span style={styles.headerSub}>Planning estimate</span>
      </div>

      {loading && !data ? <div style={styles.muted}>Computing...</div> : null}
      {error ? <div style={styles.error}>{error}</div> : null}

      {data ? (
        <>
          <div style={styles.metricsRow}>
            <Metric label="Gross" value={`${data.grossGain >= 0 ? "+" : ""}${usd(data.grossGain)}`} color={gainColor} />
            <Metric label="Est. tax" value={`-${usd(data.estimatedTaxOnTrade)}`} color="#FF4D4F" sub={`${pct(data.combinedRate)} est.`} />
            <Metric label="After-tax" value={`${data.afterTaxGain >= 0 ? "+" : ""}${usd(data.afterTaxGain)}`} color={data.afterTaxGain >= 0 ? "#00C48C" : "#FF4D4F"} />
          </div>

          <div style={styles.tagRow}>
            {treatment ? <span style={{ ...styles.badge, color: treatment.color, borderColor: `${treatment.color}55` }}>{treatment.label}</span> : null}
            <span style={styles.tag}>{data.holdingDays}d held</span>
            <span style={styles.tag}>{pct(data.marginalFederalRate)} marginal fed</span>
          </div>

          <div style={styles.ytdRow}>
            <span style={styles.ytdLabel}>YTD liability</span>
            <span>{usd(data.liabilityBefore.totalTax)}</span>
            <span style={styles.arrow}>to</span>
            <span style={{ color: data.liabilityDelta > 0 ? "#FF4D4F" : "#00C48C", fontWeight: 700 }}>
              {usd(data.liabilityAfter.totalTax)}
            </span>
          </div>

          {data.bracketWarning.triggered && data.bracketWarning.message ? (
            <div style={styles.warning}>{data.bracketWarning.message}</div>
          ) : null}

          {data.alternatives.map(alt => (
            <div key={alt.label} style={alt.taxSavingVsNow > 0 ? styles.alt : styles.note}>
              <div style={styles.altTitle}>
                <span>{alt.label}</span>
                {alt.taxSavingVsNow > 0 ? <strong>Save {usd(alt.taxSavingVsNow)}</strong> : null}
              </div>
              <div style={styles.altDesc}>{alt.description}</div>
            </div>
          ))}

          {data.reservePrompt && data.grossGain > 0 && !reserveConfirmed ? (
            <div style={styles.reserveRow}>
              <div>
                <div style={styles.reserveLabel}>Reserve for taxes</div>
                <div style={styles.reserveAmount}>{usd(data.reservePrompt.suggestedReserve)}</div>
              </div>
              <button
                type="button"
                style={styles.reserveButton}
                onClick={async () => {
                  setReserveConfirmed(true);
                  await onReserveConfirm?.(data.reservePrompt!.suggestedReserve);
                }}
              >
                Reserve
              </button>
            </div>
          ) : null}

          {reserveConfirmed ? <div style={styles.confirmed}>Reserve marked in Tax Wallet</div> : null}
          <p style={styles.disclaimer}>{data.meta.estimateDisclaimer}</p>
        </>
      ) : null}
    </div>
  );
}

function Metric({ label, value, color, sub }: { label: string; value: string; color: string; sub?: string }) {
  return (
    <div style={styles.metric}>
      <span style={styles.metricLabel}>{label}</span>
      <span style={{ ...styles.metricValue, color }}>{value}</span>
      {sub ? <span style={styles.metricSub}>{sub}</span> : null}
    </div>
  );
}

function usd(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

function pct(n: number): string {
  return `${(n * 100).toFixed(1)}%`;
}

const styles: Record<string, CSSProperties> = {
  root: {
    background: "#141720",
    border: "1px solid #1E2130",
    borderRadius: 8,
    padding: "14px 16px",
    display: "flex",
    flexDirection: "column",
    gap: 10,
  },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  headerTitle: { fontSize: 11, fontWeight: 700, color: "#E8E9F0", textTransform: "uppercase", letterSpacing: "0.08em" },
  headerSub: { fontSize: 10, color: "#4B4F6A" },
  muted: { fontSize: 12, color: "#8B8FA8" },
  error: { fontSize: 12, color: "#FF4D4F" },
  metricsRow: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 },
  metric: { background: "#0F1117", border: "1px solid #1E2130", borderRadius: 6, padding: "9px 10px", minWidth: 0 },
  metricLabel: { display: "block", fontSize: 10, color: "#4B4F6A", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 },
  metricValue: { display: "block", fontSize: 15, fontWeight: 800, fontFamily: "monospace", overflowWrap: "anywhere" },
  metricSub: { display: "block", fontSize: 10, color: "#8B8FA8", marginTop: 2 },
  tagRow: { display: "flex", gap: 7, flexWrap: "wrap", alignItems: "center" },
  badge: { border: "1px solid", borderRadius: 4, padding: "2px 7px", fontSize: 10, fontWeight: 700 },
  tag: { color: "#8B8FA8", fontSize: 11 },
  ytdRow: { display: "flex", alignItems: "center", gap: 7, color: "#8B8FA8", fontSize: 12, fontFamily: "monospace", flexWrap: "wrap" },
  ytdLabel: { color: "#4B4F6A", textTransform: "uppercase", letterSpacing: "0.05em", fontFamily: "inherit", fontSize: 10 },
  arrow: { color: "#4B4F6A" },
  warning: { background: "#FAAD1412", border: "1px solid #FAAD1430", color: "#FAAD14", borderRadius: 6, padding: "8px 10px", fontSize: 11, lineHeight: 1.45 },
  alt: { background: "#00C48C0A", border: "1px solid #00C48C22", borderRadius: 6, padding: "8px 10px", color: "#8B8FA8", fontSize: 11 },
  note: { background: "#6C8EF508", border: "1px solid #6C8EF522", borderRadius: 6, padding: "8px 10px", color: "#8B8FA8", fontSize: 11 },
  altTitle: { display: "flex", justifyContent: "space-between", gap: 10, color: "#00C48C", fontWeight: 700 },
  altDesc: { marginTop: 3, lineHeight: 1.45 },
  reserveRow: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, background: "#00C48C0A", border: "1px solid #00C48C30", borderRadius: 8, padding: "10px 12px" },
  reserveLabel: { fontSize: 10, color: "#8B8FA8", textTransform: "uppercase", letterSpacing: "0.06em" },
  reserveAmount: { color: "#00C48C", fontWeight: 800, fontSize: 16, fontFamily: "monospace" },
  reserveButton: { background: "#00C48C", border: "none", borderRadius: 6, color: "#000", fontSize: 13, fontWeight: 800, padding: "8px 16px", cursor: "pointer" },
  confirmed: { color: "#00C48C", fontSize: 12, fontWeight: 600 },
  disclaimer: { color: "#4B4F6A", fontSize: 10, lineHeight: 1.45, margin: 0 },
};
