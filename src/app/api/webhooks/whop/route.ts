import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { env } from "@/lib/env";
import { prisma } from "@/lib/db/client";
import { syncLabsLicenseFromWhop } from "@/lib/labs/licenses";
import { processWhopMembershipEvent } from "@/lib/whop-discord/bridge";
import { parseWhopWebhookPayload } from "@/lib/whop-discord/payload";
import { enrichWhopMembership } from "@/lib/whop-discord/whop-api";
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
  const candidate = parseWhopWebhookPayload(payload, headers.webhookId!);
  if (!candidate) {
    if (payload && typeof payload === "object" && (payload as { type?: string }).type === "membership.activated") {
      return NextResponse.json({ received: true, processed: false, reason: "missing_membership_id" }, { status: 422 });
    }
    return NextResponse.json({ received: true, ignored: true, reason: "unsupported_event" });
  }

  const prior = await prisma.whopWebhookAudit.findUnique({
    where: { webhookId: candidate.eventId },
    select: { processingStatus: true },
  });
  if (prior) {
    if (prior.processingStatus === "FAILED") {
      return NextResponse.json({ received: true, processed: false, reason: "previous_processing_failed" }, { status: 503 });
    }
    return NextResponse.json({ received: true, duplicate: true });
  }

  let normalized: Awaited<ReturnType<typeof enrichWhopMembership>>;
  try {
    normalized = await enrichWhopMembership(candidate);
  } catch {
    // No idempotency claim yet, so the provider can retry this delivery.
    return NextResponse.json({ received: true, processed: false, reason: "membership_enrichment_unavailable" }, { status: 503 });
  }

  const signatureTimestamp = headers.webhookTimestamp ? new Date(Number(headers.webhookTimestamp) * 1000) : undefined;
  try {
    await prisma.$transaction(async (tx) => {
      // The unique audit row is the claim. A concurrent duplicate must not reset the event status.
      await tx.whopWebhookAudit.create({
        data: {
          webhookId: normalized.eventId,
          eventType: normalized.eventType,
          whopMembershipId: normalized.membershipId,
          whopProductId: normalized.productId,
          signatureTimestamp,
          processingStatus: "RECEIVED",
          payload: payload as Prisma.InputJsonValue,
        },
      });
      await tx.whopWebhookEvent.upsert({
        where: { whopEventId: normalized.eventId },
        update: { processingStatus: "PENDING" },
        create: {
          whopEventId: normalized.eventId,
          type: normalized.eventType,
          processingStatus: "PENDING",
          rawPayload: payload as Prisma.InputJsonValue,
        },
      });
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return NextResponse.json({ received: true, duplicate: true });
    }
    throw error;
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

    if (labsResult.status === "rejected") throw new Error("labs_license_processing_failed");
    if (discordResult.status === "rejected") {
      const audit = await prisma.whopWebhookAudit.findUnique({
        where: { webhookId: normalized.eventId },
        select: { processingStatus: true },
      });
      // A Discord delivery failure may follow an already committed website entitlement.
      if (audit?.processingStatus !== "PROCESSED") throw new Error("membership_processing_failed");
    }

    await prisma.whopWebhookEvent.update({
      where: { whopEventId: normalized.eventId },
      data: { processingStatus: "PROCESSED", processedAt: new Date() },
    });

    return NextResponse.json({
      received: true,
      discord: discordResult.status === "fulfilled" ? discordResult.value : { processed: false, reason: "discord_role_delivery_failed" },
      labs: labsResult.value,
    });
  } catch {
    const message = "membership_processing_failed";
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
