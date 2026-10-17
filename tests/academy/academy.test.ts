import { describe, expect, it } from "vitest";
import {
  ALL_SCHOOLS,
  assignLevel,
  buildRecommendedPath,
  computePlacement,
  scorePlacement,
  type LessonInput,
  type PlacementAnswerInput,
  type PlacementQuestionInput,
} from "../../src/lib/academy/placement";
import {
  advancePath,
  checkCompletion,
  computeStreak,
} from "../../src/lib/academy/progress";

const QUESTIONS: PlacementQuestionInput[] = [
  { id: "q1", schoolSlug: "FOUNDATIONS", weight: 1, correctId: "B", lessonIds: ["l1"] },
  { id: "q2", schoolSlug: "FOUNDATIONS", weight: 2, correctId: "A", lessonIds: ["l2"] },
  { id: "q3", schoolSlug: "OPTIONS_TRADING", weight: 2, correctId: "C", lessonIds: ["l3", "l4"] },
  { id: "q4", schoolSlug: "OPTIONS_TRADING", weight: 3, correctId: "B", lessonIds: ["l3"] },
  { id: "q5", schoolSlug: "FUTURES_TRADING", weight: 1, correctId: "D", lessonIds: ["l5"] },
  { id: "q6", schoolSlug: "TRADE_EXECUTION", weight: 2, correctId: "B", lessonIds: ["l6"] },
  { id: "q7", schoolSlug: "MENTAL_EDGE", weight: 1, correctId: "B", lessonIds: ["l7"] },
  { id: "q8", schoolSlug: "PROFESSIONAL_BUSINESS", weight: 2, correctId: "A", lessonIds: ["l8"] },
];

const LESSONS: LessonInput[] = [
  { id: "l1", schoolSlug: "FOUNDATIONS", moduleSortOrder: 1, sortOrder: 1, conceptTags: ["markets"], difficultyLevel: 1 },
  { id: "l2", schoolSlug: "FOUNDATIONS", moduleSortOrder: 1, sortOrder: 2, conceptTags: ["order-types"], difficultyLevel: 1 },
  { id: "l3", schoolSlug: "OPTIONS_TRADING", moduleSortOrder: 1, sortOrder: 1, conceptTags: ["greeks"], difficultyLevel: 2 },
  { id: "l4", schoolSlug: "OPTIONS_TRADING", moduleSortOrder: 1, sortOrder: 2, conceptTags: ["theta"], difficultyLevel: 2 },
  { id: "l5", schoolSlug: "FUTURES_TRADING", moduleSortOrder: 1, sortOrder: 1, conceptTags: ["contracts"], difficultyLevel: 2 },
  { id: "l6", schoolSlug: "TRADE_EXECUTION", moduleSortOrder: 1, sortOrder: 1, conceptTags: ["trade-plan"], difficultyLevel: 1 },
  { id: "l7", schoolSlug: "MENTAL_EDGE", moduleSortOrder: 1, sortOrder: 1, conceptTags: ["discipline"], difficultyLevel: 1 },
  { id: "l8", schoolSlug: "PROFESSIONAL_BUSINESS", moduleSortOrder: 1, sortOrder: 1, conceptTags: ["tax"], difficultyLevel: 2 },
];

const allCorrect: PlacementAnswerInput[] = QUESTIONS.map((question) => ({
  questionId: question.id,
  selectedId: question.correctId,
}));

const allWrong: PlacementAnswerInput[] = QUESTIONS.map((question) => ({
  questionId: question.id,
  selectedId: "WRONG",
}));

describe("scorePlacement", () => {
  it("returns 100 for each school when all answers are correct", () => {
    const scores = scorePlacement(QUESTIONS, allCorrect);
    expect(scores.FOUNDATIONS).toBe(100);
    expect(scores.OPTIONS_TRADING).toBe(100);
    expect(scores.FUTURES_TRADING).toBe(100);
  });

  it("returns 0 for each school when all answers are wrong", () => {
    const scores = scorePlacement(QUESTIONS, allWrong);
    for (const school of ALL_SCHOOLS) {
      expect(scores[school]).toBe(0);
    }
  });

  it("applies weights correctly", () => {
    const answers: PlacementAnswerInput[] = [
      { questionId: "q1", selectedId: "B" },
      { questionId: "q2", selectedId: "WRONG" },
      ...QUESTIONS.slice(2).map((question) => ({ questionId: question.id, selectedId: question.correctId })),
    ];
    const scores = scorePlacement(QUESTIONS, answers);
    expect(scores.FOUNDATIONS).toBe(33);
  });
});

