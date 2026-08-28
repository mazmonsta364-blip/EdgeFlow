/**
 * PROBEX FRESHNESS INDICATORS — Ticket 5
 * ─────────────────────────────────────────────────────────────────
 * Per-market freshness display. Attach to any price display.
 * Updates every second via internal ticker.
 *
 * Usage:
 *   <FreshnessTag quote={quote} />
 *   <FreshnessTooltip quote={quote}><PriceDisplay /></FreshnessTooltip>
 * ─────────────────────────────────────────────────────────────────
 */

"use client";

import { useState, useEffect } from "react";
import { getFreshness } from "../lib/priceEngine";

// ─── Live freshness hook ──────────────────────────────────────────
// Re-evaluates every second so the label stays current
export function useFreshnessState(quote) {
  const [state, setState] = useState(() => quote ? getFreshness(quote) : null);

  useEffect(() => {
    if (!quote) return;
    setState(getFreshness(quote));
    const timer = setInterval(() => setState(getFreshness(quote)), 1000);
    return () => clearInterval(timer);
  }, [quote?.fetchedAt]);

  return state;
}

// ─── Compact freshness tag ────────────────────────────────────────
export function FreshnessTag({ quote, showSource = false }) {
  const freshness = useFreshnessState(quote);
  if (!freshness) return null;

  const color =
    freshness.status === "live"     ? "#00d4aa"
    : freshness.status === "delayed"  ? "#f5a623"
    : freshness.status === "stale"    ? "#ff6b6b"
    : freshness.status === "critical" ? "#ff4d4d"
    : "#4a5568";

  const isPulse = freshness.status === "live";

  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      fontSize: 10, fontFamily: "monospace", color,
    }}>
      {/* Dot */}
      <span style={{ position: "relative", display: "inline-flex" }}>
        {isPulse && (
          <span style={{
            position: "absolute", width: 10, height: 10,
            borderRadius: "50%", background: color, opacity: 0.3,
            animation: "probexFreshPulse 2s ease-out infinite",
            top: "50%", left: "50%", transform: "translate(-50%, -50%)",
          }} />
        )}
        <span style={{ width: 6, height: 6, borderRadius: "50%", background: color }} />
      </span>

      {freshness.label}
      {showSource && quote?.source && (
        <span style={{ color: "#3a4555" }}>· {quote.source}</span>
      )}
    </span>
  );
}

// ─── Freshness tooltip wrapper ────────────────────────────────────
export function FreshnessTooltip({ quote, children }) {
  const [hover, setHover] = useState(false);
  const freshness = useFreshnessState(quote);

  if (!freshness) return children;

  const tooltipColor =
    freshness.status === "live"    ? "#00d4aa"
    : freshness.status === "delayed" ? "#f5a623"
    : "#ff6b6b";

  return (
    <span
      style={{ position: "relative", display: "inline-block" }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      {children}

      {hover && (
        <div style={{
          position: "absolute", bottom: "calc(100% + 6px)", left: "50%",
          transform: "translateX(-50%)",
          background: "#0d1017", border: `1px solid ${tooltipColor}33`,
          borderRadius: 8, padding: "8px 12px",
          zIndex: 9999, whiteSpace: "nowrap",
          boxShadow: "0 4px 16px rgba(0,0,0,0.5)",
          minWidth: 180,
        }}>
          <div style={{ fontSize: 10, color: "#4a5568", fontFamily: "monospace", marginBottom: 6, letterSpacing: "0.08em" }}>
            DATA FRESHNESS
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 3 }}>
            <span style={{ fontSize: 11, color: "#6a7890" }}>Status</span>
            <span style={{ fontSize: 11, fontFamily: "monospace", color: tooltipColor }}>
              {freshness.status.toUpperCase()}
            </span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 3 }}>
            <span style={{ fontSize: 11, color: "#6a7890" }}>Last updated</span>
            <span style={{ fontSize: 11, fontFamily: "monospace", color: "#c8ccd8" }}>
              {freshness.label}
            </span>
          </div>
          {quote?.source && (
            <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 3 }}>
              <span style={{ fontSize: 11, color: "#6a7890" }}>Source</span>
              <span style={{ fontSize: 11, fontFamily: "monospace", color: "#c8ccd8" }}>
                {quote.source}
              </span>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", gap: 16 }}>
            <span style={{ fontSize: 11, color: "#6a7890" }}>Age</span>
            <span style={{ fontSize: 11, fontFamily: "monospace", color: "#c8ccd8" }}>
              {freshness.ageSeconds}s
            </span>
          </div>

          {/* Stale warning */}
          {(freshness.status === "stale" || freshness.status === "critical") && (
            <div style={{
              marginTop: 8, padding: "5px 8px",
              background: "#1a0808", border: "1px solid #ff4d4d22",
              borderRadius: 4, fontSize: 10, color: "#ff6b6b",
            }}>
              ⚠ Data may be unreliable. Avoid trading on stale quotes.
            </div>
          )}
        </div>
      )}
    </span>
  );
}

// ─── Stale quote blocker ──────────────────────────────────────────
// Wraps a trade button — disables + warns if quote is critical stale
export function StaleTradeGuard({ quote, children }) {
  const freshness = useFreshnessState(quote);
  const isCritical = freshness?.status === "critical";

  if (!isCritical) return children;

  return (
    <div style={{ position: "relative" }}>
      <div style={{ opacity: 0.4, pointerEvents: "none" }}>{children}</div>
      <div style={{
        position: "absolute", inset: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
        background: "rgba(10,12,15,0.85)", borderRadius: 8,
      }}>
        <div style={{
          fontSize: 11, color: "#ff6b6b", fontFamily: "monospace",
          textAlign: "center", padding: "8px 12px",
          background: "#1a0808", border: "1px solid #ff4d4d33",
          borderRadius: 6,
        }}>
          Quote stale — refresh before trading
        </div>
      </div>
    </div>
  );
}

// Inject keyframes
if (typeof document !== "undefined") {
  const id = "probex-fresh-kf";
  if (!document.getElementById(id)) {
    const s = document.createElement("style");
    s.id = id;
    s.textContent = `
      @keyframes probexFreshPulse {
        0% { transform: translate(-50%,-50%) scale(1); opacity:0.4; }
        70% { transform: translate(-50%,-50%) scale(2.5); opacity:0; }
        100% { transform: translate(-50%,-50%) scale(2.5); opacity:0; }
      }
    `;
    document.head.appendChild(s);
  }
}
