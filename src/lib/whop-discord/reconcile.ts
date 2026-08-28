import { prisma as defaultPrisma } from "@/lib/db/client";
import { normalizeWhopWebhookPayload } from "./payload";
import { processWhopMembershipEvent } from "./bridge";
import { listWhopMembershipsFromApi } from "./whop-api";

type PrismaLike = any;

function syntheticEventType(status: string | undefined) {
  const normalized = status?.toLowerCase();
  if (["active", "trialing", "completed", "canceling"].includes(normalized ?? "")) return "membership.activated";
  if (normalized === "past_due") return "invoice.past_due";
  if (["canceled", "expired", "unresolved"].includes(normalized ?? "")) return "membership.deactivated";
  return "membership.updated";
}

export async function reconcileWhopMemberships(options: { prisma?: PrismaLike; memberships?: unknown[]; roleApi?: any } = {}) {
  const db = options.prisma ?? defaultPrisma;
  const memberships = options.memberships ?? (await listWhopMembershipsFromApi());
  const summary = { scanned: memberships.length, processed: 0, ignored: 0, failed: 0 };

  for (const [index, membership] of memberships.entries()) {
    const status = typeof membership === "object" && membership ? String((membership as Record<string, unknown>).status ?? "") : "";
    const membershipId =
      typeof membership === "object" && membership ? String((membership as Record<string, unknown>).id ?? index) : String(index);
    const fallbackEventId = `reconcile:${membershipId}:${Date.now()}`;
    const payload = { id: fallbackEventId, type: syntheticEventType(status), data: { membership } };
    const normalized = normalizeWhopWebhookPayload(payload, fallbackEventId);

    if (!normalized) {
      summary.ignored += 1;
      continue;
    }

    await db.whopWebhookAudit.upsert({
      where: { webhookId: normalized.eventId },
      update: { processingStatus: "RECEIVED", payload: payload as any },
      create: {
        webhookId: normalized.eventId,
        eventType: normalized.eventType,
        whopMembershipId: normalized.membershipId,
        whopProductId: normalized.productId,
        processingStatus: "RECEIVED",
        payload: payload as any,
      },
    });

    try {
      const result = await processWhopMembershipEvent(normalized, { prisma: db, roleApi: options.roleApi });
      result.ignored ? (summary.ignored += 1) : (summary.processed += 1);
    } catch {
      summary.failed += 1;
    }
  }

  return summary;
}
