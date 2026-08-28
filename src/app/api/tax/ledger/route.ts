import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserId } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LedgerSchema = z.object({
  amount: z.number().finite().refine(value => value !== 0, "Amount must be non-zero"),
  entryType: z.enum(["RESERVE", "RELEASE", "QUARTERLY_PAYMENT", "MANUAL_ADJUSTMENT"]).default("RESERVE"),
  note: z.string().max(500).optional(),
  year: z.number().int().min(2020).max(2030).optional(),
  relatedLotId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = LedgerSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid ledger entry", fields: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const { prisma } = await import("@/lib/db/client");
  const taxYear = parsed.data.year ?? new Date().getFullYear();

  if (parsed.data.entryType === "RESERVE" && parsed.data.amount <= 0) {
    return NextResponse.json({ error: "RESERVE amount must be positive" }, { status: 400 });
  }
  if (parsed.data.entryType === "RELEASE" && parsed.data.amount >= 0) {
    return NextResponse.json({ error: "RELEASE amount must be negative" }, { status: 400 });
  }

  await prisma.taxYearProfile.upsert({
    where: { userId_taxYear: { userId, taxYear } },
    create: { userId, taxYear },
    update: {},
  });
  const entry = await prisma.taxWalletLedger.create({
    data: {
      userId,
      taxYear,
      entryType: parsed.data.entryType,
      amount: parsed.data.amount,
      relatedLotId: parsed.data.relatedLotId ?? null,
      note: parsed.data.note ?? null,
    },
  });
  const balance = await prisma.taxWalletLedger.aggregate({
    where: { userId, taxYear },
    _sum: { amount: true },
  });

  return NextResponse.json({
    ok: true,
    entryId: entry.id,
    newBalance: Number(balance._sum.amount ?? 0),
    taxYear,
    entry: {
      ...entry,
      amount: Number(entry.amount),
    },
    reservedBalance: Number(balance._sum.amount ?? 0),
  });
}

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const taxYear = Number.parseInt(req.nextUrl.searchParams.get("year") ?? String(new Date().getFullYear()), 10);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.nextUrl.searchParams.get("limit") ?? "50", 10)));
  if (!Number.isFinite(taxYear) || taxYear < 2020 || taxYear > 2030) {
    return NextResponse.json({ error: "Invalid tax year" }, { status: 400 });
  }

  const { prisma } = await import("@/lib/db/client");
  const [entries, balance] = await Promise.all([
    prisma.taxWalletLedger.findMany({
      where: { userId, taxYear },
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
    prisma.taxWalletLedger.aggregate({
      where: { userId, taxYear },
      _sum: { amount: true },
    }),
  ]);

  return NextResponse.json({
    taxYear,
    balance: Number(balance._sum.amount ?? 0),
    reservedBalance: Number(balance._sum.amount ?? 0),
    entries: entries.map(entry => ({
      id: entry.id,
      entryType: entry.entryType,
      amount: Number(entry.amount),
      relatedLotId: entry.relatedLotId,
      note: entry.note,
      createdAt: entry.createdAt.toISOString(),
    })),
  });
}
