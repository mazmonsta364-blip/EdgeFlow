import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";

const ALLOWED_STATUSES = new Set(["PENDING", "OPEN", "EXECUTED", "TP1", "TP2", "TP3", "STOPPED", "EXPIRED", "CLOSED"]);
const ALLOWED_GRADES = new Set(["A_PLUS", "A", "B_PLUS", "B", "C_PLUS", "C"]);
const ALLOWED_REGIMES = new Set(["TREND_DAY", "MOMENTUM", "RANGE_DAY", "VOL_EXPANSION", "VOL_COMPRESSION"]);

function clampPageSize(value: string | null) {
  const parsed = Number(value ?? 25);
  if (!Number.isFinite(parsed)) return 25;
  return Math.max(1, Math.min(100, Math.trunc(parsed)));
}

export async function GET(req: NextRequest) {
  try {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { prisma } = await import("@/lib/db/client");
  const searchParams = req.nextUrl.searchParams;
  const take = clampPageSize(searchParams.get("limit"));
  const rawPage = Number(searchParams.get("page") ?? 1);
  const page = Number.isFinite(rawPage) ? Math.min(1_000_000, Math.max(1, Math.trunc(rawPage))) : 1;
  const skip = (page - 1) * take;

  const status = searchParams.get("status")?.toUpperCase();
  const grade = searchParams.get("grade")?.toUpperCase().replace("+", "_PLUS");
  const regime = searchParams.get("regime")?.toUpperCase();
  const ticker = searchParams.get("ticker")?.trim().toUpperCase();

  const where: Record<string, unknown> = { traderId: userId };
  if (status && ALLOWED_STATUSES.has(status)) where.status = status;
  if (grade && ALLOWED_GRADES.has(grade)) where.grade = grade;
  if (regime && ALLOWED_REGIMES.has(regime)) where.regime = regime;
  if (ticker) where.ticker = ticker;

  const [signals, total] = await prisma.$transaction([
    prisma.signal.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      select: {
        id: true,
        createdAt: true,
        ticker: true,
        signalType: true,
        pattern: true,
        score: true,
        grade: true,
        quality: true,
        regime: true,
        entry: true,
        stopLoss: true,
        tp1: true,
        tp2: true,
        tp3: true,
        status: true,
        alignmentScore: true,
        alignmentGrade: true,
        signalStrategy: true,
        contractRecommendations: {
          orderBy: { createdAt: "asc" },
          select: { id: true, profile: true, strike: true, expiration: true, dte: true, delta: true, riskAmount: true, contracts: true },
        },
        execution: {
          select: { id: true, status: true, executionMode: true, broker: true, entryPrice: true, pnl: true, pnlPct: true },
        },
      },
    }),
    prisma.signal.count({ where }),
  ]);

  return NextResponse.json({
    data: signals,
    pagination: {
      page,
      limit: take,
      total,
      totalPages: Math.ceil(total / take),
    },
  });
  } catch (error) {
    const requestId = crypto.randomUUID();
    console.error("[signals] Query failed", { requestId, error });
    return NextResponse.json({ error: "Signals temporarily unavailable", requestId }, { status: 503 });
  }
}
