import { NextRequest, NextResponse } from "next/server";

import { buildModuleLockMap, computeCompletedModules } from "@/lib/academy/prerequisites";
import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";

const db = prisma as any;

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const schools = await db.academySchool.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      modules: {
        orderBy: { sortOrder: "asc" },
        include: {
          prerequisiteModule: { select: { id: true, title: true } },
          lessons: { select: { id: true } },
        },
      },
    },
  });

  const allLessonIds = schools.flatMap((school: any) =>
    school.modules.flatMap((module: any) => module.lessons.map((lesson: any) => lesson.id)),
  );

  const completedLessons = await db.lessonProgress.findMany({
    where: { userId, lessonId: { in: allLessonIds }, status: "COMPLETED" },
    select: { lessonId: true },
  });
  const completedLessonIds = new Set(completedLessons.map((progress: any) => progress.lessonId));

  const schoolsWithStatus = schools.map((school: any) => {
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
        prerequisiteModuleId: module.prerequisiteModuleId ?? null,
        prerequisiteModule: module.prerequisiteModule,
      })),
      completedModuleIds,
    );

    const totalLessons = school.modules.reduce((sum: number, module: any) => sum + module.lessons.length, 0);
    const completedCount = school.modules.reduce(
      (sum: number, module: any) => sum + module.lessons.filter((lesson: any) => completedLessonIds.has(lesson.id)).length,
      0,
    );
    const firstModule = school.modules[0];

    return {
      id: school.id,
      slug: school.slug,
      title: school.title,
      tagline: school.tagline,
      sortOrder: school.sortOrder,
      isPublished: true,
      modulesTotal: school.modules.length,
      lessonsTotal: totalLessons,
      lessonsCompleted: completedCount,
      isUnlocked: firstModule ? (lockMap.get(firstModule.id)?.isUnlocked ?? true) : true,
    };
  });

  return NextResponse.json({ schools: schoolsWithStatus });
}
