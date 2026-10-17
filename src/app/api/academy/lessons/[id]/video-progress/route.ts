import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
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
  const watchedSeconds = typeof body.watchedSeconds === "number" ? Math.floor(body.watchedSeconds) : 0;

  const existing = await db.lessonProgress.findUnique({
    where: { userId_lessonId: { userId, lessonId } },
    select: { videoWatchedSeconds: true },
  });

  await db.lessonProgress.upsert({
    where: { userId_lessonId: { userId, lessonId } },
    update: {
      videoWatchedSeconds: Math.max(existing?.videoWatchedSeconds ?? 0, watchedSeconds),
      status: "IN_PROGRESS",
    },
    create: {
      userId,
      lessonId,
      status: "IN_PROGRESS",
      startedAt: new Date(),
      videoWatchedSeconds: watchedSeconds,
    },
  });

  return NextResponse.json({ ok: true });
}
