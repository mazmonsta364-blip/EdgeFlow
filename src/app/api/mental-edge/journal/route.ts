import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const page = Math.max(1, Number.parseInt(req.nextUrl.searchParams.get("page") ?? "1", 10));
  const pageSize = 20;
  const { prisma } = await import("@/lib/db/client");
  const [entries, total] = await Promise.all([
    prisma.tradeJournalEntry.findMany({
      where: { userId },
      orderBy: { tradeDate: "desc" },
      take: pageSize,
      skip: (page - 1) * pageSize,
    }),
    prisma.tradeJournalEntry.count({ where: { userId } }),
  ]);

  return NextResponse.json({
    entries,
    data: entries,
    meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) },
  });
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const { prisma } = await import("@/lib/db/client");
  const entry = await prisma.tradeJournalEntry.upsert({
    where: { tradeExecutionId: body.tradeExecutionId ?? body.executionId ?? body.id },
    create: {
      userId,
      tradeExecutionId: body.tradeExecutionId ?? body.executionId,
      signalId: body.signalId,
      ticker: body.ticker ?? "UNKNOWN",
      strategy: body.strategy,
      notes: body.notes ?? body.journalText,
      lessons: body.lessons,
      tags: body.tags,
      tradeDate: body.tradeDate ? new Date(body.tradeDate) : new Date(),
    },
    update: {
      notes: body.notes ?? body.journalText,
      lessons: body.lessons,
      tags: body.tags,
    },
  });

  return NextResponse.json({ data: entry, entry }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { id, notes, lessons, tags } = await req.json().catch(() => ({}));
  const { prisma } = await import("@/lib/db/client");
  const entry = await prisma.tradeJournalEntry.findFirst({ where: { id, userId } });
  if (!entry) return NextResponse.json({ error: "Journal entry not found." }, { status: 404 });

  const updated = await prisma.tradeJournalEntry.update({
    where: { id },
    data: { notes, lessons, tags },
  });
  return NextResponse.json({ data: updated, entry: updated });
}
