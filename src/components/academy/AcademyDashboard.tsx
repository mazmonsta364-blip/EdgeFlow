"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Check, GraduationCap, Play, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  academyPublishingSequence,
  academySchools,
  getAcademyLessons,
  getAcademyTotals,
  type AcademyLesson,
} from "@/lib/academy/curriculum";

const STORAGE_KEY = "edgeflow-academy-progress-v1";

type Progress = Record<string, { completed: boolean; answer?: string }>;

function loadProgress(): Progress {
  if (typeof window === "undefined") return {};
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveProgress(progress: Progress) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

function lessonComplete(progress: Progress, lessonId: string) {
  return progress[lessonId]?.completed === true;
}

function levelTone(level: AcademyLesson["level"]) {
  if (level === "Foundation") return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
  if (level === "Applied") return "border-sky-500/30 bg-sky-500/10 text-sky-300";
  return "border-amber-500/30 bg-amber-500/10 text-amber-300";
}

export function AcademyDashboard() {
  const totals = getAcademyTotals();
  const lessons = useMemo(() => getAcademyLessons(), []);
  const firstLesson = lessons[0];
  const [selectedLessonId, setSelectedLessonId] = useState(firstLesson.id);
  const [progress, setProgress] = useState<Progress>({});

  useEffect(() => {
    setProgress(loadProgress());
  }, []);

  const selectedLesson = lessons.find((lesson) => lesson.id === selectedLessonId) ?? firstLesson;
  const completedCount = lessons.filter((lesson) => lessonComplete(progress, lesson.id)).length;
  const completedPct = Math.round((completedCount / Math.max(1, lessons.length)) * 100);
  const selectedAnswer = progress[selectedLesson.id]?.answer;
  const selectedCorrect = selectedAnswer === selectedLesson.checkpoint.answer;

  function chooseAnswer(answer: string) {
    const next = {
      ...progress,
      [selectedLesson.id]: {
        completed: answer === selectedLesson.checkpoint.answer,
        answer,
      },
    };
    setProgress(next);
    saveProgress(next);
  }

  function markComplete() {
    const next = {
      ...progress,
      [selectedLesson.id]: {
        completed: true,
        answer: progress[selectedLesson.id]?.answer,
      },
    };
    setProgress(next);
    saveProgress(next);
  }

  function resetProgress() {
    setProgress({});
    window.localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <main className="min-h-screen bg-[#081020] p-6 text-white">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-400">EdgeFlow Academy</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">Learn inside the trading workflow.</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-400">
              Structured options, discipline, tax, and money lessons that hand traders back into the tools they use every day.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/terminal"
              className="inline-flex items-center gap-2 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-neutral-300 transition hover:border-emerald-500/50 hover:text-white"
            >
              <Play size={15} />
              Terminal
            </Link>
            <button
              type="button"
              onClick={resetProgress}
              className="inline-flex items-center gap-2 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 text-sm text-neutral-300 transition hover:border-neutral-600 hover:text-white"
            >
              <RotateCcw size={15} />
              Reset
            </button>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-4">
          <Metric label="Schools" value={String(totals.schools)} />
          <Metric label="Modules" value={String(totals.modules)} />
          <Metric label="Lessons" value={String(totals.lessons)} detail={`${totals.wiredLessons} wired now`} />
          <Metric label="Progress" value={`${completedPct}%`} detail={`${completedCount}/${lessons.length} complete`} tone="good" />
        </section>

        <section className="rounded-xl border border-amber-900/40 bg-amber-950/20 p-4">
          <h2 className="text-sm font-semibold text-amber-100">Publishing sequence</h2>
          <div className="mt-3 grid gap-2 md:grid-cols-4">
            {academyPublishingSequence.map((step, index) => (
              <div key={step} className="rounded-lg border border-amber-900/30 bg-black/20 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-400">Step {index + 1}</p>
                <p className="mt-1 text-xs leading-5 text-amber-100/90">{step}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
          <div className="space-y-4">
            {academySchools.map((school) => {
              const schoolLessons = school.modules.flatMap((module) => module.lessons);
              const complete = schoolLessons.filter((lesson) => lessonComplete(progress, lesson.id)).length;
              return (
                <section key={school.id} className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-500">{school.eyebrow}</p>
                      <h2 className="mt-1 text-base font-semibold text-white">{school.title}</h2>
                      <p className="mt-1 text-xs leading-5 text-neutral-500">{school.description}</p>
                      {school.reviewNote && <p className="mt-2 text-xs leading-5 text-amber-300">{school.reviewNote}</p>}
                    </div>
                    <span className="rounded-md border border-neutral-800 px-2 py-1 text-xs tabular-nums text-neutral-400">
                      {complete}/{school.plannedLessons}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {school.modules.length === 0 && (
                      <div className="rounded-lg border border-dashed border-neutral-800 bg-black/20 p-3">
                        <p className="text-sm text-neutral-300">{school.plannedModules} modules planned</p>
                        <p className="mt-1 text-xs text-neutral-500">Lesson seed is wired separately and will appear here when mapped into the UI data.</p>
                      </div>
                    )}
                    {school.modules.map((module) => (
                      <div key={module.id} className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold text-neutral-300">{module.title}</p>
                            {module.publishNote && <p className="mt-0.5 text-[11px] text-amber-300">{module.publishNote}</p>}
                          </div>
                          <span className="text-[11px] text-neutral-600">{module.lessons.length}</span>
                        </div>
                        {module.lessons.map((lesson) => {
                          const selected = lesson.id === selectedLesson.id;
                          const done = lessonComplete(progress, lesson.id);
                          return (
                            <button
                              key={lesson.id}
                              type="button"
                              onClick={() => setSelectedLessonId(lesson.id)}
                              className={`w-full rounded-lg border p-3 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                                selected ? "border-emerald-500/50 bg-emerald-500/10" : "border-neutral-800 bg-black/20 hover:border-neutral-700"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <p className="text-sm font-medium text-neutral-100">{lesson.title}</p>
                                  <p className="mt-1 text-xs text-neutral-500">{lesson.durationMinutes} min · {lesson.level}</p>
                                </div>
                                <span
                                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                    done ? "border-emerald-400 bg-emerald-400 text-black" : "border-neutral-700 text-neutral-600"
                                  }`}
                                >
                                  {done ? <Check size={13} /> : null}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>

          <article className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-800 pb-5">
              <div>
                <span className={`inline-flex rounded-md border px-2 py-1 text-xs ${levelTone(selectedLesson.level)}`}>
                  {selectedLesson.level}
                </span>
                <h2 className="mt-3 text-2xl font-semibold text-white">{selectedLesson.title}</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-400">{selectedLesson.outcome}</p>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-neutral-800 bg-black/20 px-3 py-2 text-sm text-neutral-400">
                <BookOpen size={15} />
                {selectedLesson.durationMinutes} min
              </div>
            </div>

            <div className="space-y-4 py-5">
              {selectedLesson.body.map((paragraph) => (
                <p key={paragraph} className="text-sm leading-7 text-neutral-300">
                  {paragraph}
                </p>
              ))}
            </div>

            <section className="rounded-xl border border-neutral-800 bg-black/20 p-4">
              <div className="flex items-center gap-2">
                <GraduationCap size={17} className="text-emerald-300" />
                <h3 className="text-sm font-semibold text-white">Checkpoint</h3>
              </div>
              <p className="mt-3 text-sm text-neutral-300">{selectedLesson.checkpoint.prompt}</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {selectedLesson.checkpoint.choices.map((choice) => {
                  const picked = selectedAnswer === choice;
                  const correctChoice = choice === selectedLesson.checkpoint.answer;
                  return (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => chooseAnswer(choice)}
                      className={`rounded-lg border px-3 py-2 text-left text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        picked && correctChoice
                          ? "border-emerald-400 bg-emerald-400/10 text-emerald-200"
                          : picked
                            ? "border-rose-400 bg-rose-400/10 text-rose-200"
                            : "border-neutral-800 bg-neutral-950/40 text-neutral-300 hover:border-neutral-700"
                      }`}
                    >
                      {choice}
                    </button>
                  );
                })}
              </div>
              {selectedAnswer && (
                <p className={`mt-3 text-sm ${selectedCorrect ? "text-emerald-300" : "text-rose-300"}`}>
                  {selectedCorrect ? "Correct. Lesson marked complete." : "Not quite. Try again before moving on."}
                </p>
              )}
            </section>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={markComplete}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-neutral-950 transition hover:bg-emerald-300"
              >
                <Check size={16} />
                Mark Complete
              </button>
              {selectedLesson.toolHref && selectedLesson.toolLabel && (
                <Link
                  href={selectedLesson.toolHref}
                  className="inline-flex items-center gap-2 rounded-lg border border-neutral-800 px-4 py-2 text-sm font-semibold text-neutral-200 transition hover:border-emerald-500/50 hover:text-white"
                >
                  {selectedLesson.toolLabel}
                  <ArrowRight size={16} />
                </Link>
              )}
            </div>
          </article>
        </section>
      </div>
    </main>
  );
}

function Metric({
  label,
  value,
  detail,
  tone = "neutral",
}: {
  label: string;
  value: string;
  detail?: string;
  tone?: "good" | "neutral";
}) {
  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
      <p className="text-xs uppercase tracking-wide text-neutral-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${tone === "good" ? "text-emerald-400" : "text-white"}`}>{value}</p>
      {detail && <p className="mt-1 text-xs text-neutral-500">{detail}</p>}
    </div>
  );
}
