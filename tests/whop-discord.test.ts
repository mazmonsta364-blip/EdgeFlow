import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

process.env.DISCORD_GUILD_ID = "guild_1";
process.env.DISCORD_BOT_TOKEN = "bot_token";
process.env.DISCORD_ROLE_GEX_MEMBER_ID = "role_gex";
process.env.DISCORD_ROLE_MARKET_INTELLIGENCE_ID = "role_market";
process.env.DISCORD_ROLE_DAILY_INTELLIGENCE_ID = "role_daily";
process.env.DISCORD_ROLE_LABS_INTELLIGENCE_BUNDLE_ID = "role_bundle";
process.env.WHOP_PRODUCT_ULTIMATE_BUNDLE_ID = "prod_ultimate";
process.env.WHOP_WEBHOOK_SECRET = "whsec_" + Buffer.from("test-secret").toString("base64");

type Membership = {
  id: string;
  whopMembershipId: string;
  discordRoleId: string;
  accessActive: boolean;
  discordIdentity?: { id: string; discordUserId: string } | null;
};

function makeNormalized(overrides: Record<string, unknown> = {}) {
  return {
    eventType: "membership.activated",
    eventId: "evt_1",
    membershipId: "mem_1",
    whopUserEmail: "member@example.com",
    productId: "prod_gex",
    productTitle: "GEX Intelligence Suite",
    status: "ACTIVE",
    cancelAtPeriodEnd: false,
    raw: {},
    ...overrides,
  } as any;
}

function makeDb(options: { hasDiscord?: boolean; existingMembership?: Membership } = {}) {
  const actions: any[] = [];
  const audits: any[] = [{ webhookId: "evt_1", processingStatus: "RECEIVED" }];
  let membership: Membership | undefined = options.existingMembership;
  const identity = options.hasDiscord ? { id: "di_1", discordUserId: "123456789012345678" } : null;

  const db: any = {
    actions,
    audits,
    user: {
      findUnique: vi.fn(async () => ({
        id: "user_1",
        discordIdentity: identity,
      })),
    },
    whopMembership: {
      upsert: vi.fn(async ({ create, update }) => {
        membership = {
          id: membership?.id ?? "wm_1",
          whopMembershipId: create.whopMembershipId,
          discordRoleId: update?.discordRoleId ?? create.discordRoleId,
          accessActive: update?.accessActive ?? create.accessActive,
          discordIdentity: identity,
        };
        return membership;
      }),
      findMany: vi.fn(async () => (membership ? [membership] : [])),
    },
    whopWebhookAudit: {
      update: vi.fn(async ({ where, data }) => {
        audits.push({ where, data });
        return {};
      }),
      upsert: vi.fn(async ({ create }) => create),
    },
    discordRoleAction: {
      create: vi.fn(async ({ data }) => {
        actions.push(data);
        return data;
      }),
    },
    discordIdentity: {
      findUnique: vi.fn(async () => identity),
    },
    $transaction: vi.fn(async (fn) => fn(db)),
  };

  return db;
}

