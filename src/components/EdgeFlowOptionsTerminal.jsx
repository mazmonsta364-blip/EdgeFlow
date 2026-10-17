"use client";

import { useState, useEffect, useRef, useCallback } from "react";
// Mental Edge check-in — mounts pre-trade gate and post-trade journal modal
import {
  ExecutionConfirmWithCheckIn,
  usePostTradeCheckIn,
} from "@/components/mental-edge/options-terminal-checkin";
import { TradeImpactPanel } from "@/components/tax/TradeImpactPanel";
import { TradeReplayPanel } from "@/components/terminal/TradeReplayPanel";
import { useLiveQuotes } from "@/hooks/useLiveQuotes";
import { fetchWithSupabaseAuth } from "@/lib/supabase/auth-fetch";
import PaperPositionMonitor from "./PaperPositionMonitor";

// ─────────────────────────────────────────────────────────────
// DESIGN TOKENS — Blue-steel terminal palette
// Action over analysis. Cold cyan = live / electric.
// JetBrains Mono for all data. Inter for prose.
// ─────────────────────────────────────────────────────────────
const C = {
  bg0:"#080a0f", bg1:"#0c0f14", bg2:"#111620", bg3:"#16202e", bg4:"#1c2a3a",
  rail:"#0a0d11", line:"#1a2535", line2:"#243044",
  cyan:"#00e5ff", cyanDim:"#00e5ff22",
  green:"#00d48a", red:"#ff4d6d", amber:"#f5a623", violet:"#9b6dff", blue:"#4f8ef7",
  ink:"#e2e8f0", dim:"#64748b", faint:"#334155",
};
const MONO = "'JetBrains Mono','SF Mono',Menlo,monospace";
const SANS = "'Inter',system-ui,-apple-system,sans-serif";

// ─────────────────────────────────────────────────────────────
// PERMISSION STYLES
// ─────────────────────────────────────────────────────────────
const PERM = {
  FULL_SIZE:    { color:C.green,  label:"Full Size"    },
  ALLOWED:      { color:C.blue,   label:"Allowed"      },
  REDUCED_SIZE: { color:C.amber,  label:"Reduced Size" },
  CAUTION:      { color:"#d4763a",label:"Caution"      },
  BLOCKED:      { color:C.red,    label:"Blocked"      },
};

// ─────────────────────────────────────────────────────────────
// PIPELINE STAGES — left rail signature element
// ─────────────────────────────────────────────────────────────
const STAGES = [
  { id:"feed",      icon:"📡", label:"Live Feed"      },
  { id:"detail",    icon:"🔍", label:"Signal Detail"  },
  { id:"execution", icon:"⚡", label:"Execution Prep" },
  { id:"posttrade", icon:"📓", label:"Post-Trade"     },
];

// ─────────────────────────────────────────────────────────────
// STALE SIGNAL THRESHOLD
// Signals older than this warrant a revalidation warning.
// ─────────────────────────────────────────────────────────────
const STALE_WARN_MS  = 3 * 60 * 1000;   // 3 min — show amber warning
const STALE_BLOCK_MS = 8 * 60 * 1000;   // 8 min — show red, block execution
const REPLAY_ENABLED = process.env.NEXT_PUBLIC_FF_ME_REPLAY === "true";
const TERMINAL_DEMO_FALLBACK = process.env.NEXT_PUBLIC_TERMINAL_USE_MOCKS === "true";

// ─────────────────────────────────────────────────────────────
// FIX 1 — DATA ADAPTER HOOKS
// Replace global SIGNALS / CONTRACTS / COACH constants with
// hooks that start from mock data but wire to the real API by
// swapping the fetch implementation inside each hook.
// The UI components never touch raw mock objects directly.
// ─────────────────────────────────────────────────────────────

// Mock seed data — co-located with the hooks, not exported as globals
const _MOCK_SIGNALS = [
  { id:"EF-20260617-SPY-001", ticker:"SPY", signalType:"CALL",
    score:84, grade:"A", quality:"STRONG", regime:"TREND_DAY",
    pattern:"BOS Break", mtfScore:"3/3", volumeMultiplier:1.8,
    entry:542.50, stopLoss:540.10, tp1:544.90, tp2:546.80, tp3:548.20,
    alignment:{ finalScore:74, grade:"B+", permission:"REDUCED_SIZE", suggestedRiskPct:0.65 },
    cycleStage:"LATE_EXPANSION", bubbleProbability:74,
    createdAt: new Date(Date.now() - 4*60000) },
  { id:"EF-20260617-NVDA-001", ticker:"NVDA", signalType:"CALL",
    score:91, grade:"A+", quality:"ELITE", regime:"TREND_DAY",
    pattern:"Engulfing + BOS", mtfScore:"3/3", volumeMultiplier:2.1,
    entry:131.20, stopLoss:129.60, tp1:133.00, tp2:134.80, tp3:136.50,
    alignment:{ finalScore:84, grade:"A-", permission:"ALLOWED", suggestedRiskPct:0.85 },
    cycleStage:"LATE_EXPANSION", bubbleProbability:74,
    createdAt: new Date(Date.now() - 12*60000) },
  { id:"EF-20260617-QQQ-001", ticker:"QQQ", signalType:"PUT",
    score:67, grade:"B", quality:"MODERATE", regime:"RANGE_DAY",
    pattern:"Pin Bar", mtfScore:"2/3", volumeMultiplier:1.3,
    entry:472.80, stopLoss:475.10, tp1:470.60, tp2:468.20, tp3:465.80,
    alignment:{ finalScore:61, grade:"B-", permission:"REDUCED_SIZE", suggestedRiskPct:0.55 },
    cycleStage:"RANGE_DAY", bubbleProbability:65,
    createdAt: new Date(Date.now() - 28*60000) },
];

const _MOCK_CONTRACTS = {
  "EF-20260617-SPY-001": [
    { profile:"CONSERVATIVE", strike:540, dte:10, delta:0.25, premium:1.42, contracts:2, riskAmount:284 },
    { profile:"BALANCED",     strike:543, dte:4,  delta:0.40, premium:2.15, contracts:1, riskAmount:215 },
    { profile:"AGGRESSIVE",   strike:545, dte:1,  delta:0.58, premium:3.20, contracts:1, riskAmount:320 },
  ],
  "EF-20260617-NVDA-001": [
    { profile:"CONSERVATIVE", strike:130, dte:14, delta:0.28, premium:2.10, contracts:1, riskAmount:210 },
    { profile:"BALANCED",     strike:132, dte:5,  delta:0.42, premium:3.45, contracts:1, riskAmount:345 },
    { profile:"AGGRESSIVE",   strike:133, dte:2,  delta:0.55, premium:4.80, contracts:1, riskAmount:480 },
  ],
  "EF-20260617-QQQ-001": [
    { profile:"CONSERVATIVE", strike:475, dte:10, delta:0.22, premium:1.85, contracts:1, riskAmount:185 },
    { profile:"BALANCED",     strike:472, dte:4,  delta:0.38, premium:2.90, contracts:1, riskAmount:290 },
    { profile:"AGGRESSIVE",   strike:471, dte:1,  delta:0.52, premium:3.60, contracts:1, riskAmount:360 },
  ],
};

const _MOCK_COACH = {
  "EF-20260617-SPY-001": {
    headline:"SPY CALL — B+ Setup, Reduced Size",
    narrative:"Flow and technicals are both bullish with all three timeframes aligned and volume at 1.8× average, but the market is in Late Expansion with a bubble score of 74/100. EdgeFlow recommends the Balanced contract tier (SPY $543 Call, 4 DTE, Δ0.40) at 0.65% risk instead of your normal 1.00%. You have historically exited Trend Day calls too early — take partial at TP1, then trail the rest.",
    mentalEdge:"You have historically exited similar Trend Day calls too early. Take partial at TP1, then trail the remaining position.",
    cycleWarning:"Late Expansion. Bubble 74/100. Analog: Semiconductor Supercycle 2023–24 at 88%.",
    recommended:"BALANCED",
  },
  "EF-20260617-NVDA-001": {
    headline:"NVDA CALL — A- Setup, Allowed",
    narrative:"Strong multi-layer alignment — technical at 91/100, institutional confirmation, all three timeframes aligned, volume 2.1× average. Balanced contract tier at 0.85% risk. No behavioral flags on NVDA momentum plays in your history.",
    mentalEdge:null,
    cycleWarning:"Late Expansion. Modest cycle penalty applied.",
    recommended:"BALANCED",
  },
  "EF-20260617-QQQ-001": {
    headline:"QQQ PUT — B- Setup, Reduced Size",
    narrative:"Moderate setup with 2/3 TF alignment on a Range Day. Flow and technical support the put, but volume is only 1.3× average. Conservative contract recommended given partial data.",
    mentalEdge:"You historically overtrade on Range Day setups. This is the right size — do not add.",
    cycleWarning:null,
    recommended:"CONSERVATIVE",
  },
};

function permissionFromAlignment(score) {
  if (score >= 85) return "FULL_SIZE";
  if (score >= 72) return "ALLOWED";
  if (score >= 58) return "REDUCED_SIZE";
  if (score >= 45) return "CAUTION";
  return "BLOCKED";
}

function riskFromPermission(permission) {
  switch (permission) {
    case "FULL_SIZE": return 1;
    case "ALLOWED": return 0.85;
    case "REDUCED_SIZE": return 0.55;
    case "CAUTION": return 0.25;
    default: return 0;
  }
}

