import { env } from "@/lib/env";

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
