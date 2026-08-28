"use client";

import { useEffect, useState } from "react";

const T = { surf: "#141C2F", el: "#1A2540", border: "#1E2D45", green: "#00C389", t1: "#F1F5F9", t3: "#64748B", t4: "#475569" };
const TILT_LABELS: Record<string, string> = { REVENGE: "Revenge Trading", SIZE_CREEP: "Size Creep", FOMO: "FOMO Entry", EARLY_EXIT: "Early Exit", PARALYSIS: "Decision Paralysis", OVERTRADING: "Overtrading" };

function CardView({ profile, locked, tradesRemaining }: { profile?: Record<string, unknown>; locked?: boolean; tradesRemaining?: number }) {
  if (locked) {
    const progress = Math.round(Math.max(0, Math.min(100, ((100 - (tradesRemaining ?? 100)) / 100) * 100)));
    return (
      <div style={{ background: T.surf, borderRadius: 14, border: `1px solid ${T.border}`, padding: 24, textAlign: "center" }}>
        <div style={{ color: T.t1, fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Trader DNA</div>
        <p style={{ color: T.t3, fontSize: 13, lineHeight: 1.6, margin: "0 0 20px" }}>Your behavioral profile unlocks after {tradesRemaining ?? 100} more trades.</p>
        <div style={{ height: 5, background: T.el, borderRadius: 4, marginBottom: 6, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${progress}%`, background: T.green, borderRadius: 4 }} />
        </div>
        <div style={{ color: T.t4, fontSize: 11 }}>{progress}% complete</div>
      </div>
    );
  }

  const p = profile ?? {};
  const dominantTilt = p.dominantTiltType ? TILT_LABELS[String(p.dominantTiltType)] ?? String(p.dominantTiltType).replace(/_/g, " ") : "None detected";
  const dna = [
    { label: "Dominant Tilt", value: dominantTilt },
    { label: "Best Day", value: String(p.bestDayOfWeek ?? "Analyzing...") },
    { label: "Worst Day", value: String(p.worstDayOfWeek ?? "Analyzing...") },
    { label: "Win Confidence", value: p.avgWinConfidence ? `${Number(p.avgWinConfidence).toFixed(1)}/5` : "-" },
    { label: "Loss Confidence", value: p.avgLossConfidence ? `${Number(p.avgLossConfidence).toFixed(1)}/5` : "-" },
    { label: "Trades Analyzed", value: p.tradeCountAtGeneration ? `${p.tradeCountAtGeneration} trades` : String(p.tradeCount ?? "-") },
  ];

  return (
    <div style={{ background: T.surf, borderRadius: 14, border: `1px solid ${T.border}`, padding: 24 }}>
      <div style={{ marginBottom: 20 }}>
        <div style={{ color: T.t1, fontSize: 15, fontWeight: 700 }}>Your Trader DNA</div>
        {p.generatedAt ? <div style={{ color: T.t4, fontSize: 11 }}>Generated {new Date(String(p.generatedAt)).toLocaleDateString()}</div> : null}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
        {dna.map(item => (
          <div key={item.label} style={{ background: T.el, borderRadius: 10, padding: "12px 14px" }}>
            <div style={{ color: T.t3, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6 }}>{item.label}</div>
            <div style={{ color: T.t1, fontSize: 13, fontWeight: 700 }}>{item.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function TraderDNACard(props: { profile?: Record<string, unknown>; locked?: boolean; tradesRemaining?: number }) {
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    if (props.profile || props.locked !== undefined) return;
    fetch("/api/mental-edge/dna")
      .then(response => response.json())
      .then(payload => setData(payload.data ?? payload))
      .catch(() => setData({ locked: true, tradesRemaining: 100 }));
  }, [props.profile, props.locked]);

  const source = props.profile || props.locked !== undefined ? props : data ?? { locked: true, tradesRemaining: 100 };
  return <CardView profile={(source as any).profile ?? (!((source as any).locked) ? source as Record<string, unknown> : undefined)} locked={Boolean((source as any).locked)} tradesRemaining={Number((source as any).tradesRemaining ?? props.tradesRemaining ?? 0)} />;
}
