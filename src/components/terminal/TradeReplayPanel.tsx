'use client';

/**
 * EdgeFlow Options Intelligence™ — Trade Replay UI
 * File: src/components/terminal/TradeReplayPanel.tsx
 *
 * Displays a completed trade with:
 *   - Entry conditions: signal score, alignment, market snapshot at entry
 *   - Strike selection: which tier was chosen and why
 *   - P&L timeline: how the position moved from entry to close
 *   - AI Coach debrief: what went right/wrong from a process standpoint
 *   - Tags: plan adherence, mental edge score at time of trade
 *
 * Used in: Trade Journal, Post-Trade Loop (Stage 4 of the terminal pipeline)
 *
 * Data source: TradeExecution + TradeJournal + MarketSnapshot (joined at
 * the time of trade entry). Fetched from /api/replay/[tradeId].
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface TradeReplayData {
  trade: {
    id: string;
    ticker: string;
    direction: 'CALL' | 'PUT';
    strategyType: string;
    entryPrice: number;
    exitPrice: number | null;
    quantity: number;
    openedAt: string;
    closedAt: string | null;
    status: 'OPEN' | 'CLOSED' | 'EXPIRED';
    pnl: number | null;
    pnlPct: number | null;
    executionMode: 'PAPER' | 'MANUAL' | 'BROKER_API';
    strike?: number;
    expiration?: string;
    dte?: number;
    tier?: 'CONSERVATIVE' | 'BALANCED' | 'AGGRESSIVE';
  };
  signal: {
    id: string;
    overallScore: number;
    alignmentScore: number;
    permissionTier: string;
    isStale: boolean;
    strategyReasoning: string[];
  } | null;
  snapshot: {
    id: string;
    capturedAt: string;
    spyPrice: number;
    vixLevel: number;
    vixIvr: number;
    putCallRatio: number;
    marketRegime: string;
    breadthScore: number;
  } | null;
  journal: {
    id: string;
    planAdherence: number | null;  // 0–100
    processScore: number | null;   // 0–100
    emotionalState: string | null;
    notes: string | null;
    lessonsLearned: string | null;
    tags: string[];
  } | null;
  strikeReasoning: string[] | null;
  coachDebrief: string | null;
}

const TIER_COLORS: Record<string, string> = {
  CONSERVATIVE: '#4A7FA5',
  BALANCED: '#C9A84C',
  AGGRESSIVE: '#A05A5A',
};

const REGIME_LABELS: Record<string, { label: string; color: string }> = {
  TRENDING_UP:    { label: 'Trending Up',     color: '#5B8A6F' },
  TRENDING_DOWN:  { label: 'Trending Down',   color: '#A05A5A' },
  RANGING:        { label: 'Ranging',         color: '#C9A84C' },
  HIGH_VOLATILITY:{ label: 'High Volatility', color: '#8B4A9A' },
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function TradeReplayPanel({ tradeId, onClose }: {
  tradeId: string;
  onClose?: () => void;
}) {
  const [data, setData] = useState<TradeReplayData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<'overview' | 'context' | 'debrief'>('overview');

  useEffect(() => {
    fetch(`/api/replay/${tradeId}`)
      .then(r => { if (!r.ok) throw new Error('Trade not found'); return r.json(); })
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [tradeId]);

  if (loading) return <ReplayShell onClose={onClose}><LoadingState /></ReplayShell>;
  if (error || !data) return <ReplayShell onClose={onClose}><ErrorState message={error} /></ReplayShell>;

  const { trade, signal, snapshot, journal, strikeReasoning, coachDebrief } = data;
  const isProfit = (trade.pnl ?? 0) >= 0;
  const pnlColor = isProfit ? '#5B8A6F' : '#A05A5A';
  const tierColor = trade.tier ? TIER_COLORS[trade.tier] : '#C9A84C';

  return (
    <ReplayShell onClose={onClose}>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '24px 24px 60px' }}>

        {/* Trade header */}
        <div style={{ paddingBottom: 24, borderBottom: '1px solid #1A2535', marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'flex-start',
            justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <span style={{ fontFamily: '"Playfair Display", Georgia, serif',
                  fontSize: 24, fontWeight: 700, color: '#EEF2FF' }}>
                  {trade.ticker}
                </span>
                <DirectionBadge direction={trade.direction} />
                {trade.tier && (
                  <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 10,
                    fontWeight: 700, letterSpacing: '0.1em',
                    color: tierColor, background: tierColor + '18',
                    padding: '3px 8px', borderRadius: 4,
                    border: `1px solid ${tierColor}33`,
                    textTransform: 'uppercase' }}>
                    {trade.tier.toLowerCase()}
                  </span>
                )}
                <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 10,
                  color: '#3A4A5A', background: '#111827',
                  padding: '3px 8px', borderRadius: 4,
                  textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  {trade.executionMode.replace('_', ' ')}
                </span>
              </div>
              <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 12,
                color: '#6B7E8A' }}>
                {trade.strategyType.replace(/_/g, ' ')}
                {trade.strike && ` · $${trade.strike} strike`}
                {trade.dte !== undefined && ` · ${trade.dte} DTE`}
                {trade.expiration && ` · exp ${trade.expiration}`}
              </div>
            </div>

            {/* P&L */}
            {trade.pnl !== null && (
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontFamily: '"Playfair Display", Georgia, serif',
                  fontSize: 28, fontWeight: 700, color: pnlColor,
                  lineHeight: 1 }}>
                  {trade.pnl >= 0 ? '+' : ''}${Math.abs(trade.pnl).toFixed(2)}
                </div>
                {trade.pnlPct !== null && (
                  <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 12,
                    color: pnlColor, marginTop: 4 }}>
                    {trade.pnlPct >= 0 ? '+' : ''}{trade.pnlPct.toFixed(1)}%
                  </div>
                )}
                <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11,
                  color: '#3A4A5A', marginTop: 4 }}>
                  {trade.quantity} contract{trade.quantity !== 1 ? 's' : ''}
                </div>
              </div>
            )}
          </div>

          {/* Entry/exit row */}
          <div style={{ display: 'flex', gap: 24, marginTop: 16, flexWrap: 'wrap' }}>
            <PricePoint label="Entry" price={trade.entryPrice}
              time={trade.openedAt} />
            {trade.exitPrice !== null && (
              <PricePoint label="Exit" price={trade.exitPrice}
                time={trade.closedAt ?? undefined} />
            )}
            {trade.status === 'OPEN' && (
              <div style={{ padding: '8px 14px', background: '#C9A84C18',
                border: '1px solid #C9A84C33', borderRadius: 8 }}>
                <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12,
                  color: '#C9A84C' }}>Position still open</span>
              </div>
            )}
          </div>
        </div>

        {/* Section tabs */}
        <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #1A2535',
          marginBottom: 28 }}>
          {([
            { id: 'overview', label: 'Overview' },
            { id: 'context', label: 'Market Context' },
            { id: 'debrief', label: 'Coach Debrief' },
          ] as const).map(tab => (
            <button key={tab.id}
              onClick={() => setActiveSection(tab.id)}
              style={{
                padding: '12px 18px', border: 'none', background: 'none',
                fontFamily: 'Inter, sans-serif', fontSize: 13, cursor: 'pointer',
                color: activeSection === tab.id ? '#C9A84C' : '#3A4A5A',
                borderBottom: `2px solid ${activeSection === tab.id ? '#C9A84C' : 'transparent'}`,
                transition: 'color 0.15s',
              }}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── Overview ─────────────────────────────────────────── */}
        {activeSection === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* Signal that triggered the trade */}
            {signal && (
              <Section title="Signal">
                <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                  <ScorePill label="Overall" score={signal.overallScore} />
                  <ScorePill label="Alignment" score={signal.alignmentScore} />
                  {signal.isStale && (
                    <div style={{ padding: '6px 12px', background: '#4A2A0A',
                      border: '1px solid #8B4A0A', borderRadius: 6 }}>
                      <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11,
                        color: '#C97A30' }}>
                        Signal was stale at execution
                      </span>
                    </div>
                  )}
                </div>
                {signal.strategyReasoning.length > 0 && (
                  <ul style={{ margin: '14px 0 0', padding: '0 0 0 16px' }}>
                    {signal.strategyReasoning.map((r, i) => (
                      <li key={i} style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
                        color: '#8B9BB4', lineHeight: 1.55, marginBottom: 4 }}>
                        {r}
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
            )}

            {/* Strike selection reasoning */}
            {strikeReasoning && strikeReasoning.length > 0 && (
              <Section title={`Strike Selection${trade.tier ? ` · ${trade.tier.toLowerCase()}` : ''}`}>
                <ul style={{ margin: 0, padding: '0 0 0 16px' }}>
                  {strikeReasoning.map((r, i) => (
                    <li key={i} style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
                      color: '#8B9BB4', lineHeight: 1.55, marginBottom: 4 }}>
                      {r}
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {/* Journal */}
            {journal && (
              <Section title="Trade Review">
                <div style={{ display: 'flex', gap: 20, marginBottom: 16, flexWrap: 'wrap' }}>
                  {journal.planAdherence !== null && (
                    <ScorePill label="Plan adherence" score={journal.planAdherence} />
                  )}
                  {journal.processScore !== null && (
                    <ScorePill label="Process" score={journal.processScore} />
                  )}
                  {journal.emotionalState && (
                    <div style={{ padding: '6px 12px', background: '#111827',
                      border: '1px solid #1A2535', borderRadius: 6 }}>
                      <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12,
                        color: '#6B7E8A' }}>
                        State: {journal.emotionalState}
                      </span>
                    </div>
                  )}
                </div>
                {journal.notes && (
                  <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
                    color: '#8B9BB4', lineHeight: 1.6, margin: 0 }}>
                    {journal.notes}
                  </p>
                )}
                {journal.lessonsLearned && (
                  <div style={{ marginTop: 14, padding: '14px 16px',
                    background: '#C9A84C0A', border: '1px solid #C9A84C22',
                    borderRadius: 8 }}>
                    <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11,
                      fontWeight: 600, color: '#C9A84C', margin: '0 0 6px',
                      textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                      Lesson
                    </p>
                    <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
                      color: '#C0CDE0', lineHeight: 1.55, margin: 0 }}>
                      {journal.lessonsLearned}
                    </p>
                  </div>
                )}
                {journal.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 14, flexWrap: 'wrap' }}>
                    {journal.tags.map(tag => (
                      <span key={tag} style={{ fontFamily: 'Inter, sans-serif',
                        fontSize: 11, color: '#3A4A5A', background: '#111827',
                        padding: '3px 9px', borderRadius: 4,
                        border: '1px solid #1A2535' }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </Section>
            )}
          </div>
        )}

        {/* ── Market Context ───────────────────────────────────── */}
        {activeSection === 'context' && snapshot && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <Section title={`Market at entry · ${new Date(snapshot.capturedAt).toLocaleString()}`}>
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 20 }}>
                <ContextStat label="SPY" value={`$${snapshot.spyPrice.toFixed(2)}`} />
                <ContextStat label="VIX" value={snapshot.vixLevel.toFixed(1)} />
                <ContextStat label="IVR" value={`${snapshot.vixIvr}%`} />
                <ContextStat label="P/C Ratio" value={snapshot.putCallRatio.toFixed(2)} />
                <ContextStat label="Breadth" value={String(snapshot.breadthScore)} />
              </div>

              {/* Regime */}
              {(() => {
                const regime = REGIME_LABELS[snapshot.marketRegime];
                return regime ? (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8,
                    padding: '8px 14px', background: regime.color + '14',
                    border: `1px solid ${regime.color}33`, borderRadius: 8 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%',
                      background: regime.color }} />
                    <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
                      color: regime.color }}>
                      {regime.label}
                    </span>
                  </div>
                ) : null;
              })()}
            </Section>
          </div>
        )}

        {activeSection === 'context' && !snapshot && (
          <div style={{ padding: '40px 0', textAlign: 'center' }}>
            <p style={{ fontFamily: 'Inter, sans-serif', color: '#3A4A5A', fontSize: 13 }}>
              No market snapshot was captured at the time of this trade.
            </p>
          </div>
        )}

        {/* ── Coach Debrief ────────────────────────────────────── */}
        {activeSection === 'debrief' && (
          <div>
            {coachDebrief ? (
              <Section title="AI Coach Analysis">
                <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 14,
                  color: '#C0CDE0', lineHeight: 1.75,
                  whiteSpace: 'pre-wrap' }}>
                  {coachDebrief}
                </div>
              </Section>
            ) : (
              <div style={{ padding: '40px 0', textAlign: 'center' }}>
                <p style={{ fontFamily: 'Inter, sans-serif', color: '#6B7E8A',
                  fontSize: 14 }}>
                  No AI Coach debrief recorded for this trade.
                </p>
                <Link href={`/terminal?review=${tradeId}`} style={{
                  fontFamily: 'Inter, sans-serif', fontSize: 13,
                  color: '#C9A84C', textDecoration: 'none',
                  display: 'block', marginTop: 10 }}>
                  Generate a debrief in the terminal →
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </ReplayShell>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function ReplayShell({ children, onClose }: {
  children: React.ReactNode; onClose?: () => void;
}) {
  return (
    <div style={{ minHeight: '100vh', background: '#0A0F1E' }}>
      <nav style={{ borderBottom: '1px solid #1A2535', padding: '0 24px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        height: 50 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link href="/terminal" style={{ fontFamily: 'Inter, sans-serif',
            fontSize: 12, color: '#3A4A5A', textDecoration: 'none' }}>
            ← Terminal
          </Link>
          <span style={{ color: '#1A2535', fontSize: 12 }}>|</span>
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12,
            color: '#C9A84C' }}>
            Trade Replay
          </span>
        </div>
        {onClose && (
          <button onClick={onClose} style={{ background: 'none', border: 'none',
            color: '#3A4A5A', cursor: 'pointer', fontSize: 18, padding: 4 }}>
            ×
          </button>
        )}
      </nav>
      {children}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ padding: '20px 22px', background: '#0C1320',
      border: '1px solid #1A2535', borderRadius: 12 }}>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, fontWeight: 600,
        letterSpacing: '0.12em', color: '#3A4A5A', textTransform: 'uppercase',
        margin: '0 0 14px' }}>
        {title}
      </p>
      {children}
    </div>
  );
}

