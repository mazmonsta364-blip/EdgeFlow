import { prisma } from "@/lib/db/client";

export type UserTier = "FREE" | "BETA" | "PRO" | "ELITE" | "ADMIN";

export interface EntitlementResult {
  allowed: boolean;
  tier: UserTier;
  reason?: string;
  sandboxOnly: boolean;
  liveApproved: boolean;
}

export async function canUseBrokerAPI(traderId: string): Promise<EntitlementResult> {
  const user = await prisma.user.findUnique({
    where: { id: traderId },
    select: {
      tier: true,
      liveApproved: true,
      sandboxOnly: true,
    },
  }).catch(() => null);

  if (!user) {
    return {
      allowed: false,
      tier: "FREE",
      sandboxOnly: true,
      liveApproved: false,
      reason: "User not found",
    };
  }

  const tier = user.tier as UserTier;

  if (tier === "FREE") {
    return {
      allowed: false,
      tier,
      sandboxOnly: true,
      liveApproved: false,
      reason: "Free tier cannot use broker API execution. Apply for beta access.",
    };
  }

  const isSandboxEnv = process.env.TASTYTRADE_USE_SANDBOX === "true";
  const sandboxOnly = user.sandboxOnly ?? true;

  if (tier === "BETA") {
    if (!user.liveApproved && !isSandboxEnv) {
      return {
        allowed: false,
        tier,
        sandboxOnly: true,
        liveApproved: false,
        reason: "Beta account not approved for live capital. Contact support.",
      };
    }

    return {
      allowed: true,
      tier,
      sandboxOnly: !user.liveApproved || sandboxOnly || isSandboxEnv,
      liveApproved: user.liveApproved ?? false,
    };
  }

  return {
    allowed: true,
    tier,
    sandboxOnly: isSandboxEnv,
    liveApproved: true,
  };
}

