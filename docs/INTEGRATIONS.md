# Integrations

## Supabase

Supabase is the current auth and database platform choice. `src/lib/auth.ts` exposes `getAuthenticatedUserId` so API routes do not depend directly on provider details.

## Prisma

Prisma owns database schema and generated types. Incoming schema fragments should be merged into `prisma/schema.prisma` in the phase order before migrations run.

## Stripe

Stripe will handle checkout, customer portal, subscription webhooks, and plan access syncing.

## tastytrade

tastytrade integration should stay sandbox-only until the kill switch, risk engine, reconciliation, and audit logs are wired and tested.

## AI

AI coach files should use server-side integrations only. Do not expose provider keys to client components.

## TradingView

Pine Script is not part of the Next.js app. It should be pasted into TradingView separately after backend webhook routes are ready.
