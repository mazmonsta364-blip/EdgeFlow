/**
 * PROBEX STATUS SYSTEM — Ticket 3
 * ─────────────────────────────────────────────────────────────────
 * Replaces the noisy bottom status bar with a compact pill + 
 * expandable panel. Clean, trustworthy, unobtrusive.
 *
 * Usage:
 *   import { StatusPill } from './components/StatusSystem';
 *   <StatusPill />   ← drop into your header/toolbar
 * ─────────────────────────────────────────────────────────────────
 */

"use client";

import { useState, useEffect, useRef } from "react";
import { FEED_STATE_CONFIG } from "../services/feedManager";
import { useFeedStatus, useAlertCounts, useAllEdgeMarks, useProbexStore } from "../hooks/useProbex";
import { getFreshness } from "../lib/priceEngine";

// ─── Dot indicator ────────────────────────────────────────────────
function StatusDot({ color, pulse = false, size = 8 }) {
  return (
    <span style={{ position: "relative", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
      {pulse && (
        <span style={{
          position: "absolute",
          width: size + 6, height: size + 6,
          borderRadius: "50%",
          background: color,
          opacity: 0.3,
          animation: "probexStatusPulse 1.8s ease-out infinite",
        }} />
      )}
      <span style={{
        width: size, height: size, borderRadius: "50%",
        background: color, display: "inline-block", flexShrink: 0,
      }} />
    </span>
  );
}

// ─── Compute overall system health ────────────────────────────────
function useSystemHealth() {
  const feeds      = useFeedStatus();
  const alerts     = useAlertCounts();
  const edgemarks  = useAllEdgeMarks();

  const feedStates = [feeds.polymarket, feeds.kalshi];
  const hasCritical = feedStates.some(s => s === "offline" || s === "critical");
  const hasWarning  = feedStates.some(s => s === "delayed" || s === "degraded");
  const isInit      = feedStates.some(s => s === "initializing" || s === "disconnected");

  let overall = "live";
  if (hasCritical || alerts.urgent > 0) overall = "critical";
  else if (hasWarning) overall = "delayed";
  else if (isInit)     overall = "initializing";

  const edgemarkCount   = Object.keys(edgemarks).length;
  const avgEdgeMark     = edgemarkCount > 0
    ? Math.round(Object.values(edgemarks).reduce((s, e) => s + e.score, 0) / edgemarkCount)
    : null;

  return { overall, feeds, alerts, avgEdgeMark, edgemarkCount };
}

// ─── Expandable panel row ─────────────────────────────────────────
function PanelRow({ label, value, valueColor, dot }) {
  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "7px 0", borderBottom: "1px solid #1e2530",
    }}>
      <span style={{ fontSize: 12, color: "#6a7890" }}>{label}</span>
      <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
        {dot && <StatusDot color={dot} size={6} />}
        <span style={{ fontSize: 12, fontFamily: "monospace", color: valueColor ?? "#e8eaf0" }}>
          {value}
        </span>
      </span>
    </div>
  );
}

// ─── Feed row with source label ───────────────────────────────────
function FeedRow({ name, state, freshnessMs }) {
  const cfg = FEED_STATE_CONFIG[state] ?? FEED_STATE_CONFIG.initializing;
  const ageS = freshnessMs != null ? Math.floor(freshnessMs / 1000) : null;
  const ageLabel =
    ageS == null ? "—"
    : ageS < 5   ? "Live"
    : ageS < 60  ? `${ageS}s ago`
    : `${Math.floor(ageS / 60)}m ago`;

  return (
    <div style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "7px 0", borderBottom: "1px solid #1e2530",
    }}>
      <span style={{ fontSize: 12, color: "#6a7890" }}>{name}</span>
      <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 11, color: "#4a5568", fontFamily: "monospace" }}>{ageLabel}</span>
        <StatusDot color={cfg.color} pulse={cfg.dot === "pulse"} size={6} />
        <span style={{ fontSize: 12, fontFamily: "monospace", color: cfg.color }}>{cfg.label}</span>
      </span>
    </div>
  );
}

