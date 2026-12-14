# EdgeFlowLabs Whop to Discord Access Bridge

This integration replaces the removed Whop Discord app. Whop webhooks and the Whop API are the source of truth; Discord is only the role-assignment target.

## Runtime Paths

- Whop webhook endpoint: `POST https://YOUR_DOMAIN/api/webhooks/whop`
- Discord OAuth start: `GET https://YOUR_DOMAIN/api/discord/connect`
- Discord OAuth callback: `GET https://YOUR_DOMAIN/api/discord/callback`
- Manual Discord ID fallback: `POST https://YOUR_DOMAIN/api/discord/identity`
- Trade Check entitlement check: `GET https://YOUR_DOMAIN/api/access/trade-check`
- Whop reconciliation job: `POST https://YOUR_DOMAIN/api/jobs/whop-reconcile`
- Existing TradingView intelligence webhook remains separate: `POST /api/webhooks/tradingview`

## Product to Role Mapping

| Whop product | Discord role |
| --- | --- |
| GEX Intelligence Suite | GEX Member |
| Market Intelligence | Market Intelligence |
| Daily Intelligence Suite | Daily Intelligence |
| Intelligence Bundle | Labs Intelligence Bundle |

For Trade Check web access, an active `Daily Intelligence Suite` membership or an active `Ultimate Bundle` membership is sufficient. The legacy `Intelligence Bundle` title is also accepted while the catalog is being transitioned. The Bundle is treated as including Daily access; this does not change the Discord role mapping or pricing.

Set Whop product IDs in `.env` when possible. If IDs are not configured, the bridge falls back to exact product titles.

## Environment Variables

Deployment template: `config/whop-discord.env.example`.

```env
WHOP_API_KEY=
WHOP_API_BASE_URL=https://api.whop.com/api/v5
WHOP_COMPANY_ID=
WHOP_WEBHOOK_SECRET=
WHOP_PRODUCT_GEX_INTELLIGENCE_SUITE_ID=
WHOP_PRODUCT_MARKET_INTELLIGENCE_ID=
WHOP_PRODUCT_DAILY_INTELLIGENCE_SUITE_ID=
WHOP_PRODUCT_INTELLIGENCE_BUNDLE_ID=
WHOP_PRODUCT_ULTIMATE_BUNDLE_ID=

DISCORD_BOT_TOKEN=
DISCORD_CLIENT_ID=
DISCORD_CLIENT_SECRET=
DISCORD_OAUTH_REDIRECT_URI=https://YOUR_DOMAIN/api/discord/callback
DISCORD_GUILD_ID=
DISCORD_ROLE_GEX_MEMBER_ID=
DISCORD_ROLE_MARKET_INTELLIGENCE_ID=
DISCORD_ROLE_DAILY_INTELLIGENCE_ID=
DISCORD_ROLE_LABS_INTELLIGENCE_BUNDLE_ID=

CRON_SECRET=
```

## Whop Developer Setup

1. Open Whop Dashboard.
2. Go to Developer > Webhooks.
3. Click Create Webhook.
4. URL: `https://YOUR_DOMAIN/api/webhooks/whop`.
5. API version: `v1`.
6. Events:
   - `membership.activated`
   - `membership.deactivated`
   - `membership.cancel_at_period_end_changed`
   - `invoice.past_due`
   - Optional audit-only events: `invoice.paid`, `invoice.voided`, `refund.created`
7. Copy the webhook secret into `WHOP_WEBHOOK_SECRET`.
8. Send Whop test events and confirm rows appear in `whop_webhook_audit`.

Use the exact product IDs in the environment whenever possible. The access gate falls back to the product titles above only when an ID is not configured.

Whop webhooks use Standard Webhooks headers: `webhook-id`, `webhook-timestamp`, and `webhook-signature`. The route verifies the raw body before trusting the payload.

## Whop API Setup

Create a Whop API key with:

- `member:basic:read`
- `member:email:read`

Put it in `WHOP_API_KEY`. If using a company API key, set `WHOP_COMPANY_ID`. Reconciliation calls `GET /memberships` and repairs local access if a webhook was missed or Discord was linked after purchase.

Schedule the reconciliation job every 15-60 minutes:

