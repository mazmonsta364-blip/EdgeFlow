"use client";

import { useEffect, useMemo, useState } from "react";
import { Bell, RefreshCw, Search, Star } from "lucide-react";
import { PeopleTracker } from "@/components/market-movers/PeopleTracker";
import { fetchWithSupabaseAuth } from "@/lib/supabase/auth-fetch";

interface MarketMoverSignal {
  id: string;
  ticker: string;
  direction: "BULLISH" | "BEARISH" | "NEUTRAL";
  overallScore: number;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  sourceBreakdown: {
    optionsFlow: number;
    congress: number;
    insider: number;
    darkPool: number;
    sector: number;
  };
  signalType: string;
  createdAt: string;
  expiresAt?: string;
  metadata?: {
    evidence?: string[];
    sourceCount?: number;
  } | null;
}

type SortKey = "score" | "recent" | "ticker" | "sourceStrength";
type DirectionFilter = "ALL" | MarketMoverSignal["direction"];
type SourceFilter = "ALL" | keyof MarketMoverSignal["sourceBreakdown"];
type WatchlistItem = { id: string; ticker: string; addedAt?: string };
type AlertRule = { id: string; ticker: string; condition: string; threshold?: number | null; isActive?: boolean };
type MarketMoverView = "signals" | "highConviction" | "people";

type LoadState =
  | { status: "loading" }
  | { status: "paywall" }
  | { status: "error"; message: string }
  | { status: "ready"; signals: MarketMoverSignal[] };

async function fetchSignals(): Promise<LoadState> {
  const res = await fetchWithSupabaseAuth("/api/market-movers/signals", { cache: "no-store" });
  if (res.status === 403) return { status: "paywall" };
  if (!res.ok) return { status: "error", message: "Unable to load Market Movers signals." };
  const data = await res.json();
  return { status: "ready", signals: data.signals ?? [] };
}