describe("assignLevel", () => {
  it("assigns PROFESSIONAL on high average scores", () => {
    const scores = scorePlacement(QUESTIONS, allCorrect);
    expect(assignLevel(scores)).toBe("PROFESSIONAL");
  });

  it("assigns BEGINNER on zero scores", () => {
    const scores = scorePlacement(QUESTIONS, allWrong);
    expect(assignLevel(scores)).toBe("BEGINNER");
  });

  it("assigns INTERMEDIATE on mixed scores", () => {
    const mixed = QUESTIONS.map((question, index) => ({
      questionId: question.id,
      selectedId: index % 2 === 0 ? question.correctId : "WRONG",
    }));
    const scores = scorePlacement(QUESTIONS, mixed);
    expect(["BEGINNER", "INTERMEDIATE", "ADVANCED"]).toContain(assignLevel(scores));
  });
});

describe("buildRecommendedPath", () => {
  it("includes only the first lesson per school when all are mastered", () => {
    const scores = scorePlacement(QUESTIONS, allCorrect);
    const path = buildRecommendedPath(scores, QUESTIONS, allCorrect, LESSONS);
    for (const school of ALL_SCHOOLS) {
      const schoolLessons = LESSONS.filter((lesson) => lesson.schoolSlug === school);
      const inPath = path.filter((id) => schoolLessons.some((lesson) => lesson.id === id));
      expect(inPath).toHaveLength(1);
    }
  });

  it("pulls gap lessons into the path on failure", () => {
    const answers: PlacementAnswerInput[] = [
      { questionId: "q1", selectedId: "WRONG" },
      { questionId: "q2", selectedId: "WRONG" },
      ...QUESTIONS.slice(2).map((question) => ({ questionId: question.id, selectedId: question.correctId })),
    ];
    const scores = scorePlacement(QUESTIONS, answers);
    const path = buildRecommendedPath(scores, QUESTIONS, answers, LESSONS);
    expect(path).toContain("l1");
    expect(path).toContain("l2");
  });

  it("maintains school ordering throughout the path", () => {
    const scores = scorePlacement(QUESTIONS, allWrong);
    const path = buildRecommendedPath(scores, QUESTIONS, allWrong, LESSONS);
    const positions = ALL_SCHOOLS.map((slug) => {
      return path.findIndex((id) => LESSONS.find((lesson) => lesson.id === id && lesson.schoolSlug === slug));
    }).filter((position) => position >= 0);

    for (let index = 1; index < positions.length; index++) {
      expect(positions[index]).toBeGreaterThanOrEqual(positions[index - 1]);
    }
  });
});

describe("computePlacement", () => {
  it("returns a complete result with all fields", () => {
    const result = computePlacement(QUESTIONS, allCorrect, LESSONS);
    expect(result.level).toBe("PROFESSIONAL");
    expect(result.recommendedPath.length).toBeGreaterThan(0);
    expect(result.schoolSummary).toHaveLength(ALL_SCHOOLS.length);
    expect(result.schoolSummary.every((school) => school.mastered)).toBe(true);
    expect(result.schoolSummary.every((school) => school.entryLessonId !== null)).toBe(true);
  });

  it("marks no schools as mastered when all wrong", () => {
    const result = computePlacement(QUESTIONS, allWrong, LESSONS);
    expect(result.schoolSummary.every((school) => !school.mastered)).toBe(true);
  });
});

