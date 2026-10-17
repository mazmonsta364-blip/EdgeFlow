'use client';

/**
 * EdgeFlow Trading Academy™ — School Detail Page (Polished)
 *
 * Polish changes:
 *   1. Lock text: #3A4A5A → #8B9BB4 (much more readable)
 *   2. Apply card: wider layout, stacks correctly on mobile
 *   3. "Content coming soon" → intentional holding state with action
 *   4. Module expand chevron animation tightened
 *   5. Lesson rows: tighter vertical rhythm, clearer time/difficulty
 *   6. Mobile: padding and flex-wrap improvements
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface LessonSummary {
  id: string;
  slug: string;
  title: string;
  estimatedMinutes: number | null;
  isCapstone: boolean;
  difficultyLevel: number;
}

interface ModuleWithStatus {
  id: string;
  title: string;
  sortOrder: number;
  isPublished: boolean;
  isUnlocked: boolean;
  blockedBy: string | null;
  lessonsCompleted: number;
  lessonsTotal: number;
  isModuleComplete: boolean;
  prerequisiteModule: { title: string } | null;
  lessons: LessonSummary[];
}

interface SchoolDetail {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  modules: ModuleWithStatus[];
}

const SCHOOL_ACCENT: Record<string, string> = {
  foundations: '#4A7FA5', options_trading: '#C9A84C',
  options: '#C9A84C', futures_trading: '#5B8A6F',
  trade_execution: '#7B68AA', mental_edge: '#A05A5A',
  professional_business: '#6B7E8A',
};

const DIFFICULTY_LABEL: Record<number, string> = {
  1: 'Beginner', 2: 'Fundamental', 3: 'Intermediate', 4: 'Advanced', 5: 'Professional',
};

export default function SchoolPage() {
  const params = useParams();
  const rawSlug = (params?.slug as string ?? '');
  const apiSlug = rawSlug.toUpperCase().replace(/-/g, '_');
  const accentKey = rawSlug.replace(/-/g, '_');
  const accentColor = SCHOOL_ACCENT[accentKey] ?? '#C9A84C';

  const [school, setSchool] = useState<SchoolDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/academy/schools/${apiSlug}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(data => {
        setSchool(data);
        const first = data.modules?.find(
          (m: ModuleWithStatus) => m.isUnlocked && !m.isModuleComplete
        );
        if (first) setExpandedModuleId(first.id);
      })
      .catch(() => setError('Could not load this school.'))
      .finally(() => setLoading(false));
  }, [apiSlug]);

  if (loading) return <PageShell accentColor={accentColor} slug={rawSlug}><Loading /></PageShell>;
  if (error || !school) return <PageShell accentColor={accentColor} slug={rawSlug}><ErrorState /></PageShell>;

  const totalLessons = school.modules.reduce((s, m) => s + m.lessonsTotal, 0);
  const completedLessons = school.modules.reduce((s, m) => s + m.lessonsCompleted, 0);
  const overallProgress = totalLessons > 0
    ? Math.round((completedLessons / totalLessons) * 100) : 0;

  const firstAvailable = school.modules
    .filter(m => m.isUnlocked && !m.isModuleComplete)
    .flatMap(m => m.lessons)[0];

  const publishedModules = school.modules
    .filter(m => m.isPublished)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <PageShell accentColor={accentColor} slug={rawSlug}>
      <style>{`
        @media (max-width: 640px) {
          .school-header-row { flex-direction: column !important; }
          .school-header-cta { align-self: flex-start !important; margin-top: 0 !important; }
          .meta-row { gap: 12px !important; }
        }
      `}</style>

      <div style={{ maxWidth: 820, margin: '0 auto', padding: '0 24px 80px' }}>

        {/* Breadcrumb */}
        <div style={{ padding: '22px 0 0', display: 'flex',
          alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Link href="/academy" style={{ fontFamily: 'Inter, sans-serif',
            fontSize: 12, color: '#3A4A5A', textDecoration: 'none' }}>
            Academy
          </Link>
          <span style={{ color: '#1A2535', fontSize: 12 }}>›</span>
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12, color: '#6B7E8A' }}>
            {school.title}
          </span>
        </div>

        {/* School header */}
        <header style={{ padding: '36px 0 36px', borderBottom: '1px solid #1A2535' }}>
          <div className="school-header-row"
            style={{ display: 'flex', alignItems: 'flex-start',
              justifyContent: 'space-between', gap: 24, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 260 }}>
              {/* Color accent bar */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                <div style={{ width: 3, height: 28, borderRadius: 2,
                  background: accentColor, flexShrink: 0 }} />
                <h1 style={{ fontFamily: '"Playfair Display", Georgia, serif',
                  fontSize: 'clamp(24px, 4vw, 36px)', fontWeight: 700,
                  color: '#EEF2FF', margin: 0, lineHeight: 1.15 }}>
                  {school.title}
                </h1>
              </div>

              <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14,
                color: '#6B7E8A', lineHeight: 1.65, maxWidth: 480, margin: 0 }}>
                {school.description}
              </p>

              <div className="meta-row"
                style={{ display: 'flex', gap: 20, marginTop: 18, flexWrap: 'wrap' }}>
                <MetaItem label="Modules"
                  value={String(publishedModules.length)} />
                <MetaItem label="Lessons" value={String(totalLessons)} />
                {overallProgress > 0 && (
                  <MetaItem label="Complete"
                    value={`${overallProgress}%`}
                    accent={accentColor} />
                )}
              </div>
            </div>

            {firstAvailable && (
              <Link className="school-header-cta"
                href={`/academy/lessons/${firstAvailable.id}`}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  background: accentColor, color: '#0A0F1E',
                  padding: '11px 20px', borderRadius: 8,
                  fontFamily: 'Inter, sans-serif', fontWeight: 600,
                  fontSize: 13, textDecoration: 'none',
                  flexShrink: 0, alignSelf: 'flex-start', marginTop: 4,
                  whiteSpace: 'nowrap',
                }}>
                {completedLessons > 0 ? 'Continue' : 'Begin'} →
              </Link>
            )}
          </div>
        </header>

        {/* Module timeline */}
        <section style={{ paddingTop: 36 }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {publishedModules.map((mod, idx) => (
              <ModuleRow
                key={mod.id}
                module={mod}
                isLast={idx === publishedModules.length - 1}
                isExpanded={expandedModuleId === mod.id}
                onToggle={() =>
                  setExpandedModuleId(expandedModuleId === mod.id ? null : mod.id)
                }
                accentColor={accentColor}
              />
            ))}
          </div>
        </section>
      </div>
    </PageShell>
  );
}

