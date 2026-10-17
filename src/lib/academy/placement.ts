export type SchoolSlug =
  | "FOUNDATIONS"
  | "OPTIONS_TRADING"
  | "FUTURES_TRADING"
  | "TRADE_EXECUTION"
  | "MENTAL_EDGE"
  | "PROFESSIONAL_BUSINESS";

export type PlacementLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "PROFESSIONAL";

export const ALL_SCHOOLS: SchoolSlug[] = [
  "FOUNDATIONS",
  "OPTIONS_TRADING",
  "FUTURES_TRADING",
  "TRADE_EXECUTION",
  "MENTAL_EDGE",
  "PROFESSIONAL_BUSINESS",
];

export interface PlacementQuestionInput {
  id: string;
  schoolSlug: SchoolSlug;
  weight: number;
  correctId: string;
  lessonIds: string[];
}

export interface PlacementAnswerInput {
  questionId: string;
  selectedId: string;
}

export interface LessonInput {
  id: string;
  schoolSlug: SchoolSlug;
  sortOrder: number;
  moduleSortOrder: number;
  conceptTags: string[];
  difficultyLevel: number;
}

export type SchoolScores = Record<SchoolSlug, number>;

export interface PlacementResult {
  level: PlacementLevel;
  schoolScores: SchoolScores;
  recommendedPath: string[];
  schoolSummary: Array<{
    schoolSlug: SchoolSlug;
    score: number;
    mastered: boolean;
    entryLessonId: string | null;
  }>;
}

const MASTERY_THRESHOLD = 80;

const LEVEL_THRESHOLDS: Array<{ level: PlacementLevel; minAvg: number }> = [
  { level: "PROFESSIONAL", minAvg: 85 },
  { level: "ADVANCED", minAvg: 65 },
  { level: "INTERMEDIATE", minAvg: 40 },
  { level: "BEGINNER", minAvg: 0 },
];

export function scorePlacement(
  questions: PlacementQuestionInput[],
  answers: PlacementAnswerInput[],
): SchoolScores {
  const answerMap = new Map(answers.map((answer) => [answer.questionId, answer.selectedId]));

  const schoolTotals = new Map<SchoolSlug, { earned: number; possible: number }>();
  for (const school of ALL_SCHOOLS) {
    schoolTotals.set(school, { earned: 0, possible: 0 });
  }

  for (const question of questions) {
    const totals = schoolTotals.get(question.schoolSlug)!;
    totals.possible += question.weight;
    if (answerMap.get(question.id) === question.correctId) {
      totals.earned += question.weight;
    }
  }

  const scores = {} as SchoolScores;
  for (const school of ALL_SCHOOLS) {
    const { earned, possible } = schoolTotals.get(school)!;
    scores[school] = possible > 0 ? Math.round((earned / possible) * 100) : 0;
  }

  return scores;
}

export function assignLevel(schoolScores: SchoolScores): PlacementLevel {
  const average = Object.values(schoolScores).reduce((sum, score) => sum + score, 0) / ALL_SCHOOLS.length;

  for (const { level, minAvg } of LEVEL_THRESHOLDS) {
    if (average >= minAvg) return level;
  }
  return "BEGINNER";
}

export function buildRecommendedPath(
  schoolScores: SchoolScores,
  questions: PlacementQuestionInput[],
  answers: PlacementAnswerInput[],
  lessons: LessonInput[],
): string[] {
  const answerMap = new Map(answers.map((answer) => [answer.questionId, answer.selectedId]));
  const gapLessonIds = new Set<string>();

  for (const question of questions) {
    if (answerMap.get(question.id) !== question.correctId) {
      for (const lessonId of question.lessonIds) gapLessonIds.add(lessonId);
    }
  }

  const sortedLessons = [...lessons].sort((a, b) => {
    if (a.schoolSlug !== b.schoolSlug) {
      return ALL_SCHOOLS.indexOf(a.schoolSlug) - ALL_SCHOOLS.indexOf(b.schoolSlug);
    }
    if (a.moduleSortOrder !== b.moduleSortOrder) {
      return a.moduleSortOrder - b.moduleSortOrder;
    }
    return a.sortOrder - b.sortOrder;
  });

  const bySchool = new Map<SchoolSlug, LessonInput[]>();
  for (const lesson of sortedLessons) {
    const bucket = bySchool.get(lesson.schoolSlug) ?? [];
    bucket.push(lesson);
    bySchool.set(lesson.schoolSlug, bucket);
  }

  const path: string[] = [];

  for (const schoolSlug of ALL_SCHOOLS) {
    const schoolLessons = bySchool.get(schoolSlug) ?? [];
    if (schoolLessons.length === 0) continue;

    const mastered = schoolScores[schoolSlug] >= MASTERY_THRESHOLD;
    if (mastered) {
      path.push(schoolLessons[0].id);
      continue;
    }

    const firstGapIndex = schoolLessons.findIndex((lesson) => gapLessonIds.has(lesson.id));
    const entryIndex = firstGapIndex >= 0 ? firstGapIndex : 0;

    if (entryIndex > 0 && !path.includes(schoolLessons[0].id)) {
      path.push(schoolLessons[0].id);
    }

    for (const lesson of schoolLessons.slice(entryIndex)) {
      if (!path.includes(lesson.id)) path.push(lesson.id);
    }
  }

  return path;
}

export function computePlacement(
  questions: PlacementQuestionInput[],
  answers: PlacementAnswerInput[],
  lessons: LessonInput[],
): PlacementResult {
  const schoolScores = scorePlacement(questions, answers);
  const level = assignLevel(schoolScores);
  const recommendedPath = buildRecommendedPath(schoolScores, questions, answers, lessons);

  const bySchool = new Map<SchoolSlug, LessonInput[]>();
  for (const lesson of lessons) {
    const bucket = bySchool.get(lesson.schoolSlug) ?? [];
    bucket.push(lesson);
    bySchool.set(lesson.schoolSlug, bucket);
  }

  const schoolSummary = ALL_SCHOOLS.map((schoolSlug) => {
    const score = schoolScores[schoolSlug];
    const mastered = score >= MASTERY_THRESHOLD;
    const schoolLessons = (bySchool.get(schoolSlug) ?? []).sort(
      (a, b) => a.moduleSortOrder - b.moduleSortOrder || a.sortOrder - b.sortOrder,
    );
    const entryLessonId = recommendedPath.find((id) => schoolLessons.some((lesson) => lesson.id === id)) ?? null;
    return { schoolSlug, score, mastered, entryLessonId };
  });

  return { level, schoolScores, recommendedPath, schoolSummary };
}
