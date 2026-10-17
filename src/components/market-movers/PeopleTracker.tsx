"use client";

import { useEffect, useState } from "react";
import { Search, Star } from "lucide-react";
import { FEATURED_CEOS, type FeaturedCEO } from "@/data/ceos-featured";
import { FEATURED_CONGRESS, type FeaturedCongressMember } from "@/data/congress-featured";
import { FEATURED_HEDGE_FUNDS } from "@/data/hedge-funds-featured";
import { fetchWithSupabaseAuth } from "@/lib/supabase/auth-fetch";
import { CEOCard } from "@/components/market-movers/CEOCard";
import { CEOPortfolioModal } from "@/components/market-movers/CEOPortfolioModal";
import { CongressCard } from "@/components/market-movers/CongressCard";
import { CongressPortfolioModal } from "@/components/market-movers/CongressPortfolioModal";
import { HedgeFundCard } from "@/components/market-movers/HedgeFundCard";

type TrackerTab = "congress" | "ceos" | "funds";
type CongressScope = "ALL" | "SENATE" | "HOUSE";

interface ParticipantTrade {
  ticker: string;
  action: string;
  amount: string;
  shares?: number;
  transactionDate: string;
  disclosedDate: string;
  sourceUrl?: string | null;
}

interface ParticipantHolding {
  ticker: string;
  tradeCount: number;
  lastAction: string;
  lastDate: string;
}

interface MarketParticipant {
  id: string;
  slug: string;
  kind: "CONGRESS" | "EXECUTIVE";
  name: string;
  title: string;
  organization: string;
  party?: string | null;
  disclosureLabel: string;
  disclosureLagDays: number;
  initials: string;
  recentTrades: ParticipantTrade[];
  holdings: ParticipantHolding[];
  activityScore: number;
}

