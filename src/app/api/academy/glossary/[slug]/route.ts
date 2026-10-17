import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/db/client";

const db = prisma as any;

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;

  const term = await db.glossaryTerm.findUnique({ where: { slug } });
  if (!term) return NextResponse.json({ error: "Term not found" }, { status: 404 });

  const relatedTerms = term.relatedSlugs.length
    ? await db.glossaryTerm.findMany({
        where: { slug: { in: term.relatedSlugs } },
        select: { term: true, slug: true, definition: true },
      })
    : [];

  const lessons = term.lessonSlugs.length
    ? await db.academyLesson.findMany({
        where: { slug: { in: term.lessonSlugs }, isPublished: true },
        select: {
          id: true,
          slug: true,
          title: true,
          module: { select: { title: true, school: { select: { title: true } } } },
        },
      })
    : [];

  return NextResponse.json({ ...term, relatedTerms, lessons });
}
