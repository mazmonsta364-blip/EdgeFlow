"use client";

import { useState, useEffect } from "react";

// ─────────────────────────────────────────────────────────────
// Design: slots into the Options Terminal's Signal Detail panel
// between the price levels and the Smart Strike Selector.
// At a glance it should tell the trader:
//   1. What type of trade this is (naked vs spread)
//   2. Is it a day trade setup?
//   3. The legs if it's a spread
//   4. Why the selector chose this strategy
// Compact — under 300px wide to fit the center column.
// ─────────────────────────────────────────────────────────────

const C = {
  bg0:"#080a0f", bg1:"#0c0f14", bg2:"#111620", bg3:"#16202e",
  line:"#1a2535", line2:"#243044",
  cyan:"#00e5ff", green:"#00d48a", red:"#ff4d6d",
  amber:"#f5a623", violet:"#9b6dff", blue:"#4f8ef7",
  ink:"#e2e8f0", dim:"#64748b", faint:"#334155",
};
const MONO = "'JetBrains Mono','SF Mono',Menlo,monospace";
const SANS = "'Inter',system-ui,-apple-system,sans-serif";

const M = ({ children, color=C.dim, size=11, bold=false, style:s={} }: any) => (
  <span style={{fontFamily:MONO,fontSize:size,color,fontWeight:bold?700:400,...s}}>
    {children}
  </span>
);
const Tag = ({ label, color }: any) => (
  <span style={{fontFamily:MONO,fontSize:8,letterSpacing:"0.08em",textTransform:"uppercase",
    color,padding:"2px 6px",borderRadius:2,background:`${color}18`,border:`1px solid ${color}40`}}>
    {label}
  </span>
);

// ─────────────────────────────────────────────────────────────
// STRATEGY COLOR MAP
// ─────────────────────────────────────────────────────────────
const STRATEGY_COLORS: Record<string, string> = {
  DIRECTIONAL_CALL:  C.green,
  DIRECTIONAL_PUT:   C.red,
  BULL_CALL_SPREAD:  C.green,
  BEAR_PUT_SPREAD:   C.red,
  BULL_PUT_SPREAD:   `#22d3ee`,   // teal for credit spreads
  BEAR_CALL_SPREAD:  `#f97316`,   // orange for credit spreads
  IRON_CONDOR:       C.violet,
  IRON_BUTTERFLY:    C.violet,
  CALENDAR_SPREAD:   C.amber,
};

const STRATEGY_ICONS: Record<string, string> = {
  DIRECTIONAL_CALL:  "📈",
  DIRECTIONAL_PUT:   "📉",
  BULL_CALL_SPREAD:  "↗",
  BEAR_PUT_SPREAD:   "↙",
  BULL_PUT_SPREAD:   "🟢",
  BEAR_CALL_SPREAD:  "🔴",
  IRON_CONDOR:       "🦅",
  IRON_BUTTERFLY:    "🦋",
  CALENDAR_SPREAD:   "📅",
};

const LEG_COLORS: Record<string, string> = {
  LONG_CALL:  C.green,
  SHORT_CALL: `#f97316`,
  LONG_PUT:   C.red,
  SHORT_PUT:  `#22d3ee`,
};