type ParticipantsState =
  | { status: "idle" | "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; participants: MarketParticipant[] };

async function fetchParticipants(tab: TrackerTab, query = ""): Promise<ParticipantsState> {
  const kind = tab === "ceos" ? "EXECUTIVE" : tab === "congress" ? "CONGRESS" : "";
  const params = new URLSearchParams();
  if (kind) params.set("kind", kind);
  if (query) params.set("q", query);
  const suffix = params.toString() ? `?${params.toString()}` : "";
  const res = await fetchWithSupabaseAuth(`/api/market-movers/participants${suffix}`, { cache: "no-store" });
  if (!res.ok) return { status: "error", message: "Unable to load public disclosure profiles." };
  const data = await res.json();
  return {
    status: "ready",
    participants: data.participants ?? [],
  };
}

export function PeopleTracker() {
  const [tab, setTab] = useState<TrackerTab>("congress");
  const [search, setSearch] = useState("");
  const [congressScope, setCongressScope] = useState<CongressScope>("ALL");
  const [state, setState] = useState<ParticipantsState>({ status: "idle" });
  const [selectedCongress, setSelectedCongress] = useState<FeaturedCongressMember | null>(null);
  const [selectedCEO, setSelectedCEO] = useState<FeaturedCEO | null>(null);

  useEffect(() => {
    if (tab === "funds") return;
    let cancelled = false;
    setState({ status: "loading" });
    const id = window.setTimeout(() => {
      fetchParticipants(tab, search).then((next) => {
        if (!cancelled) setState(next);
      });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [tab, search]);

  const disclosure = {
    congress: "Congress data is based on STOCK Act disclosures and may lag the actual trade by up to 45 days.",
    ceos: "Executive activity is based on SEC Form 4 filings, which generally report insider transactions within 2 business days.",
    funds: "Hedge fund holdings are based on quarterly 13F filings and can lag up to 45 days after quarter end.",
  }[tab];
  const flagshipCongressIds = ["pelosi", "tuberville", "khanna", "gottheimer"];
  const flagshipCEOIds = ["musk", "huang", "nadella", "zuckerberg"];
  const featuredCongress = FEATURED_CONGRESS
    .filter((member) => flagshipCongressIds.includes(member.id))
    .filter((member) => congressScope === "ALL" || member.chamber.toUpperCase() === congressScope)
    .filter((member) => !search.trim() || `${member.name} ${member.chamber} ${member.state} ${member.tickers.join(" ")}`.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => flagshipCongressIds.indexOf(a.id) - flagshipCongressIds.indexOf(b.id));
  const featuredCEOs = FEATURED_CEOS
    .filter((ceo) => flagshipCEOIds.includes(ceo.id))
    .filter((ceo) => {
      const query = search.trim().toLowerCase();
      if (!query || tab !== "ceos") return true;
      return (
        ceo.name.toLowerCase().includes(query) ||
        ceo.company.toLowerCase().includes(query) ||
        ceo.ticker.toLowerCase().includes(query) ||
        ceo.tickers.some((ticker) => ticker.toLowerCase().includes(query)) ||
        ceo.interests.some((interest) => interest.toLowerCase().includes(query))
      );
    })
    .sort((a, b) => flagshipCEOIds.indexOf(a.id) - flagshipCEOIds.indexOf(b.id));
  const liveParticipants = state.status === "ready" && tab === "congress" && congressScope !== "ALL"
    ? state.participants.filter((person) => person.title.toUpperCase().includes(congressScope === "SENATE" ? "SENATOR" : "HOUSE"))
    : state.status === "ready"
      ? state.participants
      : [];
  const filteredState: ParticipantsState = state.status === "ready" ? { status: "ready", participants: liveParticipants } : state;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-end", marginBottom: 12 }}>
        <div>
          <p style={eyebrow}>People Tracker</p>
          <h2 style={{ margin: "0 0 5px", fontFamily: '"Playfair Display", Georgia, serif', color: "#EEF2FF", fontSize: 25, letterSpacing: 0 }}>Smart money, tracked.</h2>
          <p style={{ margin: 0, fontFamily: "Inter, sans-serif", color: "#8B9BB4", fontSize: 12, lineHeight: 1.5 }}>
            Follow the names retail traders watch: public officials, executive insiders, and institutional 13F portfolios.
          </p>
        </div>
      </div>

      <SubTabs value={tab} onChange={(next) => {
        setTab(next);
        setSearch("");
      }} />

      <div style={{ marginBottom: 14, padding: "13px 15px", border: "1px solid #2D3B51", borderLeft: "3px solid #C9A84C", borderRadius: 8, background: "#101725" }}>
        <p style={{ margin: "0 0 5px", fontFamily: "Inter, sans-serif", color: "#F0D98B", fontSize: 11, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase" }}>Public disclosure timing</p>
        <p style={{ margin: 0, fontFamily: "Inter, sans-serif", color: "#B0C0D8", fontSize: 12, lineHeight: 1.55 }}>{disclosure}</p>
      </div>

      {tab !== "funds" && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginBottom: 14, padding: 14, borderBottom: "1px solid #1A2535" }}>
          {tab === "congress" && (
            <select
              value={congressScope}
              onChange={(event) => setCongressScope(event.target.value as CongressScope)}
              style={{
                minWidth: 155,
                border: "1px solid #243247",
                background: "#0A0F1E",
                color: "#DDE7F5",
                borderRadius: 8,
                padding: "10px 11px",
                fontFamily: "Inter, sans-serif",
                fontSize: 12,
                outline: "none",
              }}
            >
              <option value="ALL">Congress + Senate</option>
              <option value="SENATE">Senate only</option>
              <option value="HOUSE">House only</option>
            </select>
          )}
          <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 9, border: "1px solid #243247", background: "#0A0F1E", borderRadius: 8, padding: "10px 12px" }}>
            <Search size={15} color="#6B7E8A" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={tab === "congress" ? "Search member, chamber, ticker..." : "Search executive, ticker, company..."}
              style={{ width: "100%", background: "transparent", border: "none", outline: "none", color: "#EEF2FF", fontFamily: "Inter, sans-serif", fontSize: 13 }}
            />
          </div>
        </div>
      )}

      {tab === "congress" && (
        <>
          <FeatureSection title="Featured Congress and Senate profiles" body="The four flagship political disclosure profiles. Use the dropdown to narrow House vs. Senate.">
            {featuredCongress.map((member) => (
              <CongressCard key={member.id} member={member} onClick={setSelectedCongress} />
            ))}
          </FeatureSection>
          <LiveDisclosureGrid state={filteredState} empty="Once congressional disclosure rows land in the database, they will appear here as followable participant cards." />
        </>
      )}

      {tab === "ceos" && (
        <>
          <FeatureSection title="Featured executive profiles" body="The four flagship executive disclosure profiles. Form 4 rows will attach when provider data is loaded.">
            {featuredCEOs.map((ceo) => (
              <CEOCard key={ceo.id} ceo={ceo} onClick={setSelectedCEO} />
            ))}
          </FeatureSection>
          <LiveDisclosureGrid state={filteredState} empty="Once executive Form 4 rows land in the database, they will appear here as followable participant cards." />
        </>
      )}

      {tab === "funds" && (
        <FeatureSection title="Institutional 13F profiles" body="Quarterly public-holdings profiles for large funds and institutional platforms.">
          {FEATURED_HEDGE_FUNDS.map((fund) => (
            <HedgeFundCard key={fund.id} fund={fund} />
          ))}
        </FeatureSection>
      )}

      <CongressPortfolioModal member={selectedCongress} onClose={() => setSelectedCongress(null)} />
      <CEOPortfolioModal ceo={selectedCEO} onClose={() => setSelectedCEO(null)} />
    </div>
  );
}