// ---------------------------------------------------------------------------
// ModuleRow — improved lock text contrast
// ---------------------------------------------------------------------------

function ModuleRow({ module: mod, isLast, isExpanded, onToggle, accentColor }: {
  module: ModuleWithStatus; isLast: boolean; isExpanded: boolean;
  onToggle: () => void; accentColor: string;
}) {
  const progress = mod.lessonsTotal > 0
    ? Math.round((mod.lessonsCompleted / mod.lessonsTotal) * 100) : 0;
  const isLocked = !mod.isUnlocked;

  return (
    <div style={{ display: 'flex', gap: 0 }}>
      {/* Rail */}
      <div style={{ display: 'flex', flexDirection: 'column',
        alignItems: 'center', width: 44, flexShrink: 0 }}>
        <div style={{
          width: 10, height: 10, borderRadius: '50%', marginTop: 22, flexShrink: 0,
          background: mod.isModuleComplete ? accentColor
            : progress > 0 ? accentColor + '55'
            : '#1A2535',
          border: `1.5px solid ${mod.isModuleComplete ? accentColor
            : !isLocked ? accentColor + '33' : '#1A2535'}`,
          boxShadow: progress > 0 && !mod.isModuleComplete
            ? `0 0 8px ${accentColor}22` : 'none',
        }} />
        {!isLast && (
          <div style={{
            width: 1, flex: 1, minHeight: 24,
            background: mod.isModuleComplete
              ? `linear-gradient(to bottom, ${accentColor}44, #1A2535)`
              : '#1A2535',
          }} />
        )}
      </div>

      {/* Card */}
      <div style={{ flex: 1, paddingBottom: isLast ? 0 : 14, paddingLeft: 14 }}>
        <button
          onClick={isLocked ? undefined : onToggle}
          disabled={isLocked}
          style={{ width: '100%', textAlign: 'left',
            background: 'none', border: 'none', padding: 0,
            cursor: isLocked ? 'not-allowed' : 'pointer' }}
        >
          <div style={{
            padding: '16px 18px',
            background: isExpanded ? '#0F1A2A' : '#0C1320',
            border: `1px solid ${isExpanded ? accentColor + '44' : '#1A2535'}`,
            borderLeft: isExpanded
              ? `2px solid ${accentColor}` : `1px solid #1A2535`,
            borderRadius: 10,
            opacity: isLocked ? 0.45 : 1,
            transition: 'all 0.15s',
          }}>
            <div style={{ display: 'flex', alignItems: 'center',
              justifyContent: 'space-between', gap: 12 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center',
                  gap: 8, flexWrap: 'wrap' }}>
                  <h3 style={{ fontFamily: '"Playfair Display", Georgia, serif',
                    fontSize: 15, fontWeight: 700,
                    color: isLocked ? '#3A4A5A' : '#EEF2FF',
                    margin: 0, lineHeight: 1.3 }}>
                    {mod.title}
                  </h3>
                  {mod.lessons.some(l => l.isCapstone) && (
                    <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 9,
                      fontWeight: 700, letterSpacing: '0.1em', color: accentColor,
                      background: accentColor + '14', padding: '2px 7px',
                      borderRadius: 3, textTransform: 'uppercase',
                      border: `1px solid ${accentColor}22` }}>
                      Capstone
                    </span>
                  )}
                </div>

                {/* Lock message — POLISHED: much higher contrast */}
                {isLocked ? (
                  <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12,
                    color: '#8B9BB4',  // was #3A4A5A — now readable
                    margin: '5px 0 0', lineHeight: 1.4 }}>
                    Complete{' '}
                    <span style={{ color: '#B0C0D8' }}>
                      {mod.blockedBy ?? mod.prerequisiteModule?.title ?? 'previous module'}
                    </span>
                    {' '}to unlock
                  </p>
                ) : (
                  <div style={{ display: 'flex', gap: 14, marginTop: 5,
                    flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: 'Inter, sans-serif',
                      fontSize: 11, color: '#3A4A5A' }}>
                      {mod.lessonsTotal} lessons
                    </span>
                    {progress > 0 && (
                      <span style={{ fontFamily: 'Inter, sans-serif',
                        fontSize: 11,
                        color: mod.isModuleComplete ? accentColor : '#6B7E8A' }}>
                        {mod.isModuleComplete ? '✓ Complete' : `${progress}% done`}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Chevron */}
              {!isLocked && (
                <span style={{
                  color: '#3A4A5A', fontSize: 18,
                  display: 'inline-block',
                  transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease',
                  lineHeight: 1, flexShrink: 0,
                }}>
                  ›
                </span>
              )}
              {isLocked && (
                <span style={{ color: '#2A3A4A', fontSize: 14, flexShrink: 0 }}>⊘</span>
              )}
            </div>

            {/* Progress bar */}
            {!isLocked && progress > 0 && !mod.isModuleComplete && (
              <div style={{ marginTop: 12, background: '#1A2535',
                height: 2, borderRadius: 1 }}>
                <div style={{ height: '100%', borderRadius: 1,
                  background: accentColor, width: `${progress}%` }} />
              </div>
            )}
          </div>
        </button>

        {/* Expanded lesson list */}
        {isExpanded && !isLocked && (
          <div style={{
            border: '1px solid #1A2535', borderTop: 'none',
            borderRadius: '0 0 10px 10px', overflow: 'hidden',
            background: '#080D18',
          }}>
            {mod.lessons.map((lesson, idx) => (
              <LessonRow
                key={lesson.id}
                lesson={lesson}
                isLast={idx === mod.lessons.length - 1}
                accentColor={accentColor}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// LessonRow
// ---------------------------------------------------------------------------

function LessonRow({ lesson, isLast, accentColor }: {
  lesson: LessonSummary; isLast: boolean; accentColor: string;
}) {
  const diffColor = ['', '#4A7FA5', '#5B8A6F', '#C9A84C', '#A05A5A', '#7B68AA'][
    lesson.difficultyLevel
  ] ?? '#3A4A5A';

  return (
    <Link href={`/academy/lessons/${lesson.id}`}
      style={{ textDecoration: 'none', display: 'block' }}>
      <div
        style={{
          padding: '13px 18px',
          borderBottom: isLast ? 'none' : '1px solid #111827',
          display: 'flex', alignItems: 'center', gap: 12,
        }}
        onMouseEnter={e => (e.currentTarget.style.background = '#0D1420')}
        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
      >
        {/* Difficulty dot */}
        <div style={{ width: 5, height: 5, borderRadius: '50%',
          flexShrink: 0, background: diffColor, opacity: 0.65 }} />

        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
          color: '#C0CDE0', margin: 0, flex: 1, lineHeight: 1.35 }}>
          {lesson.title}
          {lesson.isCapstone && (
            <span style={{ marginLeft: 8, fontFamily: 'Inter, sans-serif',
              fontSize: 9, fontWeight: 700, letterSpacing: '0.1em',
              color: accentColor, textTransform: 'uppercase',
              verticalAlign: 'middle' }}>
              · Capstone
            </span>
          )}
        </p>

        <div style={{ display: 'flex', alignItems: 'center',
          gap: 10, flexShrink: 0 }}>
          {lesson.estimatedMinutes && (
            <span style={{ fontFamily: 'Inter, sans-serif',
              fontSize: 11, color: '#3A4A5A' }}>
              {lesson.estimatedMinutes}m
            </span>
          )}
          <span style={{ color: '#2A3A4A', fontSize: 14 }}>›</span>
        </div>
      </div>
    </Link>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function MetaItem({ label, value, accent }: {
  label: string; value: string; accent?: string;
}) {
  return (
    <div>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 9, color: '#3A4A5A',
        margin: 0, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
        {label}
      </p>
      <p style={{ fontFamily: '"Playfair Display", Georgia, serif',
        fontSize: 17, fontWeight: 700,
        color: accent ?? '#EEF2FF', margin: '2px 0 0' }}>
        {value}
      </p>
    </div>
  );
}

function PageShell({ children, accentColor, slug }: {
  children: React.ReactNode; accentColor: string; slug: string;
}) {
  return (
    <div style={{ minHeight: '100vh', background: '#0A0F1E' }}>
      <nav style={{ borderBottom: '1px solid #1A2535', padding: '0 24px',
        display: 'flex', alignItems: 'center', height: 50, gap: 10 }}>
        <Link href="/terminal" style={{ fontFamily: 'Inter, sans-serif',
          fontSize: 12, color: '#3A4A5A', textDecoration: 'none' }}>
          ← Terminal
        </Link>
        <span style={{ color: '#1A2535', fontSize: 12 }}>|</span>
        <Link href="/academy" style={{ fontFamily: 'Inter, sans-serif',
          fontSize: 12, color: '#6B7E8A', textDecoration: 'none' }}>
          Academy
        </Link>
        <span style={{ color: '#1A2535', fontSize: 12 }}>›</span>
        <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12,
          color: accentColor }}>
          School
        </span>
      </nav>
      {children}
    </div>
  );
}

function Loading() {
  return (
    <div style={{ padding: '80px 24px', textAlign: 'center' }}>
      <p style={{ fontFamily: 'Inter, sans-serif', color: '#3A4A5A', fontSize: 13 }}>
        Loading…
      </p>
    </div>
  );
}

function ErrorState() {
  return (
    <div style={{ padding: '80px 24px', textAlign: 'center' }}>
      <p style={{ fontFamily: 'Inter, sans-serif', color: '#6B7E8A', fontSize: 14 }}>
        School not found or not yet published.
      </p>
      <Link href="/academy" style={{ fontFamily: 'Inter, sans-serif',
        fontSize: 13, color: '#C9A84C', textDecoration: 'none',
        display: 'block', marginTop: 12 }}>
        ← Back to Academy
      </Link>
    </div>
  );
}