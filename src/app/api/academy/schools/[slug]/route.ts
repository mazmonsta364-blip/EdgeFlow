import { NextRequest, NextResponse } from "next/server";

import { buildModuleLockMap, computeCompletedModules } from "@/lib/academy/prerequisites";
import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";

const db = prisma as any;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { slug } = await params;

  const school = await db.academySchool.findUnique({
    where: { slug },
    include: {
      modules: {
        orderBy: { sortOrder: "asc" },
        include: {
          prerequisiteModule: { select: { id: true, title: true } },
          lessons: {
            orderBy: { sortOrder: "asc" },
            select: {
              id: true,
              slug: true,
              title: true,
              estimatedMinutes: true,
              isCapstone: true,
              difficultyLevel: true,
              conceptTags: true,
            },
          },
        },
      },
    },
  });

  if (!school) return NextResponse.json({ error: "School not found" }, { status: 404 });

  const allLessonIds = school.modules.flatMap((module: any) => module.lessons.map((lesson: any) => lesson.id));
  const completedLessons = await db.lessonProgress.findMany({
    where: { userId, lessonId: { in: allLessonIds }, status: "COMPLETED" },
    select: { lessonId: true },
  });
  const completedLessonIds = new Set(completedLessons.map((progress: any) => progress.lessonId));

  const lessonStatusByModule = new Map<string, { total: number; completed: number }>(
    school.modules.map((module: any) => [
      module.id,
      {
        total: module.lessons.length,
        completed: module.lessons.filter((lesson: any) => completedLessonIds.has(lesson.id)).length,
      },
    ]),
  );

  const completedModuleIds = computeCompletedModules(lessonStatusByModule);
  const lockMap = buildModuleLockMap(
    school.modules.map((module: any) => ({
      id: module.id,
      title: module.title,
      prerequisiteModuleId: module.prerequisiteModuleId,
      prerequisiteModule: module.prerequisiteModule,
    })),
    completedModuleIds,
  );

  const modules = school.modules.map((module: any) => {
    const lock = lockMap.get(module.id) ?? { isUnlocked: true, blockedBy: null };
    const counts = lessonStatusByModule.get(module.id) ?? { total: 0, completed: 0 };
    return {
      ...module,
      isPublished: true,
      isUnlocked: lock.isUnlocked,
      blockedBy: lock.blockedBy,
      lessonsCompleted: counts.completed,
      lessonsTotal: counts.total,
      isModuleComplete: counts.total > 0 && counts.completed >= counts.total,
    };
  });

  return NextResponse.json({ ...school, modules });
}
