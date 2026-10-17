import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";

const db = prisma as any;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  const lesson = await db.academyLesson.findUnique({
    where: { id },
    include: {
      platformActions: { orderBy: { sortOrder: "asc" } },
      quizQuestions: {
        orderBy: { sortOrder: "asc" },
        select: { id: true, question: true, options: true, points: true },
      },
      module: {
        include: {
          school: { select: { slug: true, title: true } },
        },
      },
    },
  });

  if (!lesson) {
    return NextResponse.json({ error: "Lesson not available" }, { status: 404 });
  }

  if (lesson.isPublished && lesson.module.school.slug === "PROFESSIONAL_BUSINESS" && !lesson.reviewApproved) {
    return NextResponse.json(
      { error: "This lesson is pending professional review and is not yet available." },
      { status: 403 },
    );
  }

  const progress = await db.lessonProgress.findUnique({
    where: { userId_lessonId: { userId, lessonId: id } },
  });

  return NextResponse.json({
    ...lesson,
    userProgress: progress
      ? {
          status: progress.status,
          videoWatchedSeconds: progress.videoWatchedSeconds,
          lastQuizScore: progress.lastQuizScore,
          completedActionIds: progress.actionsCompleted ?? [],
        }
      : null,
  });
}
