import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const adminId = await getAuthenticatedUserId(req);
  if (!adminId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { prisma } = await import("@/lib/db/client");
  const admin = await prisma.user.findUnique({
    where: { id: adminId },
    select: { tier: true },
  });

  if (!admin || admin.tier !== "ADMIN") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const tierFilter = req.nextUrl.searchParams.get("tier")?.toUpperCase();
  const users = await prisma.user.findMany({
    where: tierFilter ? { tier: tierFilter as any } : undefined,
    select: {
      id: true,
      email: true,
      name: true,
      tier: true,
      liveApproved: true,
      liveApprovedAt: true,
      sandboxOnly: true,
      betaStartedAt: true,
      createdAt: true,
      betaApplication: {
        select: {
          id: true,
          status: true,
          createdAt: true,
          tradingExperience: true,
          intendedUseCase: true,
          acknowledgedRisks: true,
          reviewNotes: true,
        },
      },
      brokerAccounts: {
        select: {
          broker: true,
          brokerAccountNumber: true,
          status: true,
          isPrimary: true,
        },
      },
      _count: {
        select: {
          executions: true,
          mentalEdgeScores: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    users,
    total: users.length,
    byTier: {
      FREE: users.filter(user => user.tier === "FREE").length,
      BETA: users.filter(user => user.tier === "BETA").length,
      PRO: users.filter(user => user.tier === "PRO").length,
      ELITE: users.filter(user => user.tier === "ELITE").length,
      ADMIN: users.filter(user => user.tier === "ADMIN").length,
    },
    pendingApplications: users.filter(user => user.betaApplication?.status === "PENDING").length,
  });
}
