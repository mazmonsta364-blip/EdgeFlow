import type { WhopMembershipStatus } from "./payload";

type MembershipRecord = {
  id?: string;
  whopProductId: string;
  whopProductTitle: string;
  status: WhopMembershipStatus | string;
  accessActive: boolean;
  graceUntil?: Date | string | null;
};

type PrismaLike = {
  user: {
    findUnique(args: unknown): Promise<{ email: string } | null>;
  };
  whopMembership: {
    findMany(args: unknown): Promise<MembershipRecord[]>;
  };
};

type AccessOptions = {
  prisma: PrismaLike;
  now?: Date;
};

const ACTIVE_STATUSES = new Set(["ACTIVE", "TRIALING", "COMPLETED", "CANCELING"]);

function normalize(value: string | null | undefined) {
  return value?.trim().toLowerCase() ?? "";
}

function configuredProductId(name: string) {
  return process.env[name]?.trim() || undefined;
}

export type TradeCheckProduct = "daily" | "bundle";

export type TradeCheckEntitlement = {
  product: TradeCheckProduct;
  productTitle: string;
  membershipId?: string;
};

export type TradeCheckAccessResult = {
  allowed: boolean;
  reason: "active_daily" | "active_bundle" | "whop_membership_required";
  entitlements: TradeCheckEntitlement[];
};

export function productGrantsTradeCheck(productId: string, productTitle: string): TradeCheckProduct | null {
  const normalizedTitle = normalize(productTitle);
  const dailyId = configuredProductId("WHOP_PRODUCT_DAILY_INTELLIGENCE_SUITE_ID");
  const bundleIds = ["WHOP_PRODUCT_ULTIMATE_BUNDLE_ID", "WHOP_PRODUCT_INTELLIGENCE_BUNDLE_ID"]
    .map(configuredProductId).filter(Boolean);

  if (dailyId) {
    if (dailyId === productId) return "daily";
  } else if (normalizedTitle === "daily intelligence suite") return "daily";

  if (bundleIds.length) {
    if (bundleIds.includes(productId)) return "bundle";
  } else if (["ultimate bundle", "intelligence bundle"].includes(normalizedTitle)) {
    return "bundle";
  }

  return null;
}

export function membershipHasTradeCheckAccess(membership: MembershipRecord, now = new Date()) {
  if (!membership.accessActive) return false;
  const status = membership.status.toUpperCase();
  if (ACTIVE_STATUSES.has(status)) return true;

  if (status !== "PAST_DUE" || !membership.graceUntil) return false;
  const graceUntil = membership.graceUntil instanceof Date
    ? membership.graceUntil
    : new Date(membership.graceUntil);
  return !Number.isNaN(graceUntil.getTime()) && graceUntil.getTime() > now.getTime();
}

export function summarizeTradeCheckAccess(
  memberships: MembershipRecord[],
  now = new Date(),
): TradeCheckAccessResult {
  const entitlements = memberships.flatMap((membership) => {
    const product = productGrantsTradeCheck(membership.whopProductId, membership.whopProductTitle);
    if (!product || !membershipHasTradeCheckAccess(membership, now)) return [];
    return [{ product, productTitle: membership.whopProductTitle, membershipId: membership.id }];
  });

  const hasDaily = entitlements.some((entitlement) => entitlement.product === "daily");
  const hasBundle = entitlements.some((entitlement) => entitlement.product === "bundle");

  return {
    allowed: hasDaily || hasBundle,
    reason: hasDaily ? "active_daily" : hasBundle ? "active_bundle" : "whop_membership_required",
    entitlements,
  };
}

export async function getTradeCheckAccess(userId: string, options: AccessOptions): Promise<TradeCheckAccessResult> {
  const user = await options.prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });

  if (!user) {
    return { allowed: false, reason: "whop_membership_required", entitlements: [] };
  }

  const memberships = await options.prisma.whopMembership.findMany({
    where: {
      OR: [
        { userId },
        { whopUserEmail: user.email },
      ],
    },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      whopProductId: true,
      whopProductTitle: true,
      status: true,
      accessActive: true,
      graceUntil: true,
    },
  });

  return summarizeTradeCheckAccess(memberships, options.now);
}
