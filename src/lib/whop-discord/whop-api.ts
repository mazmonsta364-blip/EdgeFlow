import { env } from "@/lib/env";
import { roleForWhopProduct } from "./config";
import {
  hasWhopProductDetails,
  parseWhopWebhookPayload,
  type NormalizedWhopMembership,
  type WhopMembershipCandidate,
} from "./payload";

type WhopListResponse = {
  data?: unknown[];
  results?: unknown[];
  items?: unknown[];
  pagination?: { next?: string | null };
  page_info?: { end_cursor?: string | null; has_next_page?: boolean };
  next?: string | null;
};

function getItems(payload: WhopListResponse) {
  return payload.data ?? payload.results ?? payload.items ?? [];
}

function getNextUrl(payload: WhopListResponse) {
  return payload.pagination?.next ?? payload.next ?? null;
}

export async function listWhopMembershipsFromApi() {
  if (!env.WHOP_API_KEY) {
    throw new Error("WHOP_API_KEY is not configured.");
  }

  const memberships: unknown[] = [];
  let after: string | null = null;
  let nextUrl: string | null = null;

  for (let page = 0; page < 20; page += 1) {
    const url = nextUrl ? new URL(nextUrl) : new URL(`${env.WHOP_API_BASE_URL}/memberships`);
    url.searchParams.set("first", "100");
    if (env.WHOP_COMPANY_ID && !url.searchParams.has("company_id")) {
      url.searchParams.set("company_id", env.WHOP_COMPANY_ID);
    }
    if (after && !url.searchParams.has("after")) {
      url.searchParams.set("after", after);
    }

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${env.WHOP_API_KEY}`,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Whop membership reconciliation failed: ${response.status}`);
    }

    const payload = (await response.json()) as WhopListResponse;
    memberships.push(...getItems(payload));
    const next = getNextUrl(payload);
    nextUrl = next ? new URL(next, env.WHOP_API_BASE_URL).toString() : null;
    after = payload.page_info?.has_next_page ? payload.page_info.end_cursor ?? null : null;
    if (!nextUrl && !after) break;
  }

  return memberships;
}

function whopDetailUrl(resource: "memberships" | "members", id: string) {
  // Keep the list job's legacy default; the detail endpoints are documented on v1.
  const base = process.env.WHOP_API_BASE_URL?.trim() ? env.WHOP_API_BASE_URL : "https://api.whop.com/api/v1";
  return new URL(`${base.replace(/\/$/, "")}/${resource}/${encodeURIComponent(id)}`);
}

async function getWhopDetails(resource: "memberships" | "members", id: string): Promise<unknown> {
  if (!env.WHOP_API_KEY) throw new Error("whop_api_key_missing");
  const response = await fetch(whopDetailUrl(resource, id), {
    headers: { Authorization: `Bearer ${env.WHOP_API_KEY}`, Accept: "application/json" },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8_000),
  });
  // Member email is optional; lack of permission must not prevent persistence.
  if (resource === "members" && [403, 404].includes(response.status)) return null;
  if (!response.ok) throw new Error(`whop_detail_http_${response.status}`);
  return response.json();
}

function objectRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
}

export async function enrichWhopMembership(candidate: WhopMembershipCandidate): Promise<NormalizedWhopMembership> {
  let result = candidate;
  if (!hasWhopProductDetails(result)) {
    if (!/^mem_[A-Za-z0-9_]+$/.test(result.membershipId)) throw new Error("invalid_whop_membership_id");
    const response = objectRecord(await getWhopDetails("memberships", result.membershipId));
    const detail = parseWhopWebhookPayload(
      { type: result.eventType, data: response.data ?? response },
      result.eventId,
    );
    if (
      !detail || !hasWhopProductDetails(detail) || detail.membershipId !== result.membershipId ||
      (result.productId && result.productId !== detail.productId) ||
      (result.companyId && detail.companyId && result.companyId !== detail.companyId) ||
      (result.memberId && detail.memberId && result.memberId !== detail.memberId) ||
      (result.whopUserId && detail.whopUserId && result.whopUserId !== detail.whopUserId)
    ) throw new Error("whop_membership_details_invalid");

    // Hydrate identity and product only; keep the signed event's lifecycle status and dates.
    result = {
      ...result,
      productId: detail.productId,
      productTitle: detail.productTitle,
      memberId: result.memberId ?? detail.memberId,
      whopUserId: result.whopUserId ?? detail.whopUserId,
      whopUserEmail: result.whopUserEmail ?? detail.whopUserEmail,
      companyId: result.companyId ?? detail.companyId,
    };
  }

  if (!hasWhopProductDetails(result)) throw new Error("whop_product_details_missing");
  if (
    !result.whopUserEmail && result.memberId && /^mber_[A-Za-z0-9_]+$/.test(result.memberId) &&
    roleForWhopProduct(result.productTitle, result.productId)
  ) {
    const response = objectRecord(await getWhopDetails("members", result.memberId));
    const member = objectRecord(response.data ?? response);
    if (member.id === result.memberId) {
      const user = objectRecord(member.user);
      const email = member.email ?? user.email;
      const userId = member.user_id ?? user.id;
      const companyId = member.account_id ?? member.company_id ?? objectRecord(member.account).id;
      if (
        typeof email === "string" && email.trim() &&
        (!result.whopUserId || !userId || result.whopUserId === userId) &&
        (!result.companyId || !companyId || result.companyId === companyId)
      ) return { ...result, whopUserEmail: email.trim() };
    }
  }
  return result;
}
