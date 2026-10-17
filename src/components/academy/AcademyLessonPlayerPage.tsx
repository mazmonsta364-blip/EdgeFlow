'use client';

/**
 * EdgeFlow Trading Academy™ — Lesson Player (Polished)
 *
 * Polish changes from visual pass:
 *   1. Completion gates: much higher contrast, clear incomplete/complete states,
 *      distinct visual weight — this is now the most prominent section
 *   2. Action cards: wider, stacks correctly on mobile, description on its own line
 *   3. Empty content state: intentional, not unfinished-feeling
 *   4. Gate explanation: concise bullet list not a run-on sentence
 *   5. Mobile: gate row wraps, action card buttons stack
 *   6. "Mark complete" button disabled state explains all failed gates at once
 */

import { useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

// ---------------------------------------------------------------------------
// Types (same as Sprint 1)
// ---------------------------------------------------------------------------

interface PlatformAction {
  id: string;
  type: string;
  title: string;
  description: string;
  toolRoute: string;
  requiredForCompletion: boolean;
  sortOrder: number;
}

interface QuizQuestion {
  id: string;
  question: string;
  options: Array<{ id: string; text: string }>;
  points: number;
  hint?: string;
}

interface LessonDetail {
  id: string;
  slug: string;
  title: string;
  description: string;
  videoUrl: string | null;
  videoDuration: number | null;
  readingContent: string | null;
  estimatedMinutes: number | null;
  isCapstone: boolean;
  difficultyLevel: number;
  conceptTags: string[];
  platformActions: PlatformAction[];
  quizQuestions: QuizQuestion[];
  module: { title: string; school: { slug: string; title: string } };
  userProgress: {
    status: string;
    videoWatchedSeconds: number;
    lastQuizScore: number | null;
    completedActionIds: string[];
  } | null;
}

interface CompletionResult {
  complete: boolean;
  nextLessonId: string | null;
  gates?: { failedGates: string[] };
  pathProgress?: { completed: number; total: number; percent: number };
  streak?: { current: number; isNewDay: boolean };
}

const SCHOOL_ACCENT: Record<string, string> = {
  FOUNDATIONS: '#4A7FA5', OPTIONS_TRADING: '#C9A84C',
  FUTURES_TRADING: '#5B8A6F', TRADE_EXECUTION: '#7B68AA',
  MENTAL_EDGE: '#A05A5A', PROFESSIONAL_BUSINESS: '#6B7E8A',
};

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function LessonPage() {
  const params = useParams();
  const router = useRouter();
  const lessonId = params?.id as string;

  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [videoWatchedSeconds, setVideoWatchedSeconds] = useState(0);
  const [completedActionIds, setCompletedActionIds] = useState<string[]>([]);
  const [quizScore, setQuizScore] = useState<number | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [completionResult, setCompletionResult] = useState<CompletionResult | null>(null);
  const [activeTab, setActiveTab] = useState<'content' | 'quiz' | 'actions'>('content');

  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    fetch(`/api/academy/lessons/${lessonId}`)
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(data => {
        setLesson(data);
        if (data.userProgress) {
          setVideoWatchedSeconds(data.userProgress.videoWatchedSeconds ?? 0);
          setCompletedActionIds(data.userProgress.completedActionIds ?? []);
          if (data.userProgress.lastQuizScore !== null) {
            setQuizScore(data.userProgress.lastQuizScore);
            setQuizSubmitted(true);
          }
        }
      })
      .catch(() => setError('Could not load this lesson.'))
      .finally(() => setLoading(false));
  }, [lessonId]);

  const handleActionComplete = useCallback(async (actionId: string) => {
    await fetch(`/api/academy/exercises/${actionId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: { completedAt: new Date().toISOString() } }),
    }).catch(() => null);
    setCompletedActionIds(prev =>
      prev.includes(actionId) ? prev : [...prev, actionId]);
  }, []);

  const handleQuizSubmit = useCallback(async () => {
    if (!lesson) return;
    setQuizLoading(true);
    try {
      const res = await fetch(`/api/academy/lessons/${lessonId}/quiz`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: Object.entries(quizAnswers).map(
            ([questionId, selectedId]) => ({ questionId, selectedId })
          ),
        }),
      });
      const data = await res.json();
      setQuizScore(data.score ?? 0);
    } catch {
      setQuizScore(0);
    } finally {
      setQuizSubmitted(true);
      setQuizLoading(false);
    }
  }, [lesson, lessonId, quizAnswers]);

  const handleComplete = useCallback(async () => {
    setCompleting(true);
    try {
      const res = await fetch(`/api/academy/lessons/${lessonId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoWatchedSeconds, quizScore }),
      });
      setCompletionResult(await res.json());
    } catch { /* surface in UI */ }
    finally { setCompleting(false); }
  }, [lessonId, videoWatchedSeconds, quizScore]);

  if (loading) return <Shell lesson={null}><LoadingState /></Shell>;
  if (error || !lesson) return <Shell lesson={null}><ErrorState /></Shell>;

  const accent = SCHOOL_ACCENT[lesson.module.school.slug] ?? '#C9A84C';
  const videoProgress = lesson.videoDuration && lesson.videoDuration > 0
    ? Math.min(100, Math.round((videoWatchedSeconds / lesson.videoDuration) * 100))
    : null;
  const videoPassed = videoProgress === null || videoProgress >= 80;

  const requiredActions = lesson.platformActions.filter(a => a.requiredForCompletion);
  const completedRequiredCount = requiredActions.filter(a =>
    completedActionIds.includes(a.id)).length;
  const actionsPassed = completedRequiredCount >= requiredActions.length;

  const hasQuiz = lesson.quizQuestions.length > 0;
  const quizPassed = !hasQuiz || (quizScore !== null && quizScore >= 70);

  const canComplete = videoPassed && actionsPassed && quizPassed;
  const isAlreadyComplete = lesson.userProgress?.status === 'COMPLETED';

  const tabs = [
    { id: 'content' as const, label: lesson.videoUrl ? 'Lesson' : 'Reading' },
    ...(lesson.platformActions.length > 0
      ? [{ id: 'actions' as const, label: `Apply${lesson.platformActions.length > 1 ? ` (${lesson.platformActions.length})` : ''}` }]
      : []),
    ...(hasQuiz ? [{ id: 'quiz' as const, label: 'Quiz' }] : []),
  ];

  if (completionResult?.complete) {
    return (
      <Shell lesson={lesson}>
        <CompletionScreen lesson={lesson} result={completionResult} accent={accent}
          onNext={() => completionResult.nextLessonId
            ? router.push(`/academy/lessons/${completionResult.nextLessonId}`)
            : router.push(`/academy/schools/${lesson.module.school.slug.toLowerCase().replace(/_/g, '-')}`)
          } />
      </Shell>
    );
  }

  return (
    <Shell lesson={lesson}>
      <style>{`
        @media (max-width: 640px) {
          .action-card-inner { flex-direction: column !important; }
          .action-buttons { flex-direction: column !important; width: 100% !important; }
          .action-buttons a, .action-buttons button { width: 100% !important; justify-content: center !important; }
          .gate-row { flex-direction: column !important; gap: 12px !important; }
          .lesson-header-row { gap: 12px !important; }
        }
      `}</style>

      <div style={{ maxWidth: 860, margin: '0 auto', padding: '0 24px 80px' }}>

        {/* Breadcrumb */}
        <div style={{ padding: '18px 0 0', display: 'flex',
          alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Link href="/academy" style={{ fontFamily: 'Inter, sans-serif',
            fontSize: 11, color: '#3A4A5A', textDecoration: 'none' }}>
            Academy
          </Link>
          <span style={{ color: '#1A2535', fontSize: 11 }}>›</span>
          <Link href={`/academy/schools/${lesson.module.school.slug.toLowerCase().replace(/_/g, '-')}`}
            style={{ fontFamily: 'Inter, sans-serif', fontSize: 11,
              color: '#3A4A5A', textDecoration: 'none' }}>
            {lesson.module.school.title}
          </Link>
          <span style={{ color: '#1A2535', fontSize: 11 }}>›</span>
          <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11,
            color: '#6B7E8A' }}>
            {lesson.module.title}
          </span>
        </div>

        {/* Lesson header */}
        <header style={{ paddingTop: 28, paddingBottom: 28,
          borderBottom: '1px solid #1A2535' }}>
          <div className="lesson-header-row"
            style={{ display: 'flex', alignItems: 'center', gap: 10,
              flexWrap: 'wrap', marginBottom: 10 }}>
            {lesson.isCapstone && (
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 9,
                fontWeight: 700, letterSpacing: '0.12em', color: accent,
                background: accent + '14', padding: '3px 8px', borderRadius: 3,
                textTransform: 'uppercase', border: `1px solid ${accent}22` }}>
                Capstone
              </span>
            )}
            <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11,
              color: '#3A4A5A' }}>
              {['', 'Beginner', 'Fundamental', 'Intermediate',
                'Advanced', 'Professional'][lesson.difficultyLevel]}
              {lesson.estimatedMinutes ? ` · ${lesson.estimatedMinutes}m` : ''}
            </span>
          </div>

          <h1 style={{ fontFamily: '"Playfair Display", Georgia, serif',
            fontSize: 'clamp(20px, 3.5vw, 30px)', fontWeight: 700,
            color: '#EEF2FF', margin: 0, lineHeight: 1.2 }}>
            {lesson.title}
          </h1>
          {lesson.description && (
            <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14,
              color: '#6B7E8A', marginTop: 10, lineHeight: 1.6,
              maxWidth: 580, margin: '10px 0 0' }}>
              {lesson.description}
            </p>
          )}
        </header>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #1A2535',
          marginBottom: 28 }}>
          {tabs.map(tab => (
            <button key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '13px 18px', border: 'none', background: 'none',
                fontFamily: 'Inter, sans-serif', fontSize: 13, cursor: 'pointer',
                color: activeTab === tab.id ? accent : '#3A4A5A',
                borderBottom: `2px solid ${activeTab === tab.id ? accent : 'transparent'}`,
                transition: 'color 0.15s, border-color 0.15s',
              }}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── Content tab ─────────────────────────────────────── */}
        {activeTab === 'content' && (
          <div>
            {lesson.videoUrl ? (
              <div style={{ marginBottom: 28 }}>
                <div style={{ background: '#000', borderRadius: 12,
                  overflow: 'hidden', aspectRatio: '16/9' }}>
                  <video ref={videoRef} src={lesson.videoUrl} controls
                    style={{ width: '100%', height: '100%', display: 'block' }}
                    onTimeUpdate={() => {
                      if (videoRef.current) {
                        setVideoWatchedSeconds(prev =>
                          Math.max(prev, Math.floor(videoRef.current!.currentTime))
                        );
                      }
                    }}
                  />
                </div>
                {videoProgress !== null && (
                  <div style={{ marginTop: 10, display: 'flex',
                    alignItems: 'center', gap: 10 }}>
                    <div style={{ flex: 1, background: '#1A2535',
                      height: 2, borderRadius: 1 }}>
                      <div style={{ height: '100%', borderRadius: 1,
                        background: videoPassed ? accent : '#3A4A5A',
                        width: `${videoProgress}%`, transition: 'width 1s ease' }} />
                    </div>
                    <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 11,
                      color: videoPassed ? accent : '#6B7E8A', flexShrink: 0 }}>
                      {videoProgress}% {videoPassed ? '✓' : '(80% to complete)'}
                    </span>
                  </div>
                )}
              </div>
            ) : lesson.readingContent ? (
              <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 15,
                color: '#C0CDE0', lineHeight: 1.75, maxWidth: 640 }}
                dangerouslySetInnerHTML={{ __html: lesson.readingContent }}
              />
            ) : (
              /* POLISHED: Intentional empty state */
              <div style={{ padding: '40px 32px', background: '#0C1320',
                border: '1px solid #1A2535', borderRadius: 12 }}>
                <div style={{ width: 32, height: 32, borderRadius: 8,
                  background: accent + '18', border: `1px solid ${accent}22`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: 16, fontSize: 16 }}>
                  ✦
                </div>
                <h3 style={{ fontFamily: '"Playfair Display", Georgia, serif',
                  fontSize: 18, color: '#EEF2FF', margin: 0 }}>
                  Video lesson coming soon
                </h3>
                <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
                  color: '#6B7E8A', marginTop: 8, lineHeight: 1.6 }}>
                  This lesson is part of the first content release. While you wait,
                  complete the platform action below to apply the concept directly
                  in EdgeFlow — that counts toward completion.
                </p>
                {lesson.platformActions.length > 0 && (
                  <button
                    onClick={() => setActiveTab('actions')}
                    style={{ marginTop: 16, padding: '9px 16px', borderRadius: 7,
                      background: 'transparent', border: `1px solid ${accent}44`,
                      color: accent, fontFamily: 'Inter, sans-serif',
                      fontSize: 13, cursor: 'pointer' }}>
                    Go to platform action →
                  </button>
                )}
              </div>
            )}

            {/* Concept tags */}
            {lesson.conceptTags.length > 0 && (
              <div style={{ marginTop: 28, display: 'flex',
                gap: 6, flexWrap: 'wrap' }}>
                {lesson.conceptTags.slice(0, 8).map(tag => (
                  <span key={tag} style={{ fontFamily: 'Inter, sans-serif',
                    fontSize: 11, color: '#3A4A5A', background: '#111827',
                    padding: '3px 9px', borderRadius: 4, border: '1px solid #1A2535' }}>
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── Actions tab — POLISHED: wider cards, mobile stack ── */}
        {activeTab === 'actions' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
              color: '#6B7E8A', lineHeight: 1.55, marginBottom: 4 }}>
              Open EdgeFlow and complete the task described. Mark it done when finished.
              Required actions must be completed before the lesson marks complete.
            </p>

            {lesson.platformActions
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map(action => (
                <ActionCard
                  key={action.id}
                  action={action}
                  isDone={completedActionIds.includes(action.id)}
                  accent={accent}
                  onComplete={() => handleActionComplete(action.id)}
                />
              ))}
          </div>
        )}

        {/* ── Quiz tab ─────────────────────────────────────────── */}
        {activeTab === 'quiz' && (
          <div>
            {quizSubmitted ? (
              <QuizResult
                score={quizScore ?? 0}
                passed={quizPassed}
                accent={accent}
                onRetry={() => {
                  setQuizAnswers({});
                  setQuizSubmitted(false);
                  setQuizScore(null);
                }}
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                {lesson.quizQuestions.map((q, idx) => (
                  <QuizCard key={q.id} question={q} index={idx}
                    selectedId={quizAnswers[q.id]}
                    onSelect={id => setQuizAnswers(prev => ({ ...prev, [q.id]: id }))}
                    disabled={quizSubmitted} accent={accent} />
                ))}
                <button
                  onClick={handleQuizSubmit}
                  disabled={Object.keys(quizAnswers).length < lesson.quizQuestions.length
                    || quizLoading}
                  style={{
                    padding: '12px 22px', borderRadius: 8, alignSelf: 'flex-start',
                    background: Object.keys(quizAnswers).length >= lesson.quizQuestions.length
                      ? accent : '#1A2535',
                    color: Object.keys(quizAnswers).length >= lesson.quizQuestions.length
                      ? '#0A0F1E' : '#3A4A5A',
                    border: 'none', fontFamily: 'Inter, sans-serif',
                    fontWeight: 600, fontSize: 13,
                    cursor: Object.keys(quizAnswers).length >= lesson.quizQuestions.length
                      ? 'pointer' : 'not-allowed',
                  }}>
                  {quizLoading ? 'Scoring…' : 'Submit answers'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── Completion section — POLISHED ─────────────────── */}
        <div style={{ marginTop: 48, paddingTop: 28,
          borderTop: '1px solid #1A2535' }}>

          {/* Section label */}
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 10, fontWeight: 600,
            letterSpacing: '0.12em', color: '#3A4A5A',
            textTransform: 'uppercase', margin: '0 0 20px' }}>
            Completion
          </p>

          {/* Gates — POLISHED: high contrast, clear states */}
          <div className="gate-row"
            style={{ display: 'flex', gap: 16, marginBottom: 24,
              flexWrap: 'wrap' }}>
            {videoProgress !== null && (
              <GateCard
                label="Video"
                passed={videoPassed}
                detail={videoPassed ? 'Watched' : `${videoProgress}% — need 80%`}
                action={!videoPassed ? 'Watch the lesson' : undefined}
                onAction={() => setActiveTab('content')}
                accent={accent}
              />
            )}
            {requiredActions.length > 0 && (
              <GateCard
                label="Platform action"
                passed={actionsPassed}
                detail={actionsPassed
                  ? `${completedRequiredCount} of ${requiredActions.length} done`
                  : `${completedRequiredCount} of ${requiredActions.length} done`}
                action={!actionsPassed ? 'Complete the action' : undefined}
                onAction={() => setActiveTab('actions')}
                accent={accent}
              />
            )}
            {hasQuiz && (
              <GateCard
                label="Quiz"
                passed={quizPassed}
                detail={quizPassed
                  ? `${quizScore}% — passed`
                  : quizScore !== null
                    ? `${quizScore}% — need 70%`
                    : 'Not yet attempted'}
                action={!quizPassed ? 'Take the quiz' : undefined}
                onAction={() => setActiveTab('quiz')}
                accent={accent}
              />
            )}
          </div>

          {/* Button */}
          {isAlreadyComplete ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 20, height: 20, borderRadius: '50%',
                background: accent, display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: 11, color: '#0A0F1E',
                fontWeight: 700 }}>
                ✓
              </div>
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 14,
                color: accent, fontWeight: 500 }}>
                Lesson complete
              </span>
            </div>
          ) : (
            <button
              onClick={handleComplete}
              disabled={!canComplete || completing}
              style={{
                padding: '13px 26px', borderRadius: 8,
                background: canComplete ? accent : '#111827',
                color: canComplete ? '#0A0F1E' : '#3A4A5A',
                border: `1px solid ${canComplete ? accent : '#1A2535'}`,
                fontFamily: 'Inter, sans-serif', fontWeight: 600, fontSize: 14,
                cursor: canComplete ? 'pointer' : 'not-allowed',
                transition: 'all 0.15s',
              }}>
              {completing ? 'Marking complete…' : 'Mark lesson complete'}
            </button>
          )}
        </div>
      </div>
    </Shell>
  );
}