function ScorePill({ label, score }: { label: string; score: number }) {
  const color = score >= 80 ? '#5B8A6F' : score >= 65 ? '#C9A84C' : '#A05A5A';
  return (
    <div style={{ padding: '8px 14px', background: color + '14',
      border: `1px solid ${color}33`, borderRadius: 8 }}>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, color: '#3A4A5A',
        margin: 0, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
        {label}
      </p>
      <p style={{ fontFamily: '"Playfair Display", Georgia, serif',
        fontSize: 20, fontWeight: 700, color, margin: '2px 0 0' }}>
        {score}
      </p>
    </div>
  );
}

function ContextStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 9, color: '#3A4A5A',
        margin: 0, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
        {label}
      </p>
      <p style={{ fontFamily: '"Playfair Display", Georgia, serif',
        fontSize: 17, fontWeight: 700, color: '#EEF2FF', margin: '3px 0 0' }}>
        {value}
      </p>
    </div>
  );
}

function PricePoint({ label, price, time }: {
  label: string; price: number; time?: string;
}) {
  return (
    <div>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, color: '#3A4A5A',
        margin: '0 0 4px', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
        {label}
      </p>
      <p style={{ fontFamily: '"Playfair Display", Georgia, serif',
        fontSize: 18, fontWeight: 700, color: '#EEF2FF', margin: 0 }}>
        ${price.toFixed(2)}
      </p>
      {time && (
        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11,
          color: '#3A4A5A', margin: '2px 0 0' }}>
          {new Date(time).toLocaleString()}
        </p>
      )}
    </div>
  );
}

