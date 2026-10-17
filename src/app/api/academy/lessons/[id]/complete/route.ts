import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { advancePath, checkCompletion, computeStreak } from "@/lib/academy/progress";
import { prisma } from "@/lib/db/client";

const db = prisma as any;

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: lessonId } = await params;
  const body = await req.json().catch(() => ({}));

  const [lesson, progress, enrollment] = await Promise.all([
    db.academyLesson.findUnique({
      where: { id: lessonId },
      include: {
        platformActions: { where: { requiredForCompletion: true }, select: { id: true } },
        quizQuestions: { select: { id: true } },
      },
    }),
    db.lessonProgress.findUnique({
      where: { userId_lessonId: { userId, lessonId } },
    }),
    db.academyEnrollment.findUnique({ where: { userId } }),
  ]);

  if (!lesson) return NextResponse.json({ error: "Lesson not found" }, { status: 404 });

  const completionCheck = checkCompletion({
    userId,
    lessonId,
    videoWatchedSeconds: body.videoWatchedSeconds ?? progress?.videoWatchedSeconds ?? 0,
    videoDuration: lesson.videoDuration,
    requiredActionIds: lesson.platformActions.map((action: any) => action.id),
    completedActionIds: progress?.actionsCompleted ?? [],
    hasQuiz: lesson.quizQuestions.length > 0,
    lastQuizScore: body.quizScore ?? progress?.lastQuizScore ?? null,
  });

  if (!completionCheck.isComplete) {
    return NextResponse.json({ complete: false, gates: completionCheck });
  }

  const now = new Date();
  const streak = computeStreak({
    lastActivityAt: enrollment?.lastActivityAt ?? null,
    currentStreak: enrollment?.currentStreak ?? 0,
    longestStreak: enrollment?.longestStreak ?? 0,
    now,
  });

  const activePath = (enrollment?.activePath as Array<{ lessonId: string; completed: boolean }>) ?? [];
  const updatedPath = activePath.map((item) =>
    item.lessonId === lessonId ? { ...item, completed: true } : item,
  );
  const advancement = advancePath(activePath, lessonId);
  const alreadyCompleted = progress?.status === "COMPLETED";

  await db.$transaction([
    db.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId } },
      update: { status: "COMPLETED", completedAt: now, lastQuizScore: body.quizScore ?? undefined },
      create: { userId, lessonId, status: "COMPLETED", completedAt: now, startedAt: now },
    }),
    db.academyEnrollment.upsert({
      where: { userId },
      update: {
        totalLessonsCompleted: alreadyCompleted ? undefined : { increment: 1 },
        currentStreak: streak.currentStreak,
        longestStreak: streak.longestStreak,
        lastActivityAt: now,
        activePath: updatedPath,
        currentLessonId: advancement.nextLessonId,
      },
      create: {
        userId,
        totalLessonsCompleted: 1,
        currentStreak: streak.currentStreak,
        longestStreak: streak.longestStreak,
        lastActivityAt: now,
        activePath: updatedPath,
        currentLessonId: advancement.nextLessonId,
      },
    }),
  ]);

  return NextResponse.json({
    complete: true,
    nextLessonId: advancement.nextLessonId,
    pathProgress: {
      completed: advancement.completedCount,
      total: advancement.totalCount,
      percent: advancement.progressPercent,
    },
    streak: { current: streak.currentStreak, isNewDay: streak.isNewDay },
  });
}