function SubTabs({ value, onChange }: { value: TrackerTab; onChange: (value: TrackerTab) => void }) {
  const items: Array<[TrackerTab, string, string]> = [
    ["congress", "Congress", "STOCK Act"],
    ["ceos", "CEOs", "Form 4"],
    ["funds", "Funds", "13F"],
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, margin: "15px 0 14px" }}>
      {items.map(([id, title, label]) => {
        const active = value === id;
        return (
          <button key={id} onClick={() => onChange(id)} style={{
            textAlign: "left",
            padding: "12px 13px",
            border: `1px solid ${active ? "#C9A84C77" : "#1A2535"}`,
            borderRadius: 8,
            background: active ? "#C9A84C16" : "#0C1320",
            cursor: "pointer",
          }}>
            <p style={{ margin: "0 0 4px", fontFamily: "Inter, sans-serif", color: active ? "#F0D98B" : "#DDE7F5", fontSize: 13, fontWeight: 850 }}>{title}</p>
            <p style={{ margin: 0, fontFamily: "Inter, sans-serif", color: "#6B7E8A", fontSize: 10, textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</p>
          </button>
        );
      })}
    </div>
  );
}

function FeatureSection({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <section style={{ marginBottom: 18 }}>
      <div style={{ marginBottom: 12 }}>
        <h3 style={{ margin: "0 0 4px", fontFamily: '"Playfair Display", Georgia, serif', color: "#EEF2FF", fontSize: 22, letterSpacing: 0 }}>{title}</h3>
        <p style={{ margin: 0, fontFamily: "Inter, sans-serif", color: "#8B9BB4", fontSize: 12, lineHeight: 1.5 }}>{body}</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))", gap: 11 }}>
        {children}
      </div>
    </section>
  );
}

function LiveDisclosureGrid({ state, empty }: { state: ParticipantsState; empty: string }) {
  if (state.status === "loading") return <PanelMessage title="Loading live disclosure rows..." body="Building profiles from public provider data." />;
  if (state.status === "error") return <PanelMessage title="People tracker unavailable" body={state.message} />;
  if (state.status === "ready" && state.participants.length === 0) {
    return <PanelMessage title="No provider rows yet" body={empty} />;
  }
  if (state.status !== "ready") return null;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 12 }}>
      {state.participants.map((person) => (
        <ParticipantCard key={person.id} person={person} />
      ))}
    </div>
  );
}

