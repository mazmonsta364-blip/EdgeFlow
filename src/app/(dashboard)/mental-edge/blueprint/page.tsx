"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import TerminalAuthGate from "@/components/TerminalAuthGate";

const T = {
  bg: "#081020",
  surf: "#141C2F",
  el: "#1A2540",
  border: "#1E2D45",
  green: "#00C389",
  orange: "#F59E0B",
  red: "#EF4444",
  t1: "#F1F5F9",
  t2: "#94A3B8",
  t3: "#64748B",
  t4: "#475569",
};

function GateScreen({ tradesRemaining, tradeCount }: { tradesRemaining: number; tradeCount: number }) {
  const progress = Math.round(Math.min(100, (tradeCount / 200) * 100));

  return (
    <div style={{ minHeight: "100vh", background: T.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ maxWidth: 500, padding: "0 24px", textAlign: "center" }}>
        <div style={{ background: "rgba(0,195,137,0.08)", color: T.green, fontSize: 9, fontWeight: 800, letterSpacing: "0.1em", padding: "3px 12px", borderRadius: 20, border: "1px solid rgba(0,195,137,0.25)", display: "inline-block", marginBottom: 18 }}>
          LOCKED
        </div>
        <h1 style={{ color: T.t1, fontSize: 26, fontWeight: 800, margin: "0 0 14px" }}>Personal Performance Blueprint</h1>
        <p style={{ color: T.t3, fontSize: 14, lineHeight: 1.7, margin: "0 0 6px" }}>
          Your blueprint generates after <strong style={{ color: T.t1 }}>200 completed trades</strong>.
        </p>
        <p style={{ color: T.t4, fontSize: 13, margin: "0 0 32px" }}>
          {tradesRemaining} more trade{tradesRemaining !== 1 ? "s" : ""} to go.
        </p>
        <div style={{ background: T.el, borderRadius: 8, height: 8, marginBottom: 10, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${progress}%`, background: `linear-gradient(90deg, ${T.green}, #10B981)`, borderRadius: 8, transition: "width .6s ease" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 40 }}>
          <span style={{ color: T.t4, fontSize: 11 }}>{tradeCount} trades</span>
          <span style={{ color: T.green, fontSize: 11, fontWeight: 700 }}>{progress}%</span>
          <span style={{ color: T.t4, fontSize: 11 }}>200 to unlock</span>
        </div>
        <div style={{ background: T.surf, borderRadius: 14, border: `1px solid ${T.border}`, padding: 20, textAlign: "left" }}>
          <div style={{ color: T.green, fontSize: 10, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", marginBottom: 14 }}>
            What your Blueprint contains
          </div>
          {[
            ["Executive behavioral summary", "Synthesized from your check-ins, tilt events, and outcomes"],
            ["Your trading strengths", "Patterns where you consistently outperform"],
            ["Improvement areas", "Behavioral patterns most limiting your edge"],
            ["Pre-session rituals", "Specific routines matched to your emotional data"],
            ["Optimal trading window", "Times and days where execution quality is strongest"],
            ["Position sizing guidance", "Size rules derived from your behavioral risk profile"],
          ].map(([title, desc], index) => (
            <div key={title} style={{ display: "flex", gap: 12, marginBottom: 12, alignItems: "flex-start" }}>
              <div style={{ width: 20, height: 20, borderRadius: "50%", background: T.el, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: T.t3, fontSize: 10, fontWeight: 700 }}>{index + 1}</div>
              <div>
                <div style={{ color: T.t1, fontSize: 12, fontWeight: 600 }}>{title}</div>
                <div style={{ color: T.t4, fontSize: 11 }}>{desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Card({ children, style = {} }: { children: ReactNode; style?: CSSProperties }) {
  return <div style={{ background: T.surf, borderRadius: 14, border: `1px solid ${T.border}`, padding: 24, ...style }}>{children}</div>;
}

function SectionLabel({ children }: { children: ReactNode }) {
  return <div style={{ color: T.t3, fontSize: 10, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", marginBottom: 14 }}>{children}</div>;
}

function listFromUnknown(value: unknown, fallback: string[]) {
  return Array.isArray(value) ? value.map(String) : fallback;
}

export default function MentalEdgeBlueprintPage() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/mental-edge/blueprint")
      .then(response => response.json())
      .then(payload => {
        setData(payload.data ?? payload ?? null);
        setLoading(false);
      })
      .catch(() => {
        setError("Could not load blueprint.");
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <TerminalAuthGate>
        <div style={{ minHeight: "100vh", background: T.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ color: T.t3, fontSize: 13 }}>Loading your blueprint...</div>
        </div>
      </TerminalAuthGate>
    );
  }

  if (error) {
    return (
      <TerminalAuthGate>
        <div style={{ minHeight: "100vh", background: T.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ color: T.red, fontSize: 14 }}>{error}</div>
        </div>
      </TerminalAuthGate>
    );
  }

  if (data?.locked) {
    const remaining = Number(data.tradesRemaining ?? 200);
    return <TerminalAuthGate><GateScreen tradesRemaining={remaining} tradeCount={Math.max(0, 200 - remaining)} /></TerminalAuthGate>;
  }

  const blueprint = (data?.blueprint ?? data?.profile ?? {}) as Record<string, unknown>;
  const strengths = listFromUnknown(blueprint.strengths, ["Discipline tracking active"]);
  const improvements = listFromUnknown(blueprint.improvementAreas, ["Continue building behavioral data"]);
  const rituals = listFromUnknown(blueprint.recommendedRituals, ["Complete a pre-session check-in", "Review position size before entry"]);
  const window = blueprint.optimalTradingWindow as Record<string, string> | undefined;
  const sizing = blueprint.positionSizingGuide as Record<string, string> | undefined;

  return (
    <TerminalAuthGate>
      <main style={{ minHeight: "100vh", background: T.bg, fontFamily: "'Inter',system-ui,sans-serif", color: T.t1 }}>
        <div style={{ padding: "28px 28px 20px", borderBottom: `1px solid ${T.border}` }}>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 4px" }}>Personal Performance Blueprint</h1>
          <p style={{ color: T.t3, fontSize: 11, margin: 0, letterSpacing: "0.06em", textTransform: "uppercase" }}>
            Generated from your behavioral history
          </p>
        </div>
        <div style={{ padding: 28, display: "flex", flexDirection: "column", gap: 18 }}>
          <Card>
            <SectionLabel>Executive Summary</SectionLabel>
            <p style={{ color: T.t2, fontSize: 14, lineHeight: 1.8, margin: 0 }}>
              {String(blueprint.executiveSummary ?? "Blueprint active. EdgeFlow will keep refining this as your trade history grows.")}
            </p>
          </Card>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
            <Card>
              <SectionLabel>Your Trading Strengths</SectionLabel>
              {strengths.map(item => <p key={item} style={{ color: T.t1, fontSize: 13, lineHeight: 1.6, margin: "0 0 10px" }}>- {item}</p>)}
            </Card>
            <Card>
              <SectionLabel>Improvement Areas</SectionLabel>
              {improvements.map(item => <p key={item} style={{ color: T.t1, fontSize: 13, lineHeight: 1.6, margin: "0 0 10px" }}>- {item}</p>)}
            </Card>
          </div>
          <Card>
            <SectionLabel>Recommended Pre-Session Rituals</SectionLabel>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
              {rituals.map((ritual, index) => (
                <div key={ritual} style={{ background: T.el, borderRadius: 10, padding: "12px 16px", display: "flex", gap: 12 }}>
                  <span style={{ color: T.green, fontWeight: 800 }}>{index + 1}</span>
                  <span style={{ color: T.t1, fontSize: 13 }}>{ritual}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <SectionLabel>Optimal Trading Window</SectionLabel>
            <p style={{ color: T.t2, fontSize: 13, lineHeight: 1.7, margin: 0 }}>
              {window?.note ?? "More closed trades are needed before EdgeFlow can isolate your best execution window."}
            </p>
          </Card>
          <Card>
            <SectionLabel>Position Sizing Guidance</SectionLabel>
            <p style={{ color: T.t2, fontSize: 13, lineHeight: 1.7, margin: 0 }}>
              {sizing?.note ?? "Keep sizing tied to current predictive risk until a personalized sizing profile is generated."}
            </p>
          </Card>
          <p style={{ color: T.t4, fontSize: 11, lineHeight: 1.6, textAlign: "center" }}>
            This Blueprint is behavioral coaching based on your trading history. It does not constitute financial advice.
          </p>
        </div>
      </main>
    </TerminalAuthGate>
  );
}
