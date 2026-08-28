"use client";

import { useState } from "react";
import TerminalAuthGate from "@/components/TerminalAuthGate";
import { CoachInterface, CheckInModal } from "@/components/mental-edge";

const T = { bg: "#081020", el: "#1A2540", border: "#1E2D45", green: "#00C389", t1: "#F1F5F9", t3: "#64748B" };
const MODES = [{ id: "PRE_TRADE", label: "Pre-Trade" }, { id: "POST_TRADE", label: "Post-Trade" }, { id: "SESSION_REVIEW", label: "Session Review" }];

function CoachPageContent() {
  const [mode, setMode] = useState("SESSION_REVIEW");
  const [response, setResponse] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [isFallback, setIsFallback] = useState(false);

  async function fetchCoach(nextMode: string) {
    setLoading(true);
    try {
      const payload = await fetch("/api/mental-edge/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: nextMode }),
      }).then(response => response.json());
      setResponse(payload.data);
      setIsFallback(payload.meta?.isDeterministicFallback ?? false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", background: T.bg, fontFamily: "'Inter',system-ui,sans-serif", color: T.t1, padding: 28 }}>
      <div style={{ maxWidth: 680, margin: "0 auto" }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 24px" }}>AI Coach</h1>
        <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
          {MODES.map(item => (
            <button key={item.id} onClick={() => { setMode(item.id); setResponse(null); }} style={{ background: mode === item.id ? T.green : T.el, color: mode === item.id ? "#000" : T.t3, border: `1px solid ${mode === item.id ? T.green : T.border}`, borderRadius: 8, padding: "7px 16px", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>{item.label}</button>
          ))}
          <button onClick={() => setShowCheckIn(true)} style={{ marginLeft: "auto", background: T.el, color: T.t1, border: `1px solid ${T.border}`, borderRadius: 8, padding: "7px 16px", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>Check In</button>
        </div>
        <CoachInterface mode={mode} response={response} isDeterministicFallback={isFallback} loading={loading} onRefresh={() => fetchCoach(mode)} />
        {showCheckIn ? (
          <CheckInModal
            type={mode === "PRE_TRADE" ? "PRE_TRADE" : "POST_TRADE"}
            onSubmit={async data => {
              await fetch("/api/mental-edge/check-in", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
              setShowCheckIn(false);
              fetchCoach(mode);
            }}
            onDismiss={() => setShowCheckIn(false)}
          />
        ) : null}
      </div>
    </div>
  );
}

export default function CoachPage() {
  return <TerminalAuthGate><CoachPageContent /></TerminalAuthGate>;
}
