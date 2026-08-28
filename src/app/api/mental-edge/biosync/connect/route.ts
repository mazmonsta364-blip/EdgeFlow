import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserId } from "@/lib/auth";
import { connectBioSyncDevice, getBioSyncStatus } from "@/lib/mental-edge/biosync/biosync-adapter";
import { ME_FLAGS } from "@/lib/mental-edge/types";

const supportedProviders = ["WHOOP", "GARMIN", "APPLE_HEALTH", "OURA"] as const;

const ConnectSchema = z.object({
  provider: z.enum(supportedProviders),
  accessToken: z.string().min(10).max(2048),
  refreshToken: z.string().min(10).max(2048).optional(),
  externalUserId: z.string().max(255).optional(),
  tokenExpiresAt: z.string().datetime().optional(),
});

export async function GET(req: NextRequest) {
  if (!ME_FLAGS.biosync) {
    return NextResponse.json({ data: { connected: false, available: false, ...getBioSyncStatus() } });
  }

  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { prisma } = await import("@/lib/db/client");

  const device = await prisma.bioSyncDevice.findUnique({
    where: { userId },
    select: { provider: true, isActive: true, lastSyncedAt: true },
  });

  return NextResponse.json({
    data: {
      connected: Boolean(device?.isActive),
      available: true,
      provider: device?.provider ?? null,
      lastSyncedAt: device?.lastSyncedAt ?? null,
    },
  });
}

export async function POST(req: NextRequest) {
  if (!ME_FLAGS.biosync) {
    return NextResponse.json({ error: "BioSync not yet available." }, { status: 503 });
  }

  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = ConnectSchema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) {
    return NextResponse.json(
      { error: "Invalid connection data.", fields: body.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const device = await connectBioSyncDevice(
    userId,
    body.data.provider,
    body.data.accessToken,
    body.data.refreshToken,
    {
      externalUserId: body.data.externalUserId ?? null,
      tokenExpiresAt: body.data.tokenExpiresAt ? new Date(body.data.tokenExpiresAt) : null,
    },
  );

  return NextResponse.json({ data: device }, { status: device.connected ? 201 : 202 });
}

export async function DELETE(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { prisma } = await import("@/lib/db/client");

  await prisma.bioSyncDevice.updateMany({
    where: { userId },
    data: { isActive: false },
  });

  return NextResponse.json({ data: { disconnected: true } });
}