describe("Whop webhook signatures", () => {
  it("accepts Whop's published account.updated fixture with a ws_ secret", async () => {
    const { verifyWhopWebhookSignature } = await import("../src/lib/whop-discord/signature");
    const secret = "ws_readme_fixture_only";
    const webhookId = "msg_xxxxxxxxxxxxxxxxxxxxxxxx";
    const timestamp = String(Math.floor(Date.now() / 1000));
    const fixture = {
      account_id: "biz_xxxxxxxxxxxxxx",
      api_version: "v1",
      api_version_date: "2026-07-20",
      data: {},
      id: webhookId,
      timestamp: "2025-01-01T00:00:00.000Z",
      type: "account.updated",
      previous_attributes: { title: "Webb's Mobile Detailing" },
    };
    const rawBody = JSON.stringify(fixture);
    const signature = createHmac("sha256", Buffer.from(secret, "utf8"))
      .update(`${webhookId}.${timestamp}.${rawBody}`)
      .digest("base64");

    const result = verifyWhopWebhookSignature({
      rawBody,
      secret,
      headers: {
        webhookId,
        webhookTimestamp: timestamp,
        webhookSignature: `v1,${signature}`,
      },
      originalHeaders: {
        "webhook-id": webhookId,
        "webhook-timestamp": timestamp,
        "webhook-signature": `v1,${signature}`,
      },
    });

    expect(result.valid).toBe(true);
  });

  it("rejects an invalid ws_ signature", async () => {
    const { verifyWhopWebhookSignature } = await import("../src/lib/whop-discord/signature");
    const timestamp = String(Math.floor(Date.now() / 1000));
    const result = verifyWhopWebhookSignature({
      rawBody: JSON.stringify({ type: "account.updated" }),
      secret: "ws_readme_fixture_only",
      headers: {
        webhookId: "msg_invalid",
        webhookTimestamp: timestamp,
        webhookSignature: "v1,invalid",
      },
      originalHeaders: {
        "webhook-id": "msg_invalid",
        "webhook-timestamp": timestamp,
        "webhook-signature": "v1,invalid",
      },
    });

    expect(result.valid).toBe(false);
    expect(result.reason).toBe("signature_mismatch");
  });

  it("rejects a stale ws_ timestamp", async () => {
    const { verifyWhopWebhookSignature } = await import("../src/lib/whop-discord/signature");
    const staleTimestamp = String(Math.floor(Date.now() / 1000) - 601);
    const result = verifyWhopWebhookSignature({
      rawBody: JSON.stringify({ type: "account.updated" }),
      secret: "ws_readme_fixture_only",
      headers: {
        webhookId: "msg_stale",
        webhookTimestamp: staleTimestamp,
        webhookSignature: "v1,invalid",
      },
      originalHeaders: {
        "webhook-id": "msg_stale",
        "webhook-timestamp": staleTimestamp,
        "webhook-signature": "v1,invalid",
      },
    });

    expect(result.valid).toBe(false);
    expect(result.reason).toBe("stale_webhook_timestamp");
  });

  it("rejects invalid signatures", async () => {
    const { verifyWhopWebhookSignature } = await import("../src/lib/whop-discord/signature");
    const result = verifyWhopWebhookSignature({
      rawBody: "{}",
      secret: process.env.WHOP_WEBHOOK_SECRET!,
      headers: {
        webhookId: "evt_1",
        webhookTimestamp: String(Math.floor(Date.now() / 1000)),
        webhookSignature: "v1,bad",
      },
    });

    expect(result.valid).toBe(false);
  });

  it("accepts valid Standard Webhooks signatures", async () => {
    const { verifyWhopWebhookSignature } = await import("../src/lib/whop-discord/signature");
    const timestamp = String(Math.floor(Date.now() / 1000));
    const rawBody = JSON.stringify({ id: "evt_1" });
    const signedPayload = `evt_1.${timestamp}.${rawBody}`;
    const signature = createHmac("sha256", Buffer.from("test-secret")).update(signedPayload).digest("base64");

    const result = verifyWhopWebhookSignature({
      rawBody,
      secret: process.env.WHOP_WEBHOOK_SECRET!,
      headers: {
        webhookId: "evt_1",
        webhookTimestamp: timestamp,
        webhookSignature: `v1,${signature}`,
      },
    });

    expect(result.valid).toBe(true);
  });
});

