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

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function readString(source: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "string" && value.trim()) return value;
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

export function normalizeWhopWebhookPayload(payload: unknown, fallbackEventId: string): NormalizedWhopMembership | null {
  const root = asRecord(payload);
  const data = asRecord(root.data ?? root.object ?? root.membership ?? root);
  const membership = asRecord(data.membership ?? data);
  const product = asRecord(membership.product ?? data.product ?? root.product);
  const user = asRecord(membership.user ?? membership.customer ?? membership.member ?? data.user ?? data.customer);

  const eventType = readString(root, ["type", "event", "event_type"]) ?? "unknown";
  const eventId = readString(root, ["id", "event_id"]) ?? fallbackEventId;
  const membershipId = readString(membership, ["id", "membership_id", "membershipId"]);
  const productId = readString(product, ["id", "product_id", "productId"]) ?? readString(membership, ["product_id", "productId"]);
  const productTitle =
    readString(product, ["title", "name"]) ?? readString(membership, ["product_title", "productName", "product_name"]);

  if (!membershipId || !productId || !productTitle) {
    return null;
  }

  return {
    eventType,
    eventId,
    membershipId,
    memberId: readString(membership, ["member_id", "memberId"]),
    whopUserId: readString(user, ["id", "user_id", "userId"]) ?? readString(membership, ["user_id", "userId"]),
    whopUsername: readString(user, ["username", "name"]),
    whopUserEmail: readString(user, ["email"]),
    companyId: readString(membership, ["company_id", "companyId"]) ?? readString(data, ["company_id", "companyId"]),
    productId,
    productTitle,
    status: normalizeStatus(readString(membership, ["status", "membership_status", "membershipStatus"]), eventType),
    cancelAtPeriodEnd: readBoolean(membership, ["cancel_at_period_end", "cancelAtPeriodEnd"]),
    renewalPeriodEnd: readDate(membership, ["renewal_period_end", "current_period_end", "expires_at", "valid_until"]),
    raw: payload,
  };
}

export function whopAccessShouldBeActive(status: WhopMembershipStatus, graceUntil?: Date) {
  if (["ACTIVE", "TRIALING", "COMPLETED", "CANCELING"].includes(status)) return true;
  if (status === "PAST_DUE" && graceUntil && graceUntil.getTime() > Date.now()) return true;
  return false;
}
