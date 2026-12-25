export type WhopMembershipStatus =
  | "TRIALING"
  | "ACTIVE"
  | "PAST_DUE"
  | "COMPLETED"
  | "CANCELED"
  | "EXPIRED"
  | "UNRESOLVED"
  | "DRAFTED"
  | "CANCELING"
  | "UNKNOWN";

export type NormalizedWhopMembership = {
  eventType: string;
  eventId: string;
  membershipId: string;
  memberId?: string;
  variantId?: string;
  whopUserId?: string;
  whopUsername?: string;
  whopUserEmail?: string;
  companyId?: string;
  productId: string;
  productTitle: string;
  status: WhopMembershipStatus;
  cancelAtPeriodEnd: boolean;
  renewalPeriodEnd?: Date;
  raw: unknown;
};

export type WhopMembershipCandidate = Omit<NormalizedWhopMembership, "productId" | "productTitle"> & {
  productId?: string;
  productTitle?: string;
};

export function hasWhopProductDetails(value: WhopMembershipCandidate): value is NormalizedWhopMembership {
  return Boolean(value.productId && value.productTitle);
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function readString(source: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

function readBoolean(source: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "boolean") return value;
  }
  return false;
}

function readDate(source: Record<string, unknown>, keys: string[]) {
  const value = readString(source, keys);
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function normalizeStatus(value: string | undefined, eventType: string): WhopMembershipStatus {
  const normalized = value?.trim().toUpperCase();
  if (
    normalized &&
    ["TRIALING", "ACTIVE", "PAST_DUE", "COMPLETED", "CANCELED", "EXPIRED", "UNRESOLVED", "DRAFTED", "CANCELING"].includes(
      normalized,
    )
  ) {
    return normalized as WhopMembershipStatus;
  }
  if (eventType === "membership.activated") return "ACTIVE";
  if (["membership.deactivated", "membership.expired", "membership.canceled"].includes(eventType)) return "EXPIRED";
  if (eventType === "invoice.past_due") return "PAST_DUE";
  return "UNKNOWN";
}

export function parseWhopWebhookPayload(payload: unknown, fallbackEventId: string): WhopMembershipCandidate | null {
  const root = asRecord(payload);
  const data = asRecord(root.data ?? root.object ?? root.membership ?? root);
  const membership = asRecord(data.membership ?? data);
  const product = asRecord(membership.product ?? data.product ?? root.product);
  const member = asRecord(membership.member ?? data.member);
  const user = asRecord(membership.user ?? membership.customer ?? member.user ?? data.user ?? data.customer);
  const account = asRecord(membership.account ?? data.account);

  const eventType = readString(root, ["type", "event", "event_type"]) ?? "unknown";
  if (!/^(membership\.|invoice\.)/.test(eventType) && eventType !== "payment.succeeded") return null;
  const eventId = readString(root, ["id", "event_id"]) ?? fallbackEventId;
  const membershipId = readString(membership, ["membership_id", "membershipId", "id"]);
  const productId = readString(membership, ["product_id", "productId"]) ?? readString(product, ["id", "product_id", "productId"]);
  const productTitle =
    readString(product, ["title", "name"]) ?? readString(membership, ["product_title", "productName", "product_name"]);

  if (!membershipId || (!eventType.startsWith("membership.") && !(productId && productTitle))) return null;

  return {
    eventType,
    eventId,
    membershipId,
    memberId: readString(membership, ["member_id", "memberId"]) ?? readString(member, ["id"]),
    variantId: readString(membership, ["variant_id", "variantId"]),
    whopUserId: readString(membership, ["user_id", "userId"])
      ?? readString(user, ["id", "user_id", "userId"]) ?? readString(member, ["user_id", "userId"]),
    whopUsername: readString(user, ["username", "name"]),
    whopUserEmail: readString(user, ["email"]) ?? readString(member, ["email"]),
    companyId: readString(membership, ["company_id", "companyId", "account_id"])
      ?? readString(data, ["company_id", "companyId", "account_id"])
      ?? readString(account, ["id"]) ?? readString(root, ["account_id", "company_id"]),
    productId,
    productTitle,
    status: normalizeStatus(readString(membership, ["status", "membership_status", "membershipStatus"]), eventType),
    cancelAtPeriodEnd: readBoolean(membership, ["cancel_at_period_end", "cancelAtPeriodEnd"]),
    renewalPeriodEnd: readDate(membership, ["renewal_period_end", "current_period_end", "expires_at", "valid_until"]),
    raw: payload,
  };
}

// Existing reconciliation consumes complete snapshots, not thin webhook events.
export function normalizeWhopWebhookPayload(payload: unknown, fallbackEventId: string): NormalizedWhopMembership | null {
  const candidate = parseWhopWebhookPayload(payload, fallbackEventId);
  return candidate && hasWhopProductDetails(candidate) ? candidate : null;
}

export function whopAccessShouldBeActive(status: WhopMembershipStatus, graceUntil?: Date) {
  if (["ACTIVE", "TRIALING", "COMPLETED", "CANCELING"].includes(status)) return true;
  if (status === "PAST_DUE" && graceUntil && graceUntil.getTime() > Date.now()) return true;
  return false;
}
