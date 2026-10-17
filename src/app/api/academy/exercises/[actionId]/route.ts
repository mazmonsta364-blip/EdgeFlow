import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";

const db = prisma as any;

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ actionId: string }> },
) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { actionId } = await params;
  const body = await req.json().catch(() => ({}));

  const action = await db.lessonPlatformAction.findUnique({
    where: { id: actionId },
    select: { id: true, lessonId: true, type: true, title: true },
  });

  if (!action) return NextResponse.json({ error: "Action not found" }, { status: 404 });

  await db.exerciseSubmission.upsert({
    where: { userId_actionId: { userId, actionId } },
    update: { submissionData: body.data ?? null, notes: body.notes ?? null, completedAt: new Date() },
    create: { userId, actionId, submissionData: body.data ?? null, notes: body.notes ?? null },
  });

  const existingProgress = await db.lessonProgress.findUnique({
    where: { userId_lessonId: { userId, lessonId: action.lessonId } },
    select: { actionsCompleted: true },
  });
  const actionsCompleted = Array.from(new Set([...(existingProgress?.actionsCompleted ?? []), actionId]));

  await db.lessonProgress.upsert({
    where: { userId_lessonId: { userId, lessonId: action.lessonId } },
    update: { actionsCompleted },
    create: {
      userId,
      lessonId: action.lessonId,
      status: "IN_PROGRESS",
      startedAt: new Date(),
      actionsCompleted,
    },
  });

  return NextResponse.json({ ok: true, actionId, lessonId: action.lessonId });
}
