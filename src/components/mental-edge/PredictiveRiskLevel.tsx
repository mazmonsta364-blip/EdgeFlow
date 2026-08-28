"use client";

import { useEffect, useState } from "react";

const CONFIG = {
  GREEN: { color: "#00C389", bg: "rgba(0,195,137,0.10)", ring: "rgba(0,195,137,0.25)", label: "Full Capacity", desc: "Trade normally - no elevated behavioral risk detected" },
  YELLOW: { color: "#F59E0B", bg: "rgba(245,158,11,0.10)", ring: "rgba(245,158,11,0.25)", label: "Elevated Risk", desc: "Reduce position size and require extra signal confirmation" },
  RED: { color: "#EF4444", bg: "rgba(239,68,68,0.10)", ring: "rgba(239,68,68,0.25)", label: "High Risk", desc: "Session review recommended - consider pausing new entries" },
};

type Risk = keyof typeof CONFIG;

function normalizeLevel(value: unknown): Risk {
  if (value === "RED" || value === "YELLOW" || value === "GREEN") return value;
  if (value === "ORANGE") return "YELLOW";
  return "GREEN";
}

export default function PredictiveRiskLevel({ level, showDescription = true }: { level?: Risk; showDescription?: boolean }) {
  const [liveLevel, setLiveLevel] = useState<Risk>(level ?? "GREEN");

  useEffect(() => {
    if (level !== undefined) return;
    fetch("/api/mental-edge/tilt")
      .then(response => response.json())
      .then(payload => setLiveLevel(normalizeLevel(payload.risk?.riskLevel ?? payload.riskLevel)))
      .catch(() => setLiveLevel("GREEN"));
  }, [level]);

  const resolvedLevel = level ?? liveLevel;
  const cfg = CONFIG[resolvedLevel];

  return (
    <div style={{ background: cfg.bg, borderRadius: 12, border: `1px solid ${cfg.ring}`, padding: "13px 18px", display: "flex", alignItems: "center", gap: 14 }}>
      <div style={{ position: "relative", width: 14, height: 14, flexShrink: 0 }}>
        <div style={{ width: 14, height: 14, borderRadius: "50%", background: cfg.color, opacity: 0.3, position: "absolute", transform: "scale(1.8)" }} />
        <div style={{ width: 14, height: 14, borderRadius: "50%", background: cfg.color, position: "absolute", boxShadow: `0 0 8px ${cfg.color}` }} />
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ color: cfg.color, fontSize: 13, fontWeight: 700, letterSpacing: "0.01em" }}>{cfg.label}</div>
        {showDescription ? <div style={{ color: "#64748B", fontSize: 11, marginTop: 2 }}>{cfg.desc}</div> : null}
      </div>
      <div style={{ background: `${cfg.color}20`, color: cfg.color, fontSize: 10, fontWeight: 800, letterSpacing: "0.08em", padding: "3px 8px", borderRadius: 4, flexShrink: 0 }}>
        {resolvedLevel}
      </div>
    </div>
  );
}
