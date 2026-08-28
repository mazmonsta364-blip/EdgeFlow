"use client";

import { useEffect, useState } from "react";
import TerminalAuthGate from "@/components/TerminalAuthGate";
import { TraderDNACard } from "@/components/mental-edge";

const T = { bg: "#081020", t1: "#F1F5F9", t3: "#64748B" };

function DNAPageContent() {
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/mental-edge/dna")
      .then(response => response.json())
      .then(payload => setData(payload.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div style={{ background: T.bg, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ color: T.t3 }}>Loading...</div></div>;
  }

  return (
    <div style={{ minHeight: "100vh", background: T.bg, fontFamily: "'Inter',system-ui,sans-serif", color: T.t1, padding: 28 }}>
      <div style={{ maxWidth: 680, margin: "0 auto" }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 24px" }}>Trader DNA</h1>
        <TraderDNACard profile={data?.locked ? undefined : data?.profile as Record<string, unknown>} locked={data?.locked as boolean} tradesRemaining={data?.tradesRemaining as number} />
      </div>
    </div>
  );
}

export default function DNAPage() {
  return <TerminalAuthGate><DNAPageContent /></TerminalAuthGate>;
}
