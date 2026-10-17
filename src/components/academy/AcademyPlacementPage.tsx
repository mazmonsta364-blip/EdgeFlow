'use client';

/**
 * EdgeFlow Trading Academy™ — Placement Test
 * Route: /academy/placement
 *
 * Full placement flow:
 *   1. Intro screen — what the test does and what to expect
 *   2. Question screen — 30 questions, 5 per school, one at a time
 *   3. Scoring screen — per-school breakdown with level assignment
 *   4. Path preview — the recommended learning path
 *   5. Accept or skip straight to a specific school
 *
 * API calls:
 *   GET  /api/academy/placement        → existing attempt or { placed: false }
 *   POST /api/academy/placement        → submit answers, get result
 *   POST /api/academy/placement/accept → accept the recommended path
 */

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface PlacementQuestion {
  id: string;
  schoolSlug: string;
  question: string;
  options: Array<{ id: string; text: string }>;
  weight: number;
}

interface SchoolScore {
  schoolSlug: string;
  score: number;
  mastered: boolean;
  entryLessonId: string | null;
}

interface PlacementResult {
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'PROFESSIONAL';
  schoolScores: Record<string, number>;
  recommendedPath: string[];
  schoolSummary: SchoolScore[];
  attemptId: string;
}

type Stage = 'intro' | 'questions' | 'scoring' | 'path' | 'existing';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const SCHOOL_META: Record<string, { label: string; color: string; shortDesc: string }> = {
  FOUNDATIONS:           { label: 'Foundations',            color: '#4A7FA5', shortDesc: 'Markets, instruments, order types' },
  OPTIONS_TRADING:       { label: 'Options Trading',        color: '#C9A84C', shortDesc: 'Pricing, Greeks, strategies' },
  FUTURES_TRADING:       { label: 'Futures Trading',        color: '#5B8A6F', shortDesc: 'ES, NQ, CL, GC, margin' },
  TRADE_EXECUTION:       { label: 'Trade Execution',        color: '#7B68AA', shortDesc: 'Plans, scoring, risk controls' },
  MENTAL_EDGE:           { label: 'Mental Edge',            color: '#A05A5A', shortDesc: 'Discipline, biases, recovery' },
  PROFESSIONAL_BUSINESS: { label: 'Professional Business',  color: '#6B7E8A', shortDesc: 'Tax, entities, wealth building' },
};

const LEVEL_META: Record<string, { label: string; description: string; color: string }> = {
  BEGINNER:      { label: 'Beginner',      color: '#4A7FA5', description: 'Start with Foundations — building strong fundamentals will accelerate everything that follows.' },
  INTERMEDIATE:  { label: 'Intermediate',  color: '#5B8A6F', description: 'You have solid basics. Your path skips what you know and focuses on the gaps.' },
  ADVANCED:      { label: 'Advanced',      color: '#C9A84C', description: 'Strong foundation. Your path concentrates on advanced strategies and professional practice.' },
  PROFESSIONAL:  { label: 'Professional',  color: '#C9A84C', description: 'Comprehensive knowledge across all schools. Anchor lessons keep you oriented as you move through the curriculum.' },
};

