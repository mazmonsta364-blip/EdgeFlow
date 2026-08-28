import type { PrismaClient } from "@prisma/client";
import { prisma as defaultPrisma } from "@/lib/db/client";
import { assertDiscordRoleConfig, roleForWhopProduct, whopWebhookEvents } from "./config";
import { grantDiscordRole, revokeDiscordRole } from "./discord";
import { type NormalizedWhopMembership, type WhopMembershipStatus, whopAccessShouldBeActive } from "./payload";

type PrismaLike = PrismaClient | any;
type RoleApi = {
  grant(discordUserId: string, roleId: string): Promise<{ ok: boolean; status: number; error?: string }>;
  revoke(discordUserId: string, roleId: string): Promise<{ ok: boolean; status: number; error?: string }>;
};

const defaultRoleApi: RoleApi = {
  grant: grantDiscordRole,
  revoke: revokeDiscordRole,
};

function graceUntilFor(status: WhopMembershipStatus, renewalPeriodEnd?: Date) {
  if (status !== "PAST_DUE") return undefined;
  if (renewalPeriodEnd) return renewalPeriodEnd;
  return new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
}

function eventAction(eventType: string, status: WhopMembershipStatus) {
  if (whopWebhookEvents.activate.has(eventType)) return "grant" as const;
  if (whopWebhookEvents.deactivate.has(eventType)) return "revoke" as const;
  if (status === "PAST_DUE" || whopWebhookEvents.grace.has(eventType)) return "grace" as const;
  if (["CANCELED", "EXPIRED", "UNRESOLVED"].includes(status)) return "revoke" as const;
  if (["ACTIVE", "TRIALING", "COMPLETED", "CANCELING"].includes(status)) return "grant" as const;
  return "ignore" as const;
}

async function findLinkedIdentity(tx: PrismaLike, normalized: NormalizedWhopMembership) {
  if (!normalized.whopUserEmail) return null;

  const user = await tx.user.findUnique({
    where: { email: normalized.whopUserEmail },
    select: { id: true, discordIdentity: { select: { id: true, discordUserId: true } } },
  });

  return user?.discordIdentity ? { userId: user.id, identity: user.discordIdentity } : null;
}

