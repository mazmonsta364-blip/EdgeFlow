"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { FeaturedCEO } from "@/data/ceos-featured";
import { fetchWithSupabaseAuth } from "@/lib/supabase/auth-fetch";

interface DisclosureTrade {
  ticker: string;
  action: string;
  amount: string;
  shares?: number;
  transactionDate: string;
  disclosedDate: string;
  sourceUrl?: string | null;
}

interface ParticipantMatch {
  recentTrades?: DisclosureTrade[];
  holdings?: Array<{ ticker: string; tradeCount: number; lastAction: string }>;
}

export function CEOPortfolioModal({
  ceo,
  onClose,
}: {
  ceo: FeaturedCEO | null;
  onClose: () => void;
}) {
  const [match, setMatch] = useState<ParticipantMatch | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!ceo) return;
    let cancelled = false;
    setLoading(true);
    setMatch(null);
    fetchExecutiveMatch(ceo)
      .then((data) => {
        if (!cancelled) setMatch(data.participants?.[0] ?? null);
      })
      .catch(() => { if (!cancelled) setMatch(null); })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ceo]);

  if (!ceo) return null;
  const accent = ceo.score >= 92 ? "#C9A84C" : "#6CA6D9";
  const trades = match?.recentTrades ?? [];
  const holdings = match?.holdings?.map((holding) => holding.ticker) ?? [];

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 80, background: "rgba(0,0,0,0.72)", display: "flex", alignItems: "center", justifyContent: "center", padding: 18 }}>
      <div onClick={(event) => event.stopPropagation()} style={{ width: "100%", maxWidth: 580, maxHeight: "84vh", overflowY: "auto", background: "#0C1320", border: "1px solid #1A2535", borderRadius: 16, boxShadow: "0 28px 90px rgba(0,0,0,0.45)" }}>
        <div style={{ height: 4, background: accent }} />
        <div style={{ padding: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 15, marginBottom: 16 }}>
            <div style={{ width: 72, height: 72, borderRadius: 12, background: "#111827", overflow: "hidden", border: `1px solid ${accent}55`, flexShrink: 0 }}>
              <img src={ceo.portrait} alt={`${ceo.name} illustrated executive portrait`} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
            </div>
            <div>
              <h2 style={{ margin: "0 0 4px", fontFamily: '"Playfair Display", Georgia, serif', color: "#EEF2FF", fontSize: 25, lineHeight: 1.05 }}>{ceo.name}</h2>
              <p style={{ margin: "0 0 5px", fontFamily: "Inter, sans-serif", color: "#B0C0D8", fontSize: 13 }}>{ceo.role} · {ceo.company}</p>
              <p style={{ margin: 0, fontFamily: "Inter, sans-serif", color: "#6B7E8A", fontSize: 12 }}>{ceo.disclosureLabel} · {ceo.activityLabel}</p>
            </div>
          </div>

          <div style={{ background: "#111827", border: "1px solid #2D3B51", borderLeft: `3px solid ${accent}`, borderRadius: 9, padding: "10px 12px", marginBottom: 18 }}>
            <p style={{ margin: 0, fontFamily: "Inter, sans-serif", color: "#F0D98B", fontSize: 12, lineHeight: 1.55 }}>
              SEC Form 4 filings generally report insider transactions within 2 business days. This is public disclosure data, not real-time positioning.
            </p>
          </div>

          <SectionTitle>Recent Form 4 activity</SectionTitle>
          {loading ? (
            <EmptyLine>Loading Form 4 rows...</EmptyLine>
          ) : trades.length === 0 ? (
            <EmptyLine>No recent Form 4 rows are loaded for this profile yet. When insider data lands from the provider, disclosed rows will appear here.</EmptyLine>
          ) : (
            <div style={{ display: "grid", gap: 7, marginBottom: 18 }}>
              {trades.slice(0, 8).map((trade, index) => (
                <div key={`${trade.ticker}-${trade.disclosedDate}-${index}`} style={{ display: "grid", gridTemplateColumns: "58px 1fr auto", gap: 9, alignItems: "center", padding: "9px 10px", border: "1px solid #1A2535", borderRadius: 8, background: "#0A0F1E" }}>
                  <span style={{ color: "#EEF2FF", fontFamily: "Inter, sans-serif", fontSize: 12, fontWeight: 850 }}>{trade.ticker}</span>
                  <span style={{ color: trade.action === "Purchased" ? "#A3D9B1" : "#D9A3A3", fontFamily: "Inter, sans-serif", fontSize: 12 }}>{trade.action} · {trade.amount}</span>
                  <span style={{ color: "#8B9BB4", fontSize: 11 }}>Trade {new Date(trade.transactionDate).toLocaleDateString()}<br />Filed {new Date(trade.disclosedDate).toLocaleDateString()}{trade.sourceUrl?.startsWith("https://") && <><br /><a href={trade.sourceUrl} target="_blank" rel="noreferrer">Source</a></>}</span>
                </div>
              ))}
            </div>
          )}

          <SectionTitle>Tickers in reported transactions</SectionTitle>
          {holdings.length ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 20 }}>
              {holdings.map((ticker) => (
                <span key={ticker} style={{ border: "1px solid #243247", background: "#0A0F1E", color: "#B0C0D8", borderRadius: 6, padding: "6px 8px", fontFamily: "Inter, sans-serif", fontSize: 11, fontWeight: 750 }}>{ticker}</span>
              ))}
            </div>
          ) : (
            <EmptyLine>No reported transactions are available for this executive in the current data window.</EmptyLine>
          )}

          <SectionTitle>Business interest map</SectionTitle>
          <p style={{ margin: "0 0 10px", fontFamily: "Inter, sans-serif", color: "#8B9BB4", fontSize: 12, lineHeight: 1.55 }}>
            {ceo.coverageNote}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 20 }}>
            {ceo.interests.map((interest) => (
              <span key={interest} style={{ border: "1px solid #243247", background: "#111827", color: "#DDE7F5", borderRadius: 6, padding: "6px 8px", fontFamily: "Inter, sans-serif", fontSize: 11, fontWeight: 750 }}>{interest}</span>
            ))}
          </div>

          <SectionTitle>Watchlist context</SectionTitle>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 20 }}>
            {ceo.tickers.map((ticker) => (
              <span key={ticker} style={{ border: "1px solid #243247", background: "#0A0F1E", color: "#B0C0D8", borderRadius: 6, padding: "6px 8px", fontFamily: "Inter, sans-serif", fontSize: 11, fontWeight: 750 }}>{ticker}</span>
            ))}
          </div>

          <button onClick={onClose} style={{ width: "100%", border: "1px solid #243247", background: "#111827", color: "#B0C0D8", borderRadius: 9, padding: "10px 12px", fontFamily: "Inter, sans-serif", fontSize: 13, cursor: "pointer" }}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

async function fetchExecutiveMatch(ceo: FeaturedCEO): Promise<{ participants?: ParticipantMatch[] }> {
  const params = new URLSearchParams({ kind: "EXECUTIVE", person: ceo.name, ticker: ceo.ticker });
  const response = await fetchWithSupabaseAuth(`/api/market-movers/participants?${params}`, { cache: "no-store" });
  if (!response.ok) throw new Error("Disclosures unavailable");
  return response.json();
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <p style={{ margin: "0 0 9px", fontFamily: "Inter, sans-serif", color: "#8B9BB4", fontSize: 10, fontWeight: 850, letterSpacing: "0.1em", textTransform: "uppercase" }}>
      {children}
    </p>
  );
}

function EmptyLine({ children }: { children: ReactNode }) {
  return (
    <p style={{ margin: "0 0 18px", padding: "14px", background: "#0A0F1E", border: "1px solid #1A2535", borderRadius: 8, color: "#6B7E8A", fontFamily: "Inter, sans-serif", fontSize: 13, lineHeight: 1.55 }}>
      {children}
    </p>
  );
}