const SCHOOL_ORDER = [
  'FOUNDATIONS', 'OPTIONS_TRADING', 'FUTURES_TRADING',
  'TRADE_EXECUTION', 'MENTAL_EDGE', 'PROFESSIONAL_BUSINESS',
];

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function PlacementPage() {
  const router = useRouter();

  const [stage, setStage] = useState<Stage>('intro');
  const [questions, setQuestions] = useState<PlacementQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({}); // questionId → selectedId
  const [result, setResult] = useState<PlacementResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Check for existing placement
  useEffect(() => {
    fetch('/api/academy/placement')
      .then(r => r.json())
      .then(data => {
        if (data.placed && data.level) {
          // Already placed — show existing result or let them retake
          setResult({
            level: data.level,
            schoolScores: data.schoolScores,
            recommendedPath: data.recommendedPath,
            schoolSummary: SCHOOL_ORDER.map(slug => ({
              schoolSlug: slug,
              score: data.schoolScores[slug] ?? 0,
              mastered: (data.schoolScores[slug] ?? 0) >= 80,
              entryLessonId: null,
            })),
            attemptId: '',
          });
          setStage('existing');
        }
      })
      .catch(() => null); // Not placed yet — stay on intro
  }, []);

  // Load questions when moving to the questions stage
  const startTest = useCallback(async () => {
    try {
      const res = await fetch('/api/academy/placement/questions');
      if (!res.ok) throw new Error();
      const data = await res.json();
      setQuestions(data.questions ?? []);
      setCurrentIdx(0);
      setAnswers({});
      setStage('questions');
    } catch {
      setLoadError('Could not load placement questions. Please refresh.');
    }
  }, []);

  const handleAnswer = useCallback((questionId: string, selectedId: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: selectedId }));
  }, []);

  const handleSubmit = useCallback(async () => {
    setSubmitting(true);
    setStage('scoring');
    try {
      const res = await fetch('/api/academy/placement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: Object.entries(answers).map(([questionId, selectedId]) => ({
            questionId,
            selectedId,
          })),
        }),
      });
      const data: PlacementResult = await res.json();
      setResult(data);
    } catch {
      setLoadError('Submission failed. Please try again.');
      setStage('questions');
    } finally {
      setSubmitting(false);
    }
  }, [answers]);

  const handleNext = useCallback(() => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx(prev => prev + 1);
    } else {
      // Submit
      handleSubmit();
    }
  }, [currentIdx, questions.length, handleSubmit]);

  const handleBack = useCallback(() => {
    if (currentIdx > 0) setCurrentIdx(prev => prev - 1);
  }, [currentIdx]);

  const handleAcceptPath = useCallback(async () => {
    setAccepting(true);
    try {
      await fetch('/api/academy/placement/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      router.push('/academy');
    } catch {
      router.push('/academy');
    }
  }, [router]);

  const handleSkipToSchool = useCallback(async (schoolSlug: string) => {
    const slug = schoolSlug.toLowerCase().replace(/_/g, '-');
    await fetch('/api/academy/placement/accept', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    }).catch(() => null);
    router.push(`/academy/schools/${slug}`);
  }, [router]);

  // ── Render by stage ───────────────────────────────────────────────

  if (loadError) {
    return (
      <Shell stage={stage} currentIdx={currentIdx} total={questions.length}>
        <div style={{ textAlign: 'center', padding: '80px 24px' }}>
          <p style={{ fontFamily: 'Inter, sans-serif', color: '#8B9BB4', fontSize: 14 }}>
            {loadError}
          </p>
          <button onClick={() => window.location.reload()} style={{
            marginTop: 16, padding: '10px 20px', borderRadius: 8,
            background: 'transparent', border: '1px solid #1A2535',
            color: '#8B9BB4', fontFamily: 'Inter, sans-serif',
            fontSize: 13, cursor: 'pointer',
          }}>
            Refresh
          </button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell stage={stage} currentIdx={currentIdx} total={questions.length}>
      {stage === 'intro' && (
        <IntroScreen onStart={startTest} />
      )}
      {stage === 'existing' && result && (
        <ExistingResultScreen
          result={result}
          onRetake={startTest}
          onContinue={() => router.push('/academy')}
        />
      )}
      {stage === 'questions' && questions.length > 0 && (
        <QuestionScreen
          question={questions[currentIdx]}
          questionNumber={currentIdx + 1}
          total={questions.length}
          selectedId={answers[questions[currentIdx]?.id]}
          onAnswer={(id) => handleAnswer(questions[currentIdx].id, id)}
          onNext={handleNext}
          onBack={handleBack}
          isFirst={currentIdx === 0}
          isLast={currentIdx === questions.length - 1}
        />
      )}
      {stage === 'scoring' && (
        <ScoringScreen submitting={submitting} result={result}
          onViewPath={() => setStage('path')} />
      )}
      {stage === 'path' && result && (
        <PathScreen
          result={result}
          onAccept={handleAcceptPath}
          onSkipToSchool={handleSkipToSchool}
          accepting={accepting}
        />
      )}
    </Shell>
  );
}

// ---------------------------------------------------------------------------
// IntroScreen
// ---------------------------------------------------------------------------

