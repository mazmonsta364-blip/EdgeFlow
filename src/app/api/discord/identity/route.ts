import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUserId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { applyPendingMembershipRolesForUser } from "@/lib/whop-discord/bridge";

const identitySchema = z.object({
  discordUserId: z.string().regex(/^\d{15,25}$/),
  discordUsername: z.string().min(1).max(64).optional(),
});

export async function GET(req: NextRequest) {
  let userId: string;
  try {
    userId = await requireAuthenticatedUserId(req);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const identity = await prisma.discordIdentity.findUnique({
    where: { userId },
    select: { discordUserId: true, discordUsername: true, source: true, verifiedAt: true },
  });

  return NextResponse.json({ identity });
}

export async function POST(req: NextRequest) {
  let userId: string;
  try {
    userId = await requireAuthenticatedUserId(req);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = identitySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid Discord identity", details: parsed.error.flatten() }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  await prisma.$transaction(async tx => {
    const identity = await tx.discordIdentity.upsert({
      where: { userId },
      update: {
        discordUserId: parsed.data.discordUserId,
        discordUsername: parsed.data.discordUsername,
        source: "manual",
        verifiedAt: null,
      },
      create: {
        userId,
        discordUserId: parsed.data.discordUserId,
        discordUsername: parsed.data.discordUsername,
        source: "manual",
      },
    });

    await tx.whopMembership.updateMany({
      where: { whopUserEmail: user.email },
      data: { userId, discordIdentityId: identity.id },
    });
  });

  const applied = await applyPendingMembershipRolesForUser(userId);
  return NextResponse.json({ saved: true, ...applied });
}
