"use client";

import { useEffect, useState } from "react";

const T = {
  surf: "#141C2F",
  border: "#1E2D45",
  green: "#00C389",
  orange: "#F59E0B",
  red: "#EF4444",
  t1: "#F1F5F9",
  t2: "#94A3B8",
  t3: "#64748B",
  t4: "#475569",
};

const RISK_COLORS = { GREEN: T.green, YELLOW: T.orange, ORANGE: T.orange, RED: T.red };

export function MentalEdgeSidebarWidget() {
  const [data, setData] = useState<Record<string, any> | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const payload = await fetch("/api/mental-edge/score").then(response => response.json()).catch(() => null);
      if (!cancelled) setData(payload?.data ?? payload ?? null);
    }

    load();
    const timer = window.setInterval(load, 5 * 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const score = data?.disciplineScore ?? null;
  const health = data?.behavioralHealthScore ?? null;
  const riskLevel = data?.predictiveRiskLevel ?? data?.riskLevel ?? "GREEN";
  const riskColor = RISK_COLORS[riskLevel as keyof typeof RISK_COLORS] ?? T.green;
  const displayScore = score ? Math.round(score) : null;

  return (
    <div style={{ margin: "8px 0 0", background: T.surf, borderRadius: 10, border: `1px solid ${T.border}`, padding: "14px 14px 12px", minWidth: 210 }}>
      <div style={{ color: T.t3, fontSize: 9, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10 }}>
        Mental Edge Score
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <div style={{ width: 44, height: 44, borderRadius: "50%", border: `3px solid ${riskColor}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <span style={{ color: T.t1, fontSize: 14, fontWeight: 800 }}>{displayScore ?? "--"}</span>
        </div>
        <div>
          <div style={{ color: riskColor, fontSize: 10, fontWeight: 600, letterSpacing: "0.04em" }}>
            {riskLevel === "GREEN" ? "Full Capacity" : riskLevel === "RED" ? "High Risk" : "Elevated Risk"}
          </div>
          <div style={{ color: T.green, fontSize: 11, fontWeight: 600, marginTop: 2 }}>/100</div>
        </div>
      </div>
      {[
        { label: "Discipline", val: score ? Math.round(score) : null },
        { label: "Beh. Health", val: health ? Math.round(health) : null },
      ].map(item => (
        <div key={item.label} style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
          <span style={{ color: T.t4, fontSize: 10 }}>{item.label}</span>
          <span style={{ color: T.t2, fontSize: 10, fontWeight: 700 }}>{item.val !== null ? `${item.val}/100` : "-"}</span>
        </div>
      ))}
      <a href="/mental-edge" style={{ display: "block", textDecoration: "none", marginTop: 12 }}>
        <div style={{ color: T.green, fontSize: 10, fontWeight: 600, textAlign: "center", padding: "4px 0", borderTop: `1px solid ${T.border}` }}>
          Open Mental Edge
        </div>
      </a>
    </div>
  );
}
