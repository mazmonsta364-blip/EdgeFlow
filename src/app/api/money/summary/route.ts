import { NextRequest, NextResponse } from "next/server";

import { getAuthenticatedUserId } from "@/lib/auth";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function currentMonth() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const fallback = currentMonth();
  const start = req.nextUrl.searchParams.get("start") ?? fallback.start;
  const end = req.nextUrl.searchParams.get("end") ?? fallback.end;

  if (!ISO_DATE.test(start) || !ISO_DATE.test(end)) {
    return NextResponse.json({ error: "start and end must be YYYY-MM-DD dates" }, { status: 400 });
  }
  if (start > end) return NextResponse.json({ error: "start must be on or before end" }, { status: 400 });

  const [{ prismaMoneyRepository }, { summarizeSpendingPeriod }] = await Promise.all([
    import("@/lib/money/repository"),
    import("@/lib/money/summarize"),
  ]);
  const summary = await summarizeSpendingPeriod(userId, { start, end }, prismaMoneyRepository);
  return NextResponse.json(summary);
}
