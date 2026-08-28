"use client";

import { useEffect, useState } from "react";

const T = {
  surf: "#141C2F",
  el: "#1A2540",
  border: "#1E2D45",
  green: "#00C389",
  orange: "#F59E0B",
  red: "#EF4444",
  t1: "#F1F5F9",
  t3: "#64748B",
};

function ScoreCardView({ score, trend }: { score: number | null; trend?: number }) {
  const color = !score ? T.t3 : score >= 75 ? T.green : score >= 55 ? T.orange : T.red;
  const label = !score ? "No data yet" : score >= 75 ? "Strong" : score >= 55 ? "Building" : "Needs work";

  return (
    <div style={{ background: T.surf, borderRadius: 14, border: `1px solid ${T.border}`, padding: 20 }}>
      <div style={{ color: T.t3, fontSize: 10, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", marginBottom: 12 }}>
        Discipline Score
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 8, marginBottom: 12 }}>
        <span style={{ color: T.t1, fontSize: 44, fontWeight: 800, lineHeight: 1 }}>
          {score?.toFixed(0) ?? "--"}
        </span>
        <span style={{ color: T.t3, fontSize: 16, marginBottom: 6 }}>/100</span>
        {trend !== undefined ? (
          <span style={{ color: trend >= 0 ? T.green : T.red, fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
            {trend >= 0 ? "▲" : "▼"} {Math.abs(trend).toFixed(1)}
          </span>
        ) : null}
      </div>
      <div style={{ height: 6, background: T.el, borderRadius: 6, marginBottom: 10, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${score ?? 0}%`, background: color, borderRadius: 6, transition: "width .5s ease" }} />
      </div>
      <span style={{ background: `${color}18`, color, fontSize: 10, fontWeight: 700, padding: "3px 8px", borderRadius: 4, letterSpacing: "0.06em" }}>
        {label}
      </span>
    </div>
  );
}

export default function DisciplineScoreCard({ score, trend }: { score?: number | null; trend?: number }) {
  const [liveScore, setLiveScore] = useState<number | null>(score ?? null);

  useEffect(() => {
    if (score !== undefined) return;
    fetch("/api/mental-edge/score")
      .then(response => response.json())
      .then(payload => {
        const data = payload.data ?? payload;
        setLiveScore(Number(data.disciplineScore ?? data.mentalEdgeScore ?? 0) || null);
      })
      .catch(() => setLiveScore(null));
  }, [score]);

  return <ScoreCardView score={score ?? liveScore} trend={trend} />;
}