function ParticipantCard({ person }: { person: MarketParticipant }) {
  const [message, setMessage] = useState<string | null>(null);
  const accent = person.kind === "CONGRESS" ? "#C9A84C" : "#6CA6D9";
  const primaryTicker = person.holdings[0]?.ticker ?? person.recentTrades[0]?.ticker;

  async function followTicker(ticker: string) {
    const res = await fetchWithSupabaseAuth("/api/market-movers/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticker }),
    });
    setMessage(res.ok ? `${ticker} added to watchlist.` : "Could not add ticker.");
  }

  return (
    <article style={{ border: "1px solid #1A2535", borderLeft: `3px solid ${accent}`, borderRadius: 10, background: "#0C1320", padding: 16 }}>
      <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 15 }}>
        <SketchPortrait initialsValue={person.initials} accent={accent} />
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: "0 0 4px", fontFamily: '"Playfair Display", Georgia, serif', color: "#EEF2FF", fontSize: 21, lineHeight: 1.05, fontWeight: 700 }}>{person.name}</p>
          <p style={{ margin: "0 0 5px", fontFamily: "Inter, sans-serif", color: "#B0C0D8", fontSize: 12 }}>{person.title} · {person.organization}</p>
          <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
            <Badge label={person.kind === "CONGRESS" ? "Congress" : "Executive"} color={accent} />
            {person.party && <Badge label={person.party} color="#8B9BB4" />}
            <Badge label={`${person.disclosureLagDays}d lag`} color={person.disclosureLagDays > 30 ? "#D69A5C" : "#8B9BB4"} />
          </div>
        </div>
        <div style={{ marginLeft: "auto", textAlign: "right" }}>
          <div style={{ fontFamily: '"Playfair Display", Georgia, serif', color: person.activityScore >= 70 ? "#C9A84C" : "#8B9BB4", fontSize: 25, fontWeight: 700 }}>{person.activityScore}</div>
          <div style={{ fontFamily: "Inter, sans-serif", color: "#5C6B7D", fontSize: 9, letterSpacing: "0.08em", textTransform: "uppercase" }}>Activity</div>
        </div>
      </div>

      <p style={{ margin: "0 0 12px", fontFamily: "Inter, sans-serif", color: "#6B7E8A", fontSize: 11, lineHeight: 1.55 }}>{person.disclosureLabel}</p>

      <div style={{ marginBottom: 14 }}>
        <p style={smallLabel}>Recent disclosed trades</p>
        <div style={{ display: "grid", gap: 6 }}>
          {person.recentTrades.slice(0, 3).map((trade, index) => (
            <div key={`${trade.ticker}-${trade.transactionDate}-${index}`} style={{ display: "grid", gridTemplateColumns: "54px 1fr auto", gap: 8, alignItems: "center", padding: "8px 9px", background: "#0A0F1E", border: "1px solid #1A2535", borderRadius: 7 }}>
              <span style={{ fontFamily: "Inter, sans-serif", color: "#EEF2FF", fontSize: 12, fontWeight: 850 }}>{trade.ticker}</span>
              <span style={{ fontFamily: "Inter, sans-serif", color: trade.action === "Purchased" ? "#A3D9B1" : "#D9A3A3", fontSize: 12 }}>{trade.action} · {trade.amount}</span>
              <span style={{ fontFamily: "Inter, sans-serif", color: "#5C6B7D", fontSize: 11 }}>{new Date(trade.transactionDate).toLocaleDateString()}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: 14 }}>
        <p style={smallLabel}>Tickers in disclosed activity</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
          {person.holdings.slice(0, 8).map((holding) => (
            <button key={holding.ticker} onClick={() => followTicker(holding.ticker)} style={{
              border: "1px solid #243247",
              background: "#0A0F1E",
              color: "#B0C0D8",
              borderRadius: 6,
              padding: "5px 8px",
              fontFamily: "Inter, sans-serif",
              fontSize: 11,
              cursor: "pointer",
            }}>{holding.ticker}</button>
          ))}
        </div>
      </div>

      <button onClick={() => primaryTicker && followTicker(primaryTicker)} disabled={!primaryTicker} style={{
        width: "100%",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 7,
        border: `1px solid ${primaryTicker ? accent + "66" : "#1A2535"}`,
        background: primaryTicker ? accent + "18" : "#0A0F1E",
        color: primaryTicker ? "#EEF2FF" : "#5C6B7D",
        borderRadius: 8,
        padding: "9px 10px",
        fontFamily: "Inter, sans-serif",
        fontSize: 12,
        fontWeight: 800,
        cursor: primaryTicker ? "pointer" : "not-allowed",
      }}>
        <Star size={14} />
        Follow top ticker
      </button>
      {message && <p style={{ margin: "10px 0 0", fontFamily: "Inter, sans-serif", color: "#B0C0D8", fontSize: 12 }}>{message}</p>}
    </article>
  );
}

function SketchPortrait({ initialsValue, accent }: { initialsValue: string; accent: string }) {
  return (
    <div style={{ width: 64, height: 78, borderRadius: 8, border: `1px solid ${accent}66`, background: `linear-gradient(145deg, ${accent}18, #0A0F1E 58%)`, position: "relative", flexShrink: 0, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 9, border: `1px solid ${accent}55`, borderRadius: "46% 46% 40% 40%" }} />
      <div style={{ position: "absolute", left: 17, right: 17, top: 18, height: 22, borderTop: `2px solid ${accent}AA`, borderRadius: "50%" }} />
      <div style={{ position: "absolute", left: 15, right: 15, bottom: 12, height: 24, borderTop: `2px solid ${accent}88`, borderRadius: "50%" }} />
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: '"Playfair Display", Georgia, serif', fontSize: 19, color: "#EEF2FF", fontWeight: 700 }}>
        {initialsValue}
      </div>
    </div>
  );
}

function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span style={{ fontFamily: "Inter, sans-serif", fontSize: 9, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color, border: `1px solid ${color}55`, background: `${color}14`, borderRadius: 5, padding: "3px 7px" }}>
      {label}
    </span>
  );
}

function PanelMessage({ title, body }: { title: string; body: string }) {
  return (
    <div style={{ padding: 22, border: "1px solid #1A2535", borderRadius: 10, background: "#0C1320" }}>
      <h3 style={{ margin: "0 0 6px", fontFamily: '"Playfair Display", Georgia, serif', fontSize: 21, color: "#EEF2FF" }}>{title}</h3>
      <p style={{ margin: 0, fontFamily: "Inter, sans-serif", color: "#8B9BB4", fontSize: 13, lineHeight: 1.6 }}>{body}</p>
    </div>
  );
}

const eyebrow = {
  fontFamily: "Inter, sans-serif",
  fontSize: 10,
  fontWeight: 700,
  letterSpacing: "0.14em",
  color: "#C9A84C",
  margin: "0 0 6px",
  textTransform: "uppercase" as const,
};

const smallLabel = {
  margin: "0 0 8px",
  fontFamily: "Inter, sans-serif",
  color: "#8B9BB4",
  fontSize: 10,
  fontWeight: 800,
  letterSpacing: "0.08em",
  textTransform: "uppercase" as const,
};
