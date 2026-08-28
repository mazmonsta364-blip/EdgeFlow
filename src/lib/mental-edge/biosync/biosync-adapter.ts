import { isFeatureEnabled } from "@/lib/mental-edge/types";
import { persistBiometricScore } from "@/lib/mental-edge/biosync/biometric-scorer";

export function getBioSyncStatus() {
  return {
    enabled: isFeatureEnabled("FF_ME_BIOSYNC", false),
    provider: process.env.BIOSYNC_PROVIDER || "NONE",
    configured: Boolean(process.env.BIOSYNC_WEBHOOK_SECRET && process.env.BIOSYNC_PROVIDER),
  };
}

export async function connectBioSyncDevice(
  userId: string,
  provider = "WHOOP",
  accessToken = "pending-oauth-token",
  refreshToken?: string,
  opts: { externalUserId?: string | null; tokenExpiresAt?: Date | null } = {},
) {
  const status = getBioSyncStatus();
  if (!status.enabled) {
    return { connected: false, ...status, message: "BioSync is disabled until FF_ME_BIOSYNC is enabled." };
  }

  const { prisma } = await import("@/lib/db/client");
  const normalizedProvider = provider.toUpperCase();
  const device = await prisma.bioSyncDevice.upsert({
    where: { userId },
    create: {
      userId,
      provider: normalizedProvider as any,
      accessToken,
      refreshToken: refreshToken ?? null,
      externalUserId: opts.externalUserId ?? null,
      tokenExpiresAt: opts.tokenExpiresAt ?? null,
      isActive: true,
      lastSyncedAt: new Date(),
    },
    update: {
      provider: normalizedProvider as any,
      accessToken,
      refreshToken: refreshToken ?? null,
      externalUserId: opts.externalUserId ?? null,
      tokenExpiresAt: opts.tokenExpiresAt ?? null,
      isActive: true,
      lastSyncedAt: new Date(),
    },
  });
  return { connected: true, provider: device.provider, lastSyncedAt: device.lastSyncedAt };
}

export async function ingestBiometricReading(userId: string, data: {
  hrv?: number;
  restingHR?: number;
  sleepScore?: number;
  recoveryScore?: number;
  strainScore?: number;
  readingDate: Date;
}) {
  const { prisma } = await import("@/lib/db/client");
  const device = await prisma.bioSyncDevice.findUnique({ where: { userId } });
  if (!device) throw new Error("No BioSync device connected for this user.");

  const score = await persistBiometricScore(userId, device.id, data);

  await prisma.bioSyncDevice.update({
    where: { userId },
    data: { lastSyncedAt: new Date() },
  });

  return { score, riskAdjustment: score.riskAdjustment };
}