describe("Whop to Discord bridge", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("grants the mapped role on membership activation", async () => {
    const { processWhopMembershipEvent } = await import("../src/lib/whop-discord/bridge");
    const db = makeDb({ hasDiscord: true });
    const roleApi = { grant: vi.fn(async () => ({ ok: true, status: 204 })), revoke: vi.fn() };

    const result = await processWhopMembershipEvent(makeNormalized(), { prisma: db, roleApi: roleApi as any });

    expect(result.roleAction).toBe("grant");
    expect(roleApi.grant).toHaveBeenCalledWith("123456789012345678", "role_gex");
    expect(db.actions[0]).toMatchObject({ action: "GRANT", status: "SUCCEEDED" });
  });

  it("maps the Ultimate Bundle catalog name to the existing bundle role", async () => {
    const { roleForWhopProduct } = await import("../src/lib/whop-discord/config");

    expect(roleForWhopProduct("Ultimate Bundle", "prod_ultimate")).toMatchObject({
      productName: "Intelligence Bundle",
      roleName: "Labs Intelligence Bundle",
      roleId: "role_bundle",
    });
  });

  it("revokes the mapped role on deactivation", async () => {
    const { processWhopMembershipEvent } = await import("../src/lib/whop-discord/bridge");
    const db = makeDb({ hasDiscord: true });
    const roleApi = { grant: vi.fn(), revoke: vi.fn(async () => ({ ok: true, status: 204 })) };

    const result = await processWhopMembershipEvent(
      makeNormalized({ eventType: "membership.deactivated", status: "EXPIRED" }),
      { prisma: db, roleApi: roleApi as any },
    );

    expect(result.roleAction).toBe("revoke");
    expect(roleApi.revoke).toHaveBeenCalledWith("123456789012345678", "role_gex");
    expect(db.actions[0]).toMatchObject({ action: "REVOKE", status: "SUCCEEDED" });
  });

  it("keeps past-due members in grace without touching Discord", async () => {
    const { processWhopMembershipEvent } = await import("../src/lib/whop-discord/bridge");
    const db = makeDb({ hasDiscord: true });
    const roleApi = { grant: vi.fn(), revoke: vi.fn() };

    const result = await processWhopMembershipEvent(
      makeNormalized({ eventType: "invoice.past_due", status: "PAST_DUE" }),
      { prisma: db, roleApi: roleApi as any },
    );

    expect(result.roleAction).toBe("skipped");
    expect(roleApi.grant).not.toHaveBeenCalled();
    expect(roleApi.revoke).not.toHaveBeenCalled();
    expect(db.actions[0]).toMatchObject({ action: "SKIP", reason: "past_due_grace_access_retained" });
  });

  it("audits missing Discord users without granting", async () => {
    const { processWhopMembershipEvent } = await import("../src/lib/whop-discord/bridge");
    const db = makeDb({ hasDiscord: false });
    const roleApi = { grant: vi.fn(), revoke: vi.fn() };

    const result = await processWhopMembershipEvent(makeNormalized(), { prisma: db, roleApi: roleApi as any });

    expect(result.roleAction).toBe("skipped_missing_discord_user");
    expect(roleApi.grant).not.toHaveBeenCalled();
    expect(db.actions[0]).toMatchObject({ action: "SKIP", reason: "missing_discord_user" });
  });

  it("records Discord API failures and throws for retry", async () => {
    const { processWhopMembershipEvent } = await import("../src/lib/whop-discord/bridge");
    const db = makeDb({ hasDiscord: true });
    const roleApi = { grant: vi.fn(async () => ({ ok: false, status: 500, error: "boom" })), revoke: vi.fn() };

    await expect(processWhopMembershipEvent(makeNormalized(), { prisma: db, roleApi: roleApi as any })).rejects.toThrow(
      "Discord grant failed",
    );
    expect(db.actions[0]).toMatchObject({ action: "GRANT", status: "FAILED", errorMessage: "boom" });
  });
});