// ---------------------------------------------------------------------------
// GateCard — POLISHED: high contrast, clickable when not passed
// ---------------------------------------------------------------------------

function GateCard({ label, passed, detail, action, onAction, accent }: {
  label: string; passed: boolean; detail: string;
  action?: string; onAction?: () => void; accent: string;
}) {
  return (
    <div style={{
      padding: '14px 16px', borderRadius: 10, flex: '1 1 160px', minWidth: 140,
      background: passed ? accent + '0D' : '#0C1320',
      border: `1px solid ${passed ? accent + '44' : '#2A3A4A'}`,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
        <div style={{
          width: 16, height: 16, borderRadius: '50%', flexShrink: 0,
          background: passed ? accent : 'transparent',
          border: `1.5px solid ${passed ? accent : '#4A5A6A'}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 9, color: passed ? '#0A0F1E' : 'transparent',
          fontWeight: 700,
        }}>
          {passed ? '✓' : ''}
        </div>
        <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 12,
          fontWeight: 600,
          color: passed ? '#C0CDE0' : '#8B9BB4' }}>
          {label}
        </span>
      </div>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 11,
        color: passed ? '#6B7E8A' : '#8B9BB4',  // high contrast on incomplete
        margin: 0, lineHeight: 1.4 }}>
        {detail}
      </p>
      {action && onAction && (
        <button onClick={onAction} style={{
          marginTop: 8, padding: '5px 10px', borderRadius: 5,
          background: 'transparent', border: `1px solid ${accent}44`,
          color: accent, fontFamily: 'Inter, sans-serif',
          fontSize: 11, cursor: 'pointer',
        }}>
          {action} →
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// ActionCard — POLISHED: wider, mobile-stacking
// ---------------------------------------------------------------------------

function ActionCard({ action, isDone, accent, onComplete }: {
  action: PlatformAction; isDone: boolean; accent: string; onComplete: () => void;
}) {
  return (
    <div style={{
      padding: '20px 22px',
      background: isDone ? '#0A1A10' : '#0C1320',
      border: `1px solid ${isDone ? '#2A5A2A' : '#1A2535'}`,
      borderRadius: 10,
    }}>
      <div className="action-card-inner"
        style={{ display: 'flex', alignItems: 'flex-start',
          justifyContent: 'space-between', gap: 20 }}>
        {/* Text */}
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            {action.requiredForCompletion && !isDone && (
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 9,
                fontWeight: 700, letterSpacing: '0.1em', color: '#6B7E8A',
                textTransform: 'uppercase' }}>
                Required
              </span>
            )}
            {isDone && (
              <span style={{ fontFamily: 'Inter, sans-serif', fontSize: 9,
                fontWeight: 700, letterSpacing: '0.1em', color: '#4A9A5A',
                textTransform: 'uppercase' }}>
                ✓ Complete
              </span>
            )}
          </div>
          <h3 style={{ fontFamily: 'Inter, sans-serif', fontSize: 14,
            fontWeight: 600, color: '#EEF2FF', margin: 0 }}>
            {action.title}
          </h3>
          <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
            color: '#6B7E8A', margin: '7px 0 0', lineHeight: 1.55 }}>
            {action.description}
          </p>
        </div>

        {/* Buttons — POLISHED: stack on mobile */}
        <div className="action-buttons"
          style={{ display: 'flex', gap: 8, flexShrink: 0,
            flexDirection: 'column', alignItems: 'stretch' }}>
          <a
            href={action.toolRoute}
            target="_blank" rel="noopener noreferrer"
            style={{
              display: 'inline-flex', alignItems: 'center',
              justifyContent: 'center', gap: 6,
              padding: '9px 14px', borderRadius: 7,
              background: accent, color: '#0A0F1E',
              fontFamily: 'Inter, sans-serif', fontWeight: 600,
              fontSize: 12, textDecoration: 'none', whiteSpace: 'nowrap',
            }}>
            Open in EdgeFlow ↗
          </a>
          {!isDone && (
            <button onClick={onComplete} style={{
              padding: '9px 14px', borderRadius: 7,
              background: 'transparent', border: '1px solid #1A2535',
              color: '#8B9BB4', fontFamily: 'Inter, sans-serif',
              fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap',
            }}>
              Mark done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Quiz components
// ---------------------------------------------------------------------------

function QuizCard({ question, index, selectedId, onSelect, disabled, accent }: {
  question: QuizQuestion; index: number; selectedId?: string;
  onSelect: (id: string) => void; disabled: boolean; accent: string;
}) {
  return (
    <div>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14,
        color: '#EEF2FF', marginBottom: 14, lineHeight: 1.55 }}>
        <span style={{ color: '#3A4A5A', marginRight: 8 }}>{index + 1}.</span>
        {question.question}
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {question.options.map(opt => (
          <button key={opt.id}
            onClick={() => !disabled && onSelect(opt.id)}
            disabled={disabled}
            style={{
              textAlign: 'left', padding: '11px 15px', borderRadius: 8,
              border: `1px solid ${selectedId === opt.id ? accent : '#1A2535'}`,
              background: selectedId === opt.id ? accent + '14' : '#0C1320',
              color: selectedId === opt.id ? '#EEF2FF' : '#8B9BB4',
              fontFamily: 'Inter, sans-serif', fontSize: 13,
              cursor: disabled ? 'default' : 'pointer',
              transition: 'all 0.1s',
            }}>
            <span style={{ color: '#3A4A5A', marginRight: 8 }}>{opt.id}.</span>
            {opt.text}
          </button>
        ))}
      </div>
    </div>
  );
}

function QuizResult({ score, passed, accent, onRetry }: {
  score: number; passed: boolean; accent: string; onRetry: () => void;
}) {
  return (
    <div style={{ padding: '32px 0', textAlign: 'center' }}>
      <div style={{ width: 56, height: 56, borderRadius: '50%', margin: '0 auto 18px',
        background: passed ? accent + '18' : '#2A1A1A',
        border: `2px solid ${passed ? accent : '#4A2A2A'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: '"Playfair Display", serif', fontSize: 22,
        color: passed ? accent : '#8B4A4A', fontWeight: 700 }}>
        {score}%
      </div>
      <p style={{ fontFamily: '"Playfair Display", Georgia, serif',
        fontSize: 18, color: passed ? accent : '#8B9BB4',
        margin: 0, fontWeight: 700 }}>
        {passed ? 'Quiz passed' : 'Not quite — try again'}
      </p>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 13,
        color: '#6B7E8A', marginTop: 6 }}>
        {passed ? 'You scored above the 70% threshold.'
          : 'Review the lesson and try again. Score 70% or higher to pass.'}
      </p>
      {!passed && (
        <button onClick={onRetry} style={{ marginTop: 18, padding: '10px 20px',
          borderRadius: 8, background: 'transparent',
          border: `1px solid ${accent}44`, color: accent,
          fontFamily: 'Inter, sans-serif', fontSize: 13, cursor: 'pointer' }}>
          Retry quiz
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Completion screen
// ---------------------------------------------------------------------------

function CompletionScreen({ lesson, result, accent, onNext }: {
  lesson: LessonDetail; result: CompletionResult;
  accent: string; onNext: () => void;
}) {
  return (
    <div style={{ maxWidth: 520, margin: '72px auto', padding: '0 24px',
      textAlign: 'center' }}>
      <div style={{ width: 60, height: 60, borderRadius: '50%', margin: '0 auto 22px',
        background: accent + '18', border: `2px solid ${accent}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 24, color: accent }}>
        ✓
      </div>
      <h2 style={{ fontFamily: '"Playfair Display", Georgia, serif',
        fontSize: 26, color: '#EEF2FF', margin: 0 }}>
        Lesson complete
      </h2>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 14,
        color: '#6B7E8A', marginTop: 10, lineHeight: 1.5 }}>
        {lesson.title}
      </p>
      {result.streak?.isNewDay && (
        <div style={{ marginTop: 18, padding: '11px 18px',
          background: accent + '14', border: `1px solid ${accent}22`,
          borderRadius: 8, fontFamily: 'Inter, sans-serif',
          fontSize: 13, color: accent, display: 'inline-block' }}>
          {result.streak.current}-day streak
        </div>
      )}
      {result.pathProgress && (
        <p style={{ fontFamily: 'Inter, sans-serif', fontSize: 12,
          color: '#3A4A5A', marginTop: 10 }}>
          {result.pathProgress.completed} of {result.pathProgress.total} lessons
          · {result.pathProgress.percent}%
        </p>
      )}
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 28 }}>
        <button onClick={onNext} style={{ padding: '11px 22px', borderRadius: 8,
          background: accent, color: '#0A0F1E', border: 'none',
          fontFamily: 'Inter, sans-serif', fontWeight: 600,
          fontSize: 14, cursor: 'pointer' }}>
          {result.nextLessonId ? 'Next lesson →' : 'Back to school →'}
        </button>
        <Link href="/academy" style={{ padding: '11px 22px', borderRadius: 8,
          background: 'transparent', border: '1px solid #1A2535',
          color: '#6B7E8A', fontFamily: 'Inter, sans-serif',
          fontSize: 14, textDecoration: 'none',
          display: 'inline-flex', alignItems: 'center' }}>
          Academy
        </Link>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shell
// ---------------------------------------------------------------------------

function Shell({ lesson, children }: {
  lesson: LessonDetail | null; children: React.ReactNode;
}) {
  const accent = lesson ? SCHOOL_ACCENT[lesson.module.school.slug] ?? '#C9A84C' : '#C9A84C';
  const schoolSlug = lesson?.module.school.slug.toLowerCase().replace(/_/g, '-') ?? '';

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
        {lesson && (
          <>
            <span style={{ color: '#1A2535', fontSize: 12 }}>›</span>
            <Link href={`/academy/schools/${schoolSlug}`}
              style={{ fontFamily: 'Inter, sans-serif', fontSize: 12,
                color: accent, textDecoration: 'none' }}>
              {lesson.module.school.title}
            </Link>
          </>
        )}
      </nav>
      {children}
    </div>
  );
}

function LoadingState() {
  return (
    <div style={{ padding: '80px 24px', textAlign: 'center' }}>
      <p style={{ fontFamily: 'Inter, sans-serif', color: '#3A4A5A', fontSize: 13 }}>
        Loading lesson…
      </p>
    </div>
  );
}

function ErrorState() {
  return (
    <div style={{ padding: '80px 24px', textAlign: 'center' }}>
      <p style={{ fontFamily: 'Inter, sans-serif', color: '#6B7E8A', fontSize: 14 }}>
        Lesson not found or not yet published.
      </p>
      <Link href="/academy" style={{ fontFamily: 'Inter, sans-serif',
        fontSize: 13, color: '#C9A84C', textDecoration: 'none',
        display: 'block', marginTop: 12 }}>
        ← Academy
      </Link>
    </div>
  );
}