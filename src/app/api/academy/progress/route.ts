import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";

const db = prisma as any;

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [enrollment, placement, lessonProgress] = await Promise.all([
    db.academyEnrollment.findUnique({ where: { userId } }),
    db.placementAttempt.findUnique({
      where: { userId },
      select: { level: true, schoolScores: true },
    }),
    db.lessonProgress.findMany({
      where: { userId },
      select: {
        lessonId: true,
        status: true,
        completedAt: true,
        lastQuizScore: true,
        videoWatchedSeconds: true,
      },
    }),
  ]);

  return NextResponse.json({
    enrolled: Boolean(enrollment),
    placement: placement ?? null,
    stats: {
      totalCompleted: enrollment?.totalLessonsCompleted ?? 0,
      totalMinutesWatched: enrollment?.totalMinutesWatched ?? 0,
      currentStreak: enrollment?.currentStreak ?? 0,
      longestStreak: enrollment?.longestStreak ?? 0,
    },
    activePath: enrollment?.activePath ?? [],
    currentLessonId: enrollment?.currentLessonId ?? null,
    lessonProgress: Object.fromEntries(lessonProgress.map((progress: any) => [progress.lessonId, progress])),
  });
}