export function MarketMoversDashboard() {
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [selectedSignal, setSelectedSignal] = useState<MarketMoverSignal | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("score");
  const [directionFilter, setDirectionFilter] = useState<DirectionFilter>("ALL");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("ALL");
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  const [isCompact, setIsCompact] = useState(false);
  const [view, setView] = useState<MarketMoverView>("signals");

  async function refresh() {
    setState(await fetchSignals());
    setLastRefreshed(new Date());
  }

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const check = () => setIsCompact(window.innerWidth < 1040);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const visibleSignals = useMemo(() => {
    if (state.status !== "ready") return [];
    return [...state.signals]
      .filter((signal) => directionFilter === "ALL" || signal.direction === directionFilter)
      .filter((signal) => sourceFilter === "ALL" || signal.sourceBreakdown[sourceFilter] > 0)
      .sort((a, b) => {
        if (sortKey === "recent") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        if (sortKey === "ticker") return a.ticker.localeCompare(b.ticker);
        if (sortKey === "sourceStrength") return strongestSource(b).score - strongestSource(a).score;
        return b.overallScore - a.overallScore;
      });
  }, [directionFilter, sortKey, sourceFilter, state]);

  if (state.status === "paywall") return <PaywallScreen />;

  const totalSignals = state.status === "ready" ? state.signals.length : 0;
  const highConviction = state.status === "ready" ? state.signals.filter((signal) => signal.confidence === "HIGH" || signal.overallScore >= 75).length : 0;
  const watchedNames = state.status === "ready" ? new Set(state.signals.map((signal) => signal.ticker)).size : 0;
  const watchlistCount = state.status === "ready" ? watchedNames : 0;
  const displaySignals = view === "highConviction"
    ? visibleSignals.filter((signal) => signal.confidence === "HIGH" || signal.overallScore >= 75)
    : visibleSignals;

  return (
    <div style={{ padding: 24, minHeight: "calc(100vh - 52px)", background: "#0A0F1E" }}>
      <div style={{ display: "grid", gridTemplateColumns: isCompact ? "1fr" : "minmax(0, 1fr) 360px", gap: 24, alignItems: "start" }}>
        <main style={{ minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 18, marginBottom: 20 }}>
          <div>
            <p style={eyebrow}>Market Movers Intelligence</p>
            <h1 style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 30, fontWeight: 700, color: "#EEF2FF", margin: 0, letterSpacing: 0 }}>
              Smart Money Signals
            </h1>
            <p style={{ margin: "7px 0 0", fontFamily: "Inter, sans-serif", fontSize: 13, color: "#8B9BB4", lineHeight: 1.5 }}>
              Real-time institutional flow ranked by conviction: options, dark pools, Congress, and insider disclosures.
            </p>
          </div>
          <button onClick={refresh} style={primaryGhostButton}>
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: isCompact ? "1fr" : "repeat(3, minmax(0, 1fr))", gap: 10, marginBottom: 16 }}>
          <MetricTile label="Signals" value={totalSignals ? String(totalSignals) : "0 active"} sub={totalSignals ? `${visibleSignals.length} shown` : "Market closed or below threshold"} />
          <MetricTile label="High Conviction" value={`${highConviction} signals`} sub="Score 75+ or high confidence" accent="#C9A84C" />
          <MetricTile label="Names Tracked" value={String(watchlistCount)} sub={lastRefreshed ? `Last scan: ${lastRefreshed.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : "Waiting for first scan"} />
        </div>

        <ViewSwitch view={view} onChange={setView} />

        {view !== "people" ? (
          <>
            <SignalControls
              sortKey={sortKey}
              onSortChange={setSortKey}
              directionFilter={directionFilter}
              onDirectionChange={setDirectionFilter}
              sourceFilter={sourceFilter}
              onSourceChange={setSourceFilter}
              show={state.status === "ready" && state.signals.length > 0}
            />

            {state.status === "loading" && <LoadingState />}
            {state.status === "error" && <PanelMessage title="Signals unavailable" body={state.message} />}
            {state.status === "ready" && state.signals.length === 0 && <EmptyState />}
            {state.status === "ready" && state.signals.length > 0 && displaySignals.length === 0 && (
              <PanelMessage
                title={view === "highConviction" ? "No high-conviction signals right now" : "No signals match these filters"}
                body={view === "highConviction" ? "Market Movers is still watching. High-conviction cards appear when the score or confidence clears the stricter threshold." : "Loosen the direction or source filter to see the full signal set."}
              />
            )}
            {state.status === "ready" && displaySignals.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {displaySignals.map((signal) => (
                  <SignalCard
                    key={signal.id}
                    signal={signal}
                    isSelected={selectedSignal?.id === signal.id}
                    onSelect={() => setSelectedSignal(selectedSignal?.id === signal.id ? null : signal)}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <PeopleTracker />
        )}
        </main>

        <aside style={{ display: "flex", flexDirection: "column", gap: 14, position: isCompact ? "static" : "sticky", top: 18 }}>
          {selectedSignal ? (
            <SignalDetailPanel signal={selectedSignal} onClose={() => setSelectedSignal(null)} />
          ) : (
            <IntelBrief />
          )}
          <WatchlistPanel selectedTicker={selectedSignal?.ticker ?? ""} />
        </aside>
      </div>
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

const primaryGhostButton = {
  display: "inline-flex",
  alignItems: "center",
  gap: 7,
  padding: "9px 13px",
  borderRadius: 7,
  border: "1px solid #1A2535",
  background: "#0C1320",
  color: "#C9A84C",
  fontFamily: "Inter, sans-serif",
  fontSize: 12,
  fontWeight: 700,
  cursor: "pointer",
};

const DIRECTION_STYLES: Record<string, { color: string; bg: string; label: string }> = {
  BULLISH: { color: "#5B8A6F", bg: "#5B8A6F18", label: "Bullish" },
  BEARISH: { color: "#A05A5A", bg: "#A05A5A18", label: "Bearish" },
  NEUTRAL: { color: "#8B9BB4", bg: "#8B9BB418", label: "Neutral" },
};

const CONFIDENCE_COLOR: Record<string, string> = { HIGH: "#C9A84C", MEDIUM: "#8B9BB4", LOW: "#5C6B7D" };

const COMPANY_INFO: Record<string, { name: string; sector: string }> = {
  AAPL: { name: "Apple", sector: "Consumer technology" },
  AMD: { name: "Advanced Micro Devices", sector: "Semiconductors" },
  AMZN: { name: "Amazon", sector: "Consumer + cloud" },
  AVGO: { name: "Broadcom", sector: "Semiconductors" },
  BA: { name: "Boeing", sector: "Aerospace" },
  BABA: { name: "Alibaba", sector: "China internet" },
  BAC: { name: "Bank of America", sector: "Banks" },
  COIN: { name: "Coinbase", sector: "Crypto infrastructure" },
  FICO: { name: "Fair Isaac", sector: "Analytics + credit scoring" },
  GDXJ: { name: "VanEck Junior Gold Miners ETF", sector: "Gold miners ETF" },
  GOOGL: { name: "Alphabet", sector: "Search + AI" },
  INTC: { name: "Intel", sector: "Semiconductors" },
  INTU: { name: "Intuit", sector: "Financial software" },
  IWM: { name: "Russell 2000 ETF", sector: "Small-cap index ETF" },
  JPM: { name: "JPMorgan Chase", sector: "Banks" },
  META: { name: "Meta Platforms", sector: "Social + AI" },
  MSFT: { name: "Microsoft", sector: "Software + cloud" },
  NFLX: { name: "Netflix", sector: "Streaming" },
  NVDA: { name: "NVIDIA", sector: "AI semiconductors" },
  QQQ: { name: "Nasdaq 100 ETF", sector: "Growth index ETF" },
  SMH: { name: "VanEck Semiconductor ETF", sector: "Semiconductors ETF" },
  SPY: { name: "S&P 500 ETF", sector: "Large-cap index ETF" },
  TSLA: { name: "Tesla", sector: "EVs + energy" },
  XLE: { name: "Energy Select Sector ETF", sector: "Energy ETF" },
};

function getCompanyInfo(ticker: string) {
  return COMPANY_INFO[ticker.toUpperCase()] ?? { name: "Company lookup needed", sector: "Ticker-only signal" };
}

function strongestSource(signal: MarketMoverSignal) {
  return Object.entries(signal.sourceBreakdown).reduce(
    (best, [source, score]) => score > best.score ? { source: source as keyof MarketMoverSignal["sourceBreakdown"], score } : best,
    { source: "optionsFlow" as keyof MarketMoverSignal["sourceBreakdown"], score: 0 },
  );
}

function signalInterpretation(signal: MarketMoverSignal) {
  const strongest = strongestSource(signal);
  const source = sourceLabel(strongest.source);
  const evidence = signal.metadata?.evidence?.[0];
  if (evidence) return evidence;
  if (strongest.source === "darkPool") return `${source} is the strongest read. Large off-exchange blocks are showing institutional activity in this name.`;
  if (strongest.source === "optionsFlow") return `${source} is the strongest read. Options traders are paying up for exposure.`;
  if (strongest.source === "congress") return `${source} activity is contributing to the signal.`;
  if (strongest.source === "insider") return `${source} activity is contributing to the signal.`;
  if (strongest.source === "sector") return `Sector context is contributing to this signal.`;
  return "Signal generated from smart-money activity.";
}

function actionRead(signal: MarketMoverSignal) {
  const strongest = strongestSource(signal);
  if (signal.overallScore >= 50) return "Review now";
  if (strongest.score >= 70) return "Watchlist first";
  return "Low conviction";
}

function ViewSwitch({ view, onChange }: { view: MarketMoverView; onChange: (value: MarketMoverView) => void }) {
  const items: Array<[MarketMoverView, string, string]> = [
    ["signals", "Signal Board", "Ticker events ranked by conviction"],
    ["highConviction", "High Conviction", "Stricter signal desk"],
    ["people", "People Tracker", "Congress, CEOs and funds"],
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 0, marginBottom: 16, border: "1px solid #1A2535", borderRadius: 10, overflow: "hidden", background: "#0C1320" }}>
      {items.map(([id, title, body]) => {
        const active = view === id;
        return (
          <button key={id} onClick={() => onChange(id)} style={{
            textAlign: "left",
            padding: "14px 15px",
            border: "none",
            borderBottom: `3px solid ${active ? "#C9A84C" : "transparent"}`,
            borderRight: id === "people" ? "none" : "1px solid #1A2535",
            background: active ? "#101725" : "#0C1320",
            cursor: "pointer",
          }}>
            <p style={{ margin: "0 0 4px", fontFamily: "Inter, sans-serif", color: active ? "#F0D98B" : "#DDE7F5", fontSize: 13, fontWeight: 800 }}>{title}</p>
            <p style={{ margin: 0, fontFamily: "Inter, sans-serif", color: "#6B7E8A", fontSize: 11 }}>{body}</p>
          </button>
        );
      })}
    </div>
  );
}

function MetricTile({ label, value, sub, accent = "#8B9BB4" }: { label: string; value: string; sub: string; accent?: string }) {
  return (
    <div style={{ border: "1px solid #1A2535", borderRadius: 8, background: "#0C1320", padding: "13px 14px" }}>
      <p style={{ margin: "0 0 7px", fontFamily: "Inter, sans-serif", fontSize: 10, color: "#6B7E8A", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 800 }}>{label}</p>
      <div style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 26, lineHeight: 1, color: accent, fontWeight: 700 }}>{value}</div>
      <p style={{ margin: "7px 0 0", fontFamily: "Inter, sans-serif", fontSize: 11, color: "#5C6B7D" }}>{sub}</p>
    </div>
  );
}

function SignalControls({
  sortKey,
  onSortChange,
  directionFilter,
  onDirectionChange,
  sourceFilter,
  onSourceChange,
  show,
}: {
  sortKey: SortKey;
  onSortChange: (value: SortKey) => void;
  directionFilter: DirectionFilter;
  onDirectionChange: (value: DirectionFilter) => void;
  sourceFilter: SourceFilter;
  onSourceChange: (value: SourceFilter) => void;
  show: boolean;
}) {
  if (!show) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 18, padding: 14, border: "1px solid #1A2535", borderRadius: 10, background: "#0C1320" }}>
      <ControlPills label="Sort" value={sortKey} onChange={(value) => onSortChange(value as SortKey)} options={[
        ["score", "Highest score"],
        ["sourceStrength", "Strongest source"],
        ["recent", "Newest"],
        ["ticker", "Ticker A-Z"],
      ]} />
      <ControlPills label="Direction" value={directionFilter} onChange={(value) => onDirectionChange(value as DirectionFilter)} options={[
        ["ALL", "All directions"],
        ["BULLISH", "Bullish"],
        ["BEARISH", "Bearish"],
        ["NEUTRAL", "Neutral"],
      ]} />
      <ControlPills label="Source" value={sourceFilter} onChange={(value) => onSourceChange(value as SourceFilter)} options={[
        ["ALL", "All sources"],
        ["optionsFlow", "Options flow"],
        ["darkPool", "Dark pool"],
        ["congress", "Congress"],
        ["insider", "Insider"],
        ["sector", "Sector"],
      ]} />
    </div>
  );
}

function ControlPills({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: [string, string][] }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "92px minmax(0, 1fr)", alignItems: "center", gap: 10 }}>
      <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", color: "#6B7E8A", fontWeight: 800 }}>{label}</span>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
        {options.map(([optionValue, optionLabel]) => {
          const active = value === optionValue;
          return (
            <button key={optionValue} onClick={() => onChange(optionValue)} style={{
              border: `1px solid ${active ? "#C9A84C77" : "#243247"}`,
              background: active ? "#C9A84C18" : "#0A0F1E",
              color: active ? "#F0D98B" : "#8B9BB4",
              borderRadius: 6,
              padding: "7px 10px",
              fontFamily: "Inter, sans-serif",
              fontSize: 12,
              fontWeight: active ? 750 : 600,
              cursor: "pointer",
            }}>{optionLabel}</button>
          );
        })}
      </div>
    </div>
  );
}

function SignalCard({ signal, isSelected, onSelect }: { signal: MarketMoverSignal; isSelected: boolean; onSelect: () => void }) {
  const dir = DIRECTION_STYLES[signal.direction] ?? DIRECTION_STYLES.NEUTRAL;
  const company = getCompanyInfo(signal.ticker);
  const strongest = strongestSource(signal);
  return (
    <button
      onClick={onSelect}
      style={{
        width: "100%",
        textAlign: "left",
        border: "none",
        cursor: "pointer",
        padding: "16px 18px",
        background: isSelected ? "#0F1A2A" : "#0C1320",
        borderRadius: 10,
        outline: `1px solid ${isSelected ? "#C9A84C66" : "#1A2535"}`,
        borderLeft: `2px solid ${isSelected ? "#C9A84C" : `${dir.color}55`}`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <span style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 18, fontWeight: 700, color: "#EEF2FF" }}>{signal.ticker}</span>
            <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: "#B0C0D8" }}>{company.name}</span>
            <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", color: dir.color, background: dir.bg, padding: "3px 8px", borderRadius: 4, textTransform: "uppercase" }}>{dir.label}</span>
            <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: CONFIDENCE_COLOR[signal.confidence] }}>{signal.confidence}</span>
          </div>
          <p style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: "#8B9BB4", lineHeight: 1.5, margin: "0 0 10px" }}>
            {company.sector} · {actionRead(signal)} · strongest read: {sourceLabel(strongest.source)} {strongest.score}/100
          </p>
          <p style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: "#C0CDE0", lineHeight: 1.5, margin: "0 0 12px" }}>
            {signalInterpretation(signal)}
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {Object.entries(signal.sourceBreakdown).map(([source, score]) => score > 0 ? <SourcePip key={source} label={sourceLabel(source)} score={score} /> : null)}
          </div>
        </div>
        <div style={{ flexShrink: 0, textAlign: "right" }}>
          <div style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 26, fontWeight: 700, color: signal.overallScore >= 75 ? "#C9A84C" : signal.overallScore >= 50 ? "#8B9BB4" : "#5C6B7D" }}>{signal.overallScore}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontSize: 9, color: "#5C6B7D", textTransform: "uppercase", letterSpacing: "0.08em" }}>Score</div>
        </div>
      </div>
    </button>
  );
}

function SourcePip({ label, score }: { label: string; score: number }) {
  const color = score >= 70 ? "#C9A84C" : score >= 40 ? "#8B9BB4" : "#5C6B7D";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
      <div style={{ width: 6, height: 6, borderRadius: "50%", background: color }} />
      <span style={{ fontFamily: "Inter, sans-serif", fontSize: 10, color: "#8B9BB4" }}>{label}</span>
    </div>
  );
}

function sourceLabel(key: string) {
  return { optionsFlow: "Flow", congress: "Congress", insider: "Insider", darkPool: "Dark Pool", sector: "Sector" }[key as keyof MarketMoverSignal["sourceBreakdown"]] ?? key;
}

function SignalDetailPanel({ signal, onClose }: { signal: MarketMoverSignal; onClose: () => void }) {
  const [explanation, setExplanation] = useState<string | null>(null);
  const [explaining, setExplaining] = useState(false);
  const explainEnabled = process.env.NEXT_PUBLIC_FF_MM_AI_EXPLAIN === "true";
  const company = getCompanyInfo(signal.ticker);
  const strongest = strongestSource(signal);

  async function getExplanation() {
    setExplaining(true);
    try {
      const res = await fetchWithSupabaseAuth("/api/market-movers/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signalId: signal.id }),
      });
      const data = await res.json();
      setExplanation(data.explanation ?? "Explanation unavailable.");
    } finally {
      setExplaining(false);
    }
  }

  return (
    <div style={{ background: "#0C1320", border: "1px solid #1A2535", borderRadius: 12, overflow: "hidden" }}>
      <div style={{ padding: "16px 18px", borderBottom: "1px solid #1A2535", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 20, fontWeight: 700, color: "#EEF2FF", margin: 0 }}>{signal.ticker}</h2>
          <p style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: "#8B9BB4", margin: "3px 0 0" }}>{company.name}</p>
        </div>
        <button onClick={onClose} style={{ background: "none", border: "none", color: "#8B9BB4", cursor: "pointer", fontSize: 18, padding: 4 }}>x</button>
      </div>
      <div style={{ padding: 18 }}>
        <div style={{ marginBottom: 22, padding: "14px 16px", border: "1px solid #243247", borderRadius: 9, background: "#0A0F1E" }}>
          <p style={{ ...eyebrow, marginBottom: 10 }}>Read</p>
          <p style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "#DDE7F5", lineHeight: 1.6, margin: "0 0 10px" }}>
            {signalInterpretation(signal)}
          </p>
          <p style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: "#8B9BB4", lineHeight: 1.5, margin: 0 }}>
            Best use: {actionRead(signal)}. Strongest source is {sourceLabel(strongest.source)} at {strongest.score}/100.
          </p>
        </div>
        <p style={{ ...eyebrow, color: "#8B9BB4", marginBottom: 14 }}>Source Breakdown</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
          {Object.entries(signal.sourceBreakdown).map(([source, score]) => (
            <div key={source}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: "#8B9BB4" }}>{sourceLabel(source)}</span>
                <span style={{ fontFamily: "Inter, sans-serif", fontSize: 12, color: score >= 70 ? "#C9A84C" : "#8B9BB4", fontWeight: 600 }}>{score}</span>
              </div>
              <div style={{ background: "#111827", height: 3, borderRadius: 2 }}>
                <div style={{ height: "100%", borderRadius: 2, background: score >= 70 ? "#C9A84C" : "#5C6B7D", width: `${score}%` }} />
              </div>
            </div>
          ))}
        </div>
        <p style={{ fontFamily: "Inter, sans-serif", fontSize: 11, color: "#6B7E8A", marginBottom: 20 }}>Generated {new Date(signal.createdAt).toLocaleString()}</p>
        {explainEnabled && !explanation && (
          <button onClick={getExplanation} disabled={explaining} style={{ width: "100%", padding: 11, borderRadius: 8, background: explaining ? "#111827" : "#C9A84C", color: explaining ? "#6B7E8A" : "#0A0F1E", border: "none", fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 13, cursor: explaining ? "not-allowed" : "pointer" }}>
            {explaining ? "Analysing signal..." : "Explain this signal"}
          </button>
        )}
        {explanation && (
          <div style={{ marginTop: 16, padding: "14px 16px", background: "#0A0F1E", border: "1px solid #1A2535", borderRadius: 8 }}>
            <p style={{ ...eyebrow, marginBottom: 10 }}>AI Analysis</p>
            <p style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "#C0CDE0", lineHeight: 1.65, margin: 0, whiteSpace: "pre-wrap" }}>{explanation}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function IntelBrief() {
  return (
    <div style={{ background: "#0C1320", border: "1px solid #1A2535", borderRadius: 12, padding: 18 }}>
      <p style={eyebrow}>Command Brief</p>
      <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 21, color: "#EEF2FF", margin: "0 0 10px", letterSpacing: 0 }}>
        Watch the tape like an institution.
      </h2>
      <p style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "#8B9BB4", lineHeight: 1.65, margin: "0 0 16px" }}>
        Market Movers ranks unusual activity by source quality and conviction. Select a signal for the full read, then add names to the watchlist or create score alerts.
      </p>
      <div style={{ display: "grid", gap: 9 }}>
        <BriefRow title="Flow" icon="F" color="#C9A84C" body="Unusual options premium and contract activity." />
        <BriefRow title="Dark Pool" icon="D" color="#4DB6E8" body="Large off-exchange blocks that may signal institutional positioning." />
        <BriefRow title="Insider + Congress" icon="I" color="#9D7BEA" body="Congressional and executive trades — disclosed up to 45 days after execution." />
      </div>
    </div>
  );
}

function BriefRow({ title, body, icon = title[0], color = "#8B9BB4" }: { title: string; body: string; icon?: string; color?: string }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "30px 1fr", gap: 10, padding: "10px 11px", background: "#0A0F1E", border: "1px solid #1A2535", borderLeft: `3px solid ${color}`, borderRadius: 8 }}>
      <div style={{ width: 28, height: 28, borderRadius: 7, background: `${color}18`, border: `1px solid ${color}55`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Inter, sans-serif", fontSize: 11, fontWeight: 850, color }}>
        {icon}
      </div>
      <div>
        <p style={{ margin: "0 0 3px", fontFamily: "Inter, sans-serif", fontSize: 12, color: "#DDE7F5", fontWeight: 750 }}>{title}</p>
        <p style={{ margin: 0, fontFamily: "Inter, sans-serif", fontSize: 11, color: "#6B7E8A", lineHeight: 1.5 }}>{body}</p>
      </div>
    </div>
  );
}

function WatchlistPanel({ selectedTicker }: { selectedTicker: string }) {
  const [ticker, setTicker] = useState("");
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [alerts, setAlerts] = useState<AlertRule[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const activeTicker = (ticker || selectedTicker).trim().toUpperCase();

  async function load() {
    try {
      const [watchRes, alertRes] = await Promise.all([
        fetchWithSupabaseAuth("/api/market-movers/watchlist", { cache: "no-store" }),
        fetchWithSupabaseAuth("/api/market-movers/alerts", { cache: "no-store" }),
      ]);
      if (watchRes.ok) setWatchlist(await watchRes.json());
      if (alertRes.ok) setAlerts(await alertRes.json());
    } catch {
      setMessage("Watchlist controls are temporarily unavailable.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addWatchlist() {
    if (!activeTicker) return;
    setMessage(null);
    const res = await fetchWithSupabaseAuth("/api/market-movers/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticker: activeTicker }),
    });
    if (res.ok) {
      setTicker("");
      setMessage(`${activeTicker} added to watchlist.`);
      await load();
    } else {
      setMessage("Could not add that ticker.");
    }
  }

  async function addAlert() {
    if (!activeTicker) return;
    setMessage(null);
    const res = await fetchWithSupabaseAuth("/api/market-movers/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticker: activeTicker, condition: "score_above", threshold: 70, cooldownMin: 240 }),
    });
    if (res.ok) {
      setMessage(`Alert created for ${activeTicker} above 70.`);
      await load();
    } else if (res.status === 503) {
      setMessage("Alerts are staged but the feature flag is off.");
    } else {
      setMessage("Could not create the alert.");
    }
  }

  return (
    <div style={{ background: "#0C1320", border: "1px solid #1A2535", borderRadius: 12, padding: 18 }}>
      <p style={eyebrow}>Your Market Desk</p>
      <SideList title="Your Alerts" items={alerts.map((alert) => `${alert.ticker} ${alert.condition.replace("_", " ")} ${alert.threshold ?? ""}`)} empty="No active alerts yet." />
      <div style={{ height: 14 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, border: "1px solid #243247", background: "#0A0F1E", borderRadius: 8, padding: "8px 10px" }}>
          <Search size={14} color="#6B7E8A" />
          <input
            value={ticker}
            onChange={(event) => setTicker(event.target.value.toUpperCase())}
            placeholder={selectedTicker || "Ticker"}
            style={{ width: "100%", background: "transparent", border: "none", outline: "none", color: "#EEF2FF", fontFamily: "Inter, sans-serif", fontSize: 13 }}
          />
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
        <button onClick={addWatchlist} disabled={!activeTicker} style={actionButton(!activeTicker)}>
          <Star size={14} />
          Watch
        </button>
        <button onClick={addAlert} disabled={!activeTicker} style={actionButton(!activeTicker)}>
          <Bell size={14} />
          Alert 70+
        </button>
      </div>
      {message && <p style={{ margin: "0 0 13px", fontFamily: "Inter, sans-serif", fontSize: 12, color: "#B0C0D8", lineHeight: 1.5 }}>{message}</p>}
      <SideList title="Watchlist" items={watchlist.map((item) => item.ticker)} empty="No watched tickers yet." />
    </div>
  );
}

function actionButton(disabled: boolean) {
  return {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    border: `1px solid ${disabled ? "#1A2535" : "#C9A84C77"}`,
    background: disabled ? "#0A0F1E" : "linear-gradient(180deg, #C9A84C24, #C9A84C12)",
    color: disabled ? "#5C6B7D" : "#F6E4A6",
    borderRadius: 8,
    padding: "9px 10px",
    fontFamily: "Inter, sans-serif",
    fontSize: 12,
    fontWeight: 750,
    cursor: disabled ? "not-allowed" : "pointer",
  };
}

function SideList({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div>
      <p style={{ margin: "0 0 7px", fontFamily: "Inter, sans-serif", fontSize: 10, color: "#6B7E8A", letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 800 }}>{title}</p>
      {items.length ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
          {items.slice(0, 8).map((item, index) => (
            <span key={`${title}-${item}-${index}`} style={{ border: "1px solid #243247", background: "#0A0F1E", color: "#B0C0D8", borderRadius: 6, padding: "5px 8px", fontFamily: "Inter, sans-serif", fontSize: 11 }}>{item}</span>
          ))}
        </div>
      ) : (
        <p style={{ margin: 0, fontFamily: "Inter, sans-serif", fontSize: 12, color: "#5C6B7D" }}>{empty}</p>
      )}
    </div>
  );
}

function PaywallScreen() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function subscribe() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchWithSupabaseAuth("/api/market-movers/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnUrl: window.location.href }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Stripe checkout could not be started.");
        return;
      }
      const { url } = data;
      if (url) window.location.href = url;
      else setError("Stripe checkout did not return a checkout link.");
    } catch {
      setError("Stripe checkout could not be reached. Check localhost and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: "calc(100vh - 52px)", background: "#0A0F1E", color: "#EEF2FF", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ width: "100%", maxWidth: 620, border: "1px solid #1A2535", borderRadius: 14, background: "#0C1320", padding: "38px 34px", textAlign: "center", boxShadow: "0 24px 80px rgba(0,0,0,0.28)" }}>
        <p style={eyebrow}>Market Movers Intelligence</p>
        <h1 style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 34, fontWeight: 700, color: "#EEF2FF", margin: "0 0 14px" }}>Smart Money Tracking</h1>
        <p style={{ fontFamily: "Inter, sans-serif", fontSize: 15, color: "#B0C0D8", lineHeight: 1.65, margin: "0 auto 24px", maxWidth: 520 }}>Congress trades, insider activity, unusual options flow, dark pool prints, and sector rotation signals, scored and ranked in real time.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginBottom: 28 }}>
          {["Options flow", "Insider activity", "Dark pools"].map((item) => (
            <div key={item} style={{ border: "1px solid #1A2535", borderRadius: 8, background: "#0A0F1E", color: "#8B9BB4", fontFamily: "Inter, sans-serif", fontSize: 12, padding: "10px 8px" }}>{item}</div>
          ))}
        </div>
        <button onClick={subscribe} disabled={loading || process.env.NEXT_PUBLIC_FF_MM_PURCHASING === "false"} style={{ padding: "13px 28px", borderRadius: 8, border: "none", background: loading ? "#1A2535" : "#C9A84C", color: loading ? "#6B7E8A" : "#0A0F1E", fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 14, cursor: loading ? "not-allowed" : "pointer", minWidth: 190 }}>
          {loading ? "Loading..." : "Subscribe - $29/month"}
        </button>
        {error && (
          <p style={{ margin: "18px auto 0", maxWidth: 460, color: "#FCA5A5", background: "#451A1A", border: "1px solid #7F1D1D", borderRadius: 8, padding: "10px 12px", fontFamily: "Inter, sans-serif", fontSize: 13, lineHeight: 1.5 }}>
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

function LoadingState() {
  return <PanelMessage title="Loading signals..." body="Market Movers is checking the latest signal set." />;
}

function EmptyState() {
  return (
    <div style={{ padding: "34px", border: "1px solid #1A2535", borderRadius: 12, background: "#0C1320" }}>
      <div style={{ width: 42, height: 1, background: "#C9A84C", marginBottom: 12 }} />
      <p style={{ ...eyebrow, color: "#C9A84C", letterSpacing: "0.18em" }}>Signal Desk Active</p>
      <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 24, color: "#EEF2FF", margin: "0 0 10px", letterSpacing: 0 }}>
        No signals above threshold right now.
      </h2>
      <p style={{ fontFamily: "Inter, sans-serif", fontSize: 14, color: "#8B9BB4", lineHeight: 1.65, maxWidth: 680, margin: "0 0 20px" }}>
        Market Movers is watching unusual options flow, dark pool blocks, insider activity, Congress disclosures, and sector rotation. Quiet periods are expected outside active market windows or when the system does not see enough evidence to rank a signal.
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 10, marginBottom: 16 }}>
        <BriefRow title="Best window" color="#C9A84C" body="Most fresh signals appear during active U.S. market hours." />
        <BriefRow title="What qualifies" color="#4DB6E8" body="A name needs enough source strength to avoid noisy ticker spam." />
        <BriefRow title="What to do" color="#9D7BEA" body="Add tickers to the watchlist and set 70+ score alerts." />
      </div>
      <ExampleSignalPreview />
    </div>
  );
}

function ExampleSignalPreview() {
  return (
    <div style={{ opacity: 0.68, border: "1px dashed #2D3B51", borderRadius: 10, padding: "13px 14px", background: "#0A0F1E" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 9 }}>
        <Badge label="Example signal" color="#8B9BB4" />
        <span style={{ fontFamily: '"Playfair Display", Georgia, serif', color: "#EEF2FF", fontSize: 18, fontWeight: 700 }}>AMD</span>
        <span style={{ fontFamily: "Inter, sans-serif", color: "#B0C0D8", fontSize: 12 }}>Advanced Micro Devices</span>
        <span style={{ marginLeft: "auto", fontFamily: '"Playfair Display", Georgia, serif', color: "#C9A84C", fontSize: 22, fontWeight: 700 }}>82</span>
      </div>
      <p style={{ margin: 0, fontFamily: "Inter, sans-serif", color: "#8B9BB4", fontSize: 12, lineHeight: 1.55 }}>
        When the system fires, cards show the ticker, company context, conviction score, strongest source, and the first read on what moved.
      </p>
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
    <div style={{ padding: "60px 0", textAlign: "center", border: "1px dashed #1A2535", borderRadius: 12 }}>
      <p style={{ fontFamily: '"Playfair Display", Georgia, serif', fontSize: 18, color: "#8B9BB4", margin: "0 0 8px" }}>{title}</p>
      <p style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: "#6B7E8A", margin: 0 }}>{body}</p>
    </div>
  );
}
