# Build Progress

## Completed

- Next.js App Router installed.
- TypeScript installed.
- Tailwind CSS v4 installed.
- shadcn/ui initialized.
- Prisma initialized.
- Base Prisma client generation verified.
- Supabase, Stripe, Sentry, animation, charting, and 3D packages installed.
- Pre-wire folder skeleton created.
- External Google font build dependency removed.
- Phase 1 schema fragments merged into `prisma/schema.prisma`.
- Signal Registry, Market Intelligence, Bubble Engine, Broker, Kill Switch, Reconciliation, and Broker API audit schema validated.
- Phase 11 Strategy Selector schema added.
- Prisma client regenerated from the merged schema.
- Phase 2 shared utilities started: credential crypto, rate limiting, signal registry types/utils/store, and signal sequence/token auth.
- Phase 3 broker layer started: broker provider types, tastytrade client/provider, broker execution service, and broker API audit wrapper.
- Temporary risk-engine guard replaced by the full Phase 9.5 risk engine.
- Phase 8 intelligence helpers added: Market Intelligence scoring, Bubble/Cycle Engine, and Smart Money Alignment scoring.
- AI Coach helpers added: context builder, deterministic structured response generator, and optional Anthropic narrative fallback.
- Strategy Selector UI panel added as a client component, ready for the future `/api/signals/[signalId]/strategy` route.
- Phase 9.5 risk engine wired: kill switch, entitlement gate, beta limits, daily loss, buying power, duplicate-order, and max-position checks.
- Controlled beta mode added: beta application/session schema, broker API entitlements, beta limits, and admin approval route.
- Job layer added: market intelligence schedules, bubble engine snapshot job, alignment refresh, broker order poller, and broker reconciler.
- Vercel cron endpoints added under `/api/jobs/*` with bearer-token protection via `EDGEFLOW_CRON_SECRET`.
- Reconciler now persists `ReconciliationLog` rows for health dashboard trend/history views.
- Phase 7 streaming layer added: DXLink market data client, Tastytrade account streamer, broker stream service, stream watchdog, live quote store, SSE quote stream, health endpoint, and `useLiveQuotes` hook.
- Phase 8 Signal Core API routes added: TradingView webhook intake, signal list, signal events, execution, trade journal, Mental Edge score, AI Coach brief, Strategy Selector, and alignment read/refresh endpoints.
- Phase 8 route helpers added: webhook payload validation, shared signal-id validation, client IP extraction, and backend Strategy Selector service.
- Paper Trading V1 routes added: paper/manual position monitor and paper/manual position close endpoint with execution P&L, signal status updates, and signal event audit trail.
- Phase 9 broker API routes added: Tastytrade connect/disconnect, broker status, broker account snapshot, broker health dashboard, and database-backed kill switch toggle.
- Phase 10 broker order management added: broker order cancel/replace routes and per-trader `TraderRiskConfig` settings API.
- Risk engine now reads `TraderRiskConfig` before falling back to env defaults, including max risk percentage checks.
- Market intelligence cron routes aligned with Phase 8A job contract: max durations, job-name responses, Vercel schedules, and provider env documentation.
- Sandbox readiness checklist route added with live environment, database, broker auth, streaming, kill switch, risk, order-flow, and reconciliation checks.
- Beta application/status routes and admin user list route added for controlled beta onboarding and review workflows.
- Phase 9.7 live quote SSE route aligned: required-symbol validation, cached snapshots, stream auto-start/subscription, heartbeat cleanup, and dev CORS headers.
- Phase 9 React hooks added as standalone files: `usePaperTrading.ts`, `usePaperPositions.ts`, and production `useLiveQuotes.ts`; legacy `use-live-quotes.ts` now re-exports the production hook.
- Phase 10 React components added under `src/components`: broker connection, strategy selector, paper trading, paper position monitor, AI coach, alignment, market cycle/network, iron condor builder, broker health, live readiness, beta admin, signal registry, signal lifecycle, and options dashboard.
- Phase 11 Options Terminal added at `/terminal` via `src/app/(dashboard)/terminal/page.tsx`, composing the Phase 10 panels into a wired command surface.
- Phase 12 TradingView Pine Script saved outside the app build at `tradingview/EdgeFlow_Options_Trader_V2.pine`.
- Sandbox readiness route now supports the documented `POST /api/sandbox/checklist` smoke test.
- Broker connection UI now includes the tastytrade referral launch link placeholder.
- `.env.example` added with the current EdgeFlow setup variables.
- Vertical-slice auth gate added to `/terminal` with Supabase email/password sign-in.
- `POST /api/auth/sync-user` added to create/update the matching Prisma `users`, `Profile`, and `trader_risk_configs` rows after sign-in.
- TradingView webhook compatibility added for manual test payloads that send `signalType`, `stopLoss`, and no timestamp; response now includes top-level `received` and `signalId`.
- `docs/VERTICAL_SLICE.md` added with the current end-to-end test sequence.
- Trade Fixer added: pure repair engine, `GET /api/executions/[id]/repair`, `POST /api/executions/[id]/repair/execute`, and `TradeFixerPanel` wired into the Paper Position Monitor.
- Mental Edge foundation wired: Prisma models, rule templates, violation checker, scoring engine, detection engine, coach engine, `/mental-edge` page, terminal link, and 11 `/api/mental-edge/*` routes.
- Prisma client regenerated after Mental Edge schema additions.

## Current Phase

Vertical-slice pre-flight, Trade Fixer, and Mental Edge foundation complete; ready for env values, migrations, Supabase sign-in, webhook signal test, paper execution, repair-flow verification, and Mental Edge onboarding.

## Next

1. Set real `DATABASE_URL`.
2. Run `npx prisma migrate dev --name edgeflow_full_schema`.
3. Add/configure the Prisma 7 PostgreSQL driver adapter before calling database-backed routes in runtime.
4. Set `EDGEFLOW_CRON_SECRET` before deploying cron routes.
5. Set `EDGEFLOW_WEBHOOK_SECRET` or issue per-user webhook tokens before live TradingView alerts.
6. Set `BROKER_ENCRYPTION_KEY`, Tastytrade sandbox/live env values, and `BROKER_API_EXECUTION_ENABLED` before live broker execution.
7. Replace `YOUR_CODE` in `BrokerConnectionUI.jsx` with the real tastytrade referral code.
8. Paste `tradingview/EdgeFlow_Options_Trader_V2.pine` into TradingView Pine Script editor and configure webhook alerts.
9. Run authenticated `POST /api/sandbox/checklist` after env values and migrations are in place.
10. Follow `docs/VERTICAL_SLICE.md` to verify sign-in, webhook signal creation, paper execution, signal events, and paper position monitoring.
11. Open a stressed paper position in the Paper Position Monitor, use `Fix Trade`, run analysis, and log a PAPER repair.
12. Open `/mental-edge`, complete style onboarding, save morning readiness, log a Mental Edge trade, compute scores, and generate a weekly review.
13. Continue phase by phase through live integrations, provider credentials, and production deployment hardening.

## Notes

Keep page components thin. Each phase should leave the app building before moving to the next phase.
