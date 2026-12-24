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
    vi.doUnmock("@/lib/whop-discord/bridge");
    vi.resetModules();
  });
  it("does not process duplicate webhook deliveries twice", async () => {
    vi.resetModules();
    const payload = {
      id: "evt_dup",
      type: "membership.activated",
      data: {
        membership: {
          id: "mem_dup",
          status: "active",
          product: { id: "prod_gex", title: "GEX Intelligence Suite" },
        },
      },
    };
    const rawBody = JSON.stringify(payload);
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = createHmac("sha256", Buffer.from("test-secret"))
      .update(`wh_1.${timestamp}.${rawBody}`)
      .digest("base64");
    const processWhopMembershipEvent = vi.fn();
    const prisma = {
      whopWebhookEvent: { upsert: vi.fn(async () => ({})) },
      whopWebhookAudit: {
        create: vi.fn(async () => {
          const error: any = new Error("duplicate");
          error.code = "P2002";
          throw error;
        }),
        update: vi.fn(async () => ({})),
      },
    };

    vi.doMock("@/lib/db/client", () => ({ prisma }));
    vi.doMock("@/lib/whop-discord/bridge", () => ({ processWhopMembershipEvent }));

    const { POST } = await import("../src/app/api/webhooks/whop/route");
    const response = await POST(
      new Request("http://localhost/api/webhooks/whop", {
        method: "POST",
        headers: {
          "webhook-id": "wh_1",
          "webhook-timestamp": timestamp,
          "webhook-signature": `v1,${signature}`,
        },
        body: rawBody,
      }) as any,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ received: true, duplicate: true });
    expect(processWhopMembershipEvent).not.toHaveBeenCalled();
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