describe("Whop webhook route", () => {
  afterEach(() => {
    vi.doUnmock("@/lib/db/client");
    vi.doUnmock("@/lib/whop-discord/discord");
    vi.doUnmock("@/lib/labs/licenses");
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  function activation(overrides: Record<string, unknown> = {}) {
    return {
      type: "membership.activated",
      id: "msg_fixture_1",
      account_id: "biz_fixture",
      data: {
        id: "mem_fixture_1",
        status: "active",
        member_id: "mber_fixture_1",
        user_id: "user_fixture_1",
        variant_id: "plan_fixture_1",
        product_id: "prod_fixture_daily",
        current_period_end: "2030-01-01T00:00:00.000Z",
        expires_at: null,
        cancel_at_period_end: false,
        member: { id: "mber_fixture_1", email: "member@example.com" },
        product: { id: "prod_fixture_daily", title: "EDGEFLOW DAILY INTELLIGENCE SUITE" },
        ...overrides,
      },
    };
  }

  function signedRequest(payload: ReturnType<typeof activation>, valid = true) {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const rawBody = JSON.stringify(payload);
    const signature = createHmac("sha256", Buffer.from("test-secret"))
      .update(`wh_fixture.${timestamp}.${rawBody}`)
      .digest("base64");
    return new Request("http://localhost/api/webhooks/whop", {
      method: "POST",
      headers: {
        "webhook-id": "wh_fixture",
        "webhook-timestamp": timestamp,
        "webhook-signature": valid ? `v1,${signature}` : "v1,invalid",
      },
      body: rawBody,
    });
  }

  async function routeFixture(hasDiscord = false) {
    vi.resetModules();
    vi.stubEnv("WHOP_API_KEY", "fixture_key_not_live");
    vi.stubEnv("WHOP_API_BASE_URL", "https://api.whop.example/api/v1");
    vi.stubEnv("WHOP_PRODUCT_DAILY_INTELLIGENCE_SUITE_ID", "prod_fixture_daily");
    const db = makeDb({ hasDiscord });
    const audits = new Map<string, { processingStatus: string }>();
    db.whopWebhookAudit.findUnique = vi.fn(async ({ where }) => audits.get(where.webhookId) ?? null);
    db.whopWebhookAudit.create = vi.fn(async ({ data }) => {
      if (audits.has(data.webhookId)) throw Object.assign(new Error("duplicate"), { code: "P2002" });
      audits.set(data.webhookId, data);
      return { id: "audit_fixture" };
    });
    db.whopWebhookAudit.update = vi.fn(async ({ where, data }) => {
      const audit = audits.get(where.webhookId);
      if (audit) Object.assign(audit, data);
      return audit;
    });
    db.whopWebhookEvent = { upsert: vi.fn(async () => ({})), update: vi.fn(async () => ({})) };

    const grant = vi.fn(async () => ({ ok: true, status: 204 }));
    const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new Error("unexpected network call"));
    vi.stubGlobal("fetch", fetchMock);
    vi.doMock("@/lib/db/client", () => ({ prisma: db }));
    vi.doMock("@/lib/whop-discord/discord", () => ({ grantDiscordRole: grant, revokeDiscordRole: vi.fn() }));
    vi.doMock("@/lib/labs/licenses", () => ({
      syncLabsLicenseFromWhop: vi.fn(async () => ({ synced: false, reason: "unmapped_labs_product" })),
    }));
    const { POST } = await import("../src/app/api/webhooks/whop/route");
    return {
      send: (payload = activation(), valid = true) =>
        POST(signedRequest(payload, valid) as Parameters<typeof POST>[0]),
      audits, db, grant, fetchMock,
    };
  }

  it("parses the direct membership shape even when both product fields are missing", async () => {
    const { parseWhopWebhookPayload } = await import("../src/lib/whop-discord/payload");
    expect(parseWhopWebhookPayload(activation({
      product: null, product_id: null, current_period_end: null, expires_at: "2030-01-01T00:00:00.000Z",
      cancel_at_period_end: true,
    }), "fallback")).toMatchObject({
      eventType: "membership.activated", membershipId: "mem_fixture_1", memberId: "mber_fixture_1",
      whopUserId: "user_fixture_1", variantId: "plan_fixture_1", status: "ACTIVE",
      productId: undefined, productTitle: undefined,
      cancelAtPeriodEnd: true, renewalPeriodEnd: new Date("2030-01-01T00:00:00.000Z"),
    });
  });

  it("stores one signed activation entitlement without a Discord user", async () => {
    const { send, audits, db, grant, fetchMock } = await routeFixture();
    const response = await send();

    expect(response.status).toBe(200);
    expect(audits.size).toBe(1);
    expect(audits.get("msg_fixture_1")).toMatchObject({ processingStatus: "PROCESSED" });
    expect(db.whopMembership.upsert).toHaveBeenCalledTimes(1);
    expect(db.whopMembership.upsert).toHaveBeenCalledWith(expect.objectContaining({
      create: expect.objectContaining({
        whopMembershipId: "mem_fixture_1", whopUserEmail: "member@example.com",
        whopProductId: "prod_fixture_daily", status: "ACTIVE", accessActive: true,
      }),
    }));
    expect(db.actions).toMatchObject([{ action: "SKIP", reason: "missing_discord_user" }]);
    expect(grant).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("hydrates missing product details and matches buyer email from the verified member record", async () => {
    const { send, audits, db, fetchMock } = await routeFixture();
    fetchMock.mockResolvedValueOnce(Response.json({
      id: "mem_fixture_1", member_id: "mber_fixture_1", user_id: "user_fixture_1",
      product_id: "prod_fixture_daily", product: { title: "EDGEFLOW DAILY INTELLIGENCE SUITE" },
    })).mockResolvedValueOnce(Response.json({
      id: "mber_fixture_1", email: "member@example.com", user: { id: "user_fixture_1" },
    }));

    expect((await send(activation({ product: null, product_id: null, member: null }))).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0][0])).toBe("https://api.whop.example/api/v1/memberships/mem_fixture_1");
    expect(String(fetchMock.mock.calls[1][0])).toBe("https://api.whop.example/api/v1/members/mber_fixture_1");
    expect(audits.size).toBe(1);
    expect(db.whopMembership.upsert).toHaveBeenCalledWith(expect.objectContaining({
      create: expect.objectContaining({
        whopUserEmail: "member@example.com", whopProductId: "prod_fixture_daily", accessActive: true,
      }),
    }));
  });

  it("can save a membership if the API key cannot read email", async () => {
    const { send, db, fetchMock } = await routeFixture();
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 403 }));
    expect((await send(activation({ member: null }))).status).toBe(200);
    expect(db.whopMembership.upsert).toHaveBeenCalledWith(expect.objectContaining({
      create: expect.objectContaining({ whopUserEmail: undefined, whopProductId: "prod_fixture_daily" }),
    }));
  });

  it("makes a failed enrichment retryable without claiming the event", async () => {
    const { send, db, audits, fetchMock } = await routeFixture();
    const payload = activation({ product: null });
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
    const first = await send(payload);
    expect(first.status).toBe(503);
    expect(await first.json()).toMatchObject({ reason: "membership_enrichment_unavailable" });
    expect(audits.size).toBe(0);
    expect(db.whopMembership.upsert).not.toHaveBeenCalled();

    fetchMock.mockResolvedValueOnce(Response.json({
      id: "mem_fixture_1", product: { id: "prod_fixture_daily", title: "EDGEFLOW DAILY INTELLIGENCE SUITE" },
    }));
    expect((await send(payload)).status).toBe(200);
    expect(db.whopMembership.upsert).toHaveBeenCalledTimes(1);
    expect(audits.size).toBe(1);
  });

  it("processes concurrent duplicate deliveries only once, including the role action", async () => {
    const { send, audits, db, grant } = await routeFixture(true);
    const replies = await Promise.all([send(), send()]);
    expect(replies.map((response) => response.status)).toEqual([200, 200]);
    expect(await Promise.all(replies.map((response) => response.json()))).toContainEqual({
      received: true, duplicate: true,
    });
    expect(audits.size).toBe(1);
    expect(db.whopWebhookEvent.upsert).toHaveBeenCalledTimes(1);
    expect(db.whopMembership.upsert).toHaveBeenCalledTimes(1);
    expect(grant).toHaveBeenCalledTimes(1);
    expect(db.actions).toHaveLength(1);
  });

  it("rejects an invalid signature before any API call or write", async () => {
    const { send, db, fetchMock } = await routeFixture();
    expect((await send(activation({ product: null }), false)).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(db.whopWebhookAudit.create).not.toHaveBeenCalled();
  });

  it("audits an unrelated product as ignored even if its title matches a configured product", async () => {
    const { send, audits, db, grant } = await routeFixture(true);
    const response = await send(activation({
      product_id: "prod_unrelated", product: { id: "prod_unrelated", title: "Daily Intelligence Suite" },
    }));

    expect(response.status).toBe(200);
    expect(audits.get("msg_fixture_1")).toMatchObject({ processingStatus: "IGNORED" });
    expect(db.whopMembership.upsert).not.toHaveBeenCalled();
    expect(grant).not.toHaveBeenCalled();
  });
});

describe("Whop reconciliation", () => {
  it("repairs missed Whop memberships through the same role processor", async () => {
    const { reconcileWhopMemberships } = await import("../src/lib/whop-discord/reconcile");
    const db = makeDb({ hasDiscord: true });

    const summary = await reconcileWhopMemberships({
      prisma: db,
      roleApi: { grant: vi.fn(async () => ({ ok: true, status: 204 })), revoke: vi.fn() },
      memberships: [
        {
          id: "mem_reconcile",
          status: "active",
          user: { id: "whop_user", email: "member@example.com" },
          product: { id: "prod_gex", title: "GEX Intelligence Suite" },
        },
      ],
    });

    expect(summary).toMatchObject({ scanned: 1, processed: 1, ignored: 0, failed: 0 });
    expect(db.actions[0]).toMatchObject({ action: "GRANT", status: "SUCCEEDED" });
  });
});