```bash
curl -X POST https://YOUR_DOMAIN/api/jobs/whop-reconcile \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

## Discord Developer Portal Setup

1. Open Discord Developer Portal.
2. Create or select the EdgeFlowLabs application.
3. Add a bot.
4. Copy the bot token into `DISCORD_BOT_TOKEN`.
5. OAuth2 > General: add redirect URI `https://YOUR_DOMAIN/api/discord/callback`.
6. Copy Application ID into `DISCORD_CLIENT_ID`.
7. Copy Client Secret into `DISCORD_CLIENT_SECRET`.
8. OAuth2 URL Generator:
   - Scopes: `bot`, `identify`
   - Bot permissions: `Manage Roles`
9. Invite the bot to the EdgeFlowLabs Discord server.
10. Copy the server ID into `DISCORD_GUILD_ID`.
11. Copy the four Discord role IDs into their matching env variables.

## Discord Role Hierarchy

In Discord server settings:

1. Move the bot's managed role above:
   - GEX Member
   - Market Intelligence
   - Daily Intelligence
   - Labs Intelligence Bundle
2. Do not move the bot role above owner/admin roles.
3. Confirm the bot has Manage Roles permission.
4. Confirm each target role is assignable by the bot.

If the bot role is below a target role, Discord will reject the role update. The bridge records that failure in `discord_role_actions`.

The bot role is used only for Discord role management. Existing intelligence webhooks remain separate from this role-management bridge.

## Customer Flow

Preferred flow:

1. Customer signs into EdgeFlow.
2. Customer opens `/api/discord/connect`.
3. Discord OAuth asks them to identify their Discord account.
4. The callback stores `discord_identities`.
5. Any active Whop memberships matching the user's email are linked and roles are granted.

Fallback flow:

`POST /api/discord/identity` with:

```json
{
  "discordUserId": "123456789012345678",
  "discordUsername": "optional-name"
}
```

Manual submissions are stored with `source = manual` and `verifiedAt = null`.

## Access Rules

- `membership.activated`: grant mapped role.
- `membership.deactivated`, `membership.expired`, `membership.canceled`: revoke mapped role.
- `invoice.past_due`: keep access during grace and log a skipped role action.
- `membership.cancel_at_period_end_changed`: update local state; access remains while Whop status is still active.
- Unknown or unmapped products are ignored and logged in `whop_webhook_audit`.

## Trade Check rollout verification

Before posting a paid Trade Check link in Discord, verify all of these with real test accounts:

1. Sign in as a user with an active `Daily Intelligence Suite` membership. `GET /api/access/trade-check` must return `200` with `allowed: true`, and `/terminal` must render the Trade Check page.
2. Forward the same `/terminal` URL to a signed-out browser. It must stop at the sign-in screen; the forwarded URL must not grant access.
3. Sign in as a user whose Daily membership is `EXPIRED`, `CANCELED`, or outside its `PAST_DUE` grace period. The API must return `403` and the terminal must remain blocked.
4. Sign in as an active `Ultimate Bundle` member. The API must return `200` with `reason: active_bundle` because the Bundle includes Daily access.
5. After each test, check `whop_memberships` for the current status and `whop_webhook_audit` for the delivery. If the webhook was missed, run the reconciliation job and repeat the check.

The gate is backed by persisted Whop membership state, not by a Discord role and not by a client-supplied product claim. A Discord identity is still required for role assignment; customers can connect through `/api/discord/connect` or use the validated manual identity fallback.

## Persistence and Idempotency

- `whop_webhook_audit`: one row per Whop delivery ID; duplicate deliveries do not run role logic twice.
- `whop_memberships`: latest Whop membership, product, status, Discord mapping, grace, and access state.
- `discord_identities`: EdgeFlow user to Discord user mapping.
- `discord_role_actions`: every grant, revoke, skip, and failure.

Database changes for a webhook are transactional. Discord role writes are made after the membership transaction and every outcome is recorded for retry/reconciliation.

## Deployment Checklist

1. Add env values.
2. Run `npx.cmd prisma migrate deploy`.
3. Run `npx.cmd prisma generate`.
4. Deploy the app.
5. Configure Whop webhook.
6. Invite/configure the Discord bot.
7. Test with a Whop test webhook.
8. Connect a test customer Discord account.
9. Run the reconciliation job once.
10. Confirm expected records in `whop_webhook_audit`, `whop_memberships`, and `discord_role_actions`.
