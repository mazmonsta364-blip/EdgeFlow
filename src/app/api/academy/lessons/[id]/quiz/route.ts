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
  const body = await req.json().catch(() => null);
  if (!Array.isArray(body?.answers)) {
    return NextResponse.json({ error: "answers array is required" }, { status: 400 });
  }

  const questions = await db.quizQuestion.findMany({
    where: { lessonId },
    select: { id: true, correctIds: true, points: true },
  });

  if (!questions.length) {
    return NextResponse.json({ score: 100, passed: true, answers: [] });
  }

  const answerMap = new Map<string, string>(
    body.answers.map((answer: { questionId: string; selectedId: string }) => [answer.questionId, answer.selectedId]),
  );

  let earned = 0;
  let possible = 0;
  const results: Array<{ questionId: string; isCorrect: boolean }> = [];

  for (const question of questions) {
    possible += question.points;
    const selected = answerMap.get(question.id);
    const isCorrect = selected ? question.correctIds.includes(selected) : false;
    if (isCorrect) earned += question.points;
    results.push({ questionId: question.id, isCorrect });
  }

  const score = possible > 0 ? Math.round((earned / possible) * 100) : 0;
  const passed = score >= 70;

  const attempt = await db.quizAttempt.create({
    data: {
      userId,
      lessonId,
      score,
      passed,
      answers: {
        create: body.answers.map((answer: { questionId: string; selectedId: string }) => ({
          questionId: answer.questionId,
          selectedIds: [answer.selectedId],
          isCorrect: results.find((result) => result.questionId === answer.questionId)?.isCorrect ?? false,
        })),
      },
    },
  });

  await db.lessonProgress.upsert({
    where: { userId_lessonId: { userId, lessonId } },
    update: { lastQuizScore: score },
    create: {
      userId,
      lessonId,
      status: "IN_PROGRESS",
      startedAt: new Date(),
      lastQuizScore: score,
    },
  });

  return NextResponse.json({ score, passed, attemptId: attempt.id });
}
