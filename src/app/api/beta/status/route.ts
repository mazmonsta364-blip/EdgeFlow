import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { prisma } = await import("@/lib/db/client");
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      tier: true,
      liveApproved: true,
      sandboxOnly: true,
      betaStartedAt: true,
      liveApprovedAt: true,
      betaApplication: { select: { status: true, createdAt: true } },
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const tier = user.tier ?? "FREE";
  const isSandboxEnv = process.env.TASTYTRADE_USE_SANDBOX === "true";
  const sandboxOnly = user.sandboxOnly ?? true;
  const capabilities = {
    paperTrading: true,
    manualRecording: true,
    sandboxExecution: ["BETA", "PRO", "ELITE", "ADMIN"].includes(tier),
    liveExecution: tier !== "FREE" && user.liveApproved && !sandboxOnly && !isSandboxEnv,
  };

  return NextResponse.json({
    tier,
    liveApproved: user.liveApproved,
    sandboxOnly: sandboxOnly || isSandboxEnv,
    betaStartedAt: user.betaStartedAt,
    liveApprovedAt: user.liveApprovedAt,
    application: user.betaApplication ?? null,
    capabilities,
    brokerApiAvailable: capabilities.sandboxExecution || capabilities.liveExecution,
    brokerApiLabel: capabilities.liveExecution ? "Live" : "Sandbox",
    nextStep: tier === "FREE" && !user.betaApplication
      ? "Apply for beta access to enable broker execution"
      : tier === "FREE" && user.betaApplication?.status === "PENDING"
        ? "Beta application under review"
        : tier === "BETA" && !user.liveApproved
          ? "Sandbox access active; contact support for live capital approval"
          : null,
  });
}
