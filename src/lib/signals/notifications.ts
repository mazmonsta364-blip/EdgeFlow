import { prisma } from "@/lib/db/client";
import { publishSignalEvent } from "@/lib/signals/feed-publisher";

const db = prisma as any;

export type NotificationChannel = "IN_APP" | "EMAIL" | "PUSH";

export interface SignalNotificationPayload {
  signalId: string;
  ticker: string;
  direction: "CALL" | "PUT";
  overallScore: number;
  alignmentScore: number | null;
  strategyType: string;
  permissionTier: string;
  userId: string;
}

export async function notifySignal(payload: SignalNotificationPayload): Promise<void> {
  const { userId, signalId, ticker, direction, overallScore, strategyType } = payload;
  if (overallScore < 65) return;

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { email: true },
  }).catch(() => null);
  if (!user) return;

  try {
    await db.notification.create({
      data: {
        signalId,
        traderId: userId,
        channel: "IN_APP",
        status: "QUEUED",
      },
    });
  } catch (error) {
    console.error("[notifications] failed to create in-app notification:", error);
    await markSignalNotificationStatus(signalId, "NOTIFICATION_FAILED");
    return;
  }

  const deliveries: Promise<void>[] = [];
  if (process.env.RESEND_API_KEY && user.email) {
    deliveries.push(
      sendEmailNotification({
        to: user.email,
        subject: `EdgeFlow Signal: ${ticker} ${direction}`,
        body: buildEmailBody(payload),
      }).catch(error => {
        console.error("[notifications] email delivery failed:", error);
      }),
    );
  }

  await Promise.allSettled(deliveries);

  await publishSignalEvent("signal:new", {
    signalId,
    ticker,
    direction,
    overallScore,
    alignmentScore: payload.alignmentScore,
    strategyType,
    createdAt: new Date().toISOString(),
  });

  await markSignalNotificationStatus(signalId, "NOTIFICATION_SENT");
}

export async function broadcastSignal(payload: Omit<SignalNotificationPayload, "userId">): Promise<void> {
  if (payload.overallScore < 80) return;

  const subscribers = await db.user.findMany({
    select: { id: true },
    take: 500,
  }).catch(() => []);

  for (let index = 0; index < subscribers.length; index += 50) {
    const batch = subscribers.slice(index, index + 50);
    await Promise.allSettled(batch.map((user: { id: string }) => notifySignal({ ...payload, userId: user.id })));
  }
}

export async function getUnreadNotifications(userId: string) {
  return db.notification.findMany({
    where: { traderId: userId, status: { in: ["QUEUED", "SENT", "DELIVERED"] } },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true,
      channel: true,
      status: true,
      createdAt: true,
      signal: { select: { id: true, ticker: true, signalType: true, score: true, signalStrategy: true } },
    },
  });
}

export async function markNotificationsRead(userId: string, ids: string[]) {
  return db.notification.updateMany({
    where: { traderId: userId, id: { in: ids } },
    data: { status: "DELIVERED", deliveredAt: new Date() },
  });
}

async function markSignalNotificationStatus(signalId: string, status: string) {
  await db.signal.update({
    where: { id: signalId },
    data: { notificationStatus: status },
  }).catch(() => null);
}

async function sendEmailNotification({
  to,
  subject,
  body,
}: {
  to: string;
  subject: string;
  body: string;
}) {
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: "EdgeFlow Signals <signals@edgeflow.ai>",
      to,
      subject,
      html: body,
    }),
  });
}

function buildEmailBody(payload: SignalNotificationPayload) {
  return `
<div style="font-family: Inter, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #0A0F1E; color: #EEF2FF;">
  <p style="font-size: 10px; letter-spacing: 0.12em; color: #C9A84C; text-transform: uppercase; margin: 0 0 16px;">EdgeFlow Signal</p>
  <h1 style="font-size: 28px; color: #EEF2FF; margin: 0 0 8px;">${payload.ticker} ${payload.direction}</h1>
  <p style="font-size: 14px; color: #8B9BB4; margin: 0 0 24px;">Score: ${payload.overallScore} · ${payload.strategyType.replace(/_/g, " ")}</p>
  <a href="${process.env.NEXT_PUBLIC_APP_URL ?? ""}/terminal?signal=${payload.signalId}"
     style="display: inline-block; padding: 12px 22px; background: #C9A84C; color: #0A0F1E; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px;">
    View Signal →
  </a>
</div>
  `.trim();
}
