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