function normalizeSignal(signal) {
  const alignmentScore = Number(signal.alignmentScore ?? signal.score ?? 0);
  const permission = signal.alignment?.permission ?? permissionFromAlignment(alignmentScore);
  return {
    ...signal,
    signalType: String(signal.signalType ?? "CALL").toUpperCase(),
    score: Number(signal.score ?? 0),
    grade: signal.grade ?? "—",
    quality: signal.quality ?? signal.grade ?? "LIVE",
    regime: signal.regime ?? "UNKNOWN",
    pattern: signal.pattern ?? signal.signalStrategy ?? signal.quality ?? "Live signal",
    mtfScore: signal.mtfScore ?? "—",
    volumeMultiplier: Number(signal.volumeMultiplier ?? 0),
    entry: Number(signal.entry ?? 0),
    stopLoss: Number(signal.stopLoss ?? 0),
    tp1: Number(signal.tp1 ?? 0),
    tp2: Number(signal.tp2 ?? 0),
    tp3: Number(signal.tp3 ?? 0),
    alignment: signal.alignment ?? {
      finalScore: alignmentScore,
      grade: signal.alignmentGrade ?? signal.grade ?? "—",
      permission,
      suggestedRiskPct: Number(signal.suggestedRiskPct ?? riskFromPermission(permission)),
    },
    cycleStage: signal.cycleStage ?? signal.regime ?? null,
    bubbleProbability: signal.bubbleProbability ?? null,
    createdAt: new Date(signal.createdAt ?? Date.now()),
    source: "LIVE",
  };
}

function normalizeContractRecommendation(rec) {
  const contract = rec.contract ?? rec;
  const premium = Number(rec.mid ?? rec.premium ?? ((Number(contract.bid ?? 0) + Number(contract.ask ?? 0)) / 2));
  const contracts = Number(rec.contracts ?? contract.contracts ?? 1);
  return {
    profile: rec.profile ?? rec.tier ?? "BALANCED",
    symbol: contract.symbol ?? rec.symbol ?? null,
    strike: Number(contract.strike ?? rec.strike ?? 0),
    dte: Number(contract.dte ?? rec.dte ?? 0),
    delta: Number(contract.delta ?? rec.delta ?? 0),
    premium,
    contracts,
    riskAmount: Number(rec.riskAmount ?? Math.round(premium * contracts * 100)),
    liquidityOk: rec.liquidityOk ?? true,
    warnings: rec.warnings ?? [],
  };
}

/**
 * useOpenSignals — live feed of OPEN signals.
 */
function useOpenSignals() {
  const [signals, setSignals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [source, setSource] = useState("LIVE");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchWithSupabaseAuth("/api/signals?limit=20", {
        cache: "no-store",
      });
      if (!response.ok) throw new Error(`Signals ${response.status}`);
      const payload = await response.json();
      const rows = Array.isArray(payload.data) ? payload.data : Array.isArray(payload.signals) ? payload.signals : [];
      const liveSignals = rows.map(normalizeSignal);
      if (!liveSignals.length && TERMINAL_DEMO_FALLBACK) {
        setSignals(_MOCK_SIGNALS.map(signal => ({ ...signal, source: "DEMO" })));
        setSource("DEMO");
      } else {
        setSignals(liveSignals);
        setSource("LIVE");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signals unavailable");
      if (TERMINAL_DEMO_FALLBACK) {
        setSignals(_MOCK_SIGNALS.map(signal => ({ ...signal, source: "DEMO" })));
        setSource("DEMO");
      } else {
        setSignals([]);
        setSource("ERROR");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 30000);
    return () => clearInterval(id);
  }, [refresh]);

  return { signals, loading, error, source, refresh };
}

/**
 * useSignalContracts — Smart Strike Selector™ tiers for a signal.
 */
function useSignalContracts(signal) {
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading]     = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (!signal?.id) {
      setContracts([]);
      return;
    }

    const embedded = Array.isArray(signal.contractRecommendations)
      ? signal.contractRecommendations.map(normalizeContractRecommendation)
      : [];
    if (embedded.length) setContracts(embedded);

    if (signal.source === "DEMO") {
      setContracts(_MOCK_CONTRACTS[signal.id] ?? []);
      return;
    }

    let cancelled = false;
    async function loadSmartStrikes() {
      setLoading(true);
      setError(null);
      try {
        const direction = String(signal.signalType ?? "CALL").toLowerCase() === "put" ? "put" : "call";
        const strategyType = signal.signalStrategy ?? "VERTICAL_SPREAD";
        const response = await fetchWithSupabaseAuth(
          `/api/strikes/select?ticker=${encodeURIComponent(signal.ticker)}&direction=${direction}&strategyType=${encodeURIComponent(strategyType)}`,
          { cache: "no-store" },
        );
        if (!response.ok) throw new Error(`Smart Strike ${response.status}`);
        const payload = await response.json();
        const liveContracts = Array.isArray(payload.recommendations)
          ? payload.recommendations.map(normalizeContractRecommendation)
          : [];
        if (!cancelled && liveContracts.length) setContracts(liveContracts);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Contracts unavailable");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadSmartStrikes();
    return () => { cancelled = true; };
  }, [signal?.id, signal?.ticker, signal?.signalType, signal?.signalStrategy, signal?.source]);
  return { contracts, loading, error };
}

/**
 * useCoachBrief — AI Coach brief for a signal.
 */
function useCoachBrief(signalId) {
  const [coach,   setCoach]   = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    if (!signalId) {
      setCoach(null);
      return;
    }

    if (_MOCK_COACH[signalId] && TERMINAL_DEMO_FALLBACK) {
      setCoach(_MOCK_COACH[signalId]);
      return;
    }

    let cancelled = false;
    async function loadCoach() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetchWithSupabaseAuth(`/api/signals/${encodeURIComponent(signalId)}/coach?narrative=true`, {
          cache: "no-store",
        });
        if (!response.ok) throw new Error(`Coach ${response.status}`);
        const payload = await response.json();
        if (!cancelled) setCoach(payload.coach ?? null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Coach unavailable");
          setCoach(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadCoach();
    return () => { cancelled = true; };
  }, [signalId]);
  return { coach, loading, error };
}

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────
const fp  = n => n?.toFixed(2) ?? "—";
const elapsedMs  = d => Date.now() - (d instanceof Date ? d : new Date(d));
const elapsedStr = d => {
  const m = Math.floor(elapsedMs(d)/60000);
  return m<1?"just now":m<60?`${m}m ago`:`${Math.floor(m/60)}h ago`;
};

// ─────────────────────────────────────────────────────────────
// FIX 3 — STALE SIGNAL HOOK
// Returns current age in ms, updates every 15 seconds.
// ─────────────────────────────────────────────────────────────
function useSignalAge(createdAt) {
  const [ageMs, setAgeMs] = useState(() => elapsedMs(createdAt));
  useEffect(() => {
    const id = setInterval(() => setAgeMs(elapsedMs(createdAt)), 15000);
    return () => clearInterval(id);
  }, [createdAt]);
  return ageMs;
}

// ─────────────────────────────────────────────────────────────
// FIX 3 — STALE SIGNAL BANNER
// Shown in Signal Detail and Execution Prep when a signal
// is old enough to warrant a revalidation warning.
// ─────────────────────────────────────────────────────────────
function StaleSignalBanner({ createdAt, entry }) {
  const ageMs = useSignalAge(createdAt);
  const mins  = Math.floor(ageMs / 60000);

  if (ageMs < STALE_WARN_MS) return null;

  const isBlocking = ageMs >= STALE_BLOCK_MS;
  const color  = isBlocking ? C.red : C.amber;
  const icon   = isBlocking ? "🚫" : "⚠️";
  const title  = isBlocking
    ? `Signal is ${mins}m old — revalidate before entering`
    : `Signal fired ${mins}m ago — confirm price before entry`;
  const body   = isBlocking
    ? `Entry was $${fp(entry)}. Current price may have moved significantly. Refresh or stand aside.`
    : `Entry target was $${fp(entry)}. Verify the current price is still within an acceptable range before executing.`;

  return (
    <div style={{ margin:"8px 16px",padding:"9px 12px",
      background:`${color}10`,border:`1px solid ${color}40`,
      borderLeft:`3px solid ${color}`,borderRadius:2,
      display:"flex",gap:10,alignItems:"flex-start" }}>
      <span style={{fontSize:13,flexShrink:0}}>{icon}</span>
      <div>
        <div style={{fontFamily:MONO,fontSize:10,fontWeight:700,
          color,letterSpacing:"0.04em",marginBottom:3}}>{title}</div>
        <div style={{fontFamily:SANS,fontSize:11,color:C.dim,lineHeight:1.5}}>{body}</div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// ATOMS
// ─────────────────────────────────────────────────────────────
const M = ({children, color, size, bold, style:s}) => (
  <span style={{fontFamily:MONO,fontSize:size??11,color:color??C.dim,fontWeight:bold?700:400,...s}}>
    {children}
  </span>
);

const Tag = ({label, color}) => (
  <span style={{fontFamily:MONO,fontSize:9,letterSpacing:"0.08em",textTransform:"uppercase",
    color,padding:"2px 7px",borderRadius:2,background:`${color}18`,border:`1px solid ${color}40`}}>
    {label}
  </span>
);

const Score = ({v, size=13}) => {
  const c = v>=80?C.green:v>=65?C.blue:v>=50?C.amber:C.red;
  return <span style={{fontFamily:MONO,fontSize:size,fontWeight:700,color:c}}>{v}</span>;
};

const Rule = () => <div style={{height:1,background:C.line,margin:"8px 0"}} />;

const Label = ({children, color}) => (
  <div style={{fontFamily:MONO,fontSize:9,color:color??C.dim,letterSpacing:"0.14em",
    textTransform:"uppercase",marginBottom:8}}>{children}</div>
);

const KV = ({k, v, vc}) => (
  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",
    padding:"5px 0",borderBottom:`1px solid ${C.line}`}}>
    <M size={10} color={C.dim}>{k}</M>
    <M size={11} color={vc??C.ink} bold>{v}</M>
  </div>
);

