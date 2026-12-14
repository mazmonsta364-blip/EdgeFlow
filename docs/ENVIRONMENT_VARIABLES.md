# Environment Variables

Copy `.env.example` to `.env` and fill values before running migrations or wiring live integrations.

## Core App

- `NEXT_PUBLIC_APP_URL`: Local or deployed app URL.
- `DATABASE_URL`: Postgres connection string used by Prisma.

## Supabase

- `NEXT_PUBLIC_SUPABASE_URL`: Public Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Public browser-safe Supabase key.
- `SUPABASE_SERVICE_ROLE_KEY`: Server-only Supabase service role key.

## Auth Compatibility

- `NEXTAUTH_SECRET`: Reserved for files that expect a NextAuth-style secret. Current helper is Supabase-first.

## AI

- `ANTHROPIC_API_KEY`: Server-only key for AI coach workflows.
- `ME_COACH_MODEL`: Optional Mental Edge coach model override; defaults to the app's Anthropic model fallback.
- `MENTAL_EDGE_COACH_MODEL`: Optional newer Mental Edge coach model alias.

## Mental Edge

- `ME_DNA_GATE_TRADES`: Trade count before Trader DNA unlocks; defaults to `100`.
- `ME_BLUEPRINT_GATE_TRADES`: Trade count before Performance Blueprint unlocks; defaults to `200`.
- `ME_TILT_LOOKBACK_DAYS`: Rolling window for tilt detection; defaults to `30`.
- `ME_SCORE_REFRESH_CRON`: Documentation value for the nightly score refresh schedule.
- `FF_ME_DASHBOARD`: Dashboard feature flag; defaults on in code paths that use it.
- `FF_ME_COACH`: Coach feature flag; defaults on in code paths that use it.
- `FF_ME_BIOSYNC`: BioSync feature flag; defaults off until wearable integration is fully connected.
- `FF_ME_REPLAY`: Replay feature flag; defaults off until replay packages are production-ready.
- `BIOSYNC_WEBHOOK_SECRET`: Shared secret for wearable webhook ingestion.
- `BIOSYNC_PROVIDER`: Wearable provider label, such as `whoop`, `garmin`, or `apple_health`.

## Broker

- `BROKER_ENCRYPTION_KEY`: 32-byte hex key for encrypting broker credentials.
- `TASTYTRADE_BASE_URL`: Live tastytrade API URL.
- `TASTYTRADE_SANDBOX_URL`: Sandbox tastytrade API URL.
- `TASTYTRADE_USE_SANDBOX`: Set `true` until live approval.
- `BROKER_API_EXECUTION_ENABLED`: Set `false` until live trading is approved.

## Risk And Jobs

- `EDGEFLOW_CRON_SECRET`: Shared bearer secret for protected job routes.
- `CRON_SECRET`: Legacy alias used by older snippets; prefer `EDGEFLOW_CRON_SECRET` in this app.
- `RISK_MAX_DAILY_LOSS_USD`: Maximum daily loss guard.
- `RISK_MAX_OPEN_POSITIONS`: Maximum open position guard.
- `RISK_MIN_BUYING_POWER_USD`: Minimum buying power guard.
- `RISK_BLOCK_DUPLICATES`: Duplicate signal/order guard.

## TradingView Webhooks

- `EDGEFLOW_WEBHOOK_SECRET`: Shared TradingView webhook secret.
- `EDGEFLOW_MIN_SIGNAL_SCORE`: Minimum Pine/webhook signal score to accept.
- `DEFAULT_TRADER_ID`: Optional fallback trader ID for early webhook tests.

## Market Intelligence Providers

- `QUIVER_QUANT_API_KEY`: Congressional and policy-flow data provider key.
- `UNUSUAL_WHALES_API_KEY`: Options flow and dark pool data provider key.
- `WHALE_WISDOM_API_KEY`: 13F/institutional holdings data provider key.

## Stripe

- `STRIPE_SECRET_KEY`: Server-only Stripe key.
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: Browser-safe Stripe key.
- `STRIPE_WEBHOOK_SECRET`: Stripe webhook signing secret.

## Whop to Discord Access

- `WHOP_API_KEY`: Whop API key with membership read and email read permissions.
- `WHOP_API_BASE_URL`: Whop API base URL. Defaults to `https://api.whop.com/api/v5`.
- `WHOP_COMPANY_ID`: Whop company ID for company-scoped membership reconciliation.
- `WHOP_WEBHOOK_SECRET`: Whop webhook signing secret from Developer > Webhooks.
- `WHOP_PRODUCT_GEX_INTELLIGENCE_SUITE_ID`: Optional exact Whop product ID for GEX Intelligence Suite.
- `WHOP_PRODUCT_MARKET_INTELLIGENCE_ID`: Optional exact Whop product ID for Market Intelligence.
- `WHOP_PRODUCT_DAILY_INTELLIGENCE_SUITE_ID`: Optional exact Whop product ID for Daily Intelligence Suite.
- `WHOP_PRODUCT_INTELLIGENCE_BUNDLE_ID`: Optional exact Whop product ID for Intelligence Bundle.
- `WHOP_PRODUCT_ULTIMATE_BUNDLE_ID`: Optional exact Whop product ID for Ultimate Bundle. Trade Check treats this Bundle as including Daily access.
- `DISCORD_BOT_TOKEN`: Discord bot token used only for role management.
- `DISCORD_CLIENT_ID`: Discord application client ID for account linking.
- `DISCORD_CLIENT_SECRET`: Discord application client secret for account linking.
- `DISCORD_OAUTH_REDIRECT_URI`: Discord OAuth callback URL, normally `/api/discord/callback`.
- `DISCORD_GUILD_ID`: EdgeFlowLabs Discord server ID.
- `DISCORD_ROLE_GEX_MEMBER_ID`: Discord role ID for `GEX Member`.
- `DISCORD_ROLE_MARKET_INTELLIGENCE_ID`: Discord role ID for `Market Intelligence`.
- `DISCORD_ROLE_DAILY_INTELLIGENCE_ID`: Discord role ID for `Daily Intelligence`.
- `DISCORD_ROLE_LABS_INTELLIGENCE_BUNDLE_ID`: Discord role ID for `Labs Intelligence Bundle`.

## Sentry

- `SENTRY_DSN`: Runtime Sentry DSN.
- `SENTRY_AUTH_TOKEN`: Deployment/source map token.
