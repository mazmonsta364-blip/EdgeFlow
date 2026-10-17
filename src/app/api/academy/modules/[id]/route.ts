import { NextRequest, NextResponse } from "next/server";

import { buildModuleLockMap, computeCompletedModules } from "@/lib/academy/prerequisites";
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

  const mod = await db.academyModule.findUnique({
    where: { id },
    include: {
      school: { select: { slug: true, title: true } },
      prerequisiteModule: { select: { id: true, title: true } },
      lessons: {
        orderBy: { sortOrder: "asc" },
        select: { id: true, slug: true, title: true, estimatedMinutes: true, isCapstone: true },
      },
    },
  });

  if (!mod) return NextResponse.json({ error: "Module not found" }, { status: 404 });

  const schoolModules = await db.academyModule.findMany({
    where: { schoolId: mod.schoolId },
    include: {
      prerequisiteModule: { select: { id: true, title: true } },
      lessons: { select: { id: true } },
    },
  });

  const lessonProgress = await db.lessonProgress.findMany({
    where: {
      userId,
      status: "COMPLETED",
      lessonId: { in: schoolModules.flatMap((module: any) => module.lessons.map((lesson: any) => lesson.id)) },
    },
    select: { lessonId: true },
  });

  const completedLessonIds = new Set(lessonProgress.map((progress: any) => progress.lessonId));
  const lessonStatusByModule = new Map<string, { total: number; completed: number }>(
    schoolModules.map((module: any) => [
      module.id,
      {
        total: module.lessons.length,
        completed: module.lessons.filter((lesson: any) => completedLessonIds.has(lesson.id)).length,
      },
    ]),
  );

  const completedModuleIds = computeCompletedModules(lessonStatusByModule);
  const lockMap = buildModuleLockMap(
    schoolModules.map((module: any) => ({
      id: module.id,
      title: module.title,
      prerequisiteModuleId: module.prerequisiteModuleId,
      prerequisiteModule: module.prerequisiteModule,
    })),
    completedModuleIds,
  );
  const lockStatus = lockMap.get(mod.id) ?? { isUnlocked: true, blockedBy: null };

  return NextResponse.json({
    ...mod,
    isUnlocked: lockStatus.isUnlocked,
    blockedBy: lockStatus.blockedBy,
    prerequisiteModuleTitle: mod.prerequisiteModule?.title ?? null,
  });
}
