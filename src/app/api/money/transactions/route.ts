import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { centsToNumber, decimalToCents } from "@/lib/money/money";

const PAGE_SIZE = 50;

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const params = req.nextUrl.searchParams;
  const cursor = params.get("cursor");
  const categoryId = params.get("categoryId");
  const accountId = params.get("accountId");
  const search = params.get("q");
  const needsReview = params.get("needsReview") === "true";
  const { prisma } = await import("@/lib/db/client");

  const rows = await prisma.financialTransaction.findMany({
    where: {
      userId,
      ...(categoryId ? { categoryId } : {}),
      ...(accountId ? { accountId } : {}),
      ...(search ? { normalizedName: { contains: search.toLowerCase() } } : {}),
      ...(needsReview ? { OR: [{ categoryId: null }, { confidence: { lt: 0.7 } }] } : {}),
    },
    orderBy: [{ postedAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: {
      id: true,
      postedAt: true,
      amount: true,
      rawDescription: true,
      categoryId: true,
      categorySource: true,
      confidence: true,
      isTransfer: true,
      excludedFromSpending: true,
      merchant: { select: { displayName: true } },
      category: { select: { slug: true, name: true } },
      account: { select: { name: true, mask: true } },
    },
  });

  const hasMore = rows.length > PAGE_SIZE;
  const page = hasMore ? rows.slice(0, PAGE_SIZE) : rows;

  return NextResponse.json({
    transactions: page.map((row) => ({
      id: row.id,
      postedOn: row.postedAt.toISOString().slice(0, 10),
      amount: centsToNumber(decimalToCents(row.amount)),
      description: row.merchant?.displayName ?? row.rawDescription,
      rawDescription: row.rawDescription,
      categoryId: row.categoryId,
      categoryName: row.category?.name ?? null,
      categorySource: row.categorySource,
      confidence: row.confidence,
      isTransfer: row.isTransfer,
      excludedFromSpending: row.excludedFromSpending,
      account: row.account.mask ? `${row.account.name} **${row.account.mask}` : row.account.name,
    })),
    nextCursor: hasMore ? page[page.length - 1].id : null,
  });
}
