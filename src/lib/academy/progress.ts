export interface LessonCompletionInput {
  userId: string;
  lessonId: string;
  videoWatchedSeconds: number;
  videoDuration: number | null;
  requiredActionIds: string[];
  completedActionIds: string[];
  hasQuiz: boolean;
  lastQuizScore: number | null;
  quizPassThreshold?: number;
}

export type CompletionGate = "VIDEO" | "ACTIONS" | "QUIZ";

export interface CompletionCheck {
  isComplete: boolean;
  failedGates: CompletionGate[];
  videoProgress: number;
  actionsComplete: number;
  actionsRequired: number;
  quizPassed: boolean | null;
}

const VIDEO_COMPLETION_THRESHOLD = 0.8;
const QUIZ_PASS_DEFAULT = 70;

export function checkCompletion(input: LessonCompletionInput): CompletionCheck {
  const failedGates: CompletionGate[] = [];

  let videoProgress = 0;
  let videoPassed = true;
  if (input.videoDuration && input.videoDuration > 0) {
    videoProgress = Math.min(100, Math.round((input.videoWatchedSeconds / input.videoDuration) * 100));
    videoPassed = input.videoWatchedSeconds / input.videoDuration >= VIDEO_COMPLETION_THRESHOLD;
    if (!videoPassed) failedGates.push("VIDEO");
  }

  const required = new Set(input.requiredActionIds);
  const completed = new Set(input.completedActionIds);
  const actionsComplete = [...required].filter((id) => completed.has(id)).length;
  const actionsPassed = actionsComplete >= required.size;
  if (!actionsPassed) failedGates.push("ACTIONS");

  let quizPassed: boolean | null = null;
  if (input.hasQuiz) {
    const threshold = input.quizPassThreshold ?? QUIZ_PASS_DEFAULT;
    quizPassed = input.lastQuizScore !== null && input.lastQuizScore >= threshold;
    if (!quizPassed) failedGates.push("QUIZ");
  }

  return {
    isComplete: failedGates.length === 0,
    failedGates,
    videoProgress,
    actionsComplete,
    actionsRequired: required.size,
    quizPassed,
  };
}

export interface StreakInput {
  lastActivityAt: Date | null;
  currentStreak: number;
  longestStreak: number;
  now: Date;
}

export interface StreakResult {
  currentStreak: number;
  longestStreak: number;
  isNewDay: boolean;
}

export function computeStreak(input: StreakInput): StreakResult {
  const { lastActivityAt, currentStreak, longestStreak, now } = input;

  if (!lastActivityAt) {
    return { currentStreak: 1, longestStreak: Math.max(longestStreak, 1), isNewDay: true };
  }

  const lastDay = utcDayNumber(lastActivityAt);
  const today = utcDayNumber(now);
  const gap = today - lastDay;

  if (gap === 0) {
    return { currentStreak, longestStreak, isNewDay: false };
  }

  if (gap === 1) {
    const next = currentStreak + 1;
    return { currentStreak: next, longestStreak: Math.max(longestStreak, next), isNewDay: true };
  }

  return { currentStreak: 1, longestStreak, isNewDay: true };
}

function utcDayNumber(date: Date): number {
  return Math.floor(date.getTime() / 86_400_000);
}

export interface PathAdvancement {
  nextLessonId: string | null;
  completedCount: number;
  totalCount: number;
  progressPercent: number;
}

export function advancePath(
  activePath: Array<{ lessonId: string; completed: boolean }>,
  justCompletedLessonId: string,
): PathAdvancement {
  const updated = activePath.map((item) =>
    item.lessonId === justCompletedLessonId ? { ...item, completed: true } : item,
  );

  const completedCount = updated.filter((item) => item.completed).length;
  const totalCount = updated.length;
  const nextLessonId = updated.find((item) => !item.completed)?.lessonId ?? null;

  return {
    nextLessonId,
    completedCount,
    totalCount,
    progressPercent: totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0,
  };
}
