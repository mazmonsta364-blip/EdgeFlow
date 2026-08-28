"use client";

import { useState } from "react";

const T = { surf: "#141C2F", el: "#1A2540", border: "#1E2D45", green: "#00C389", orange: "#F59E0B", red: "#EF4444", t1: "#F1F5F9", t2: "#94A3B8", t3: "#64748B", t4: "#475569" };

export interface CoachResponse {
  headline: string;
  assessment: string;
  keyObservation: string;
  actionItems: string[];
  watchPoints: string[];
  riskGuidance?: string | null;
  encouragement?: string | null;
  disclaimer: string;
}

function SkeletonLine({ w }: { w: string }) {
  return <div style={{ height: 12, width: w, background: T.el, borderRadius: 6, marginBottom: 10 }} />;
}

export default function CoachInterface({
  mode = "SESSION_REVIEW",
  response,
  isDeterministicFallback = false,
  loading,
  onRefresh,
}: {
  mode?: string;
  response?: CoachResponse | Record<string, unknown> | null;
  isDeterministicFallback?: boolean;
  loading?: boolean;
  onRefresh?: () => void;
}) {
  const [localResponse, setLocalResponse] = useState<CoachResponse | null>(null);
  const [localLoading, setLocalLoading] = useState(false);
  const modeLabel = mode === "PRE_TRADE" ? "Pre-Trade" : mode === "POST_TRADE" ? "Post-Trade" : "Session Review";

  async function refresh() {
    if (onRefresh) return onRefresh();
    setLocalLoading(true);
    const payload = await fetch("/api/mental-edge/coach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    }).then(result => result.json());
    setLocalResponse(payload.data ?? payload.coach ?? null);
    setLocalLoading(false);
  }

  const resolvedLoading = loading ?? localLoading;
  const resolvedResponse = (response ?? localResponse) as CoachResponse | null;

  if (resolvedLoading) {
    return (
      <div style={{ background: T.surf, borderRadius: 14, border: `1px solid ${T.border}`, padding: 24 }}>
        <div style={{ color: T.green, fontSize: 10, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", marginBottom: 18 }}>AI Coach - {modeLabel}</div>
        <SkeletonLine w="85%" /><SkeletonLine w="65%" /><SkeletonLine w="90%" /><SkeletonLine w="55%" />
      </div>
    );
  }

  if (!resolvedResponse) {
    return (
      <div style={{ background: T.surf, borderRadius: 14, border: `1px solid ${T.border}`, padding: 24, textAlign: "center" }}>
        <div style={{ color: T.green, fontSize: 10, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", marginBottom: 16 }}>AI Coach - {modeLabel}</div>
        <div style={{ color: T.t3, fontSize: 13, marginBottom: 18 }}>No coaching session yet for this mode.</div>
        <button onClick={refresh} style={{ background: T.green, color: "#000", fontWeight: 700, fontSize: 12, border: "none", borderRadius: 10, padding: "9px 24px", cursor: "pointer" }}>Start Coach Session</button>
      </div>
    );
  }

  return (
    <div style={{ background: T.surf, borderRadius: 14, border: `1px solid ${T.border}`, padding: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <div style={{ color: T.green, fontSize: 10, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase" }}>AI Coach - {modeLabel}</div>
        {isDeterministicFallback ? <span style={{ background: "rgba(245,158,11,0.12)", color: T.orange, border: "1px solid rgba(245,158,11,0.25)", fontSize: 9, fontWeight: 700, letterSpacing: "0.06em", padding: "2px 8px", borderRadius: 4 }}>SUMMARY MODE</span> : null}
      </div>
      <div style={{ color: T.t1, fontSize: 15, fontWeight: 700, lineHeight: 1.4, marginBottom: 12 }}>{resolvedResponse.headline}</div>
      <p style={{ color: T.t2, fontSize: 13, lineHeight: 1.75, margin: "0 0 18px" }}>{resolvedResponse.assessment}</p>
      {resolvedResponse.keyObservation ? (
        <div style={{ background: T.el, borderRadius: 10, borderLeft: `3px solid ${T.green}`, padding: "12px 14px", marginBottom: 18 }}>
          <div style={{ color: T.green, fontSize: 9, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", marginBottom: 5 }}>Key Observation</div>
          <div style={{ color: T.t1, fontSize: 13, lineHeight: 1.6 }}>{resolvedResponse.keyObservation}</div>
        </div>
      ) : null}
      {resolvedResponse.actionItems?.length ? (
        <div style={{ marginBottom: 16 }}>
          <div style={{ color: T.t3, fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10 }}>Action Items</div>
          {resolvedResponse.actionItems.map((item, index) => <div key={index} style={{ color: T.t2, fontSize: 13, lineHeight: 1.6, marginBottom: 8 }}>{index + 1}. {item}</div>)}
        </div>
      ) : null}
      {resolvedResponse.watchPoints?.length ? (
        <div style={{ marginBottom: 16 }}>
          <div style={{ color: T.t3, fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10 }}>Watch Next</div>
          {resolvedResponse.watchPoints.map((item, index) => <div key={index} style={{ color: T.t2, fontSize: 13, marginBottom: 6 }}>{item}</div>)}
        </div>
      ) : null}
      {resolvedResponse.riskGuidance ? (
        <div style={{ background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 10, padding: "12px 14px", marginBottom: 16 }}>
          <div style={{ color: T.red, fontSize: 9, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", marginBottom: 5 }}>Risk Guidance</div>
          <div style={{ color: T.t1, fontSize: 13, lineHeight: 1.6 }}>{resolvedResponse.riskGuidance}</div>
        </div>
      ) : null}
      <div style={{ borderTop: `1px solid ${T.border}`, paddingTop: 14, display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
        <p style={{ color: T.t4, fontSize: 11, lineHeight: 1.5, margin: 0, flex: 1 }}>{resolvedResponse.disclaimer}</p>
        <button onClick={refresh} style={{ background: "none", border: `1px solid ${T.border}`, color: T.t3, borderRadius: 8, padding: "5px 12px", fontSize: 11, fontWeight: 600, cursor: "pointer", flexShrink: 0 }}>Refresh</button>
      </div>
    </div>
  );
}
