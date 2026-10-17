import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";

const db = prisma as any;

const SCHOOL_ORDER = [
  "FOUNDATIONS",
  "OPTIONS_TRADING",
  "FUTURES_TRADING",
  "TRADE_EXECUTION",
  "MENTAL_EDGE",
  "PROFESSIONAL_BUSINESS",
];

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const questions = await db.placementQuestion.findMany({
    orderBy: [{ schoolSlug: "asc" }, { sortOrder: "asc" }],
    select: {
      id: true,
      schoolSlug: true,
      question: true,
      options: true,
      weight: true,
      sortOrder: true,
    },
  });

  const bySchool: Record<string, typeof questions> = {};
  for (const question of questions) {
    const key = String(question.schoolSlug);
    if (!bySchool[key]) bySchool[key] = [];
    bySchool[key].push(question);
  }

  const ordered: typeof questions = [];
  for (const slug of SCHOOL_ORDER) {
    const schoolQuestions = bySchool[slug] ?? [];
    schoolQuestions.sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    ordered.push(...schoolQuestions);
  }

  return NextResponse.json({ questions: ordered, total: ordered.length });
}