// ─────────────────────────────────────────────────────────────
// PANEL 1 — LIVE SIGNAL FEED
// ─────────────────────────────────────────────────────────────
function LiveFeed({signals, selectedId, onSelect, loading, error, source, onRefresh}) {
  return (
    <div>
      <div style={{padding:"10px 16px 6px",display:"flex",alignItems:"center",gap:8}}>
        <Label>{signals.length} Open Signals</Label>
        <Tag label={source === "DEMO" ? "Demo data" : source === "ERROR" ? "Feed offline" : "Live API"} color={source === "ERROR" ? C.red : source === "DEMO" ? C.amber : C.green}/>
        <button onClick={onRefresh} style={{
          marginLeft:"auto",padding:"4px 8px",cursor:"pointer",
          background:C.bg3,border:`1px solid ${C.line2}`,borderRadius:2,
          fontFamily:MONO,fontSize:9,color:C.cyan,
          textTransform:"uppercase",letterSpacing:"0.08em",
        }}>
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>
      {!signals.length && (
        <div style={{margin:"10px 16px",padding:"18px 16px",
          background:C.bg2,border:`1px solid ${error ? C.red+"55" : C.line2}`,
          borderLeft:`3px solid ${error ? C.red : C.cyan}`,borderRadius:3}}>
          <M size={12} bold color={C.ink}>
            {loading ? "Checking for live signals..." : error ? "Signal feed needs attention" : "No active live signals right now"}
          </M>
          <p style={{fontFamily:SANS,fontSize:12,color:C.dim,lineHeight:1.6,marginTop:8}}>
            {error
              ? `The terminal could not load the live signal feed (${error}). Market Movers and Smart Strike can still be tested from their own panels while we tighten this connection.`
              : "EdgeFlow is connected to the live signal API. When a signal is generated, it will appear here with current strike selection and coach context instead of old demo rows."}
          </p>
        </div>
      )}
      {signals.map((sig, idx) => {
        const ps = PERM[sig.alignment?.permission] ?? PERM.CAUTION;
        const tc = sig.signalType==="CALL"?C.green:C.red;
        const sel = sig.id===selectedId;
        const isBlocked = sig.alignment?.permission === "BLOCKED";
        return (
          <div key={sig.id} onClick={()=>onSelect(sig.id)} style={{
            padding:"12px 16px",
            background:sel?C.bg4:"transparent",
            borderLeft:`3px solid ${sel?C.cyan:ps.color+"55"}`,
            borderBottom:`1px solid ${C.line}`,
            cursor:"pointer", transition:"background 0.1s",
            opacity: isBlocked ? 0.6 : 1,
          }}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
              <M size={14} bold color={C.ink}>{sig.ticker}</M>
              <Tag label={sig.signalType} color={tc}/>
              <Tag label={sig.quality}    color={ps.color}/>
              {sig.source === "LIVE" && <Tag label="LIVE" color={C.green}/>}
              {sig.source === "DEMO" && <Tag label="DEMO" color={C.amber}/>}
              {sig.status && <Tag label={sig.status} color={sig.status === "OPEN" ? C.green : C.blue}/>}
              {isBlocked && <Tag label="BLOCKED" color={C.red}/>}
              <M size={9} color={C.faint} s={{marginLeft:"auto"}}>{elapsedStr(sig.createdAt)}</M>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:6}}>
              <div><M size={8} color={C.faint}>CHART</M><br/><Score v={sig.score}/></div>
              <div style={{width:1,height:28,background:C.line}}/>
              <div><M size={8} color={C.faint}>ALIGN</M><br/><Score v={sig.alignment?.finalScore??0}/></div>
              <div style={{width:1,height:28,background:C.line}}/>
              <div><M size={8} color={C.faint}>RISK</M><br/>
                <M size={12} color={ps.color} bold>
                  {isBlocked ? "—" : `${sig.alignment?.suggestedRiskPct?.toFixed(2)}%`}
                </M>
              </div>
              <div style={{marginLeft:"auto"}}>
                <Tag label={ps.label} color={ps.color}/>
              </div>
            </div>
            <div style={{display:"flex",gap:12}}>
              <M size={10} color={C.dim}>Entry <M size={10} color={C.ink}>${fp(sig.entry)}</M></M>
              <M size={10} color={C.dim}>MTF <M size={10} color={sig.mtfScore==="3/3"?C.green:C.amber}>{sig.mtfScore}</M></M>
              <M size={10} color={C.dim}>Pattern <M size={10} color={C.blue}>{sig.pattern}</M></M>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// PANEL 2 — SIGNAL DETAIL
// FIX 2: Blocked permission disables "Proceed to Execution Prep"
// FIX 3: StaleSignalBanner shown above price levels
// ─────────────────────────────────────────────────────────────
function SignalDetail({signal, contracts, onProceed}) {
  const ps = PERM[signal.alignment?.permission] ?? PERM.CAUTION;
  const tc = signal.signalType==="CALL"?C.green:C.red;
  const { coach } = useCoachBrief(signal.id);
  const recTier = contracts.find(c=>c.profile===coach?.recommended)??contracts[1]??contracts[0];

  // FIX 2: gate blocked signals
  const isBlocked = signal.alignment?.permission === "BLOCKED";
  // FIX 3: gate stale signals from proceeding to execution
  const ageMs = useSignalAge(signal.createdAt);
  const isStaleBlocked = ageMs >= STALE_BLOCK_MS;
  const canProceed = !isBlocked && !isStaleBlocked;

  return (
    <div>
      {/* Header */}
      <div style={{padding:"14px 18px",background:C.bg2,borderBottom:`1px solid ${C.line}`}}>
        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
          <M size={18} bold color={C.ink}>{signal.ticker}</M>
          <Tag label={signal.signalType} color={tc}/>
          <Tag label={signal.regime.replace("_"," ")} color={C.blue}/>
          <Tag label={ps.label} color={ps.color}/>
          <div style={{marginLeft:"auto",display:"flex",gap:14}}>
            <div style={{textAlign:"right"}}><M size={8} color={C.faint}>CHART</M><br/><Score v={signal.score} size={20}/></div>
            <div style={{textAlign:"right"}}><M size={8} color={C.faint}>ALIGN</M><br/><Score v={signal.alignment?.finalScore??0} size={20}/></div>
          </div>
        </div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          <Tag label={signal.pattern} color={C.blue}/>
          <Tag label={`MTF ${signal.mtfScore}`} color={signal.mtfScore==="3/3"?C.green:C.amber}/>
          <Tag label={`Vol ${signal.volumeMultiplier}×`} color={signal.volumeMultiplier>=1.5?C.amber:C.dim}/>
          {signal.cycleStage&&<Tag label={signal.cycleStage.replace("_"," ")} color={C.amber}/>}
        </div>
      </div>

      {/* FIX 3: Stale signal warning */}
      <StaleSignalBanner createdAt={signal.createdAt} entry={signal.entry} />

      {/* FIX 2: Blocked signal warning */}
      {isBlocked && (
        <div style={{margin:"8px 16px",padding:"10px 12px",
          background:`${C.red}10`,border:`1px solid ${C.red}40`,
          borderLeft:`3px solid ${C.red}`,borderRadius:2,
          display:"flex",gap:10,alignItems:"center"}}>
          <span style={{fontSize:14}}>🚫</span>
          <div>
            <div style={{fontFamily:MONO,fontSize:10,fontWeight:700,
              color:C.red,letterSpacing:"0.04em",marginBottom:2}}>
              Trade Blocked — Permission: BLOCKED
            </div>
            <div style={{fontFamily:SANS,fontSize:11,color:C.dim}}>
              Smart Money Alignment Score is below the minimum threshold.
              Do not enter this trade. Wait for conditions to improve.
            </div>
          </div>
        </div>
      )}

      {/* Two-column: levels + intelligence */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",borderBottom:`1px solid ${C.line}`}}>
        <div style={{padding:"12px 18px",borderRight:`1px solid ${C.line}`}}>
          <Label>Price Levels</Label>
          <KV k="Entry"     v={`$${fp(signal.entry)}`}    vc={C.cyan}/>
          <KV k="Stop Loss" v={`$${fp(signal.stopLoss)}`} vc={C.red}/>
          <KV k="TP1"       v={`$${fp(signal.tp1)}`}      vc={C.green+"cc"}/>
          <KV k="TP2"       v={`$${fp(signal.tp2)}`}      vc={C.green}/>
          <KV k="TP3"       v={`$${fp(signal.tp3)}`}      vc={C.green}/>
        </div>
        <div style={{padding:"12px 18px"}}>
          <Label>Intelligence</Label>
          <KV k="Chart Score"    v={signal.score}                              vc={C.blue}/>
          <KV k="Alignment"      v={signal.alignment?.finalScore??0}           vc={ps.color}/>
          <KV k="Grade"          v={signal.alignment?.grade}                   vc={C.ink}/>
          <KV k="Bubble Score"   v={signal.bubbleProbability??"—"}              vc={signal.bubbleProbability>70?C.red:C.amber}/>
          <KV k="Suggested Risk" v={isBlocked?"—":`${signal.alignment?.suggestedRiskPct?.toFixed(2)}%`} vc={ps.color}/>
        </div>
      </div>

      {/* Smart Strike Selector */}
      <div style={{padding:"12px 18px",borderBottom:`1px solid ${C.line}`}}>
        <Label>Smart Strike Selector™</Label>
        {isBlocked ? (
          <div style={{padding:"10px",background:C.bg3,border:`1px solid ${C.faint}`,
            borderRadius:3,textAlign:"center"}}>
            <M size={10} color={C.faint}>Contract recommendations unavailable — trade is blocked</M>
          </div>
        ) : (
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
            {contracts.map((c,i) => {
              const isRec = c.profile===recTier?.profile;
              const col = c.profile==="CONSERVATIVE"?C.blue:c.profile==="BALANCED"?C.cyan:C.violet;
              return (
                <div key={i} style={{padding:"10px 12px",borderRadius:3,position:"relative",
                  background:isRec?`${col}14`:C.bg3,
                  border:`1px solid ${isRec?col+"60":C.line}`}}>
                  {isRec&&<div style={{position:"absolute",top:-1,right:8,fontFamily:MONO,
                    fontSize:7,color:col,background:C.bg0,padding:"0 4px",letterSpacing:"0.1em"}}>
                    RECOMMENDED</div>}
                  <M size={9} bold color={col} s={{display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:"0.08em"}}>
                    {c.profile}
                  </M>
                  <div style={{fontFamily:MONO,fontSize:13,color:C.ink,fontWeight:600}}>
                    ${c.strike} · {c.dte}DTE
                  </div>
                  <M size={10} color={C.dim}>Δ{c.delta} · ${c.premium} · {c.contracts}ct</M>
                  <br/>
                  <M size={10} color={C.red}>Risk ${c.riskAmount}</M>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* FIX 2+3: Proceed button gated on blocked + stale */}
      <div style={{padding:"12px 18px"}}>
        <button
          onClick={canProceed ? onProceed : undefined}
          title={
            isBlocked ? "This trade is blocked — do not proceed" :
            isStaleBlocked ? "Signal is too old — revalidate price before entering" :
            undefined
          }
          style={{width:"100%",padding:"11px 0",
            background:canProceed?`${ps.color}22`:C.bg3,
            border:`1px solid ${canProceed?ps.color+"60":C.faint}`,
            borderRadius:3,
            cursor:canProceed?"pointer":"not-allowed",
            fontFamily:MONO,fontSize:10,fontWeight:700,
            color:canProceed?ps.color:C.faint,
            letterSpacing:"0.1em",textTransform:"uppercase",
            transition:"all 0.15s"}}>
          {isBlocked ? "🚫 Trade Blocked — Do Not Enter" :
           isStaleBlocked ? "⚠️ Signal Too Old — Revalidate First" :
           "Proceed to Execution Prep →"}
        </button>
      </div>
    </div>
  );
}

function NoSignalSelected({ onBack }) {
  return (
    <div style={{padding:"28px 24px"}}>
      <div style={{maxWidth:520,margin:"0 auto",padding:"24px",
        background:C.bg2,border:`1px solid ${C.line2}`,borderLeft:`3px solid ${C.cyan}`,
        borderRadius:4}}>
        <M size={14} bold color={C.ink}>No live signal selected</M>
        <p style={{fontFamily:SANS,fontSize:13,color:C.dim,lineHeight:1.7,marginTop:10}}>
          The terminal is now waiting on the real signal feed instead of showing stale demo signals.
          Open the feed, refresh it, or generate a new signal before moving into execution prep.
        </p>
        <button onClick={onBack} style={{marginTop:16,padding:"9px 12px",
          background:C.cyanDim,border:`1px solid ${C.cyan}55`,borderRadius:3,
          cursor:"pointer",fontFamily:MONO,fontSize:10,color:C.cyan,
          textTransform:"uppercase",letterSpacing:"0.08em"}}>
          Back to Live Feed
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// PANEL 3 — EXECUTION PREP
// FIX 2+3: Stale banner shown, blocked gating enforced
// ─────────────────────────────────────────────────────────────
function ExecutionPrep({signal, contracts, onExecuted}) {
  const [checks, setChecks] = useState({
    price:false, size:false, stop:false, tp:false, coach:false
  });
  const { coach } = useCoachBrief(signal.id);
  const [profile, setProfile] = useState(coach?.recommended ?? "BALANCED");
  const ct = contracts.find(c=>c.profile===profile)??contracts[0];
  const ps = PERM[signal.alignment?.permission]??PERM.CAUTION;
  const all = Object.values(checks).every(Boolean);
  const done = Object.values(checks).filter(Boolean).length;
  const ageMs = useSignalAge(signal.createdAt);
  const isStaleBlocked = ageMs >= STALE_BLOCK_MS;
  const canSubmit = all && !isStaleBlocked;
  const optionSymbols1256 = new Set(["SPX","SPXW","XSP","NDX","NDXP","RUT","RUTW","VIX","VIXW"]);
  const taxInstrumentType = optionSymbols1256.has(String(signal.ticker ?? "").toUpperCase())
    ? "INDEX_OPTION"
    : "EQUITY_OPTION";
  const contractCount = ct?.contracts ?? 1;
  const contractPremium = Number(ct?.premium ?? signal.entry ?? 0);
  const contractMultiplier = 100;
  const taxCostBasis = contractPremium * contractCount * contractMultiplier;
  const taxExitPrice = Number(signal.tp1 ?? signal.entry ?? contractPremium);
  const openedAt = new Date(signal.createdAt ?? Date.now()).toISOString();

  const checkItems = [
    {k:"price", label:`Entry price confirmed at $${fp(signal.entry)}`},
    {k:"size",  label:`Size: ${ct?.contracts??1} contract · $${ct?.riskAmount} risk`},
    {k:"stop",  label:`Stop loss set at $${fp(signal.stopLoss)}`},
    {k:"tp",    label:`TP1 target set at $${fp(signal.tp1)}`},
    {k:"coach", label:"AI Coach brief reviewed before executing"},
  ];

  // Sync profile when coach data loads
  useEffect(() => {
    if (coach?.recommended) setProfile(coach.recommended);
  }, [coach?.recommended]);

  return (
    <div>
      <div style={{padding:"12px 18px",background:C.bg2,borderBottom:`1px solid ${C.line}`}}>
        <Label>Execution Prep — {signal.ticker} {signal.signalType}</Label>
        <div style={{display:"flex",gap:10}}>
          <Tag label={ps.label} color={ps.color}/>
          <M size={11} color={ps.color}>{signal.alignment?.suggestedRiskPct?.toFixed(2)}% risk</M>
          <M size={10} color={C.dim}>· Grade {signal.alignment?.grade}</M>
        </div>
      </div>

      {/* FIX 3: stale banner in execution too */}
      <StaleSignalBanner createdAt={signal.createdAt} entry={signal.entry} />

      {/* Contract selector */}
      <div style={{padding:"12px 18px",borderBottom:`1px solid ${C.line}`}}>
        <Label>Contract Tier</Label>
        <div style={{display:"flex",gap:6}}>
          {contracts.map(c=>{
            const active = c.profile===profile;
            const col = c.profile==="CONSERVATIVE"?C.blue:c.profile==="BALANCED"?C.cyan:C.violet;
            return (
              <button key={c.profile} onClick={()=>setProfile(c.profile)} style={{
                flex:1,padding:"8px 0",cursor:"pointer",borderRadius:3,
                background:active?`${col}18`:C.bg3,
                border:`1px solid ${active?col+"60":C.line}`,
                fontFamily:MONO,fontSize:9,color:active?col:C.dim,
                fontWeight:active?700:400,textTransform:"uppercase",letterSpacing:"0.06em",
              }}>
                {c.profile}
                <div style={{fontSize:11,marginTop:2,color:active?col:C.faint,fontWeight:600}}>
                  ${c.strike} · {c.dte}DTE
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Order summary */}
      <div style={{padding:"12px 18px",borderBottom:`1px solid ${C.line}`}}>
        <Label>Order Summary</Label>
        <div style={{background:C.bg3,border:`1px solid ${C.line2}`,borderRadius:3,padding:"10px 12px"}}>
          <KV k="Action"       v="BUY TO OPEN"                                       vc={signal.signalType==="CALL"?C.green:C.red}/>
          <KV k="Contract"     v={`${signal.ticker} $${ct?.strike} ${signal.signalType} ${ct?.dte}DTE`} vc={C.ink}/>
          <KV k="Delta"        v={`Δ${ct?.delta}`}                                    vc={C.blue}/>
          <KV k="Est. Premium" v={`$${ct?.premium}/share`}                            vc={C.ink}/>
          <KV k="Contracts"    v={`${ct?.contracts}`}                                 vc={C.ink}/>
          <KV k="Total Risk"   v={`$${ct?.riskAmount}`}                               vc={C.red}/>
          <KV k="Account Risk" v={`${signal.alignment?.suggestedRiskPct?.toFixed(2)}%`} vc={ps.color}/>
          <KV k="Stop Loss"    v={`$${fp(signal.stopLoss)}`}                          vc={C.red}/>
          <KV k="TP1 Target"   v={`$${fp(signal.tp1)}`}                               vc={C.green}/>
        </div>
      </div>

      <div style={{padding:"12px 18px",borderBottom:`1px solid ${C.line}`}}>
        <TradeImpactPanel
          ticker={signal.ticker}
          underlyingSymbol={signal.ticker}
          instrumentType={taxInstrumentType}
          openedAt={openedAt}
          quantity={contractCount}
          costBasis={taxCostBasis}
          exitPrice={taxExitPrice}
          contractMultiplier={contractMultiplier}
          onReserveConfirm={async (amount) => {
            await fetch("/api/tax/ledger", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                amount,
                entryType: "RESERVE",
                note: `Pre-trade reserve: ${signal.ticker}`,
                year: new Date().getFullYear(),
              }),
            });
          }}
        />
      </div>

      {/* Pre-trade checklist */}
      <div style={{padding:"12px 18px",borderBottom:`1px solid ${C.line}`}}>
        <Label>Pre-Trade Checklist</Label>
        {checkItems.map(item=>(
          <div key={item.k} onClick={()=>setChecks(c=>({...c,[item.k]:!c[item.k]}))}
            style={{display:"flex",alignItems:"center",gap:10,padding:"6px 0",
              borderBottom:`1px solid ${C.line}`,cursor:"pointer"}}>
            <div style={{width:16,height:16,borderRadius:2,flexShrink:0,
              background:checks[item.k]?C.green+"22":C.bg3,
              border:`1px solid ${checks[item.k]?C.green:C.faint}`,
              display:"flex",alignItems:"center",justifyContent:"center",
              fontSize:10,color:C.green}}>
              {checks[item.k]?"✓":""}
            </div>
            <M size={10} color={checks[item.k]?C.ink:C.dim}>{item.label}</M>
          </div>
        ))}
      </div>

      <div style={{padding:"12px 18px"}}>
        {isStaleBlocked && (
          <div style={{marginBottom:8,padding:"7px 10px",
            background:`${C.red}10`,border:`1px solid ${C.red}40`,borderRadius:2}}>
            <M size={10} color={C.red}>
              ⚠️ Signal is too old to submit. Revalidate current price before continuing.
            </M>
          </div>
        )}
        <ExecutionConfirmWithCheckIn
          signalId={signal.id}
          onConfirm={async () => onExecuted()}
          disabled={!canSubmit}
          style={{
          width:"100%",padding:"12px 0",
          background:canSubmit?`${C.green}22`:C.bg3,
          border:`1px solid ${canSubmit?C.green+"60":C.faint}`,
          borderRadius:3,cursor:canSubmit?"pointer":"not-allowed",
          fontFamily:MONO,fontSize:11,fontWeight:700,
          color:canSubmit?C.green:C.faint,
          letterSpacing:"0.1em",textTransform:"uppercase",
          transition:"all 0.15s",
          }}
        >
          {canSubmit?"✓  Submit Order":
           isStaleBlocked?"⚠️ Signal Expired — Cannot Submit":
           `Complete Checklist (${done}/5)`}
        </ExecutionConfirmWithCheckIn>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// PANEL 4 — POST-TRADE LOOP (unchanged from previous build)
// ─────────────────────────────────────────────────────────────
function PostTrade({signal, onComplete, tradeExecutionId}) {
  const [step, setStep] = useState("outcome");
  const [outcome, setOutcome] = useState(null);
  const [j, setJ] = useState({plan:null, size:null, tp1:null, mistakes:[]});

  const mistakes = ["Chased entry","Moved stop","Exited early","Oversized","Ignored plan","Emotional"];
  const steps = REPLAY_ENABLED ? ["outcome","journal","debrief","replay","done"] : ["outcome","journal","debrief","done"];
  const stepIdx = steps.indexOf(step);

  const scores = {
    discipline: j.plan===false ? 68 : j.plan===true ? 88 : 75,
    execution:  j.tp1===true   ? 85 : j.tp1===false ? 65 : 72,
    risk:       j.size===false ? 62 : j.size===true  ? 84 : 74,
    consistency: outcome==="STOPPED" ? 68 : 80,
  };

  return (
    <div>
      <div style={{display:"flex",borderBottom:`1px solid ${C.line}`}}>
        {steps.map((s,i)=>{
          const done=i<stepIdx, active=s===step;
          return (
            <div key={s} style={{flex:1,padding:"7px 0",textAlign:"center",
              borderRight:i<3?`1px solid ${C.line}`:"none"}}>
              <M size={8} color={active?C.cyan:done?C.green:C.faint}
                s={{textTransform:"uppercase",letterSpacing:"0.1em"}}>
                {done?"✓ ":""}{s}
              </M>
            </div>
          );
        })}
      </div>

      {step==="outcome" && (
        <div style={{padding:"16px 18px"}}>
          <Label>How did the trade close?</Label>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            {[
              {id:"TP1",    label:"TP1 Hit",      color:C.green, pnl:`+$${((signal.tp1-signal.entry)*100).toFixed(0)}`},
              {id:"TP2",    label:"TP2 Hit",       color:C.green, pnl:`+$${((signal.tp2-signal.entry)*100).toFixed(0)}`},
              {id:"STOPPED",label:"Stopped Out",   color:C.red,   pnl:`-$${(Math.abs(signal.stopLoss-signal.entry)*100).toFixed(0)}`},
              {id:"CLOSED", label:"Manual Close",  color:C.dim,   pnl:"—"},
            ].map(opt=>(
              <button key={opt.id} onClick={()=>{setOutcome(opt.id);setStep("journal");}}
                style={{padding:"14px 10px",cursor:"pointer",textAlign:"left",
                  background:C.bg3,border:`1px solid ${opt.color}40`,borderRadius:3}}>
                <M size={11} bold color={opt.color} s={{display:"block",marginBottom:4}}>{opt.label}</M>
                <M size={12} color={opt.pnl.startsWith("+")?C.green:opt.pnl.startsWith("-")?C.red:C.dim}>
                  {opt.pnl}
                </M>
              </button>
            ))}
          </div>
        </div>
      )}

      {step==="journal" && (
        <div style={{padding:"16px 18px"}}>
          <Label>Journal — {outcome}</Label>
          {[{k:"plan",q:"Did you follow the plan?"},{k:"size",q:"Correct size?"},{k:"tp1",q:"Took TP1?"}]
            .map(item=>(
              <div key={item.k} style={{marginBottom:12}}>
                <M size={10} color={C.dim} s={{display:"block",marginBottom:5}}>{item.q}</M>
                <div style={{display:"flex",gap:6}}>
                  {[true,false].map(bool=>{
                    const active=j[item.k]===bool, col=bool?C.green:C.red;
                    return (
                      <button key={String(bool)} onClick={()=>setJ(x=>({...x,[item.k]:bool}))} style={{
                        padding:"5px 16px",cursor:"pointer",borderRadius:3,
                        background:active?`${col}22`:C.bg3,border:`1px solid ${active?col+"60":C.faint}`,
                        fontFamily:MONO,fontSize:10,color:active?col:C.dim,
                      }}>{bool?"Yes":"No"}</button>
                    );
                  })}
                </div>
              </div>
            ))}
          <div style={{marginBottom:14}}>
            <M size={10} color={C.dim} s={{display:"block",marginBottom:6}}>Mistakes (select all)</M>
            <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
              {mistakes.map(m=>{
                const active=j.mistakes.includes(m);
                return (
                  <button key={m} onClick={()=>setJ(x=>({...x,
                    mistakes:active?x.mistakes.filter(v=>v!==m):[...x.mistakes,m]}))} style={{
                    padding:"3px 10px",cursor:"pointer",borderRadius:2,
                    background:active?C.red+"18":C.bg3,border:`1px solid ${active?C.red+"50":C.faint}`,
                    fontFamily:MONO,fontSize:9,color:active?C.red:C.dim,
                  }}>{m}</button>
                );
              })}
            </div>
          </div>
          <button onClick={()=>setStep("debrief")} style={{
            width:"100%",padding:"9px 0",cursor:"pointer",
            background:C.bg3,border:`1px solid ${C.cyan}40`,borderRadius:3,
            fontFamily:MONO,fontSize:10,color:C.cyan,letterSpacing:"0.08em",textTransform:"uppercase",
          }}>Continue to AI Debrief →</button>
        </div>
      )}

      {step==="debrief" && (
        <div style={{padding:"16px 18px"}}>
          <Label>AI Debrief</Label>
          <div style={{padding:"12px 14px",background:C.bg3,
            border:`1px solid ${C.violet}30`,borderLeft:`3px solid ${C.violet}`,marginBottom:14}}>
            <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:8}}>
              <span style={{fontSize:13}}>🤖</span>
              <M size={8} color={C.violet} s={{textTransform:"uppercase",letterSpacing:"0.1em"}}>
                Post-Trade · AI Coach
              </M>
            </div>
            <p style={{fontFamily:SANS,fontSize:12,color:C.dim,lineHeight:1.7}}>
              {outcome==="STOPPED"
                ? `${signal.ticker} stopped out — that was the right risk management outcome.${j.mistakes.includes("Moved stop")?" Noted: stop was moved. Eliminate that pattern first." : ""}`
                : `${signal.ticker} closed at ${outcome}.${j.tp1===false?" Didn't take TP1 — review exit timing against entry thesis." : " Good discipline on TP1."} ${j.plan===false?" Plan deviation noted." : ""}`
              }
            </p>
          </div>
          <Label>Trader Score Update</Label>
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6,marginBottom:14}}>
            {Object.entries(scores).map(([k,v])=>{
              const col=v>=80?C.green:v>=65?C.blue:C.amber;
              return (
                <div key={k} style={{padding:"8px",background:C.bg3,border:`1px solid ${col}25`,textAlign:"center"}}>
                  <M size={8} color={C.faint} s={{display:"block",marginBottom:3,textTransform:"capitalize"}}>{k}</M>
                  <span style={{fontFamily:MONO,fontSize:17,fontWeight:700,color:col}}>{v}</span>
                </div>
              );
            })}
          </div>
          <button onClick={()=>setStep(REPLAY_ENABLED ? "replay" : "done")} style={{
            width:"100%",padding:"9px 0",cursor:"pointer",
            background:C.green+"18",border:`1px solid ${C.green}50`,borderRadius:3,
            fontFamily:MONO,fontSize:10,color:C.green,letterSpacing:"0.08em",textTransform:"uppercase",
          }}>{REPLAY_ENABLED ? "Continue to Trade Replay →" : "Save & Close Loop ✓"}</button>
        </div>
      )}

      {step==="replay" && (
        <div style={{padding:"16px 18px"}}>
          <Label>Trade Replay</Label>
          {tradeExecutionId ? (
            <div style={{border:`1px solid ${C.line}`,borderRadius:4,overflow:"hidden",background:C.bg1}}>
              <TradeReplayPanel tradeId={tradeExecutionId} onClose={()=>setStep("done")} />
            </div>
          ) : (
            <div style={{padding:"18px",background:C.bg3,border:`1px solid ${C.amber}35`,borderLeft:`3px solid ${C.amber}`,marginBottom:14}}>
              <M size={10} color={C.amber} s={{display:"block",textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:8}}>
                Replay waits for a real closed trade
              </M>
              <p style={{fontFamily:SANS,fontSize:12,color:C.dim,lineHeight:1.7}}>
                This post-trade loop is running without a saved execution ID. When a paper or broker trade closes through the real execution flow, EdgeFlow will open the replay with the trade context, market snapshot, journal, and coach debrief.
              </p>
            </div>
          )}
          <button onClick={()=>setStep("done")} style={{
            width:"100%",padding:"9px 0",cursor:"pointer",
            background:C.green+"18",border:`1px solid ${C.green}50`,borderRadius:3,
            fontFamily:MONO,fontSize:10,color:C.green,letterSpacing:"0.08em",textTransform:"uppercase",
          }}>Save & Close Loop ✓</button>
        </div>
      )}

      {step==="done" && (
        <div style={{padding:"32px 20px",textAlign:"center"}}>
          <div style={{fontSize:28,marginBottom:12}}>✅</div>
          <M size={13} bold color={C.green} s={{display:"block",letterSpacing:"0.08em",marginBottom:8}}>
            Loop Complete
          </M>
          <p style={{fontFamily:SANS,fontSize:12,color:C.dim,lineHeight:1.6,
            maxWidth:260,margin:"0 auto 16px"}}>
            Journal saved. Trader Score updated. Pattern logged to Trader DNA.
          </p>
          <button onClick={onComplete} style={{
            padding:"7px 18px",cursor:"pointer",
            background:C.bg3,border:`1px solid ${C.cyan}40`,borderRadius:3,
            fontFamily:MONO,fontSize:10,color:C.cyan,letterSpacing:"0.08em",textTransform:"uppercase",
          }}>← Back to Feed</button>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// AI COACH SIDEBAR
// ─────────────────────────────────────────────────────────────
function CoachSidebar({signal}) {
  const [typed,setTyped] = useState("");
  const [done,setDone]   = useState(false);
  const timerRef = useRef(null);
  const { coach } = useCoachBrief(signal?.id);
  const ps = PERM[signal?.alignment?.permission]??PERM.CAUTION;

  useEffect(()=>{
    if(!coach?.narrative) return;
    setTyped(""); setDone(false);
    clearInterval(timerRef.current);
    let i=0;
    timerRef.current = setInterval(()=>{
      i++; setTyped(coach.narrative.slice(0,i));
      if(i>=coach.narrative.length){clearInterval(timerRef.current);setDone(true);}
    },14);
    return ()=>clearInterval(timerRef.current);
  },[signal?.id, coach?.narrative]);

  if(!signal) return (
    <div style={{padding:20,textAlign:"center"}}>
      <M color={C.faint} size={10}>Select a signal</M>
    </div>
  );

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%"}}>
      <div style={{padding:"10px 14px",background:C.bg2,borderBottom:`1px solid ${C.line}`}}>
        <div style={{display:"flex",gap:7,alignItems:"center",marginBottom:7}}>
          <span style={{fontSize:13}}>🤖</span>
          <M size={8} color={C.dim} s={{textTransform:"uppercase",letterSpacing:"0.12em"}}>
            EdgeFlow AI Coach
          </M>
        </div>
        <div style={{fontFamily:SANS,fontSize:11,fontWeight:600,color:ps.color,lineHeight:1.3}}>
          {coach?.headline ?? "Loading coach brief…"}
        </div>
      </div>
      <div style={{padding:"12px 14px",borderBottom:`1px solid ${C.line}`,flex:1}}>
        <p style={{fontFamily:SANS,fontSize:11.5,color:C.dim,lineHeight:1.85}}>
          {typed}
          {!done&&(
            <span style={{display:"inline-block",width:2,height:12,background:C.cyan,
              marginLeft:2,verticalAlign:"text-bottom",animation:"blink 0.8s step-end infinite"}}/>
          )}
        </p>
      </div>
      {coach?.cycleWarning&&(
        <div style={{padding:"9px 14px",background:`${C.amber}08`,
          borderTop:`1px solid ${C.amber}30`,borderLeft:`2px solid ${C.amber}`}}>
          <M size={8} color={C.amber} s={{display:"block",textTransform:"uppercase",
            letterSpacing:"0.1em",marginBottom:4}}>Cycle</M>
          <p style={{fontFamily:SANS,fontSize:11,color:C.dim,lineHeight:1.6}}>{coach.cycleWarning}</p>
        </div>
      )}
      {coach?.mentalEdge&&(
        <div style={{padding:"9px 14px",background:`${C.violet}08`,
          borderTop:`1px solid ${C.violet}30`,borderLeft:`2px solid ${C.violet}`}}>
          <M size={8} color={C.violet} s={{display:"block",textTransform:"uppercase",
            letterSpacing:"0.1em",marginBottom:4}}>Mental Edge</M>
          <p style={{fontFamily:SANS,fontSize:11,color:C.ink,lineHeight:1.6,fontStyle:"italic"}}>
            {coach.mentalEdge}
          </p>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// PIPELINE RAIL
// ─────────────────────────────────────────────────────────────
function PipelineRail({stage, completed}) {
  const stageIdx = STAGES.findIndex(s=>s.id===stage);
  const progress = stageIdx/(STAGES.length-1);
  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",
      padding:"24px 0",gap:0,position:"relative"}}>
      <div style={{position:"absolute",left:"50%",top:52,
        width:2,height:"calc(100% - 104px)",background:C.line2,transform:"translateX(-50%)"}}>
        <div style={{width:"100%",background:C.cyan,height:`${progress*100}%`,
          transition:"height 0.4s ease",boxShadow:`0 0 6px ${C.cyan}`}}/>
      </div>
      {STAGES.map((s,i)=>{
        const isActive=s.id===stage, isCompleted=completed.includes(s.id);
        const col=isActive?C.cyan:isCompleted?C.green:C.faint;
        return (
          <div key={s.id} style={{display:"flex",flexDirection:"column",
            alignItems:"center",marginBottom:36,position:"relative",zIndex:1}}>
            <div style={{width:28,height:28,borderRadius:"50%",
              background:isActive?C.cyanDim:isCompleted?C.green+"18":C.rail,
              border:`2px solid ${col}`,display:"flex",alignItems:"center",
              justifyContent:"center",fontSize:11,
              boxShadow:isActive?`0 0 10px ${C.cyan}55`:isCompleted?`0 0 6px ${C.green}33`:"none",
              transition:"all 0.3s"}}>
              {isCompleted?"✓":s.icon}
            </div>
            <M size={7} color={col} s={{textTransform:"uppercase",letterSpacing:"0.07em",
              marginTop:5,textAlign:"center",lineHeight:1.3,width:44}}>{s.label}</M>
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// FIX 4 — MOBILE COACH DRAWER
// On narrow viewports the right sidebar becomes a bottom drawer.
// ─────────────────────────────────────────────────────────────
function MobileCoachDrawer({signal, open, onClose}) {
  return (
    <>
      {open && (
        <div onClick={onClose} style={{position:"fixed",inset:0,
          background:"rgba(0,0,0,0.6)",zIndex:40}}/>
      )}
      <div style={{
        position:"fixed",bottom:0,left:0,right:0,zIndex:50,
        background:C.bg1,borderTop:`1px solid ${C.line}`,
        transform:open?"translateY(0)":"translateY(100%)",
        transition:"transform 0.25s ease",
        maxHeight:"70vh",overflowY:"auto",
      }}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",
          padding:"10px 16px",borderBottom:`1px solid ${C.line}`}}>
          <M size={9} color={C.cyan} s={{textTransform:"uppercase",letterSpacing:"0.12em"}}>
            AI Coach Brief
          </M>
          <button onClick={onClose} style={{background:"none",border:"none",
            cursor:"pointer",fontFamily:MONO,fontSize:14,color:C.dim,padding:"0 4px"}}>
            ✕
          </button>
        </div>
        <CoachSidebar signal={signal}/>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────
// MOBILE PIPELINE — horizontal strip for narrow viewports
// ─────────────────────────────────────────────────────────────
function MobilePipelineStrip({stage, completed}) {
  return (
    <div style={{display:"flex",alignItems:"center",padding:"8px 14px",
      background:C.rail,borderBottom:`1px solid ${C.line}`,gap:0}}>
      {STAGES.map((s,i)=>{
        const isActive=s.id===stage, isDone=completed.includes(s.id);
        const col=isActive?C.cyan:isDone?C.green:C.faint;
        return (
          <div key={s.id} style={{display:"flex",alignItems:"center",flex:1}}>
            <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2}}>
              <div style={{width:20,height:20,borderRadius:"50%",
                background:isActive?C.cyanDim:isDone?C.green+"18":C.bg3,
                border:`1.5px solid ${col}`,display:"flex",alignItems:"center",
                justifyContent:"center",fontSize:9,
                boxShadow:isActive?`0 0 6px ${C.cyan}55`:"none"}}>
                {isDone?"✓":s.icon}
              </div>
              <M size={7} color={col} s={{textTransform:"uppercase",letterSpacing:"0.05em"}}>
                {s.label.split(" ")[0]}
              </M>
            </div>
            {i<STAGES.length-1&&(
              <div style={{flex:1,height:1.5,background:isDone?C.green:C.line,
                margin:"0 4px",marginBottom:10,transition:"background 0.3s"}}/>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// MAIN TERMINAL
// FIX 4: responsive — desktop=3col, tablet/mobile=1col+drawer
// ─────────────────────────────────────────────────────────────
// MAIN TERMINAL — Final Integration Pass
// Wires: PaperTradingManager + PaperPositionMonitor +
//        BrokerConnectionUI + EdgeFlowAICoachPanel
// ─────────────────────────────────────────────────────────────
export default function EdgeFlowOptionsTerminal() {
  const [selectedId,      setSelectedId]      = useState(null);
  const [stage,           setStage]           = useState("feed");
  const [completed,       setCompleted]       = useState([]);
  const [execMode,        setExecMode]        = useState("PAPER");
  const [brokerLinked,    setBrokerLinked]    = useState(false);
  const [brokerPanelOpen, setBrokerPanelOpen] = useState(false);
  const [existingExecId,  setExistingExecId]  = useState(null);
  const [feedTab,         setFeedTab]         = useState("signals");
  const [coachOpen,       setCoachOpen]       = useState(false);
  const [isMobile,        setIsMobile]        = useState(false);

  // Mental Edge — post-trade check-in hook.
  // Fires the journal modal automatically after a position closes
  // (either via auto-close at TP/SL or via the Trade Fixer CLOSE action).
  // postTradeModal is a React node injected into the render tree below;
  // triggerPostTradeCheckIn is called from onPositionAutoClose.
  const { modal: postTradeModal, trigger: triggerPostTradeCheckIn } =
    usePostTradeCheckIn({ signalId: selectedId });

  // Phase 9.8: replace the mock SPY price ticker with real-time
  // quotes from the DXLink stream via useLiveQuotes.
  // The terminal subscribes to "SPY" as a proxy for market state.
  // When the stream is live the top bar shows "● Live"; when stale
  // or the stream hasn't started yet, it falls back to the last
  // known price from the API snapshot (not a random walk).
  //
  // In production, replace "SPY" with the actual ticker of the
  // signal currently selected in the terminal:
  //   const symbols = signal ? [signal.ticker] : ["SPY"];
  const { signals, loading: signalsLoading, error: signalsError, source: signalsSource, refresh: refreshSignals } = useOpenSignals();
  const selectedSignal = signals.find(s=>s.id===selectedId) ?? signals[0] ?? null;
  const quoteSymbol = selectedSignal?.ticker ?? "SPY";
  const { quotes: terminalQuotes, streamStatus } = useLiveQuotes([quoteSymbol]);

  // Live price: from stream if available, otherwise show an explicit dash.
  // No random fallback here — stale-looking terminal data erodes trust.
  const [lastKnownPrice, setLastKnownPrice] = useState(null);
  const streamedPrice = terminalQuotes[quoteSymbol]?.midPrice ?? 0;
  const livePrice = streamedPrice > 0 ? streamedPrice : lastKnownPrice;
  useEffect(() => {
    if (streamedPrice > 0) setLastKnownPrice(streamedPrice);
  }, [streamedPrice]);

  const signal = selectedSignal;
  const { contracts } = useSignalContracts(signal);
  const { coach }     = useCoachBrief(signal?.id);
  const stageData = STAGES.find(s=>s.id===stage);
  const recommendedContract = contracts.find(c=>c.profile===coach?.recommended)
    ?? contracts[1] ?? contracts[0];

  useEffect(() => {
    if (!selectedId && signals[0]?.id) setSelectedId(signals[0].id);
    if (selectedId && signals.length && !signals.some(s => s.id === selectedId)) {
      setSelectedId(signals[0].id);
    }
  }, [selectedId, signals]);

  useEffect(()=>{
    const check = () => setIsMobile(window.innerWidth < 900);
    check();
    window.addEventListener("resize", check);
    return ()=>window.removeEventListener("resize", check);
  },[]);

  function advance(to) {
    setCompleted(prev=>[...new Set([...prev,stage])]);
    setStage(to);
  }

  function onSelectSignal(id) {
    setSelectedId(id);
    setExistingExecId(null);
    setCompleted(prev=>[...new Set([...prev,"feed"])]);
    setStage("detail");
  }

  function reset() {
    setStage("feed");
    setCompleted([]);
    setExistingExecId(null);
    setFeedTab("signals");
  }

  // Safety check 2: called by PaperPositionMonitor on auto-close.
  // Passes existingExecutionId so PaperTradingManager skips submit.
  // Mental Edge: also triggers the post-trade journal check-in modal.
  function onPositionAutoClose(result) {
    setSelectedId(result.signalId);
    setExistingExecId(result.executionId ?? null);
    setCompleted(prev=>[...new Set([...prev,"feed","detail","execution"])]);
    setStage("posttrade");
    // Fire post-trade journal — Mental Edge check-in point 2 of 2.
    // The modal appears over the terminal; the trader answers 4 questions
    // before the post-trade panel renders. Non-blocking: if they dismiss
    // the modal, the posttrade stage still renders normally.
    triggerPostTradeCheckIn({
      executionId: result.executionId,
      signalId:    result.signalId,
      outcome:     result.reason ?? "CLOSED",  // TP1 | TP2 | STOP | MANUAL
    });
  }

  const centerPanel = () => {
    switch(stage) {
      case "feed":
        return (
          <div>
            <div style={{display:"flex",borderBottom:`1px solid ${C.line}`}}>
              {[{id:"signals",label:"📡 Signals"},{id:"positions",label:"📋 Positions"}]
                .map(t=>(
                  <button key={t.id} onClick={()=>setFeedTab(t.id)} style={{
                    flex:1,padding:"9px 0",background:"none",border:"none",cursor:"pointer",
                    fontFamily:MONO,fontSize:10,
                    color:feedTab===t.id?C.cyan:C.dim,
                    borderBottom:feedTab===t.id?`2px solid ${C.cyan}`:"2px solid transparent",
                    textTransform:"uppercase",letterSpacing:"0.08em",
                  }}>{t.label}</button>
                ))}
            </div>
            {feedTab==="signals"
              ? <LiveFeed
                  signals={signals}
                  selectedId={selectedId}
                  onSelect={onSelectSignal}
                  loading={signalsLoading}
                  error={signalsError}
                  source={signalsSource}
                  onRefresh={refreshSignals}
                />
              : <div style={{padding:"12px 14px"}}>
                  <PaperPositionMonitor onCloseComplete={onPositionAutoClose}/>
                </div>
            }
          </div>
        );

      case "detail":
        if (!signal) return <NoSignalSelected onBack={()=>setStage("feed")}/>;
        return <SignalDetail signal={signal} contracts={contracts}
          onProceed={()=>advance("execution")}/>;

      case "execution":
        if (!signal) return <NoSignalSelected onBack={()=>setStage("feed")}/>;
        // Mental Edge — pre-trade check-in point 1 of 2.
        // ExecutionConfirmWithCheckIn wraps ExecutionPrep's Submit Order
        // button. When the trader hits submit, it intercepts the click,
        // shows the pre-trade readiness check (5 questions, ~30 seconds),
        // records a BehavioralCheckIn row, and only then fires onExecuted
        // to advance the pipeline. If readiness < hard floor, it blocks
        // submission and shows a warning instead of silently failing.
        return <ExecutionPrep signal={signal} contracts={contracts} onExecuted={()=>advance("posttrade")} />;

      case "posttrade":
        if (!signal) return <NoSignalSelected onBack={()=>setStage("feed")}/>;
        // Production wire-in:
        // import PaperTradingManager from "./PaperTradingManager";
        // <PaperTradingManager
        //   signal={signal}
        //   selectedContract={recommendedContract}
        //   executionMode={execMode}
        //   brokerAccountLinked={brokerLinked}
        //   existingExecutionId={existingExecId}
        //   onComplete={reset}
        // />
        return <PostTrade signal={signal} tradeExecutionId={existingExecId} onComplete={reset}/>;

      default: return null;
    }
  };

  return (
    <div style={{minHeight:"100vh",background:C.bg0,color:C.ink,
      fontFamily:SANS,display:"flex",flexDirection:"column"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Inter:wght@400;500;600;700&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        @keyframes blink{0%,100%{opacity:1}50%{opacity:0}}
        @keyframes pulseDot{0%,100%{opacity:1}50%{opacity:0.3}}
        ::-webkit-scrollbar{width:4px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:${C.line2};border-radius:2px}
      `}</style>

      {/* Mental Edge modals — render at root so they overlay the full terminal.
          postTradeModal = post-trade journal (fires after position closes).
          Both are null when not active — no render cost when idle. */}
      {postTradeModal}

      {/* Top bar */}
      <div style={{height:46,background:C.rail,borderBottom:`1px solid ${C.line}`,
        display:"flex",alignItems:"center",padding:"0 14px",gap:10,flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:8,flexShrink:0}}>
          <div style={{width:6,height:6,borderRadius:"50%",background:C.cyan,boxShadow:`0 0 8px ${C.cyan}`}}/>
          <span style={{fontFamily:MONO,fontSize:11,fontWeight:700,color:C.ink}}>EdgeFlow</span>
          <span style={{fontFamily:MONO,fontSize:11,color:C.cyan,display:isMobile?"none":"inline"}}>
            Options Terminal
          </span>
        </div>

        <div style={{display:"flex",alignItems:"center",gap:5,padding:"3px 8px",
          background:C.bg2,border:`1px solid ${C.line2}`,borderRadius:2,flexShrink:0}}>
          <M size={9} color={C.dim}>{quoteSymbol}</M>
          <M size={11} bold color={livePrice ? C.ink : C.faint}>{livePrice ? livePrice.toFixed(2) : "—"}</M>
          {/* Phase 9.8: stream status dot — green=live, amber=stale/connecting, red=error */}
          <div style={{width:4,height:4,borderRadius:"50%",
            background:streamStatus==="live"?C.green:streamStatus==="stale"?C.amber:C.dim,
            boxShadow:streamStatus==="live"?`0 0 4px ${C.green}`:undefined,
            title:streamStatus}}/>
        </div>

        {/* Execution mode badge */}
        <button onClick={()=>setBrokerPanelOpen(p=>!p)} style={{
          display:"flex",alignItems:"center",gap:5,padding:"3px 8px",flexShrink:0,
          background:execMode==="PAPER"?`${C.violet}14`:execMode==="MANUAL"?`${C.blue}14`:C.bg2,
          border:`1px solid ${execMode==="PAPER"?C.violet+"40":execMode==="MANUAL"?C.blue+"40":C.line}`,
          borderRadius:2,cursor:"pointer",fontFamily:MONO,fontSize:9,
          color:execMode==="PAPER"?C.violet:execMode==="MANUAL"?C.blue:C.dim,
          fontWeight:700,textTransform:"uppercase",letterSpacing:"0.06em",
        }}>
          {execMode==="PAPER"?"📋":execMode==="MANUAL"?"✋":"⚡"} {execMode}
        </button>

        {!isMobile&&(
          <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:5}}>
            {STAGES.map((s,i)=>{
              const active=s.id===stage,done=completed.includes(s.id);
              return (
                <span key={s.id} style={{display:"flex",alignItems:"center",gap:4}}>
                  <M size={8} color={active?C.cyan:done?C.green:C.faint}
                    s={{textTransform:"uppercase",letterSpacing:"0.08em"}}>{s.label}</M>
                  {i<STAGES.length-1&&<M size={8} color={C.faint}>›</M>}
                </span>
              );
            })}
          </div>
        )}

        {isMobile&&(
          <button onClick={()=>setCoachOpen(true)} style={{
            marginLeft:"auto",padding:"4px 10px",cursor:"pointer",
            background:C.bg2,border:`1px solid ${C.cyan}40`,borderRadius:2,
            fontFamily:MONO,fontSize:9,color:C.cyan,
            letterSpacing:"0.08em",textTransform:"uppercase"}}>🤖 Coach</button>
        )}
      </div>

      {isMobile&&<MobilePipelineStrip stage={stage} completed={completed}/>}

      {/* Broker panel slide-down */}
      {brokerPanelOpen&&(
        <>
          <div onClick={()=>setBrokerPanelOpen(false)}
            style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:30}}/>
          <div style={{position:"fixed",top:46,right:0,width:320,zIndex:40,
            background:C.bg1,border:`1px solid ${C.line}`,borderTop:"none"}}>
            <div style={{padding:"14px"}}>
              <M size={9} color={C.dim} s={{display:"block",textTransform:"uppercase",
                letterSpacing:"0.14em",marginBottom:10}}>Execution Mode</M>
              {[
                {id:"PAPER",  label:"Paper Trade",  icon:"📋",color:C.violet,available:true},
                {id:"MANUAL", label:"Manual Record", icon:"✋",color:C.blue,  available:true},
                {id:"BROKER_API",label:"Broker API",icon:"⚡",color:C.amber,  available:false},
              ].map(m=>(
                <div key={m.id}
                  onClick={()=>{ if(m.available){ setExecMode(m.id); setBrokerLinked(m.id==="PAPER"); setBrokerPanelOpen(false); }}}
                  style={{display:"flex",gap:10,alignItems:"center",
                    padding:"10px 12px",marginBottom:6,borderRadius:3,
                    cursor:m.available?"pointer":"not-allowed",
                    background:execMode===m.id?`${m.color}10`:C.bg3,
                    border:`1px solid ${execMode===m.id?m.color+"40":C.line}`,
                    opacity:m.available?1:0.5}}>
                  <span style={{fontSize:14}}>{m.icon}</span>
                  <div style={{flex:1}}>
                    <M size={10} bold color={execMode===m.id?m.color:C.ink}>{m.label}</M>
                    {!m.available&&<M size={9} color={C.amber} s={{display:"block"}}>Coming soon</M>}
                    {m.id==="BROKER_API"&&execMode===m.id&&!brokerLinked&&(
                      <M size={9} color={C.red} s={{display:"block"}}>Connect broker before live execution.</M>
                    )}
                  </div>
                  {execMode===m.id&&<M size={9} color={C.green}>● Active</M>}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Body */}
      <div style={{flex:1,display:"flex",overflow:"hidden"}}>
        {!isMobile&&(
          <div style={{width:68,background:C.rail,borderRight:`1px solid ${C.line}`,flexShrink:0}}>
            <PipelineRail stage={stage} completed={completed}/>
          </div>
        )}

        <div style={{flex:1,overflowY:"auto",background:C.bg1}}>
          <div style={{padding:"8px 18px",borderBottom:`1px solid ${C.line}`,
            background:C.bg0,display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:12}}>{stageData?.icon}</span>
            <M size={9} color={C.cyan} s={{textTransform:"uppercase",letterSpacing:"0.12em"}}>
              {stageData?.label}
            </M>
            {stage!=="feed"&&signal&&(
              <><M size={9} color={C.faint}>·</M>
              <M size={9} color={C.faint}>{signal.ticker} {signal.signalType}</M></>
            )}
            {(stage==="execution"||stage==="posttrade")&&(
              <M size={9} color={execMode==="PAPER"?C.violet:C.blue}
                s={{marginLeft:"auto",textTransform:"uppercase",letterSpacing:"0.06em"}}>
                {execMode==="PAPER"?"📋 Paper":execMode==="MANUAL"?"✋ Manual":"⚡ Live"}
              </M>
            )}
          </div>
          {centerPanel()}
        </div>

        {!isMobile&&(
          <div style={{width:296,background:C.bg0,borderLeft:`1px solid ${C.line}`,
            flexShrink:0,overflowY:"auto",display:"flex",flexDirection:"column"}}>
            <div style={{padding:"8px 14px",borderBottom:`1px solid ${C.line}`,background:C.bg0,
              display:"flex",alignItems:"center",gap:8}}>
              <M size={8} color={C.dim} s={{textTransform:"uppercase",letterSpacing:"0.12em"}}>
                AI Coach Brief
              </M>
              <M size={7} color={C.faint} s={{marginLeft:"auto"}}>Phase 8D</M>
            </div>
            {/* Production: <EdgeFlowAICoachPanel signalId={signal?.id} useLLM embedded/> */}
            <CoachSidebar signal={signal}/>
          </div>
        )}
      </div>

      {isMobile&&(
        <MobileCoachDrawer signal={signal} open={coachOpen} onClose={()=>setCoachOpen(false)}/>
      )}
    </div>
  );
}
