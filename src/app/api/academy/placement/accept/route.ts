import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";

const db = prisma as any;

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const customPath: string[] | null = Array.isArray(body?.customPath) ? body.customPath : null;

  const attempt = await db.placementAttempt.findUnique({ where: { userId } });
  if (!attempt) return NextResponse.json({ error: "No placement found" }, { status: 404 });

  const activeLessonIds = customPath ?? (attempt.recommendedPath as string[]);
  const activePath = activeLessonIds.map((lessonId) => ({ lessonId, completed: false }));

  await db.$transaction([
    db.placementAttempt.update({
      where: { userId },
      data: { pathAccepted: true, pathOverride: customPath },
    }),
    db.academyEnrollment.upsert({
      where: { userId },
      update: { activePath, currentLessonId: activeLessonIds[0] ?? null },
      create: { userId, activePath, currentLessonId: activeLessonIds[0] ?? null },
    }),
  ]);

  return NextResponse.json({ ok: true, activePath });
}
