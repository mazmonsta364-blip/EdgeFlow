import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/db/client";

const db = prisma as any;

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const school = params.get("school");
  const q = params.get("q");
  const letter = params.get("letter");

  const where: Record<string, unknown> = {};
  if (letter) where.sortLetter = letter.toUpperCase();
  if (school) where.schoolSlugs = { has: school };
  if (q) {
    where.OR = [
      { term: { contains: q, mode: "insensitive" } },
      { definition: { contains: q, mode: "insensitive" } },
    ];
  }

  const terms = await db.glossaryTerm.findMany({
    where,
    orderBy: [{ sortLetter: "asc" }, { term: "asc" }],
    select: {
      id: true,
      term: true,
      slug: true,
      definition: true,
      relatedSlugs: true,
      lessonSlugs: true,
      schoolSlugs: true,
      sortLetter: true,
    },
  });

  return NextResponse.json({ terms, count: terms.length });
}
