import { prisma } from "@/lib/db/client";
import type { UserTier } from "@/lib/beta/entitlements";

export interface BetaLimits {
  maxDailyOrderCount: number;
  maxPositionSizeUsd: number;
  maxDailyLossUsd: number;
  maxOpenPositions: number;
}

export async function getBetaLimits(traderId: string): Promise<BetaLimits | null> {
  const user = await prisma.user.findUnique({
    where: { id: traderId },
    select: { tier: true },
  }).catch(() => null);

  if (!user || (user.tier as UserTier) !== "BETA") {
    return null;
  }

  return {
    maxDailyOrderCount: 5,
    maxPositionSizeUsd: 500,
    maxDailyLossUsd: 250,
    maxOpenPositions: 3,
  };
}

