import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { computePlacement } from "@/lib/academy/placement";
import { prisma } from "@/lib/db/client";

const db = prisma as any;

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const attempt = await db.placementAttempt.findUnique({
    where: { userId },
    include: { answers: true },
  });

  if (!attempt) return NextResponse.json({ placed: false });

  return NextResponse.json({
    placed: true,
    level: attempt.level,
    schoolScores: attempt.schoolScores,
    recommendedPath: attempt.recommendedPath,
    pathAccepted: attempt.pathAccepted,
  });
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!Array.isArray(body?.answers)) {
    return NextResponse.json({ error: "answers array is required" }, { status: 400 });
  }

  const [questions, lessons] = await Promise.all([
    db.placementQuestion.findMany({
      include: { lessons: { select: { lessonId: true } } },
    }),
    db.academyLesson.findMany({
      where: { isPublished: true },
      select: {
        id: true,
        sortOrder: true,
        conceptTags: true,
        difficultyLevel: true,
        module: { select: { sortOrder: true, school: { select: { slug: true } } } },
      },
    }),
  ]);

  const result = computePlacement(
    questions.map((question: any) => ({
      id: question.id,
      schoolSlug: question.schoolSlug,
      weight: question.weight,
      correctId: question.correctId,
      lessonIds: question.lessons.map((lesson: any) => lesson.lessonId),
    })),
    body.answers,
    lessons.map((lesson: any) => ({
      id: lesson.id,
      schoolSlug: lesson.module.school.slug,
      moduleSortOrder: lesson.module.sortOrder,
      sortOrder: lesson.sortOrder,
      conceptTags: lesson.conceptTags,
      difficultyLevel: lesson.difficultyLevel,
    })),
  );

  const attempt = await db.placementAttempt.upsert({
    where: { userId },
    update: {
      level: result.level,
      schoolScores: result.schoolScores,
      recommendedPath: result.recommendedPath,
      pathAccepted: false,
    },
    create: {
      userId,
      level: result.level,
      schoolScores: result.schoolScores,
      recommendedPath: result.recommendedPath,
    },
  });

  await db.placementAnswer.deleteMany({ where: { attemptId: attempt.id } });
  await db.placementAnswer.createMany({
    data: body.answers.map((answer: { questionId: string; selectedId: string }) => {
      const question = questions.find((item: any) => item.id === answer.questionId);
      return {
        attemptId: attempt.id,
        questionId: answer.questionId,
        selectedId: answer.selectedId,
        isCorrect: question?.correctId === answer.selectedId,
      };
    }),
  });

  const activePath = result.recommendedPath.map((lessonId) => ({ lessonId, completed: false }));
  await db.academyEnrollment.upsert({
    where: { userId },
    update: { activePath, currentLessonId: result.recommendedPath[0] ?? null },
    create: { userId, activePath, currentLessonId: result.recommendedPath[0] ?? null },
  });

  return NextResponse.json({ ...result, attemptId: attempt.id });
}
