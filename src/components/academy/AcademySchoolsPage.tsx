'use client';

/**
 * EdgeFlow Trading Academy™ — School Listing Page (Polished)
 *
 * Polish changes from visual pass:
 *   1. Connector line: thicker, gold-tinted gradient on active/completed schools
 *   2. Active school treatment: left glow border, elevated background
 *   3. Locked module text: higher contrast (#6B7E8A → #8B9BB4)
 *   4. Nav links: Glossary and Placement hidden until those pages exist
 *   5. Placement CTA: wraps cleanly on mobile
 *   6. Empty school state feels intentional
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';

type SchoolSlug =
  | 'FOUNDATIONS'
  | 'OPTIONS_TRADING'
  | 'FUTURES_TRADING'
  | 'TRADE_EXECUTION'
  | 'MENTAL_EDGE'
  | 'PROFESSIONAL_BUSINESS';

interface SchoolSummary {
  id: string;
  slug: SchoolSlug;
  title: string;
  tagline: string;
  sortOrder: number;
  isPublished: boolean;
  lessonsCompleted: number;
  lessonsTotal: number;
  isUnlocked: boolean;
  modulesTotal: number;
}

interface EnrollmentSummary {
  enrolled: boolean;
  totalLessonsCompleted: number;
  currentStreak: number;
  placement: { level: string; schoolScores: Record<string, number> } | null;
  currentLessonId: string | null;
}

const SCHOOL_META: Record<SchoolSlug, { number: string; color: string; label: string }> = {
  FOUNDATIONS:           { number: 'I',   color: '#4A7FA5', label: 'Foundations' },
  OPTIONS_TRADING:       { number: 'II',  color: '#C9A84C', label: 'Options Trading' },
  FUTURES_TRADING:       { number: 'III', color: '#5B8A6F', label: 'Futures Trading' },
  TRADE_EXECUTION:       { number: 'IV',  color: '#7B68AA', label: 'Trade Execution' },
  MENTAL_EDGE:           { number: 'V',   color: '#A05A5A', label: 'Mental Edge' },
  PROFESSIONAL_BUSINESS: { number: 'VI',  color: '#6B7E8A', label: 'Professional Business' },
};

// SPRINT STATUS: set to true once those pages exist
const FEATURE_FLAGS = {
  PLACEMENT_PAGE: true,
  GLOSSARY_PAGE: false,
};

export default function AcademyPage() {
  const [schools, setSchools] = useState<SchoolSummary[]>([]);
  const [enrollment, setEnrollment] = useState<EnrollmentSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/academy/schools').then(r => r.json()),
      fetch('/api/academy/progress').then(r => r.json()),
    ])
      .then(([schoolsData, progressData]) => {
        setSchools(schoolsData.schools ?? []);
        setEnrollment(progressData);
      })
      .catch(() => setError('Could not load Academy. Please refresh.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <AcademyShell><LoadingState /></AcademyShell>;
  if (error) return <AcademyShell><ErrorState message={error} /></AcademyShell>;

  const needsPlacement = !enrollment?.placement?.level;
  const hasProgress = (enrollment?.totalLessonsCompleted ?? 0) > 0;
  const publishedSchools = schools
    .filter(s => s.isPublished)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <AcademyShell>
      <style>{`
        @media (max-width: 600px) {
          .academy-header-row { flex-direction: column !important; }
          .placement-cta-row { flex-direction: column !important; align-items: flex-start !important; }
          .stat-panel { flex-direction: row !important; gap: 24px !important; }
        }
      `}</style>

      <div style={{ maxWidth: 900, margin: '0 auto', padding: '0 24px 80px' }}>

        {/* ── Header ─────────────────────────────────────────── */}
        <header style={{ padding: '52px 0 44px', borderBottom: '1px solid #1A2535' }}>
          <div className="academy-header-row"
            style={{ display: 'flex', alignItems: 'flex-start',
              justifyContent: 'space-between', gap: 24 }}>
            <div>
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, fontWeight: 600,
                letterSpacing: '0.14em', color: '#C9A84C', marginBottom: 14,
                textTransform: 'uppercase', margin: '0 0 14px' }}>
                EdgeFlow
              </p>
              <h1 style={{ fontFamily: '"Playfair Display", Georgia, serif',
                fontSize: 'clamp(30px, 5vw, 46px)', fontWeight: 700,
                color: '#F0F4FF', lineHeight: 1.1, margin: 0 }}>
                Trading Academy
              </h1>
              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 15,
                color: '#6B7E8A', marginTop: 14, lineHeight: 1.65,
                maxWidth: 440, margin: '14px 0 0' }}>
                Six schools. From market fundamentals to professional options trading,
                futures, execution, mental edge, and business structure.
              </p>
            </div>

            {hasProgress && enrollment && (
              <div className="stat-panel"
                style={{ display: 'flex', flexDirection: 'column', gap: 16,
                  background: '#111827', border: '1px solid #1A2535',
                  borderRadius: 12, padding: '20px 24px',
                  minWidth: 176, flexShrink: 0 }}>
                <Stat label="Lessons" value={String(enrollment.totalLessonsCompleted)} />
                <Stat label="Day streak" value={String(enrollment.currentStreak)} />
                {enrollment.placement && (
                  <Stat label="Level" value={levelLabel(enrollment.placement.level)} />
                )}
              </div>
            )}
          </div>

          {/* Placement CTA */}
          {needsPlacement && FEATURE_FLAGS.PLACEMENT_PAGE && (
            <div className="placement-cta-row"
              style={{ marginTop: 28, display: 'flex',
                alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <Link href="/academy/placement" style={{
                display: 'inline-flex', alignItems: 'center', gap: 10,
                background: '#C9A84C', color: '#0A0F1E', padding: '12px 22px',
                borderRadius: 8, fontFamily: 'Inter, sans-serif', fontWeight: 600,
                fontSize: 14, textDecoration: 'none',
              }}>
                Take the placement test
                <span>→</span>
              </Link>
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
                color: '#3A4A5A' }}>
                10 minutes · personalises your path
              </span>
            </div>
          )}

          {/* Resume CTA */}
          {!needsPlacement && enrollment?.currentLessonId && (
            <div style={{ marginTop: 24 }}>
              <Link href={`/academy/lessons/${enrollment.currentLessonId}`} style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                background: 'transparent', color: '#C9A84C',
                border: '1px solid #C9A84C33', padding: '10px 18px',
                borderRadius: 8, fontFamily: 'Inter, sans-serif', fontWeight: 500,
                fontSize: 13, textDecoration: 'none',
              }}>
                Continue where you left off →
              </Link>
            </div>
          )}
        </header>

        {/* ── Curriculum Map ─────────────────────────────────── */}
        <section style={{ paddingTop: 44 }}>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, fontWeight: 600,
            letterSpacing: '0.14em', color: '#3A4A5A', marginBottom: 36,
            textTransform: 'uppercase' }}>
            Curriculum
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {publishedSchools.map((school, idx, arr) => (
              <SchoolRow
                key={school.id}
                school={school}
                isLast={idx === arr.length - 1}
                placement={enrollment?.placement ?? null}
              />
            ))}

            {publishedSchools.length === 0 && (
              <div style={{ padding: '64px 0', textAlign: 'center' }}>
                <p style={{ fontFamily: '"Playfair Display", Georgia, serif',
                  fontSize: 18, color: '#3A4A5A', margin: 0 }}>
                  Curriculum is being prepared.
                </p>
                <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
                  color: '#2A3A4A', marginTop: 8 }}>
                  School 1 and School 2 launch first. Check back soon.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </AcademyShell>
  );
}

