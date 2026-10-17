import { prisma } from "@/lib/db/client";

type LicenseStatus = "ACTIVE" | "EXPIRED" | "CANCELED" | "SUSPENDED";

export async function grantLabsLicense(params: {
  userId: string;
  productId: string;
  source: string;
  expiresAt?: Date | null;
  whopOrderId?: string | null;
  stripeSubId?: string | null;
}) {
  return prisma.labsLicense.upsert({
    where: { userId_productId: { userId: params.userId, productId: params.productId } },
    update: {
      status: "ACTIVE",
      source: params.source,
      expiresAt: params.expiresAt ?? null,
      whopOrderId: params.whopOrderId ?? undefined,
      stripeSubId: params.stripeSubId ?? undefined,
    },
    create: {
      userId: params.userId,
      productId: params.productId,
      source: params.source,
      status: "ACTIVE",
      expiresAt: params.expiresAt ?? null,
      whopOrderId: params.whopOrderId ?? null,
      stripeSubId: params.stripeSubId ?? null,
    },
  });
}

export async function setLabsLicenseStatus(params: {
  userId: string;
  productId: string;
  status: LicenseStatus;
}) {
  return prisma.labsLicense.updateMany({
    where: { userId: params.userId, productId: params.productId },
    data: { status: params.status },
  });
}

export async function syncLabsLicenseFromWhop(params: {
  eventType: string;
  membershipId: string;
  email?: string;
  whopProductId?: string;
  expiresAt?: Date | null;
}) {
  if (!params.email || !params.whopProductId) {
    return { synced: false, reason: "missing_identity_or_product" };
  }

  const product = await prisma.labsProduct.findFirst({
    where: { whopProductId: params.whopProductId },
    select: { id: true, slug: true },
  });
  if (!product) return { synced: false, reason: "unmapped_labs_product" };

  const user = await prisma.user.upsert({
    where: { email: params.email },
    update: {},
    create: {
      email: params.email,
      name: params.email.split("@")[0],
      sandboxOnly: true,
      liveApproved: false,
      betaStartedAt: new Date(),
    },
    select: { id: true },
  });

  const validEvents = new Set(["membership.went_valid", "membership.activated", "membership.valid", "payment.succeeded"]);
  const invalidEvents = new Set(["membership.went_invalid", "membership.deactivated", "membership.expired", "membership.canceled"]);

  if (validEvents.has(params.eventType)) {
    await grantLabsLicense({
      userId: user.id,
      productId: product.id,
      source: "WHOP",
      expiresAt: params.expiresAt ?? null,
      whopOrderId: params.membershipId,
    });
    return { synced: true, action: "granted", productSlug: product.slug };
  }

  if (invalidEvents.has(params.eventType)) {
    await setLabsLicenseStatus({ userId: user.id, productId: product.id, status: "CANCELED" });
    return { synced: true, action: "canceled", productSlug: product.slug };
  }

  return { synced: false, reason: "event_ignored" };
}
