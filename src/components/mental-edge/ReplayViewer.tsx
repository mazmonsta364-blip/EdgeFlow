"use client";

import { useEffect, useState } from "react";

const T = { surf: "#141C2F", el: "#1A2540", border: "#1E2D45", green: "#00C389", orange: "#F59E0B", red: "#EF4444", blue: "#3B82F6", purple: "#8B5CF6", t1: "#F1F5F9", t3: "#64748B", t4: "#475569" };
const TYPE_COLORS: Record<string, string> = { TRADE: T.green, CHECK_IN: T.blue, TILT: T.red, COACH: T.purple, BIOMETRIC: T.orange, RISK_CHANGE: T.orange };

function ReplayView({ replay, date }: { replay: Record<string, unknown> | null; date?: string }) {
  if (!replay) {
    return (
      <div style={{ background: T.surf, borderRadius: 14, border: `1px solid ${T.border}`, padding: 32, textAlign: "center" }}>
        <div style={{ color: T.t3, fontSize: 13 }}>No replay available for{date ? ` ${new Date(date).toLocaleDateString()}` : " this session"}.</div>
      </div>
    );
  }

  const timeline = (replay.timeline as Array<Record<string, unknown>>) ?? [];
  const summary = replay.sessionSummary as Record<string, unknown> | null;

  return (
    <div style={{ background: T.surf, borderRadius: 14, border: `1px solid ${T.border}`, overflow: "hidden" }}>
      {summary ? (
        <div style={{ padding: "14px 20px", borderBottom: `1px solid ${T.border}`, display: "flex", gap: 20 }}>
          {[["Trades", summary.tradeCount], ["Wins", summary.winCount], ["Losses", summary.lossCount]].map(([label, value]) => value !== undefined ? (
            <div key={String(label)}><span style={{ color: T.t3, fontSize: 11 }}>{String(label)} </span><span style={{ color: T.t1, fontWeight: 700 }}>{String(value)}</span></div>
          ) : null)}
        </div>
      ) : null}
      <div style={{ padding: 20, position: "relative", paddingLeft: 36 }}>
        <div style={{ position: "absolute", left: 28, top: 20, bottom: 20, width: 2, background: T.el }} />
        {timeline.length === 0 ? <div style={{ color: T.t3, fontSize: 13 }}>No events recorded for this session.</div> : null}
        {timeline.map((event, index) => {
          const color = TYPE_COLORS[String(event.type)] ?? T.t3;
          const isHigh = event.significance === "HIGH";
          const timestamp = String(event.timestamp ?? event.at ?? new Date().toISOString());
          return (
            <div key={index} style={{ position: "relative", marginBottom: 18, paddingLeft: 20 }}>
              <div style={{ position: "absolute", left: -14, top: 2, width: 12, height: 12, borderRadius: "50%", background: color, border: `2px solid ${T.surf}`, boxShadow: isHigh ? `0 0 8px ${color}` : "none" }} />
              <div style={{ color: T.t4, fontSize: 10, marginBottom: 2 }}>
                {new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                <span style={{ background: `${color}18`, color, fontSize: 9, fontWeight: 700, padding: "1px 6px", borderRadius: 3, marginLeft: 6 }}>
                  {String(event.type ?? "EVENT").replace(/_/g, " ")}
                </span>
              </div>
              <div style={{ color: T.t1, fontSize: 13, fontWeight: isHigh ? 700 : 500 }}>{String(event.title ?? event.type ?? "Event")}</div>
              {event.detail ? <div style={{ color: T.t3, fontSize: 12, marginTop: 2 }}>{String(event.detail)}</div> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ReplayViewer({ replay, date }: { replay?: Record<string, unknown> | null; date?: string }) {
  const [liveReplay, setLiveReplay] = useState<Record<string, unknown> | null>(replay ?? null);

  useEffect(() => {
    if (replay !== undefined) return;
    fetch("/api/mental-edge/replay")
      .then(response => response.json())
      .then(payload => setLiveReplay(payload.data ?? payload))
      .catch(() => setLiveReplay(null));
  }, [replay]);

  return <ReplayView replay={replay ?? liveReplay} date={date} />;
}