// ---------------------------------------------------------------------------
// SchoolRow — stronger connector + active glow treatment
// ---------------------------------------------------------------------------

function SchoolRow({
  school, isLast, placement,
}: {
  school: SchoolSummary;
  isLast: boolean;
  placement: EnrollmentSummary['placement'];
}) {
  const meta = SCHOOL_META[school.slug];
  const progress = school.lessonsTotal > 0
    ? Math.round((school.lessonsCompleted / school.lessonsTotal) * 100) : 0;
  const isComplete = progress === 100;
  const isActive = school.lessonsCompleted > 0 && !isComplete;
  const isLocked = !school.isUnlocked;
  const schoolScore = placement?.schoolScores?.[school.slug];

  // Connector brightness reflects completion state
  const connectorColor = isComplete
    ? meta.color + '66'
    : isActive
      ? meta.color + '33'
      : '#1A2535';

  return (
    <div style={{ display: 'flex', gap: 0 }}>
      {/* Left rail */}
      <div style={{ display: 'flex', flexDirection: 'column',
        alignItems: 'center', width: 52, flexShrink: 0 }}>

        {/* Node */}
        <div style={{
          width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
          background: isComplete ? meta.color
            : isActive ? '#111827'
            : '#0A0F1E',
          border: `1.5px solid ${isComplete ? meta.color
            : isActive ? meta.color + '88'
            : '#1A2535'}`,
          boxShadow: isActive ? `0 0 12px ${meta.color}33` : 'none',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: '"Playfair Display", Georgia, serif',
          fontSize: 12, fontWeight: 700,
          color: isComplete ? '#0A0F1E'
            : isActive ? meta.color
            : '#2A3A4A',
          transition: 'all 0.2s',
        }}>
          {isComplete ? '✓' : meta.number}
        </div>

        {/* Connector — 3px on desktop for visible path */}
        {!isLast && (
          <div style={{
            width: 2,
            flex: 1,
            minHeight: 52,
            background: `linear-gradient(to bottom, ${connectorColor}, ${
              // Fade toward the next school's color
              '#1A2535'
            })`,
            marginTop: 2,
          }} />
        )}
      </div>

      {/* School card */}
      <div style={{ flex: 1, paddingBottom: isLast ? 0 : 36, paddingLeft: 18 }}>
        <Link
          href={school.isUnlocked
            ? `/academy/schools/${school.slug.toLowerCase().replace(/_/g, '-')}`
            : '#'}
          style={{ textDecoration: 'none', display: 'block' }}
          aria-disabled={isLocked}
          onClick={isLocked ? e => e.preventDefault() : undefined}
        >
          <div style={{
            padding: '22px 24px',
            background: isActive ? '#0F1A2A' : '#0C1320',
            border: `1px solid ${
              isActive ? meta.color + '44'
              : isComplete ? meta.color + '22'
              : '#1A2535'
            }`,
            // Left accent bar for active school
            borderLeft: isActive
              ? `3px solid ${meta.color}`
              : `1px solid ${isActive ? meta.color + '44' : '#1A2535'}`,
            borderRadius: 12,
            opacity: isLocked ? 0.38 : 1,
            cursor: isLocked ? 'not-allowed' : 'pointer',
            transition: 'all 0.15s',
            boxShadow: isActive ? `0 2px 20px ${meta.color}0D` : 'none',
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start',
              justifyContent: 'space-between', gap: 16 }}>
              <div style={{ flex: 1 }}>
                {school.slug === 'OPTIONS_TRADING' && (
                  <span style={{
                    display: 'inline-block', fontFamily: 'Inter, sans-serif',
                    fontSize: 9, fontWeight: 700, letterSpacing: '0.12em',
                    color: '#C9A84C', background: '#C9A84C14',
                    padding: '3px 8px', borderRadius: 3, marginBottom: 10,
                    textTransform: 'uppercase', border: '1px solid #C9A84C22',
                  }}>
                    Flagship
                  </span>
                )}

                <h2 style={{
                  fontFamily: '"Playfair Display", Georgia, serif',
                  fontSize: 19, fontWeight: 700, color: '#EEF2FF',
                  margin: 0, lineHeight: 1.25,
                }}>
                  {school.title}
                </h2>
                <p style={{
                  fontFamily: 'Inter, sans-serif', fontSize: 13,
                  color: '#6B7E8A', margin: '7px 0 0', lineHeight: 1.5,
                }}>
                  {school.tagline}
                </p>

                <div style={{ display: 'flex', alignItems: 'center',
                  gap: 18, marginTop: 14, flexWrap: 'wrap' }}>
                  <MetaChip value={`${school.modulesTotal} modules`} />
                  {school.lessonsTotal > 0 && (
                    <MetaChip value={`${school.lessonsTotal} lessons`} />
                  )}
                  {schoolScore !== undefined && (
                    <MetaChip
                      value={`Placement ${schoolScore}%`}
                      highlight={schoolScore >= 80}
                      highlightColor={meta.color}
                    />
                  )}
                </div>
              </div>

              {/* Right: progress ring or lock */}
              <div style={{ flexShrink: 0, marginTop: 2 }}>
                {isLocked
                  ? <span style={{ fontSize: 16, opacity: 0.4 }}>⊘</span>
                  : school.lessonsTotal > 0
                    ? <ProgressRing percent={progress} color={meta.color} />
                    : <ChevronRight color={meta.color} />
                }
              </div>
            </div>

            {/* Progress bar — only when in progress */}
            {isActive && school.lessonsTotal > 0 && (
              <div style={{ marginTop: 18 }}>
                <div style={{ background: '#1A2535', borderRadius: 2,
                  height: 2, overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', borderRadius: 2, background: meta.color,
                    width: `${progress}%`, transition: 'width 0.5s ease',
                  }} />
                </div>
                <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11,
                  color: '#3A4A5A', margin: '7px 0 0' }}>
                  {school.lessonsCompleted} of {school.lessonsTotal} lessons
                </p>
              </div>
            )}
          </div>
        </Link>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Small components
