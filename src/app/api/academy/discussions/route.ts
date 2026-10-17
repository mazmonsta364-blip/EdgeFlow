import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";

const db = prisma as any;

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const params = req.nextUrl.searchParams;
  const lessonId = params.get("lessonId");
  const schoolId = params.get("schoolId");
  const cursor = params.get("cursor");
  const pageSize = 20;

  if (!lessonId && !schoolId) {
    return NextResponse.json({ error: "lessonId or schoolId is required" }, { status: 400 });
  }

  const thread = await db.discussionThread.findFirst({
    where: lessonId ? { lessonId } : { schoolId },
  });

  if (!thread) return NextResponse.json({ posts: [], nextCursor: null });

  const rows = await db.discussionPost.findMany({
    where: { threadId: thread.id, deletedAt: null },
    orderBy: [{ isPinned: "desc" }, { createdAt: "asc" }],
    take: pageSize + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    include: {
      user: { select: { id: true, name: true, image: true } },
      replies: {
        where: { deletedAt: null },
        orderBy: { createdAt: "asc" },
        include: {
          user: { select: { id: true, name: true, image: true } },
          votes: { select: { userId: true } },
        },
      },
      votes: { select: { userId: true } },
      _count: { select: { replies: true, votes: true } },
    },
  });

  const hasMore = rows.length > pageSize;
  const page = hasMore ? rows.slice(0, pageSize) : rows;

  return NextResponse.json({
    posts: page.map((post: any) => ({
      ...post,
      isOwn: post.user.id === userId,
      voteCount: post._count.votes,
      hasVoted: post.votes.some((vote: any) => vote.userId === userId),
      replies: post.replies.map((reply: any) => ({
        ...reply,
        isOwn: reply.user.id === userId,
        hasVoted: reply.votes.some((vote: any) => vote.userId === userId),
        voteCount: reply.votes.length,
      })),
    })),
    nextCursor: hasMore ? page[page.length - 1].id : null,
  });
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body?.body || typeof body.body !== "string" || !body.body.trim()) {
    return NextResponse.json({ error: "Post body is required" }, { status: 400 });
  }
  if (!body.lessonId && !body.schoolId) {
    return NextResponse.json({ error: "lessonId or schoolId is required" }, { status: 400 });
  }

  const threadId = body.lessonId ? `thread-lesson-${body.lessonId}` : `thread-school-${body.schoolId}`;
  const thread = await db.discussionThread.upsert({
    where: { id: threadId },
    update: {},
    create: {
      id: threadId,
      scope: body.lessonId ? "LESSON" : "SCHOOL",
      lessonId: body.lessonId ?? null,
      schoolId: body.schoolId ?? null,
      title: body.lessonId ? "Lesson Discussion" : "School Discussion",
    },
  });

  const post = await db.discussionPost.create({
    data: { threadId: thread.id, userId, body: body.body.trim() },
    include: { user: { select: { id: true, name: true, image: true } } },
  });

  return NextResponse.json(post);
}
