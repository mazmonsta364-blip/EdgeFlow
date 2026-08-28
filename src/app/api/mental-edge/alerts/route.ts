import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { getOrCreateMentalEdgeProfile } from "@/lib/mental-edge/profile";
import { runAllDetections } from "@/lib/mental-edge/detection/detection-engine";

export async function GET(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { prisma } = await import("@/lib/db/client");
  const alerts = await prisma.mentalEdgeAlert.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50 });
  const unreadCount = await prisma.mentalEdgeAlert.count({ where: { userId, isRead: false } });
  return NextResponse.json({ alerts, data: alerts, meta: { unreadCount } });
}

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const profile = await getOrCreateMentalEdgeProfile(userId);
  const detected = await runAllDetections(profile.id);
  const { prisma } = await import("@/lib/db/client");
  const alerts = [];
  for (const alert of detected) {
    alerts.push(await prisma.mentalEdgeAlert.create({
      data: {
        userId,
        alertType: alert.alertType,
        severity: alert.severity,
        title: alert.alertType.replaceAll("_", " "),
        message: alert.message,
      },
    }));
  }
  return NextResponse.json({ alerts, data: alerts });
}

export async function PATCH(req: NextRequest) {
  const userId = await getAuthenticatedUserId(req);
  if (!userId) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { id, markAllRead } = await req.json().catch(() => ({}));
  const { prisma } = await import("@/lib/db/client");
  if (markAllRead) {
    await prisma.mentalEdgeAlert.updateMany({ where: { userId, isRead: false }, data: { isRead: true } });
    return NextResponse.json({ data: { updated: true } });
  }

  const alert = await prisma.mentalEdgeAlert.findFirst({ where: { id, userId } });
  if (!alert) return NextResponse.json({ error: "Alert not found." }, { status: 404 });
  const updated = await prisma.mentalEdgeAlert.update({ where: { id }, data: { isRead: true } });
  return NextResponse.json({ data: updated, alert: updated });
}