function DirectionBadge({ direction }: { direction: 'CALL' | 'PUT' }) {
  const isCall = direction === 'CALL';
  return (
    <span style={{
      fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 700,
      letterSpacing: '0.08em', textTransform: 'uppercase',
      color: isCall ? '#5B8A6F' : '#A05A5A',
      background: isCall ? '#5B8A6F18' : '#A05A5A18',
      padding: '3px 8px', borderRadius: 4,
      border: `1px solid ${isCall ? '#5B8A6F33' : '#A05A5A33'}`,
    }}>
      {direction}
    </span>
  );
}

function LoadingState() {
  return (
    <div style={{ padding: '80px 24px', textAlign: 'center' }}>
      <p style={{ fontFamily: 'Inter, sans-serif', color: '#3A4A5A', fontSize: 13 }}>
        Loading trade replay…
      </p>
    </div>
  );
}

function ErrorState({ message }: { message: string | null }) {
  return (
    <div style={{ padding: '80px 24px', textAlign: 'center' }}>
      <p style={{ fontFamily: 'Inter, sans-serif', color: '#8B9BB4', fontSize: 14 }}>
        {message ?? 'Trade not found.'}
      </p>
      <Link href="/terminal" style={{ fontFamily: 'Inter, sans-serif',
        fontSize: 13, color: '#C9A84C', textDecoration: 'none',
        display: 'block', marginTop: 12 }}>
        ← Back to Terminal
      </Link>
    </div>
  );
}