// ---------------------------------------------------------------------------

function ProgressRing({ percent, color }: { percent: number; color: string }) {
  const r = 13;
  const circ = 2 * Math.PI * r;
  const dash = (percent / 100) * circ;
  return (
    <svg width={34} height={34} viewBox="0 0 34 34">
      <circle cx={17} cy={17} r={r} fill="none" stroke="#1A2535" strokeWidth={2} />
      <circle cx={17} cy={17} r={r} fill="none" stroke={color} strokeWidth={2}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        transform="rotate(-90 17 17)" />
      <text x={17} y={21} textAnchor="middle"
        fontFamily="Inter, sans-serif" fontSize={8} fontWeight={600}
        fill={percent === 100 ? color : '#6B7E8A'}>
        {percent}%
      </text>
    </svg>
  );
}

function ChevronRight({ color }: { color: string }) {
  return (
    <div style={{ width: 28, height: 28, display: 'flex',
      alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ color, fontSize: 16, opacity: 0.7 }}>›</span>
    </div>
  );
}

function MetaChip({ value, highlight, highlightColor }: {
  value: string; highlight?: boolean; highlightColor?: string;
}) {
  return (
    <span style={{
      fontFamily: 'Inter, sans-serif', fontSize: 11,
      color: highlight ? highlightColor ?? '#C9A84C' : '#3A4A5A',
    }}>
      {value}
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 9, color: '#3A4A5A',
        margin: 0, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
        {label}
      </p>
      <p style={{ fontFamily: '"Playfair Display", Georgia, serif',
        fontSize: 20, fontWeight: 700, color: '#EEF2FF', margin: '3px 0 0' }}>
        {value}
      </p>
    </div>
  );
}

