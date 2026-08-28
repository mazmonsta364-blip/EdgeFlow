/**
 * PROBEX MARKET FEED — Ticket 4
 * ─────────────────────────────────────────────────────────────────
 * Curated "Top Opportunities" default view.
 * Filters out low-quality markets, sorts by EdgeMark.
 * Toggle to show all markets if user wants.
 * ─────────────────────────────────────────────────────────────────
 */

"use client";

import { useState, useMemo } from "react";
import { useMarkets, useAllEdgeMarks, useFeedStatus, useIsLoading } from "../hooks/useProbex";
import { getFreshness, priceToDisplay } from "../lib/priceEngine";
import { FeedLoadingState, FeedWarningBanner } from "./StatusSystem";

// ─── Quality filter config ────────────────────────────────────────
const QUALITY_CONFIG = {
  minVolume:       10_000,   // $10k minimum volume
  minLiquidity:    2_000,    // $2k minimum liquidity
  maxSpreadPct:    0.15,     // 15% max bid-ask spread
  minEdgeMark:     55,       // minimum EdgeMark score
  blockedKeywords: [          // novelty / joke markets
    "jesus", "christ", "god", "alien", "ufo", "bigfoot",
    "flat earth", "celebrity death", "kim kardashian",
    "will smith slap", "elon tweet",
  ],
  preferredCategories: ["economics", "politics", "crypto", "sports"],
};

function isQualityMarket(market, edgemark) {
  if (!market) return false;

  // Block novelty keywords
  const titleLower = market.title?.toLowerCase() ?? "";
  if (QUALITY_CONFIG.blockedKeywords.some(kw => titleLower.includes(kw))) return false;

  // Volume threshold
  if ((market.volume ?? 0) < QUALITY_CONFIG.minVolume) return false;

  // Liquidity threshold
  if ((market.liquidity ?? 0) < QUALITY_CONFIG.minLiquidity) return false;

  // EdgeMark threshold
  if (edgemark && edgemark.score < QUALITY_CONFIG.minEdgeMark) return false;

  return true;
}

