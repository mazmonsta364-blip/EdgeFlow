"use client";

import { useEffect, useState } from "react";

const COLORS: Record<string, string> = {
  REVENGE: "#EF4444",
  SIZE_CREEP: "#F97316",
  FOMO: "#F59E0B",
  EARLY_EXIT: "#3B82F6",
  PARALYSIS: "#94A3B8",
  OVERTRADING: "#8B5CF6",
  STABLE: "#00C389",
};
const LABELS: Record<string, string> = {
  REVENGE: "Revenge Trading",
  SIZE_CREEP: "Size Creep",
  FOMO: "FOMO Entry",
  EARLY_EXIT: "Early Exit",
  PARALYSIS: "Decision Paralysis",
  OVERTRADING: "Overtrading",
  STABLE: "Stable",
};
const SEV_LABELS: Record<string, string> = { MILD: "Mild", MODERATE: "Moderate", SEVERE: "Severe", NONE: "Clear" };
const SEV_OPACITY: Record<string, number> = { MILD: 0.7, MODERATE: 0.85, SEVERE: 1, NONE: 0.75 };

function BadgeView({ type, severity, compact = false }: { type: string; severity: string; compact?: boolean }) {
  const color = COLORS[type] ?? "#94A3B8";
  const label = LABELS[type] ?? type.replace(/_/g, " ");
  const sevLabel = SEV_LABELS[severity] ?? severity;
  const opacity = SEV_OPACITY[severity] ?? 1;

  if (compact) {
    return (
      <span style={{ background: `${color}18`, color, fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 4, letterSpacing: "0.06em", opacity }}>
        {type.replace(/_/g, " ")}
      </span>
    );
  }

  return (
    <div style={{ background: "#141C2F", borderRadius: 14, border: "1px solid #1E2D45", padding: 20 }}>
      <div style={{ color: "#64748B", fontSize: 10, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", marginBottom: 12 }}>
        Tilt Signature
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ background: `${color}18`, color, border: `1px solid ${color}33`, fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 6, letterSpacing: "0.05em", opacity }}>
          {label}
        </span>
        <span style={{ color: "#475569", fontSize: 11 }}>{sevLabel}</span>
      </div>
    </div>
  );
}

export default function TiltSignatureBadge({ type, severity, compact = false }: { type?: string; severity?: string; compact?: boolean }) {
  const [live, setLive] = useState<{ type: string; severity: string }>({ type: type ?? "STABLE", severity: severity ?? "NONE" });

  useEffect(() => {
    if (type !== undefined) return;
    fetch("/api/mental-edge/tilt")
      .then(response => response.json())
      .then(payload => {
        const signature = String(payload.tiltSignature ?? payload.drivers?.tiltSignature ?? "STABLE");
        setLive({ type: signature === "NONE" ? "STABLE" : signature, severity: payload.drivers?.severity ?? "NONE" });
      })
      .catch(() => setLive({ type: "STABLE", severity: "NONE" }));
  }, [type]);

  return <BadgeView type={type ?? live.type} severity={severity ?? live.severity} compact={compact} />;
}
