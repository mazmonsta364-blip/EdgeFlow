import { afterEach, describe, expect, it, vi } from "vitest";
import { summarizeTradeCheckAccess } from "../src/lib/whop-discord/access";

const now = new Date("2026-12-12T20:00:00.000Z");

function membership(overrides: Record<string, unknown> = {}) {
  return {
    id: "wm_1",
    whopProductId: "prod_daily",
    whopProductTitle: "Daily Intelligence Suite",
    status: "ACTIVE",
    accessActive: true,
    graceUntil: null,
    ...overrides,
  } as any;
}

describe("Trade Check Whop entitlement policy", () => {
  it("allows an active Daily Intelligence Suite member", () => {
    const result = summarizeTradeCheckAccess([membership()], now);

    expect(result).toMatchObject({ allowed: true, reason: "active_daily" });
  });

  it("rejects an expired Daily member even when the user can still sign in", () => {
    const result = summarizeTradeCheckAccess(
      [membership({ status: "EXPIRED", accessActive: false })],
      now,
    );

    expect(result).toMatchObject({ allowed: false, reason: "whop_membership_required" });
  });

  it("allows an active Ultimate Bundle member because the bundle includes Daily access", () => {
    const result = summarizeTradeCheckAccess(
      [membership({ whopProductId: "prod_bundle", whopProductTitle: "Ultimate Bundle" })],
      now,
    );

    expect(result).toMatchObject({ allowed: true, reason: "active_bundle" });
  });

  it("allows the legacy Intelligence Bundle title during the product transition", () => {
    const result = summarizeTradeCheckAccess(
      [membership({ whopProductId: "prod_bundle", whopProductTitle: "Intelligence Bundle" })],
      now,
    );

    expect(result.allowed).toBe(true);
  });

  it("keeps a past-due member in access during the stored grace period", () => {
    const result = summarizeTradeCheckAccess(
      [membership({ status: "PAST_DUE", graceUntil: new Date("2026-12-13T20:00:00.000Z") })],
      now,
    );

    expect(result.allowed).toBe(true);
  });
});

describe("Trade Check access route", () => {
  afterEach(() => {
    vi.doUnmock("@/lib/auth");
    vi.doUnmock("@/lib/db/client");
    vi.resetModules();
  });

  async function loadRoute(user: { id: string } | null, memberships: any[], shouldFail = false) {
    vi.resetModules();
    vi.doMock("@/lib/auth", () => ({
      getAuthenticatedUser: vi.fn(async () => user),
    }));
    vi.doMock("@/lib/db/client", () => ({
      prisma: {
        user: { findUnique: vi.fn(async () => ({ email: "member@example.com" })) },
        whopMembership: {
          findMany: vi.fn(async () => {
            if (shouldFail) throw new Error("database unavailable");
            return memberships;
          }),
        },
      },
    }));
    return import("../src/app/api/access/trade-check/route");
  }

  it("returns 401 for a signed-out forwarded link", async () => {
    const { GET } = await loadRoute(null, []);
    const response = await GET(new Request("http://localhost/api/access/trade-check") as any);

    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ allowed: false, reason: "authentication_required" });
  });

  it("returns 200 for an active Daily member", async () => {
    const { GET } = await loadRoute({ id: "user_daily" }, [membership()]);
    const response = await GET(new Request("http://localhost/api/access/trade-check") as any);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ allowed: true, reason: "active_daily" });
  });

  it("returns 200 for an active Ultimate Bundle member", async () => {
    const { GET } = await loadRoute({ id: "user_bundle" }, [
      membership({ whopProductId: "prod_fixture_bundle", whopProductTitle: "Ultimate Bundle" }),
    ]);
    const response = await GET(new Request("http://localhost/api/access/trade-check") as any);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ allowed: true, reason: "active_bundle" });
  });

  it("returns 403 for a past-due member outside the stored grace period", async () => {
    const { GET } = await loadRoute({ id: "user_past_due" }, [
      membership({ status: "PAST_DUE", accessActive: true, graceUntil: new Date("2000-01-01T00:00:00Z") }),
    ]);
    const response = await GET(new Request("http://localhost/api/access/trade-check") as any);
    expect(response.status).toBe(403);
  });

  it("returns 403 when a different product shares a Daily title", async () => {
    vi.stubEnv("WHOP_PRODUCT_DAILY_INTELLIGENCE_SUITE_ID", "prod_fixture_daily");
    try {
      const { GET } = await loadRoute({ id: "user_unrelated" }, [membership({ whopProductId: "prod_unrelated" })]);
      const response = await GET(new Request("http://localhost/api/access/trade-check") as any);
      expect(response.status).toBe(403);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("returns 403 for an expired member", async () => {
    const { GET } = await loadRoute({ id: "user_expired" }, [membership({ status: "EXPIRED", accessActive: false })]);
    const response = await GET(new Request("http://localhost/api/access/trade-check") as any);

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ allowed: false, reason: "whop_membership_required" });
  });

  it("returns 503 when the membership store is unavailable", async () => {
    const { GET } = await loadRoute({ id: "user_daily" }, [], true);
    const response = await GET(new Request("http://localhost/api/access/trade-check") as any);

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ allowed: false, reason: "access_check_unavailable" });
  });
});