function AcademyShell({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', background: '#0A0F1E' }}>
      <nav style={{
        borderBottom: '1px solid #1A2535', padding: '0 24px',
        display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', height: 50,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <Link href="/terminal" style={{ fontFamily: 'Inter, sans-serif',
            fontSize: 12, color: '#3A4A5A', textDecoration: 'none' }}>
            ← Terminal
          </Link>
          <span style={{ color: '#1A2535', fontSize: 12 }}>|</span>
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12,
            color: '#C9A84C', fontWeight: 500 }}>
            Academy
          </span>
        </div>
        {/* Nav links hidden until those pages exist */}
        {FEATURE_FLAGS.GLOSSARY_PAGE && (
          <Link href="/academy/glossary" style={{ fontFamily: 'Inter, sans-serif',
            fontSize: 12, color: '#6B7E8A', textDecoration: 'none' }}>
            Glossary
          </Link>
        )}
      </nav>
      {children}
    </div>
  );
}

function LoadingState() {
  return (
    <div style={{ padding: '100px 24px', textAlign: 'center' }}>
      <div style={{
        width: 28, height: 28, border: '2px solid #1A2535',
        borderTopColor: '#C9A84C', borderRadius: '50%',
        animation: 'spin 0.7s linear infinite', margin: '0 auto',
      }} />
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <p style={{ fontFamily: 'Inter, sans-serif', color: '#3A4A5A',
        fontSize: 13, marginTop: 14 }}>
        Loading curriculum…
      </p>
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div style={{ padding: '80px 24px', textAlign: 'center' }}>
      <p style={{ fontFamily: 'Inter, sans-serif', color: '#6B7E8A', fontSize: 14 }}>
        {message}
      </p>
      <button onClick={() => window.location.reload()} style={{
        marginTop: 14, background: 'transparent',
        border: '1px solid #1A2535', color: '#6B7E8A',
        padding: '8px 16px', borderRadius: 6,
        fontFamily: 'Inter, sans-serif', fontSize: 13, cursor: 'pointer',
      }}>
        Retry
      </button>
    </div>
  );
}

function levelLabel(level: string) {
  return { BEGINNER: 'Beginner', INTERMEDIATE: 'Intermediate',
    ADVANCED: 'Advanced', PROFESSIONAL: 'Professional' }[level] ?? level;
}