// ─── Single market row ────────────────────────────────────────────
function MarketRow({ market, edgemark, quote, onSelect }) {
  const freshness = quote ? getFreshness(quote) : null;
  const yes = quote ? priceToDisplay(quote.yes) : priceToDisplay(market.yesPrice ?? 0.5);
  const no  = quote ? priceToDisplay(quote.no)  : priceToDisplay(market.noPrice  ?? 0.5);

  const gradeColor =
    edgemark?.grade?.[0] === "A" ? "#00d4aa"
    : edgemark?.grade?.[0] === "B" ? "#4a90d9"
    : edgemark?.grade?.[0] === "C" ? "#f5a623"
    : "#6a7890";

  const freshColor =
    freshness?.status === "live"    ? "#00d4aa"
    : freshness?.status === "delayed" ? "#f5a623"
    : freshness?.status === "stale"   ? "#ff6b6b"
    : "#4a5568";

  return (
    <div
      onClick={() => onSelect?.(market)}
      style={{
        display: "flex", alignItems: "center", gap: 12,
        padding: "12px 16px", borderBottom: "1px solid #111520",
        cursor: "pointer", transition: "background 0.1s",
      }}
      onMouseEnter={e => e.currentTarget.style.background = "#111520"}
      onMouseLeave={e => e.currentTarget.style.background = "transparent"}
    >
      {/* Source badge */}
      <span style={{
        fontSize: 9, fontFamily: "monospace", padding: "2px 6px",
        borderRadius: 4, flexShrink: 0, letterSpacing: "0.05em",
        background: market.source === "polymarket" ? "#0a2a1e" : "#0a1a2e",
        color:      market.source === "polymarket" ? "#00d4aa"  : "#4a90d9",
        border:     market.source === "polymarket" ? "1px solid #00d4aa33" : "1px solid #4a90d933",
      }}>
        {market.source === "polymarket" ? "POLY" : "KALSHI"}
      </span>

      {/* Title + freshness */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: 13, color: "#c8ccd8", fontWeight: 500,
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          marginBottom: 3,
        }}>
          {market.title}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 10, color: "#4a5568", fontFamily: "monospace" }}>
            ${(market.volume / 1000).toFixed(0)}k vol
          </span>
          {freshness && (
            <span style={{ fontSize: 10, color: freshColor, fontFamily: "monospace" }}>
              · {freshness.label}
            </span>
          )}
        </div>
      </div>

      {/* YES / NO prices */}
      <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
        <div style={{
          background: "#0a2a1e", border: "1px solid #00d4aa22",
          borderRadius: 6, padding: "4px 10px", textAlign: "center",
        }}>
          <div style={{ fontSize: 9, color: "#4a5568", fontFamily: "monospace" }}>YES</div>
          <div style={{ fontSize: 13, color: "#00d4aa", fontFamily: "monospace", fontWeight: 500 }}>
            {yes.centsStr}
          </div>
        </div>
        <div style={{
          background: "#1a0a0a", border: "1px solid #ff4d4d22",
          borderRadius: 6, padding: "4px 10px", textAlign: "center",
        }}>
          <div style={{ fontSize: 9, color: "#4a5568", fontFamily: "monospace" }}>NO</div>
          <div style={{ fontSize: 13, color: "#ff6b6b", fontFamily: "monospace", fontWeight: 500 }}>
            {no.centsStr}
          </div>
        </div>
      </div>

      {/* EdgeMark badge */}
      {edgemark && (
        <div style={{
          width: 38, textAlign: "center", flexShrink: 0,
        }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: gradeColor, fontFamily: "monospace" }}>
            {edgemark.grade}
          </div>
          <div style={{ fontSize: 9, color: "#4a5568", fontFamily: "monospace" }}>
            {edgemark.score}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Category filter tabs ─────────────────────────────────────────
const CATEGORIES = ["All", "Economics", "Politics", "Crypto", "Sports"];

function CategoryTabs({ active, onChange }) {
  return (
    <div style={{
      display: "flex", gap: 0, padding: "0 16px",
      borderBottom: "1px solid #1e2530", overflowX: "auto",
    }}>
      {CATEGORIES.map(cat => {
        const isActive = active === cat;
        return (
          <button
            key={cat}
            onClick={() => onChange(cat)}
            style={{
              padding: "10px 14px", fontSize: 12, fontFamily: "inherit",
              background: "transparent", border: "none",
              borderBottom: isActive ? "2px solid #0088ff" : "2px solid transparent",
              color: isActive ? "#e8eaf0" : "#4a5568",
              cursor: "pointer", whiteSpace: "nowrap",
              transition: "all 0.15s", marginBottom: -1,
            }}
          >
            {cat}
          </button>
        );
      })}
    </div>
  );
}

// ─── Main MarketFeed component ────────────────────────────────────
export default function MarketFeed({ quotes = {}, onSelectMarket = () => {} }) {
  const [showAll, setShowAll]       = useState(false);
  const [category, setCategory]     = useState("All");
  const [sortBy, setSortBy]         = useState("edgemark"); // "edgemark" | "volume" | "movement"

  const markets   = useMarkets();
  const edgemarks = useAllEdgeMarks();
  const feeds     = useFeedStatus();
  const isLoading = useIsLoading();

  const filtered = useMemo(() => {
    let result = markets;

    // Category filter
    if (category !== "All") {
      result = result.filter(m => m.category === category.toLowerCase());
    }

    // Quality filter (Top Opportunities mode)
    if (!showAll) {
      result = result.filter(m => isQualityMarket(m, edgemarks[m.id]));
    }

    // Sort
    result = [...result].sort((a, b) => {
      if (sortBy === "edgemark") {
        return (edgemarks[b.id]?.score ?? 0) - (edgemarks[a.id]?.score ?? 0);
      }
      if (sortBy === "volume") return (b.volume ?? 0) - (a.volume ?? 0);
      if (sortBy === "movement") return Math.abs(b.priceChange24h ?? 0) - Math.abs(a.priceChange24h ?? 0);
      return 0;
    });

    return result;
  }, [markets, edgemarks, showAll, category, sortBy]);

  if (isLoading && markets.length === 0) {
    return <FeedLoadingState count={8} />;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>

      {/* ── Header ── */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "12px 16px", borderBottom: "1px solid #1e2530", flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#e8eaf0" }}>
            {showAll ? "All Markets" : "Top Opportunities"}
          </span>
          <span style={{
            fontSize: 10, fontFamily: "monospace", padding: "2px 8px",
            background: "#111520", border: "1px solid #1e2530",
            borderRadius: 10, color: "#6a7890",
          }}>
            {filtered.length}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Sort */}
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            style={{
              fontSize: 11, background: "#111520", border: "1px solid #1e2530",
              color: "#6a7890", borderRadius: 6, padding: "4px 8px",
              fontFamily: "inherit", cursor: "pointer",
            }}
          >
            <option value="edgemark">EdgeMark</option>
            <option value="volume">Volume</option>
            <option value="movement">Movement</option>
          </select>

          {/* Toggle */}
          <button
            onClick={() => setShowAll(v => !v)}
            style={{
              fontSize: 11, fontFamily: "inherit",
              padding: "4px 10px", borderRadius: 6,
              background: showAll ? "#0a1a2e" : "#111520",
              border: `1px solid ${showAll ? "#0088ff44" : "#1e2530"}`,
              color: showAll ? "#4a90d9" : "#6a7890",
              cursor: "pointer",
            }}
          >
            {showAll ? "Top Only" : "All Markets"}
          </button>
        </div>
      </div>

      {/* ── Category tabs ── */}
      <CategoryTabs active={category} onChange={setCategory} />

      {/* ── Feed warnings (non-blocking) ── */}
      {feeds.polymarket !== "live" && feeds.polymarket !== "initializing" && (
        <FeedWarningBanner source="Polymarket" state={feeds.polymarket} />
      )}
      {feeds.kalshi !== "live" && feeds.kalshi !== "initializing" && (
        <FeedWarningBanner source="Kalshi" state={feeds.kalshi} />
      )}

      {/* ── Market list ── */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        {filtered.length === 0 ? (
          <div style={{
            display: "flex", flexDirection: "column", alignItems: "center",
            justifyContent: "center", padding: 40, gap: 8, color: "#4a5568",
          }}>
            <div style={{ fontSize: 14 }}>No markets match your filters</div>
            <button
              onClick={() => { setShowAll(true); setCategory("All"); }}
              style={{
                fontSize: 12, color: "#4a90d9", background: "transparent",
                border: "none", cursor: "pointer", fontFamily: "inherit",
              }}
            >
              Show all markets →
            </button>
          </div>
        ) : (
          filtered.map(market => (
            <MarketRow
              key={market.id}
              market={market}
              edgemark={edgemarks[market.id]}
              quote={quotes[market.id]}
              onSelect={onSelectMarket}
            />
          ))
        )}
      </div>

      {/* ── Footer: quality mode label ── */}
      {!showAll && (
        <div style={{
          padding: "8px 16px", borderTop: "1px solid #1e2530",
          fontSize: 10, color: "#3a4555", fontFamily: "monospace",
          textAlign: "center", flexShrink: 0,
        }}>
          Showing quality markets · min ${(QUALITY_CONFIG.minVolume / 1000).toFixed(0)}k vol · EdgeMark {QUALITY_CONFIG.minEdgeMark}+
        </div>
      )}
    </div>
  );
}
