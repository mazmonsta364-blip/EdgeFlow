import { NextRequest, NextResponse } from "next/server";
import { ingestBiometricReading } from "@/lib/mental-edge/biosync/biosync-adapter";

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-biosync-secret") ?? req.headers.get("x-edgeflow-biosync-secret");
  if (process.env.BIOSYNC_WEBHOOK_SECRET && secret !== process.env.BIOSYNC_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const { prisma } = await import("@/lib/db/client");
  const device = await prisma.bioSyncDevice.findFirst({
    where: { externalUserId: body.userId, isActive: true },
  });
  if (!device) return NextResponse.json({ error: "Device not found." }, { status: 404 });

  const result = await ingestBiometricReading(device.userId, {
    hrv: body.hrv,
    restingHR: body.resting_hr,
    sleepScore: body.sleep_score,
    recoveryScore: body.recovery_score,
    strainScore: body.strain_score,
    readingDate: body.date ? new Date(body.date) : new Date(),
  });

  return NextResponse.json({ received: true, data: result });
}