// ─────────────────────────────────────────────────────────────
// DAY TRADE BADGE
// ─────────────────────────────────────────────────────────────
function DayTradeBadge({ assessment }: { assessment: any }) {
  if (!assessment) return null;
  const isCandidate = assessment.isDayTradeCandidate;
  const score = assessment.score;
  const col = isCandidate ? C.green : score >= 3 ? C.amber : C.faint;

  return (
    <div style={{padding:"8px 14px",borderBottom:`1px solid ${C.line}`,
      background:isCandidate?`${C.green}08`:"transparent"}}>
      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
        <span style={{fontSize:12}}>⚡</span>
        <M size={10} bold color={col}>
          {isCandidate ? "Day Trade Setup" :
           score >= 3   ? "Near Day Trade" : "Swing Setup"}
        </M>
        <div style={{marginLeft:"auto",display:"flex",gap:4}}>
          {[0,1,2,3].map(i => (
            <div key={i} style={{width:6,height:6,borderRadius:"50%",
              background:i<score?col:C.faint,transition:"background 0.2s"}}/>
          ))}
        </div>
      </div>

      {/* Conditions */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:3}}>
        {assessment.conditions?.map((c: any, i: number) => (
          <div key={i} style={{display:"flex",alignItems:"center",gap:5}}>
            <span style={{fontFamily:MONO,fontSize:10,
              color:c.met?C.green:C.faint,flexShrink:0}}>
              {c.met ? "✓" : "○"}
            </span>
            <M size={9} color={c.met?C.dim:C.faint}>{c.name}</M>
          </div>
        ))}
      </div>

      {isCandidate && assessment.suggestedDte && (
        <div style={{marginTop:6,fontFamily:MONO,fontSize:9,
          color:C.green,padding:"3px 6px",
          background:`${C.green}10`,borderRadius:2,
          display:"inline-block"}}>
          Use 0–{assessment.suggestedDte} DTE contracts
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// SPREAD LEGS TABLE
// ─────────────────────────────────────────────────────────────
function LegsTable({ legs }: { legs: any[] }) {
  if (!legs?.length) return null;
  return (
    <div style={{marginTop:8}}>
      <M size={9} color={C.dim} style={{display:"block",textTransform:"uppercase",
        letterSpacing:"0.1em",marginBottom:6}}>Structure</M>
      {legs.map((leg, i) => {
        const col = LEG_COLORS[leg.legType] ?? C.dim;
        return (
          <div key={i} style={{display:"flex",alignItems:"center",gap:8,
            padding:"5px 0",borderBottom:`1px solid ${C.line}`}}>
            <div style={{width:10,height:10,borderRadius:"50%",
              background:`${col}30`,border:`1px solid ${col}`,flexShrink:0}}/>
            <div style={{flex:1}}>
              <M size={9} bold color={col}>
                {leg.action} ${leg.strike} {leg.legType.includes("CALL") ? "Call" : "Put"}
              </M>
              <M size={8} color={C.faint} style={{display:"block",marginTop:1}}>
                {leg.role} · ~{leg.dteSuggestion} DTE · Δ{Math.abs(leg.deltaTarget).toFixed(2)}
              </M>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// STRATEGY SELECTOR PANEL — main export
// Drop into Signal Detail between price levels and Smart Strike
// ─────────────────────────────────────────────────────────────
export default function StrategySelector({ signalId, signal }: {
  signalId: string;
  signal?: any;  // pass signal data if already loaded, to avoid an extra fetch
}) {
  const [data,      setData]      = useState<any>(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState<string|null>(null);
  const [showDetail,setShowDetail] = useState(false);

  useEffect(() => {
    if (!signalId) return;
    setLoading(true);
    fetch(`/api/signals/${signalId}/strategy`)
      .then(r => r.json())
      .then(d => { setData(d); setError(null); })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [signalId]);

  if (loading) return (
    <div style={{padding:"10px 14px",borderBottom:`1px solid ${C.line}`}}>
      <M size={9} color={C.dim}>Analysing strategy...</M>
    </div>
  );

  if (error || !data?.strategy) return (
    <div style={{padding:"10px 14px",borderBottom:`1px solid ${C.line}`}}>
      <M size={9} color={C.faint}>Strategy analysis unavailable</M>
    </div>
  );

  const rec = data.strategy;
  const dt  = data.dayTrade;
  const stratColor = STRATEGY_COLORS[rec.strategy] ?? C.cyan;
  const stratIcon  = STRATEGY_ICONS[rec.strategy]  ?? "◈";

  return (
    <div style={{borderBottom:`1px solid ${C.line}`}}>

      {/* Day trade assessment */}
      <DayTradeBadge assessment={dt}/>

      {/* Strategy header */}
      <div style={{padding:"10px 14px",background:C.bg2,
        borderBottom:`1px solid ${C.line}`,
        display:"flex",alignItems:"center",gap:10}}>
        <span style={{fontSize:16}}>{stratIcon}</span>
        <div style={{flex:1}}>
          <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:3}}>
            <M size={12} bold color={stratColor}>{rec.strategyLabel}</M>
            {rec.isDefinedRisk && (
              <Tag label="Defined Risk" color={C.green}/>
            )}
            {!rec.isDefinedRisk && (
              <Tag label="Undefined Risk" color={C.amber}/>
            )}
          </div>
          {/* Confidence bar */}
          <div style={{display:"flex",alignItems:"center",gap:6}}>
            <M size={8} color={C.dim}>Confidence</M>
            <div style={{flex:1,height:3,background:C.line2,borderRadius:2,maxWidth:80}}>
              <div style={{height:"100%",borderRadius:2,
                width:`${rec.confidence}%`,
                background:rec.confidence>=80?C.green:rec.confidence>=60?C.amber:C.red,
                transition:"width 0.4s ease"}}/>
            </div>
            <M size={8} color={C.dim}>{rec.confidence}%</M>
          </div>
        </div>
        <button onClick={()=>setShowDetail(d=>!d)} style={{
          background:"none",border:`1px solid ${C.faint}`,borderRadius:2,
          cursor:"pointer",padding:"3px 8px",fontFamily:MONO,fontSize:8,
          color:C.dim,textTransform:"uppercase",letterSpacing:"0.06em"}}>
          {showDetail?"Less":"Why?"}
        </button>
      </div>

      {/* Primary reason — always visible */}
      <div style={{padding:"8px 14px",borderBottom:`1px solid ${C.line}`}}>
        <M size={10} color={C.dim}>{rec.primaryReason}</M>
      </div>

      {/* Detail panel */}
      {showDetail && (
        <div style={{padding:"10px 14px",borderBottom:`1px solid ${C.line}`,
          background:C.bg2}}>
          <div style={{marginBottom:8}}>
            <M size={8} color={C.faint} style={{display:"block",textTransform:"uppercase",
              letterSpacing:"0.1em",marginBottom:4}}>IV Context</M>
            <M size={10} color={C.dim}>{rec.ivContext}</M>
          </div>
          <div style={{marginBottom:8}}>
            <M size={8} color={C.faint} style={{display:"block",textTransform:"uppercase",
              letterSpacing:"0.1em",marginBottom:4}}>Regime</M>
            <M size={10} color={C.dim}>{rec.regimeContext}</M>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
            <div>
              <M size={8} color={C.faint} style={{display:"block",marginBottom:3}}>Max Risk</M>
              <M size={9} color={C.red}>{rec.maxRiskDescription}</M>
            </div>
            <div>
              <M size={8} color={C.faint} style={{display:"block",marginBottom:3}}>Max Profit</M>
              <M size={9} color={C.green}>{rec.maxProfitDescription}</M>
            </div>
          </div>
          <div>
            <M size={8} color={C.faint} style={{display:"block",marginBottom:3}}>Exit Rule</M>
            <M size={9} color={C.amber}>{rec.idealExitRule}</M>
          </div>

          {rec.warningIfIgnored && (
            <div style={{marginTop:8,padding:"7px 10px",
              background:`${C.red}10`,border:`1px solid ${C.red}30`,
              borderLeft:`2px solid ${C.red}`,borderRadius:2}}>
              <M size={9} color={C.red}>{rec.warningIfIgnored}</M>
            </div>
          )}

          {rec.alternativeStrategy && (
            <div style={{marginTop:8,padding:"7px 10px",
              background:C.bg3,borderLeft:`2px solid ${C.violet}`,borderRadius:2}}>
              <M size={8} color={C.violet} style={{display:"block",
                textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:3}}>
                Alternative
              </M>
              <M size={9} color={C.dim}>{rec.alternativeReason}</M>
            </div>
          )}
        </div>
      )}

      {/* Legs (for spreads) */}
      {rec.legs?.length > 1 && (
        <div style={{padding:"8px 14px",borderBottom:`1px solid ${C.line}`}}>
          <LegsTable legs={rec.legs}/>
          <div style={{marginTop:8,display:"flex",gap:12}}>
            <M size={9} color={C.dim}>
              Suggested DTE: <M size={9} color={C.ink} bold>{rec.suggestedDte}</M>
            </M>
          </div>
        </div>
      )}

      {/* Single-leg suggested DTE */}
      {rec.legs?.length === 1 && (
        <div style={{padding:"6px 14px",borderBottom:`1px solid ${C.line}`}}>
          <M size={9} color={C.dim}>
            Suggested DTE: <M size={9} color={C.ink} bold>{rec.suggestedDte}</M>
            {dt?.isDayTradeCandidate && (
              <M size={9} color={C.green}> · Day trade: use 0–3 DTE</M>
            )}
          </M>
        </div>
      )}
    </div>
  );
}
