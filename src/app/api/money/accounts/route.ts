import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getAuthenticatedUserId } from "@/lib/auth";

const CreateSchema = z.object({
  name: z.string().min(1).max(80),
  type: z.enum(["CHECKING", "SAVINGS", "CREDIT_CARD", "BROKERAGE", "LOAN", "MORTGAGE", "CASH", "OTHER"]).default("CHECKING"),
  institution: z.string().max(80).optional(),
  mask: z.string().max(8).optional(),
  invertAmountSign: z.boolean().optional(),
});

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { prisma } = await import("@/lib/db/client");

  const accounts = await prisma.financialAccount.findMany({
    where: { userId, isActive: true },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, type: true, institution: true, mask: true, currentBalance: true, invertAmountSign: true },
  });

  return NextResponse.json({
    accounts: accounts.map((account) => ({
      ...account,
      currentBalance: Number(account.currentBalance),
    })),
  });
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { prisma } = await import("@/lib/db/client");

  const body = CreateSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: "Invalid account data", fields: body.error.flatten().fieldErrors }, { status: 400 });
  }

  const account = await prisma.financialAccount.create({
    data: {
      userId,
      name: body.data.name,
      type: body.data.type,
      institution: body.data.institution ?? null,
      mask: body.data.mask ?? null,
      source: "MANUAL",
      invertAmountSign: body.data.invertAmountSign ?? false,
    },
    select: { id: true, name: true, type: true, institution: true, mask: true, invertAmountSign: true },
  });

  return NextResponse.json({ account }, { status: 201 });
}