export async function processWhopMembershipEvent(
  normalized: NormalizedWhopMembership,
  options: { prisma?: PrismaLike; roleApi?: RoleApi } = {},
) {
  const db = options.prisma ?? defaultPrisma;
  const roleApi = options.roleApi ?? defaultRoleApi;
  const role = roleForWhopProduct(normalized.productTitle, normalized.productId);

  if (!role) {
    await db.whopWebhookAudit.update({
      where: { webhookId: normalized.eventId },
      data: {
        processingStatus: "IGNORED",
        processedAt: new Date(),
        errorMessage: `Unmapped Whop product: ${normalized.productTitle}`,
      },
    });
    return { processed: false, ignored: true, reason: "unmapped_product" };
  }

  assertDiscordRoleConfig(role);

  const action = eventAction(normalized.eventType, normalized.status);
  const graceUntil = graceUntilFor(normalized.status, normalized.renewalPeriodEnd);
  const accessActive = whopAccessShouldBeActive(normalized.status, graceUntil);

  const membership = await db.$transaction(async (tx: PrismaLike) => {
    const linked = await findLinkedIdentity(tx, normalized);

    const saved = await tx.whopMembership.upsert({
      where: { whopMembershipId: normalized.membershipId },
      update: {
        whopMemberId: normalized.memberId,
        whopUserId: normalized.whopUserId,
        whopUsername: normalized.whopUsername,
        whopUserEmail: normalized.whopUserEmail,
        whopCompanyId: normalized.companyId,
        whopProductId: normalized.productId,
        whopProductTitle: normalized.productTitle,
        discordRoleName: role.roleName,
        discordRoleId: role.roleId!,
        status: normalized.status,
        accessActive,
        graceUntil,
        cancelAtPeriodEnd: normalized.cancelAtPeriodEnd,
        renewalPeriodEnd: normalized.renewalPeriodEnd,
        lastWebhookEventId: normalized.eventId,
        lastSyncedAt: new Date(),
        rawPayload: normalized.raw as any,
        ...(linked ? { userId: linked.userId, discordIdentityId: linked.identity.id } : {}),
      },
      create: {
        whopMembershipId: normalized.membershipId,
        whopMemberId: normalized.memberId,
        whopUserId: normalized.whopUserId,
        whopUsername: normalized.whopUsername,
        whopUserEmail: normalized.whopUserEmail,
        whopCompanyId: normalized.companyId,
        whopProductId: normalized.productId,
        whopProductTitle: normalized.productTitle,
        discordRoleName: role.roleName,
        discordRoleId: role.roleId!,
        status: normalized.status,
        accessActive,
        graceUntil,
        cancelAtPeriodEnd: normalized.cancelAtPeriodEnd,
        renewalPeriodEnd: normalized.renewalPeriodEnd,
        lastWebhookEventId: normalized.eventId,
        lastSyncedAt: new Date(),
        rawPayload: normalized.raw as any,
        userId: linked?.userId,
        discordIdentityId: linked?.identity.id,
      },
      include: { discordIdentity: true },
    });

    await tx.whopWebhookAudit.update({
      where: { webhookId: normalized.eventId },
      data: { processingStatus: "PROCESSED", processedAt: new Date() },
    });

    return saved;
  });

  const discordUserId = membership.discordIdentity?.discordUserId;
  if (!discordUserId) {
    await db.discordRoleAction.create({
      data: {
        whopMembershipId: membership.id,
        discordRoleId: role.roleId!,
        action: "SKIP",
        status: "SKIPPED",
        reason: "missing_discord_user",
        whopEventId: normalized.eventId,
      },
    });
    return { processed: true, roleAction: "skipped_missing_discord_user" };
  }

  if (action === "ignore" || action === "grace") {
    await db.discordRoleAction.create({
      data: {
        whopMembershipId: membership.id,
        discordUserId,
        discordRoleId: role.roleId!,
        action: "SKIP",
        status: "SKIPPED",
        reason: action === "grace" ? "past_due_grace_access_retained" : "event_ignored",
        whopEventId: normalized.eventId,
      },
    });
    return { processed: true, roleAction: "skipped" };
  }

  const result = action === "grant" ? await roleApi.grant(discordUserId, role.roleId!) : await roleApi.revoke(discordUserId, role.roleId!);
  await db.discordRoleAction.create({
    data: {
      whopMembershipId: membership.id,
      discordUserId,
      discordRoleId: role.roleId!,
      action: action === "grant" ? "GRANT" : "REVOKE",
      status: result.ok ? "SUCCEEDED" : "FAILED",
      errorMessage: result.error,
      whopEventId: normalized.eventId,
    },
  });

  if (!result.ok) {
    throw new Error(`Discord ${action} failed: ${result.status} ${result.error ?? ""}`.trim());
  }

  return { processed: true, roleAction: action };
}

export async function applyPendingMembershipRolesForUser(userId: string, options: { prisma?: PrismaLike; roleApi?: RoleApi } = {}) {
  const db = options.prisma ?? defaultPrisma;
  const roleApi = options.roleApi ?? defaultRoleApi;
  const identity = await db.discordIdentity.findUnique({ where: { userId } });
  if (!identity) return { applied: 0 };

  const memberships = await db.whopMembership.findMany({
    where: { userId, accessActive: true },
    select: { id: true, discordRoleId: true },
  });

  let applied = 0;
  for (const membership of memberships) {
    const result = await roleApi.grant(identity.discordUserId, membership.discordRoleId);
    await db.discordRoleAction.create({
      data: {
        whopMembershipId: membership.id,
        discordUserId: identity.discordUserId,
        discordRoleId: membership.discordRoleId,
        action: "GRANT",
        status: result.ok ? "SUCCEEDED" : "FAILED",
        reason: "discord_identity_connected",
        errorMessage: result.error,
      },
    });
    if (result.ok) applied += 1;
  }

  return { applied };
}