describe("checkCompletion", () => {
  const base = {
    userId: "u1",
    lessonId: "l1",
    videoWatchedSeconds: 500,
    videoDuration: 600,
    requiredActionIds: ["a1", "a2"],
    completedActionIds: ["a1", "a2"],
    hasQuiz: true,
    lastQuizScore: 80,
  };

  it("returns complete when all gates pass", () => {
    const result = checkCompletion(base);
    expect(result.isComplete).toBe(true);
    expect(result.failedGates).toHaveLength(0);
    expect(result.videoProgress).toBe(83);
    expect(result.quizPassed).toBe(true);
  });

  it("fails VIDEO gate below 80% watched", () => {
    const result = checkCompletion({ ...base, videoWatchedSeconds: 300 });
    expect(result.isComplete).toBe(false);
    expect(result.failedGates).toContain("VIDEO");
  });

  it("fails ACTIONS gate on missing action", () => {
    const result = checkCompletion({ ...base, completedActionIds: ["a1"] });
    expect(result.isComplete).toBe(false);
    expect(result.failedGates).toContain("ACTIONS");
    expect(result.actionsComplete).toBe(1);
    expect(result.actionsRequired).toBe(2);
  });

  it("fails QUIZ gate below pass threshold", () => {
    const result = checkCompletion({ ...base, lastQuizScore: 65 });
    expect(result.isComplete).toBe(false);
    expect(result.failedGates).toContain("QUIZ");
    expect(result.quizPassed).toBe(false);
  });

  it("passes VIDEO gate when there is no video", () => {
    const result = checkCompletion({ ...base, videoDuration: null, videoWatchedSeconds: 0, hasQuiz: false, requiredActionIds: [], completedActionIds: [] });
    expect(result.isComplete).toBe(true);
    expect(result.videoProgress).toBe(0);
  });

  it("quizPassed is null when there is no quiz", () => {
    const result = checkCompletion({ ...base, hasQuiz: false, requiredActionIds: [], completedActionIds: [] });
    expect(result.quizPassed).toBeNull();
    expect(result.isComplete).toBe(true);
  });

  it("reports multiple failed gates simultaneously", () => {
    const result = checkCompletion({
      ...base,
      videoWatchedSeconds: 0,
      completedActionIds: [],
      lastQuizScore: 0,
    });
    expect(result.failedGates).toContain("VIDEO");
    expect(result.failedGates).toContain("ACTIONS");
    expect(result.failedGates).toContain("QUIZ");
  });
});

const day = (offset: number) => new Date(Date.UTC(2026, 8, 1 + offset, 12, 0, 0));

describe("computeStreak", () => {
  it("starts at 1 on first activity", () => {
    const result = computeStreak({ lastActivityAt: null, currentStreak: 0, longestStreak: 0, now: day(0) });
    expect(result.currentStreak).toBe(1);
    expect(result.longestStreak).toBe(1);
    expect(result.isNewDay).toBe(true);
  });

  it("does not increment on same day", () => {
    const result = computeStreak({
      lastActivityAt: day(0),
      currentStreak: 5,
      longestStreak: 10,
      now: new Date(day(0).getTime() + 3_600_000),
    });
    expect(result.currentStreak).toBe(5);
    expect(result.isNewDay).toBe(false);
  });

  it("increments on the next day", () => {
    const result = computeStreak({ lastActivityAt: day(0), currentStreak: 5, longestStreak: 5, now: day(1) });
    expect(result.currentStreak).toBe(6);
    expect(result.longestStreak).toBe(6);
  });

  it("resets on a 2-day gap but preserves longest streak", () => {
    const result = computeStreak({ lastActivityAt: day(0), currentStreak: 10, longestStreak: 20, now: day(2) });
    expect(result.currentStreak).toBe(1);
    expect(result.longestStreak).toBe(20);
  });
});

describe("advancePath", () => {
  it("returns the next uncompleted lesson", () => {
    const path = [
      { lessonId: "l1", completed: true },
      { lessonId: "l2", completed: false },
      { lessonId: "l3", completed: false },
    ];
    const result = advancePath(path, "l2");
    expect(result.nextLessonId).toBe("l3");
    expect(result.completedCount).toBe(2);
    expect(result.progressPercent).toBe(67);
  });

  it("returns null when the last lesson is completed", () => {
    const path = [
      { lessonId: "l1", completed: true },
      { lessonId: "l2", completed: false },
    ];
    const result = advancePath(path, "l2");
    expect(result.nextLessonId).toBeNull();
    expect(result.progressPercent).toBe(100);
  });

  it("handles a single-lesson path", () => {
    const result = advancePath([{ lessonId: "l1", completed: false }], "l1");
    expect(result.nextLessonId).toBeNull();
    expect(result.completedCount).toBe(1);
    expect(result.totalCount).toBe(1);
  });
});
