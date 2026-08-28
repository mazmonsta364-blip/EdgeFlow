"use client";

import { useEffect, useState } from "react";

const T = { surf: "#141C2F", el: "#1A2540", border: "#1E2D45", green: "#00C389", orange: "#F59E0B", red: "#EF4444", t1: "#F1F5F9", t2: "#94A3B8", t3: "#64748B" };

interface Breakdown { emotionalBaseline: number; consistency: number; recovery: number; }

function normalizeBreakdown(value: unknown): Breakdown | undefined {
  if (!value || typeof value !== "object") return undefined;
  const item = value as Record<string, unknown>;
  return {
    emotionalBaseline: Number(item.emotionalBaseline ?? item.emotional ?? 0),
    consistency: Number(item.consistency ?? item.sessionConsistency ?? 0),
    recovery: Number(item.recovery ?? item.recoveryRate ?? 0),
  };
}

export default function BehavioralHealthMeter({ score, breakdown }: { score?: number | null; breakdown?: Breakdown }) {
  const [liveScore, setLiveScore] = useState<number | null>(score ?? null);
  const [liveBreakdown, setLiveBreakdown] = useState<Breakdown | undefined>(breakdown);

  useEffect(() => {
    if (score !== undefined) return;
    fetch("/api/mental-edge/score")
      .then(response => response.json())
      .then(payload => {
        const data = payload.data ?? payload;
        setLiveScore(Number(data.behavioralHealthScore ?? 0) || null);
        setLiveBreakdown(normalizeBreakdown(data.behavioralHealthBreakdown));
      })
      .catch(() => setLiveScore(null));
  }, [score]);

  const resolvedScore = score ?? liveScore;
  const resolvedBreakdown = breakdown ?? liveBreakdown;
  const color = !resolvedScore ? T.t3 : resolvedScore >= 70 ? T.green : resolvedScore >= 45 ? T.orange : T.red;
  const bars = resolvedBreakdown
    ? [
        { label: "Emotional Baseline", val: resolvedBreakdown.emotionalBaseline, weight: "40%" },
        { label: "Session Consistency", val: resolvedBreakdown.consistency, weight: "35%" },
        { label: "Recovery Rate", val: resolvedBreakdown.recovery, weight: "25%" },
      ]
    : [];

  return (
    <div style={{ background: T.surf, borderRadius: 14, border: `1px solid ${T.border}`, padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ color: T.t3, fontSize: 10, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase" }}>Behavioral Health</div>
        <div style={{ color: T.t1, fontSize: 24, fontWeight: 800 }}>
          {resolvedScore?.toFixed(0) ?? "--"}<span style={{ color: T.t3, fontSize: 13, fontWeight: 400 }}>/100</span>
        </div>
      </div>
      {bars.length > 0 ? bars.map(bar => (
        <div key={bar.label} style={{ marginBottom: 11 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
            <span style={{ color: T.t3, fontSize: 11 }}>{bar.label}</span>
            <div style={{ display: "flex", gap: 8 }}>
              <span style={{ color: T.t3, fontSize: 10 }}>{bar.weight}</span>
              <span style={{ color: T.t2, fontSize: 11, fontWeight: 600 }}>{Math.round(bar.val)}</span>
            </div>
          </div>
          <div style={{ height: 4, background: T.el, borderRadius: 4, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${bar.val}%`, borderRadius: 4, background: bar.val >= 70 ? T.green : bar.val >= 45 ? T.orange : T.red }} />
          </div>
        </div>
      )) : (
        <div style={{ height: 6, background: T.el, borderRadius: 6, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${resolvedScore ?? 0}%`, background: color, borderRadius: 6, transition: "width .5s ease" }} />
        </div>
      )}
    </div>
  );
}
