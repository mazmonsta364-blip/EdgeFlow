"use client";

import { useEffect, useState } from "react";
import TerminalAuthGate from "@/components/TerminalAuthGate";
import { ReplayViewer } from "@/components/mental-edge";

const T = { bg: "#081020", el: "#1A2540", border: "#1E2D45", t1: "#F1F5F9", t3: "#64748B" };

function ReplayPageContent() {
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [replay, setReplay] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);

  async function load(nextDate: string) {
    setLoading(true);
    try {
      const payload = await fetch(`/api/mental-edge/replay?date=${nextDate}`).then(response => response.json());
      setReplay(payload.data ?? null);
    } catch {
      setReplay(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(date);
  }, [date]);

  return (
    <div style={{ minHeight: "100vh", background: T.bg, fontFamily: "'Inter',system-ui,sans-serif", padding: 28 }}>
      <div style={{ maxWidth: 680, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <h1 style={{ color: T.t1, fontSize: 22, fontWeight: 800, margin: 0 }}>Mental Edge Replay</h1>
          <input type="date" value={date} onChange={event => setDate(event.target.value)} style={{ background: T.el, border: `1px solid ${T.border}`, color: T.t1, borderRadius: 8, padding: "7px 12px", fontSize: 12 }} />
        </div>
        {loading ? <div style={{ color: T.t3, textAlign: "center", padding: 40 }}>Loading replay...</div> : <ReplayViewer replay={replay} />}
      </div>
    </div>
  );
}

export default function ReplayPage() {
  return <TerminalAuthGate><ReplayPageContent /></TerminalAuthGate>;
}