function IntroScreen({ onStart }: { onStart: () => void }) {
  return (
    <div style={{ maxWidth: 580, margin: '0 auto', padding: '60px 24px' }}>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, fontWeight: 600,
        letterSpacing: '0.14em', color: '#C9A84C', margin: '0 0 16px',
        textTransform: 'uppercase' }}>
        EdgeFlow Academy
      </p>
      <h1 style={{ fontFamily: '"Playfair Display", Georgia, serif',
        fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 700,
        color: '#EEF2FF', margin: '0 0 20px', lineHeight: 1.15 }}>
        Placement Test
      </h1>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 15,
        color: '#8B9BB4', lineHeight: 1.65, margin: '0 0 40px', maxWidth: 480 }}>
        30 questions across six schools. Your answers personalise your learning path —
        skipping content you already know and focusing on the gaps. Takes about 10 minutes.
      </p>

      {/* What to expect */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16,
        marginBottom: 44 }}>
        {[
          { label: '6 schools', detail: 'Foundations through Professional Business' },
          { label: '5 questions each', detail: 'Weighted by diagnostic value' },
          { label: 'No wrong answers affect access', detail: 'All content is open — this personalises the order' },
          { label: '10 minutes', detail: 'Answer honestly for the best path' },
        ].map(item => (
          <div key={item.label} style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
            <div style={{ width: 5, height: 5, borderRadius: '50%',
              background: '#C9A84C', flexShrink: 0, marginTop: 7 }} />
            <div>
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
                color: '#C0CDE0', fontWeight: 500 }}>
                {item.label}
              </span>
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
                color: '#3A4A5A', marginLeft: 6 }}>
                — {item.detail}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap',
        alignItems: 'center' }}>
        <button onClick={onStart} style={{
          padding: '13px 28px', borderRadius: 8, border: 'none',
          background: '#C9A84C', color: '#0A0F1E',
          fontFamily: 'Inter, sans-serif', fontWeight: 600,
          fontSize: 14, cursor: 'pointer',
        }}>
          Begin placement test
        </button>
        <Link href="/academy" style={{ fontFamily: 'Inter, sans-serif',
          fontSize: 13, color: '#3A4A5A', textDecoration: 'none' }}>
          Skip — browse all schools
        </Link>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// QuestionScreen
// ---------------------------------------------------------------------------

