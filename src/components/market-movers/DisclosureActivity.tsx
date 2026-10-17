"use client";

import { useEffect, useState } from "react";
import { fetchWithSupabaseAuth } from "@/lib/supabase/auth-fetch";

const sectorColors: Record<string, string> = { Technology: "#60A5FA", Financials: "#F59E0B", Energy: "#10B981", Defense: "#A78BFA", Consumer: "#FB923C", Communication: "#22D3EE", Healthcare: "#34D399" };

export function DisclosureActivity({ name, kind, ticker }: { name: string; kind: "CONGRESS" | "EXECUTIVE"; ticker?: string }) {
  const [data, setData] = useState<{ transactionCount: number; latestDisclosure: string; sectors: Array<{ sector: string; percent: number }> } | null>(null);
  const [status, setStatus] = useState("Loading disclosures...");
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ person: name, kind, ...(ticker ? { ticker } : {}) });
    fetchWithSupabaseAuth(`/api/market-movers/participants?${params}`)
      .then(async (res) => { if (!res.ok) throw new Error(); return res.json(); })
      .then((body) => { if (active) { setData(body.participants?.[0] ?? null); setStatus("Awaiting disclosure data"); } })
      .catch(() => { if (active) setStatus("Disclosure data unavailable"); });
    return () => { active = false; };
  }, [name, kind, ticker]);
  return <div style={{ marginTop: 12, color: "#B0C0D8", fontSize: 12, lineHeight: 1.5 }}>
    {!data ? <span>{status}</span> : <>
      <p style={{ margin: "0 0 8px" }}>{data.transactionCount} disclosed transactions · Latest filing {new Date(data.latestDisclosure).toLocaleDateString()}</p>
      <p style={{ margin: "0 0 5px", color: "#8B9BB4" }}>Sector activity · share of transaction count</p>
      {data.sectors.map(({ sector, percent }) => <div key={sector} style={{ marginBottom: 6 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}><span>{sector}</span><span>{Math.round(percent)}%</span></div>
        <div style={{ height: 4, background: "#243247" }}><div style={{ height: 4, width: `${percent}%`, background: sectorColors[sector] ?? "#9CA3AF" }} /></div>
      </div>)}
      <small>{kind === "CONGRESS" ? "180" : "90"}-day filing window. Reported activity only; does not establish current holdings.</small>
    </>}
  </div>;
}
