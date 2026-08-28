# EdgeFlow Architecture

EdgeFlow is wired as a vertical-slice SaaS platform. Page files stay thin and should only compose layouts, components, and server calls.

## Core Rules

- Keep UI in `src/components` and feature-specific UI in `src/features`.
- Keep validation in `src/lib/validations`.
- Keep database access in `src/server/repositories` or `src/lib/db`.
- Keep business workflows in `src/server/services`.
- Keep mutations in `src/server/actions`.
- Keep external APIs in `src/server/integrations` or provider-specific folders under `src/lib`.
- Keep permissions and plan checks in `src/lib/permissions`.
- Keep API route handlers thin. They should authenticate, validate input, call a service, and return a response.

## Main Areas

- `src/app/(marketing)` public marketing routes.
- `src/app/(auth)` authentication routes.
- `src/app/(dashboard)` protected member routes.
- `src/app/api` API routes and webhooks.
- `src/features` vertical product areas such as education, coach, automation, mental edge, tax wallet, and billing.
- `src/lib` shared helpers, provider clients, validations, permissions, and low-level utilities.
- `src/server` server-only actions, services, repositories, and integrations.

## Wiring Order

1. Database foundation.
2. Shared utilities.
3. Broker layer.
4. Intelligence engines.
5. Risk and beta entitlements.
6. Background jobs.
7. Streaming layer.
8. API routes.
9. React hooks.
10. React components.
11. Main terminal.
12. TradingView Pine Script, handled outside Next.js.

## First Vertical Slice

The first complete slice should prove:

User signs up -> profile is created -> dashboard opens -> subscription is checked -> plan access is shown -> one gated module opens -> activity is logged.