function QuestionScreen({
  question, questionNumber, total, selectedId,
  onAnswer, onNext, onBack, isFirst, isLast,
}: {
  question: PlacementQuestion;
  questionNumber: number;
  total: number;
  selectedId: string | undefined;
  onAnswer: (id: string) => void;
  onNext: () => void;
  onBack: () => void;
  isFirst: boolean;
  isLast: boolean;
}) {
  const schoolMeta = SCHOOL_META[question.schoolSlug];
  const progress = Math.round((questionNumber / total) * 100);

  return (
    <div style={{ maxWidth: 620, margin: '0 auto', padding: '48px 24px' }}>
      {/* Progress */}
      <div style={{ marginBottom: 36 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11,
            color: schoolMeta?.color ?? '#C9A84C' }}>
            {schoolMeta?.label ?? question.schoolSlug}
          </span>
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11,
            color: '#3A4A5A' }}>
            {questionNumber} of {total}
          </span>
        </div>
        {/* Progress bar */}
        <div style={{ background: '#1A2535', height: 2, borderRadius: 1 }}>
          <div style={{
            height: '100%', borderRadius: 1,
            background: schoolMeta?.color ?? '#C9A84C',
            width: `${progress}%`,
            transition: 'width 0.3s ease',
          }} />
        </div>
      </div>

      {/* Question */}
      <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif',
        fontSize: 'clamp(18px, 2.5vw, 24px)', fontWeight: 700,
        color: '#EEF2FF', margin: '0 0 32px', lineHeight: 1.4 }}>
        {question.question}
      </h2>

      {/* Options */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10,
        marginBottom: 40 }}>
        {question.options.map(opt => {
          const isSelected = selectedId === opt.id;
          const color = schoolMeta?.color ?? '#C9A84C';
          return (
            <button
              key={opt.id}
              onClick={() => onAnswer(opt.id)}
              style={{
                textAlign: 'left', padding: '14px 18px', borderRadius: 10,
                border: `1px solid ${isSelected ? color : '#1A2535'}`,
                background: isSelected ? color + '14' : '#0C1320',
                color: isSelected ? '#EEF2FF' : '#8B9BB4',
                fontFamily: 'Inter, sans-serif', fontSize: 14,
                cursor: 'pointer', lineHeight: 1.45,
                transition: 'all 0.12s',
                display: 'flex', alignItems: 'flex-start', gap: 12,
              }}
            >
              {/* Option label */}
              <span style={{
                fontFamily: '"Playfair Display", Georgia, serif',
                fontSize: 13, fontWeight: 700,
                color: isSelected ? color : '#3A4A5A',
                flexShrink: 0, minWidth: 18, marginTop: 1,
              }}>
                {opt.id}
              </span>
              {opt.text}
            </button>
          );
        })}
      </div>

      {/* Navigation */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        {!isFirst && (
          <button onClick={onBack} style={{
            padding: '11px 18px', borderRadius: 8,
            background: 'transparent', border: '1px solid #1A2535',
            color: '#3A4A5A', fontFamily: 'Inter, sans-serif',
            fontSize: 13, cursor: 'pointer',
          }}>
            ← Back
          </button>
        )}
        <button
          onClick={onNext}
          disabled={!selectedId}
          style={{
            padding: '11px 22px', borderRadius: 8, border: 'none',
            background: selectedId
              ? (schoolMeta?.color ?? '#C9A84C') : '#1A2535',
            color: selectedId ? '#0A0F1E' : '#3A4A5A',
            fontFamily: 'Inter, sans-serif', fontWeight: 600,
            fontSize: 13, cursor: selectedId ? 'pointer' : 'not-allowed',
            transition: 'all 0.15s',
          }}>
          {isLast ? 'See my results' : 'Next →'}
        </button>
        {!selectedId && (
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11,
            color: '#3A4A5A' }}>
            Select an answer to continue
          </span>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ScoringScreen — shown while submitting / immediately after
// ---------------------------------------------------------------------------

function ScoringScreen({ submitting, result, onViewPath }: {
  submitting: boolean;
  result: PlacementResult | null;
  onViewPath: () => void;
}) {
  if (submitting || !result) {
    return (
      <div style={{ maxWidth: 480, margin: '0 auto', padding: '80px 24px',
        textAlign: 'center' }}>
        <div style={{
          width: 40, height: 40, border: '2px solid #1A2535',
          borderTopColor: '#C9A84C', borderRadius: '50%',
          animation: 'spin 0.8s linear infinite', margin: '0 auto 24px',
        }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        <p style={{ fontFamily: '"Playfair Display", Georgia, serif',
          fontSize: 20, color: '#EEF2FF', margin: 0 }}>
          Analysing your results…
        </p>
        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
          color: '#3A4A5A', marginTop: 10 }}>
          Scoring across all six schools
        </p>
      </div>
    );
  }

  const levelMeta = LEVEL_META[result.level];

  return (
    <div style={{ maxWidth: 580, margin: '0 auto', padding: '52px 24px' }}>
      {/* Level */}
      <div style={{ marginBottom: 40 }}>
        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, fontWeight: 600,
          letterSpacing: '0.14em', color: '#3A4A5A', margin: '0 0 12px',
          textTransform: 'uppercase' }}>
          Your level
        </p>
        <h1 style={{ fontFamily: '"Playfair Display", Georgia, serif',
          fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 700,
          color: levelMeta.color, margin: '0 0 12px', lineHeight: 1.1 }}>
          {levelMeta.label}
        </h1>
        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14,
          color: '#8B9BB4', lineHeight: 1.6, maxWidth: 460, margin: 0 }}>
          {levelMeta.description}
        </p>
      </div>

      {/* Per-school scores */}
      <div style={{ marginBottom: 40 }}>
        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, fontWeight: 600,
          letterSpacing: '0.12em', color: '#3A4A5A', margin: '0 0 20px',
          textTransform: 'uppercase' }}>
          School scores
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {SCHOOL_ORDER.map(slug => {
            const score = result.schoolScores[slug] ?? 0;
            const meta = SCHOOL_META[slug];
            const mastered = score >= 80;
            return (
              <div key={slug}>
                <div style={{ display: 'flex', justifyContent: 'space-between',
                  alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
                    color: '#C0CDE0' }}>
                    {meta.label}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {mastered && (
                      <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 10,
                        fontWeight: 600, letterSpacing: '0.1em',
                        color: meta.color, textTransform: 'uppercase' }}>
                        Mastered
                      </span>
                    )}
                    <span style={{ fontFamily: '"Playfair Display", Georgia, serif',
                      fontSize: 16, fontWeight: 700,
                      color: mastered ? meta.color : '#8B9BB4' }}>
                      {score}%
                    </span>
                  </div>
                </div>
                <div style={{ background: '#1A2535', height: 3, borderRadius: 2 }}>
                  <div style={{
                    height: '100%', borderRadius: 2,
                    background: mastered ? meta.color : meta.color + '55',
                    width: `${score}%`,
                    transition: 'width 0.6s ease',
                  }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <button onClick={onViewPath} style={{
        padding: '13px 26px', borderRadius: 8, border: 'none',
        background: '#C9A84C', color: '#0A0F1E',
        fontFamily: 'Inter, sans-serif', fontWeight: 600,
        fontSize: 14, cursor: 'pointer',
      }}>
        See your personalised path →
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// PathScreen
// ---------------------------------------------------------------------------

function PathScreen({ result, onAccept, onSkipToSchool, accepting }: {
  result: PlacementResult;
  onAccept: () => void;
  onSkipToSchool: (slug: string) => void;
  accepting: boolean;
}) {
  const levelMeta = LEVEL_META[result.level];

  // Group the path by school to show a high-level preview
  // (full lesson IDs are in result.recommendedPath but we show per-school entry points)
  const schoolEntries = result.schoolSummary ?? SCHOOL_ORDER.map(slug => ({
    schoolSlug: slug,
    score: result.schoolScores[slug] ?? 0,
    mastered: (result.schoolScores[slug] ?? 0) >= 80,
    entryLessonId: null,
  }));

  return (
    <div style={{ maxWidth: 620, margin: '0 auto', padding: '52px 24px' }}>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, fontWeight: 600,
        letterSpacing: '0.14em', color: '#C9A84C', margin: '0 0 16px',
        textTransform: 'uppercase' }}>
        Your learning path
      </p>
      <h1 style={{ fontFamily: '"Playfair Display", Georgia, serif',
        fontSize: 'clamp(24px, 3.5vw, 36px)', fontWeight: 700,
        color: '#EEF2FF', margin: '0 0 8px', lineHeight: 1.2 }}>
        Personalised for{' '}
        <span style={{ color: levelMeta.color }}>{levelMeta.label}</span>
      </h1>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14,
        color: '#8B9BB4', margin: '0 0 36px', lineHeight: 1.6 }}>
        {result.recommendedPath.length} lessons selected.
        Mastered schools show only an anchor lesson — you can skip through
        or revisit any content at any time.
      </p>

      {/* School path cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10,
        marginBottom: 40 }}>
        {SCHOOL_ORDER.map((slug, idx) => {
          const entry = schoolEntries.find(s => s.schoolSlug === slug);
          const meta = SCHOOL_META[slug];
          const mastered = entry?.mastered ?? false;
          const score = result.schoolScores[slug] ?? 0;
          const lessonsInPath = result.recommendedPath.filter(
            // Approximate — we don't have per-lesson school info client-side
            (_, i) => i >= 0
          ).length;

          return (
            <div key={slug} style={{
              padding: '16px 18px',
              background: '#0C1320',
              border: `1px solid ${mastered ? meta.color + '33' : '#1A2535'}`,
              borderLeft: `2px solid ${mastered ? meta.color + '66' : meta.color + '33'}`,
              borderRadius: 10,
              display: 'flex', alignItems: 'center',
              justifyContent: 'space-between', gap: 16,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                {/* School number */}
                <span style={{
                  fontFamily: '"Playfair Display", Georgia, serif',
                  fontSize: 12, fontWeight: 700,
                  color: mastered ? meta.color : '#3A4A5A',
                  minWidth: 20,
                }}>
                  {['I', 'II', 'III', 'IV', 'V', 'VI'][idx]}
                </span>
                <div>
                  <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
                    fontWeight: 500, color: '#C0CDE0', margin: 0 }}>
                    {meta.label}
                  </p>
                  <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11,
                    color: '#3A4A5A', margin: '2px 0 0' }}>
                    {meta.shortDesc}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10,
                flexShrink: 0 }}>
                {mastered ? (
                  <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 10,
                    fontWeight: 600, letterSpacing: '0.1em',
                    color: meta.color, textTransform: 'uppercase' }}>
                    ✓ Mastered
                  </span>
                ) : (
                  <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11,
                    color: '#6B7E8A' }}>
                    {score}% — continuing
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* CTA */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <button
          onClick={onAccept}
          disabled={accepting}
          style={{
            padding: '14px 28px', borderRadius: 8, border: 'none',
            background: '#C9A84C', color: '#0A0F1E',
            fontFamily: 'Inter, sans-serif', fontWeight: 600,
            fontSize: 14, cursor: accepting ? 'not-allowed' : 'pointer',
            alignSelf: 'flex-start',
          }}>
          {accepting ? 'Setting up your path…' : 'Accept this path and begin →'}
        </button>

        {/* Override option */}
        <div>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12,
            color: '#3A4A5A', margin: '0 0 10px' }}>
            Or jump straight to a school:
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {SCHOOL_ORDER.map(slug => {
              const meta = SCHOOL_META[slug];
              const mastered = (result.schoolScores[slug] ?? 0) >= 80;
              return (
                <button
                  key={slug}
                  onClick={() => onSkipToSchool(slug)}
                  style={{
                    padding: '7px 12px', borderRadius: 6,
                    background: 'transparent',
                    border: `1px solid ${mastered ? meta.color + '44' : '#1A2535'}`,
                    color: mastered ? meta.color : '#6B7E8A',
                    fontFamily: 'Inter, sans-serif', fontSize: 12,
                    cursor: 'pointer', whiteSpace: 'nowrap',
                  }}>
                  {meta.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// ExistingResultScreen — shown when user has already been placed
// ---------------------------------------------------------------------------

function ExistingResultScreen({ result, onRetake, onContinue }: {
  result: PlacementResult;
  onRetake: () => void;
  onContinue: () => void;
}) {
  const levelMeta = LEVEL_META[result.level];
  return (
    <div style={{ maxWidth: 520, margin: '0 auto', padding: '60px 24px' }}>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, fontWeight: 600,
        letterSpacing: '0.14em', color: '#3A4A5A', margin: '0 0 14px',
        textTransform: 'uppercase' }}>
        Placement on file
      </p>
      <h1 style={{ fontFamily: '"Playfair Display", Georgia, serif',
        fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 700,
        color: levelMeta.color, margin: '0 0 12px' }}>
        {levelMeta.label}
      </h1>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14,
        color: '#8B9BB4', lineHeight: 1.6, margin: '0 0 32px' }}>
        {levelMeta.description}
      </p>

      {/* Score summary */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8,
        marginBottom: 36 }}>
        {SCHOOL_ORDER.map(slug => {
          const score = result.schoolScores[slug] ?? 0;
          const meta = SCHOOL_META[slug];
          return (
            <div key={slug} style={{ display: 'flex', alignItems: 'center',
              gap: 12 }}>
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12,
                color: '#6B7E8A', minWidth: 160 }}>
                {meta.label}
              </span>
              <div style={{ flex: 1, background: '#1A2535',
                height: 2, borderRadius: 1 }}>
                <div style={{ height: '100%', borderRadius: 1,
                  background: score >= 80 ? meta.color : meta.color + '44',
                  width: `${score}%` }} />
              </div>
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12,
                color: score >= 80 ? meta.color : '#3A4A5A', minWidth: 32,
                textAlign: 'right' }}>
                {score}%
              </span>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button onClick={onContinue} style={{
          padding: '12px 22px', borderRadius: 8, border: 'none',
          background: '#C9A84C', color: '#0A0F1E',
          fontFamily: 'Inter, sans-serif', fontWeight: 600,
          fontSize: 13, cursor: 'pointer',
        }}>
          Continue learning →
        </button>
        <button onClick={onRetake} style={{
          padding: '12px 18px', borderRadius: 8,
          background: 'transparent', border: '1px solid #1A2535',
          color: '#6B7E8A', fontFamily: 'Inter, sans-serif',
          fontSize: 13, cursor: 'pointer',
        }}>
          Retake test
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shell — minimal nav, progress bar hidden during intro/results
// ---------------------------------------------------------------------------

function Shell({ children, stage, currentIdx, total }: {
  children: React.ReactNode;
  stage: Stage;
  currentIdx: number;
  total: number;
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
          color: '#C9A84C' }}>
          Placement test
        </span>
      </nav>
      {children}
    </div>
  );
}
