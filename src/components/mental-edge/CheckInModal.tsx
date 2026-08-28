"use client";

import { useState } from "react";

const T = { surf: "#141C2F", el: "#1A2540", border: "#1E2D45", green: "#00C389", red: "#EF4444", t1: "#F1F5F9", t2: "#94A3B8", t3: "#64748B", t4: "#475569" };
const EMOTIONAL_STATES = ["SHARP", "CALM", "NERVOUS", "EXCITED", "FRUSTRATED", "FATIGUED", "OVERCONFIDENT"] as const;
const STATE_META: Record<string, { label: string; color: string }> = {
  SHARP: { label: "Sharp", color: "#00C389" },
  CALM: { label: "Calm", color: "#10B981" },
  NERVOUS: { label: "Nervous", color: "#F59E0B" },
  EXCITED: { label: "Excited", color: "#3B82F6" },
  FRUSTRATED: { label: "Frustrated", color: "#EF4444" },
  FATIGUED: { label: "Fatigued", color: "#64748B" },
  OVERCONFIDENT: { label: "Overconfident", color: "#EF4444" },
};
const TYPE_LABELS: Record<string, string> = { PRE_TRADE: "Pre-Trade Check-In", POST_TRADE: "Post-Trade Check-In", SESSION_START: "Session Start", SESSION_END: "Session End" };

function Slider({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ color: T.t3, fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em" }}>{label}</span>
        <span style={{ color: T.t2, fontSize: 12, fontWeight: 700 }}>{value}/5</span>
      </div>
      <input type="range" min={1} max={5} value={value} onChange={event => onChange(Number.parseInt(event.target.value, 10))} style={{ width: "100%", accentColor: T.green, cursor: "pointer" }} />
    </div>
  );
}

export default function CheckInModal({
  type = "PRE_TRADE",
  onSubmit,
  onDismiss,
  signalId,
  tradeExecutionId,
  onSaved,
}: {
  type?: "PRE_TRADE" | "POST_TRADE" | "SESSION_START" | "SESSION_END";
  onSubmit?: (data: Record<string, unknown>) => Promise<void>;
  onDismiss?: () => void;
  signalId?: string;
  tradeExecutionId?: string;
  onSaved?: () => void;
}) {
  const [state, setState] = useState<string>("CALM");
  const [confidence, setConfidence] = useState(3);
  const [energy, setEnergy] = useState(3);
  const [focus, setFocus] = useState(3);
  const [followedPlan, setFollowedPlan] = useState<boolean | null>(null);
  const [execRating, setExecRating] = useState(3);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const isPostTrade = type === "POST_TRADE";

  async function handleSubmit() {
    setLoading(true);
    const payload = {
      type,
      emotionalState: state,
      confidenceRating: confidence,
      energyLevel: energy,
      focusLevel: focus,
      ...(isPostTrade ? { followedPlan, executionRating: execRating } : {}),
      notes: notes.trim() || undefined,
      signalId,
      tradeExecutionId,
    };
    if (onSubmit) await onSubmit(payload);
    else await fetch("/api/mental-edge/check-in", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    onSaved?.();
    setLoading(false);
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(7,14,26,0.88)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }}>
      <div style={{ background: T.surf, borderRadius: 20, border: `1px solid ${T.border}`, padding: 32, width: 440, maxWidth: "100%", maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div style={{ color: T.t1, fontSize: 16, fontWeight: 700 }}>{TYPE_LABELS[type]}</div>
          <button onClick={onDismiss} style={{ background: "none", border: "none", color: T.t4, cursor: "pointer", fontSize: 20, lineHeight: 1 }}>x</button>
        </div>
        <div style={{ color: T.t3, fontSize: 11, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 10 }}>How are you feeling right now?</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginBottom: 22 }}>
          {EMOTIONAL_STATES.map(item => {
            const meta = STATE_META[item];
            const selected = state === item;
            return (
              <button key={item} onClick={() => setState(item)} style={{ background: selected ? `${meta.color}20` : T.el, color: selected ? meta.color : T.t4, border: `1px solid ${selected ? meta.color : T.border}`, borderRadius: 10, padding: "8px 4px", cursor: "pointer" }}>
                <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.04em" }}>{meta.label.toUpperCase()}</span>
              </button>
            );
          })}
        </div>
        <Slider label="Confidence" value={confidence} onChange={setConfidence} />
        <Slider label="Energy" value={energy} onChange={setEnergy} />
        <Slider label="Focus" value={focus} onChange={setFocus} />
        {isPostTrade ? (
          <>
            <div style={{ color: T.t3, fontSize: 11, fontWeight: 700, letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 10 }}>Did you follow your trade plan?</div>
            <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              {([["Yes", true], ["No", false]] as const).map(([label, value]) => (
                <button key={label} onClick={() => setFollowedPlan(value)} style={{ flex: 1, background: followedPlan === value ? (value ? `${T.green}18` : `${T.red}18`) : T.el, color: followedPlan === value ? (value ? T.green : T.red) : T.t4, border: `1px solid ${followedPlan === value ? (value ? T.green : T.red) : T.border}`, borderRadius: 10, padding: "9px 0", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>{label}</button>
              ))}
            </div>
            <Slider label="Execution Quality" value={execRating} onChange={setExecRating} />
          </>
        ) : null}
        <textarea value={notes} onChange={event => setNotes(event.target.value)} placeholder="Any thoughts, observations, or context..." maxLength={500} style={{ width: "100%", background: T.el, border: `1px solid ${T.border}`, borderRadius: 10, color: T.t1, fontSize: 13, padding: "10px 12px", resize: "none", height: 72, fontFamily: "inherit", boxSizing: "border-box", lineHeight: 1.5, marginBottom: 4 }} />
        <div style={{ color: T.t4, fontSize: 10, textAlign: "right", marginBottom: 18 }}>{notes.length}/500</div>
        <button onClick={handleSubmit} disabled={loading} style={{ width: "100%", background: T.green, color: "#000", fontWeight: 800, fontSize: 14, border: "none", borderRadius: 12, padding: "13px 0", cursor: "pointer", opacity: loading ? 0.6 : 1 }}>
          {loading ? "Saving check-in..." : "Submit Check-In"}
        </button>
      </div>
    </div>
  );
}
