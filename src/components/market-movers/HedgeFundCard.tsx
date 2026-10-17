"use client";

import type { FeaturedHedgeFund } from "@/data/hedge-funds-featured";
import { useEffect, useState } from "react";
import { fetchWithSupabaseAuth } from "@/lib/supabase/auth-fetch";

export function HedgeFundCard({ fund }: { fund: FeaturedHedgeFund }) {
  const accent = fund.score >= 90 ? "#C9A84C" : "#8B9BB4";
  const [report, setReport] = useState<{ quarter: string | null; filed?: string; positions: Array<{ ticker: string; percent: number; sourceUrl?: string }> } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    fetchWithSupabaseAuth(`/api/market-movers/funds?id=${encodeURIComponent(fund.id)}`)
      .then(async (res) => { if (!res.ok) throw new Error(); return res.json(); })
      .then((data) => { if (active) setReport(data); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [fund.id]);

  return (
    <article style={{ border: `1px solid ${accent}44`, borderTop: `3px solid ${accent}`, borderRadius: 10, background: "#0C1320", overflow: "hidden" }}>
      <div style={{ padding: 14, display: "grid", gridTemplateColumns: "64px 1fr", gap: 13, alignItems: "center", borderBottom: "1px solid #1A2535" }}>
        <div style={{ width: 64, height: 64, borderRadius: 13, overflow: "hidden", background: "#111827", border: `1px solid ${accent}55` }}>
          <img src={fund.logo} alt={`${fund.name} abstract mark`} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
        </div>
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: "0 0 4px", fontFamily: '"Playfair Display", Georgia, serif', color: "#EEF2FF", fontSize: 18, lineHeight: 1.08, fontWeight: 700 }}>{fund.name}</p>
          <p style={{ margin: "0 0 6px", fontFamily: "Inter, sans-serif", color: "#8B9BB4", fontSize: 11 }}>{fund.strategy}</p>
          <span style={{ fontFamily: "Inter, sans-serif", color: accent, fontSize: 10, fontWeight: 850, letterSpacing: "0.08em", textTransform: "uppercase" }}>
            Quarterly disclosures
          </span>
        </div>
      </div>
      <div style={{ padding: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 8 }}>
          <span style={{ fontFamily: "Inter, sans-serif", color: "#A3D9B1", fontSize: 11, fontWeight: 800 }}>{fund.aumLabel}</span>
          <span style={{ fontFamily: "Inter, sans-serif", color: "#D69A5C", fontSize: 11, fontWeight: 800 }}>{fund.disclosureLag}d lag</span>
        </div>
        <p style={{ margin: "0 0 10px", fontFamily: "Inter, sans-serif", color: "#B0C0D8", fontSize: 11, lineHeight: 1.5 }}>{fund.highlight}</p>
        <div style={{ color: "#B0C0D8", fontSize: 12, marginBottom: 12 }}>
          {!report ? (failed ? "13F data unavailable" : "Loading 13F report...") : !report.quarter ? "Awaiting 13F holdings" : <>
            <p>Quarter ended {new Date(report.quarter).toLocaleDateString()} · Filed {report.filed ? new Date(report.filed).toLocaleDateString() : "Unavailable"}</p>
            {report.positions.map((position) => <div key={position.ticker} style={{ marginBottom: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>{position.ticker}</span><span>{position.percent.toFixed(1)}%</span></div>
              <div style={{ height: 4, background: "#243247" }}><div style={{ height: 4, width: `${position.percent}%`, background: "#C9A84C" }} /></div>
              {position.sourceUrl?.startsWith("https://") && <a href={position.sourceUrl} target="_blank" rel="noreferrer">Filing source</a>}
            </div>)}
            <small>Share of stored 13F value; coverage may be incomplete.</small>
          </>}
        </div>
        <p style={{ margin: 0, fontFamily: "Inter, sans-serif", color: "#5C6B7D", fontSize: 10, lineHeight: 1.45 }}>
          {fund.disclosureLabel}. 13F data is delayed and does not show current intraday positioning.
        </p>
      </div>
    </article>
  );
}
