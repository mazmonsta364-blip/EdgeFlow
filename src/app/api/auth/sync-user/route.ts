import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const authUser = await getAuthenticatedUser(req);
  if (!authUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const email = authUser.email;
  if (!email) {
    return NextResponse.json({ error: "Authenticated user is missing an email" }, { status: 400 });
  }

  const { prisma } = await import("@/lib/db/client");
  const name = typeof authUser.user_metadata?.name === "string"
    ? authUser.user_metadata.name
    : typeof authUser.user_metadata?.full_name === "string"
      ? authUser.user_metadata.full_name
      : null;

  const user = await prisma.user.upsert({
    where: { id: authUser.id },
    create: {
      id: authUser.id,
      email,
      name,
      tier: "BETA",
      sandboxOnly: true,
      liveApproved: false,
      betaStartedAt: new Date(),
      profile: { create: { role: "MEMBER" } },
      riskConfig: { create: {} },
    },
    update: {
      email,
      name,
      sandboxOnly: true,
    },
    select: {
      id: true,
      email: true,
      tier: true,
      sandboxOnly: true,
      liveApproved: true,
    },
  });

  await prisma.profile.upsert({
    where: { userId: authUser.id },
    create: { userId: authUser.id, role: "MEMBER" },
    update: {},
  });

  await prisma.traderRiskConfig.upsert({
    where: { traderId: authUser.id },
    create: { traderId: authUser.id },
    update: {},
  });

  return NextResponse.json({ user });
}
