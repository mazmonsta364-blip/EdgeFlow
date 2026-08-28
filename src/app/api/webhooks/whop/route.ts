import { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { prisma } from "@/lib/db/client";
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
  const headers = {
    webhookId: req.headers.get("webhook-id"),
    webhookTimestamp: req.headers.get("webhook-timestamp"),
    webhookSignature: req.headers.get("webhook-signature"),
  };

  const verified = verifyWhopWebhookSignature({
    rawBody,
    secret: env.WHOP_WEBHOOK_SECRET,
    headers,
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
    return NextResponse.json({ error: "Unsupported Whop webhook payload" }, { status: 400 });
  }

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
    const result = await processWhopMembershipEvent(normalized);
    return NextResponse.json({ received: true, ...result });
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
    return NextResponse.json({ received: true, processed: false, error: message }, { status: 500 });
  }
}