// ─── Main StatusPill component ────────────────────────────────────
export function StatusPill() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const { overall, feeds, alerts, avgEdgeMark, edgemarkCount } = useSystemHealth();
  const dataFreshnessSeconds = useProbexStore(s => s.feeds.dataFreshnessSeconds);
  const lastSync = useProbexStore(s => s.ui.lastSync);

  const cfg = FEED_STATE_CONFIG[overall] ?? FEED_STATE_CONFIG.live;

  // Close on outside click
  useEffect(() => {
    function handler(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Inject keyframes
  useEffect(() => {
    const id = "probex-status-kf";
    if (!document.getElementById(id)) {
      const s = document.createElement("style");
      s.id = id;
      s.textContent = `
        @keyframes probexStatusPulse {
          0% { transform: scale(1); opacity: 0.3; }
          70% { transform: scale(2); opacity: 0; }
          100% { transform: scale(2); opacity: 0; }
        }
      `;
      document.head.appendChild(s);
    }
  }, []);

  const overallColor =
    overall === "live"         ? "#00d4aa"
    : overall === "delayed"    ? "#f5a623"
    : overall === "degraded"   ? "#f5a623"
    : overall === "critical"   ? "#ff4d4d"
    : "#4a90d9";

  return (
    <div ref={panelRef} style={{ position: "relative", fontFamily: "'Space Grotesk', sans-serif" }}>

      {/* ── Pill button ── */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          display: "flex", alignItems: "center", gap: 7,
          padding: "5px 12px", borderRadius: 20,
          background: "#111520", border: `1px solid ${overallColor}33`,
          cursor: "pointer", transition: "all 0.15s",
        }}
      >
        <StatusDot color={overallColor} pulse={overall === "initializing" || overall === "degraded"} />
        <span style={{ fontSize: 11.5, color: overallColor, fontFamily: "monospace", letterSpacing: "0.04em" }}>
          {cfg.label}
        </span>
        {alerts.urgent > 0 && (
          <span style={{
            background: "#ff4d4d22", border: "1px solid #ff4d4d44",
            color: "#ff4d4d", fontSize: 10, fontFamily: "monospace",
            padding: "1px 6px", borderRadius: 10,
          }}>
            {alerts.urgent} urgent
          </span>
        )}
        <span style={{ fontSize: 10, color: "#3a4555", marginLeft: 2 }}>
          {open ? "▲" : "▼"}
        </span>
      </button>

      {/* ── Expandable panel ── */}
      {open && (
        <div style={{
          position: "absolute", bottom: "calc(100% + 8px)", right: 0,
          width: 280, background: "#0d1017",
          border: "1px solid #1e2530", borderRadius: 12,
          padding: "16px 16px 8px", zIndex: 1000,
          boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
        }}>
          <div style={{ fontSize: 10, color: "#4a5568", fontFamily: "monospace", letterSpacing: "0.1em", marginBottom: 12 }}>
            SYSTEM HEALTH
          </div>

          {/* Feeds */}
          <FeedRow
            name="Polymarket"
            state={feeds.polymarket ?? "initializing"}
            freshnessMs={dataFreshnessSeconds != null ? dataFreshnessSeconds * 1000 : null}
          />
          <FeedRow
            name="Kalshi"
            state={feeds.kalshi ?? "initializing"}
            freshnessMs={dataFreshnessSeconds != null ? dataFreshnessSeconds * 1000 : null}
          />

          {/* EdgeMark */}
          <PanelRow
            label="EdgeMark Engine"
            value={avgEdgeMark != null ? `${avgEdgeMark}/100 avg · ${edgemarkCount} markets` : "Initializing…"}
            valueColor="#0088ff"
          />

          {/* Alerts */}
          <PanelRow
            label="Alerts"
            value={alerts.urgent > 0 ? `${alerts.urgent} urgent · ${alerts.unread} unread` : `${alerts.unread} unread`}
            valueColor={alerts.urgent > 0 ? "#ff4d4d" : "#e8eaf0"}
            dot={alerts.urgent > 0 ? "#ff4d4d" : undefined}
          />

          {/* Last sync */}
          <PanelRow
            label="Last sync"
            value={lastSync ? `${Math.floor((Date.now() - lastSync) / 1000)}s ago` : "Pending…"}
            valueColor="#6a7890"
          />

          <div style={{ paddingTop: 8, fontSize: 10, color: "#2a3545", textAlign: "center", fontFamily: "monospace" }}>
            Click pill to dismiss
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Feed skeleton loader (Ticket 2) ─────────────────────────────
export function MarketRowSkeleton() {
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 12,
      padding: "12px 16px", borderBottom: "1px solid #1e2530",
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ height: 13, width: "60%", borderRadius: 4, background: "#1e2530", marginBottom: 6, animation: "probexShimmer 1.5s ease-in-out infinite" }} />
        <div style={{ height: 10, width: "35%", borderRadius: 4, background: "#161c28", animation: "probexShimmer 1.5s ease-in-out 0.2s infinite" }} />
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <div style={{ width: 44, height: 28, borderRadius: 6, background: "#1e2530", animation: "probexShimmer 1.5s ease-in-out 0.1s infinite" }} />
        <div style={{ width: 44, height: 28, borderRadius: 6, background: "#1e2530", animation: "probexShimmer 1.5s ease-in-out 0.3s infinite" }} />
      </div>
    </div>
  );
}

export function FeedLoadingState({ count = 6 }) {
  useEffect(() => {
    const id = "probex-shimmer-kf";
    if (!document.getElementById(id)) {
      const s = document.createElement("style");
      s.id = id;
      s.textContent = `
        @keyframes probexShimmer {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }
      `;
      document.head.appendChild(s);
    }
  }, []);

  return (
    <div>
      <div style={{
        display: "flex", alignItems: "center", gap: 10,
        padding: "12px 16px", borderBottom: "1px solid #1e2530",
        background: "#0d1017",
      }}>
        <StatusDot color="#4a90d9" pulse size={7} />
        <span style={{ fontSize: 12.5, color: "#4a90d9", fontFamily: "monospace" }}>
          Connecting to live feeds…
        </span>
      </div>
      {Array.from({ length: count }).map((_, i) => (
        <MarketRowSkeleton key={i} />
      ))}
    </div>
  );
}

// ─── Inline feed warning (non-blocking, Ticket 2) ─────────────────
export function FeedWarningBanner({ source, state }) {
  if (state === "live") return null;

  const isDelayed  = state === "delayed";
  const color      = isDelayed ? "#f5a623" : "#ff6b6b";
  const bg         = isDelayed ? "#1a1400" : "#1a0808";
  const border     = isDelayed ? "#f5a62322" : "#ff6b6b22";
  const msg        = isDelayed
    ? `${source} data may be up to 60 seconds delayed`
    : `${source} feed interrupted — retrying…`;

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8,
      padding: "6px 12px", background: bg,
      border: `1px solid ${border}`, borderRadius: 6,
      margin: "0 16px 8px",
    }}>
      <StatusDot color={color} size={6} pulse={!isDelayed} />
      <span style={{ fontSize: 11.5, color, fontFamily: "monospace" }}>{msg}</span>
    </div>
  );
}
