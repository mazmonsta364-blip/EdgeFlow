"use client";

import { useState, type CSSProperties } from "react";

export interface TaxCoachCalloutProps {
  reservePrompt: { suggestedReserve: number; rateUsed: number } | null;
  bracketCrossed: boolean;
  isSection1256: boolean;
  afterTaxGain: number;
  tradeGain: number;
  onReserveConfirm?: (amount: number) => Promise<void>;
}

export function TaxCoachCallout({
  reservePrompt,
  bracketCrossed,
  isSection1256,
  afterTaxGain,
  tradeGain,
  onReserveConfirm,
}: TaxCoachCalloutProps) {
  const [reserveState, setReserveState] = useState<"idle" | "loading" | "confirmed">("idle");

  const hasContent = tradeGain !== 0 || reservePrompt || bracketCrossed || isSection1256;
  if (!hasContent) return null;

  async function reserve() {
    if (!reservePrompt || reserveState !== "idle") return;
    setReserveState("loading");
    try {
      await onReserveConfirm?.(reservePrompt.suggestedReserve);
      setReserveState("confirmed");
    } catch {
      setReserveState("idle");
    }
  }

  return (
    <div style={styles.root}>
      <div style={styles.divider} />
      {tradeGain !== 0 ? (
        <div style={styles.summaryRow}>
          <span style={styles.label}>After-tax gain</span>
          <span style={{ ...styles.value, color: afterTaxGain >= 0 ? "#00C48C" : "#FF4D4F" }}>
            {afterTaxGain >= 0 ? "+" : ""}{usd(afterTaxGain)}
          </span>
          {reservePrompt ? <span style={styles.sub}>({pct(reservePrompt.rateUsed)} est.)</span> : null}
        </div>
      ) : null}

      {isSection1256 ? (
        <div style={styles.info}>Section 1256: 60% long-term and 40% short-term treatment.</div>
      ) : null}

      {bracketCrossed ? (
        <div style={styles.warn}>This trade pushed part of income into the next federal bracket.</div>
      ) : null}

      {reservePrompt && tradeGain > 0 && reserveState !== "confirmed" ? (
        <div style={styles.reserveRow}>
          <div>
            <div style={styles.reserveTitle}>Reserve {usd(reservePrompt.suggestedReserve)}</div>
            <div style={styles.reserveSub}>Tracked in Tax Wallet</div>
          </div>
          <button type="button" style={styles.button} onClick={reserve} disabled={reserveState === "loading"}>
            {reserveState === "loading" ? "..." : "Reserve"}
          </button>
        </div>
      ) : null}

      {reserveState === "confirmed" && reservePrompt ? (
        <div style={styles.confirmed}>{usd(reservePrompt.suggestedReserve)} reserved in Tax Wallet</div>
      ) : null}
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
  root: { display: "flex", flexDirection: "column", gap: 8, marginTop: 4 },
  divider: { height: 1, background: "#1E2130", margin: "4px 0" },
  summaryRow: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" },
  label: { fontSize: 11, color: "#8B8FA8", textTransform: "uppercase", letterSpacing: "0.06em" },
  value: { fontSize: 15, fontWeight: 800, fontFamily: "monospace" },
  sub: { color: "#8B8FA8", fontSize: 11 },
  info: { background: "#6C8EF508", border: "1px solid #6C8EF525", color: "#6C8EF5", borderRadius: 6, padding: "7px 10px", fontSize: 11, lineHeight: 1.45 },
  warn: { background: "#FAAD1410", border: "1px solid #FAAD1428", color: "#FAAD14", borderRadius: 6, padding: "7px 10px", fontSize: 11, lineHeight: 1.45 },
  reserveRow: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, background: "#00C48C0A", border: "1px solid #00C48C28", borderRadius: 8, padding: "10px 12px" },
  reserveTitle: { color: "#E8E9F0", fontSize: 13, fontWeight: 700, fontFamily: "monospace" },
  reserveSub: { color: "#8B8FA8", fontSize: 11 },
  button: { background: "#00C48C", border: "none", borderRadius: 6, color: "#000", fontSize: 13, fontWeight: 800, padding: "8px 16px", cursor: "pointer" },
  confirmed: { color: "#00C48C", fontSize: 12, fontWeight: 600 },
};
