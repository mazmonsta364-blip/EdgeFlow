import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";
import { callAnthropic } from "@/lib/money/ai-categorize";
import { generateCoachBrief } from "@/lib/money/coach";
import { narrateBrief } from "@/lib/money/coach-narrate";
import { decimalToCents } from "@/lib/money/money";
import { detectOverlappingServices, detectRecurring } from "@/lib/money/recurring";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function currentMonth() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0));
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

function priorWindow(start: string, end: string) {
  const startMs = Date.parse(`${start}T00:00:00Z`);
  const endMs = Date.parse(`${end}T00:00:00Z`);
  const span = endMs - startMs + 86_400_000;
  return {
    start: new Date(startMs - span).toISOString().slice(0, 10),
    end: new Date(startMs - 86_400_000).toISOString().slice(0, 10),
  };
}

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const fallback = currentMonth();
  const start = req.nextUrl.searchParams.get("start") ?? fallback.start;
  const end = req.nextUrl.searchParams.get("end") ?? fallback.end;

  if (!ISO_DATE.test(start) || !ISO_DATE.test(end) || start > end) {
    return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
  }

  const prior = priorWindow(start, end);
  const [{ prisma }, { prismaMoneyRepository }, { summarizeSpendingPeriod }] = await Promise.all([
    import("@/lib/db/client"),
    import("@/lib/money/repository"),
    import("@/lib/money/summarize"),
  ]);

  const [current, previous] = await Promise.all([
    summarizeSpendingPeriod(userId, { start, end }, prismaMoneyRepository),
    summarizeSpendingPeriod(userId, prior, prismaMoneyRepository),
  ]);

  const since = new Date();
  since.setUTCMonth(since.getUTCMonth() - 13);

  const rows = await prisma.financialTransaction.findMany({
    where: { userId, postedAt: { gte: since }, isTransfer: false },
    select: {
      id: true,
      postedAt: true,
      amount: true,
      merchantId: true,
      normalizedName: true,
      categoryId: true,
      isTransfer: true,
      merchant: { select: { displayName: true } },
      category: { select: { slug: true } },
    },
  });

  const recurring = detectRecurring(
    rows.map((row) => ({
      id: row.id,
      postedOn: row.postedAt.toISOString().slice(0, 10),
      amountCents: decimalToCents(row.amount),
      merchantId: row.merchantId,
      normalizedName: row.normalizedName,
      displayName: row.merchant?.displayName ?? row.normalizedName,
      categoryId: row.categoryId,
      categorySlug: row.category?.slug ?? null,
      isTransfer: row.isTransfer,
    })),
    new Date().toISOString().slice(0, 10),
  );

  const brief = generateCoachBrief({
    current,
    prior: previous,
    recurring,
    overlaps: detectOverlappingServices(recurring),
  });

  const narration = await narrateBrief(brief, callAnthropic, {
    disabled: process.env.FF_MI_COACH_NARRATION !== "true",
  });

  return NextResponse.json({
    period: { start, end },
    narration: narration.text,
    narrationSource: narration.source,
    narrationRejectedReason: narration.rejectedReason ?? null,
    insights: brief.insights,
    suppressed: brief.suppressed,
    dataQuality: brief.dataQuality,
  });
}
