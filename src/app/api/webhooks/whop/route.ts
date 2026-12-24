import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { env } from "@/lib/env";
import { prisma } from "@/lib/db/client";
import { syncLabsLicenseFromWhop } from "@/lib/labs/licenses";
import { processWhopMembershipEvent } from "@/lib/whop-discord/bridge";
import { normalizeWhopWebhookPayload } from "@/lib/whop-discord/payload";
import { verifyWhopWebhookSignature } from "@/lib/whop-discord/signature";

export async function GET() {
  return NextResponse.json({
    ok: true,
    endpoint: "whop-webhook",
    accepts: "POST",
    sourceOfTruth: "Whop webhooks and API",
  });
}

export async function POST(req: NextRequest) {
  if (!env.WHOP_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "WHOP_WEBHOOK_SECRET is not configured" }, { status: 500 });
  }

  const rawBody = await req.text();
  const originalHeaders = Object.fromEntries(req.headers.entries());
  const headers = {
    webhookId: originalHeaders["webhook-id"] ?? null,
    webhookTimestamp: originalHeaders["webhook-timestamp"] ?? null,
    webhookSignature: originalHeaders["webhook-signature"] ?? null,
  };

  const verified = verifyWhopWebhookSignature({
    rawBody,
    secret: env.WHOP_WEBHOOK_SECRET,
    headers,
    originalHeaders,
  });

  if (!verified.valid) {
    return NextResponse.json({ error: "Invalid Whop webhook signature", reason: verified.reason }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody) as unknown;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }
  const normalized = normalizeWhopWebhookPayload(payload, headers.webhookId!);
  if (!normalized) {
    return NextResponse.json({ received: true, ignored: true, reason: "unsupported_event" });
  }

  await prisma.whopWebhookEvent.upsert({
    where: { whopEventId: normalized.eventId },
    update: { processingStatus: "PENDING" },
    create: {
      whopEventId: normalized.eventId,
      type: normalized.eventType,
      processingStatus: "PENDING",
      rawPayload: payload as Prisma.InputJsonValue,
    },
  });

  const signatureTimestamp = headers.webhookTimestamp ? new Date(Number(headers.webhookTimestamp) * 1000) : undefined;
  const audit = await prisma.whopWebhookAudit
    .create({
      data: {
        webhookId: normalized.eventId,
        eventType: normalized.eventType,
        whopMembershipId: normalized.membershipId,
        whopProductId: normalized.productId,
        signatureTimestamp,
        processingStatus: "RECEIVED",
        payload: payload as any,
      },
      select: { id: true },
    })
    .catch(async (error: unknown) => {
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
        return null;
      }
      throw error;
    });

  if (!audit) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  try {
    const [discordResult, labsResult] = await Promise.allSettled([
      processWhopMembershipEvent(normalized),
      syncLabsLicenseFromWhop({
        eventType: normalized.eventType,
        membershipId: normalized.membershipId,
        email: normalized.whopUserEmail,
        whopProductId: normalized.productId,
        expiresAt: normalized.renewalPeriodEnd ?? null,
      }),
    ]);

    const labsFailed = labsResult.status === "rejected";
    if (labsFailed) throw labsResult.reason;

    await prisma.whopWebhookEvent.update({
      where: { whopEventId: normalized.eventId },
      data: { processingStatus: "PROCESSED", processedAt: new Date() },
    });

    return NextResponse.json({
      received: true,
      discord: discordResult.status === "fulfilled" ? discordResult.value : { processed: false, error: String(discordResult.reason) },
      labs: labsResult.value,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await prisma.whopWebhookAudit.update({
      where: { webhookId: normalized.eventId },
      data: {
        processingStatus: "FAILED",
        processedAt: new Date(),
        errorMessage: message,
      },
    });
    await prisma.whopWebhookEvent.update({
      where: { whopEventId: normalized.eventId },
      data: { processingStatus: "FAILED", failureReason: message },
    });
    return NextResponse.json({ received: true, processed: false, error: message }, { status: 500 });
  }
}
