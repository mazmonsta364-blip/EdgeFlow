# EdgeFlow Vertical Slice

Run this after `.env` is filled and the database migration has been applied.

## 1. Minimum env

Use `.env.example` and fill at least:

- `DATABASE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `BROKER_ENCRYPTION_KEY`
- `EDGEFLOW_CRON_SECRET`
- `EDGEFLOW_WEBHOOK_SECRET`
- `TASTYTRADE_USE_SANDBOX=true`
- `BROKER_API_EXECUTION_ENABLED=false`
- `RISK_MAX_DAILY_LOSS_USD=500`
- `RISK_MAX_OPEN_POSITIONS=10`
- `RISK_MIN_BUYING_POWER_USD=500`
- `RISK_BLOCK_DUPLICATES=true`

## 2. Migrate

```bash
npx.cmd prisma migrate dev --name edgeflow_full_schema
npx.cmd prisma generate
```

## 3. Sign in

Start the app:

```bash
npm.cmd run dev
```

Open `http://127.0.0.1:3000/terminal`.

The terminal now includes a Supabase sign-in gate. After sign-in, `POST /api/auth/sync-user` creates or updates:

- `users`
- `Profile`
- `trader_risk_configs`

## 4. Run readiness

In the browser console:

```js
fetch("/api/sandbox/checklist", { method: "POST" }).then(r => r.json()).then(console.log)
```

Expected early-stage results:

- Database checks should pass after migration.
- Environment checks should pass after `.env` is filled.
- Broker auth can warn until a tastytrade sandbox account is connected.
- Streaming can warn until broker streaming is running.
- Execution should remain blocked while `BROKER_API_EXECUTION_ENABLED=false`.

## 5. Fire a test webhook

```bash
curl -X POST http://127.0.0.1:3000/api/webhooks/tradingview ^
  -H "Content-Type: application/json" ^
  -d "{\"secret\":\"YOUR_EDGEFLOW_WEBHOOK_SECRET\",\"ticker\":\"SPY\",\"signalType\":\"CALL\",\"score\":82,\"grade\":\"A\",\"entry\":543.50,\"stopLoss\":541.00,\"tp1\":546.00,\"tp2\":548.50,\"tp3\":551.00,\"regime\":\"TREND_DAY\",\"mtfScore\":\"3/3\",\"quality\":\"STRONG\"}"
```

Expected response includes:

```json
{
  "received": true,
  "signalId": "EF-..."
}
```

## 6. Paper execute

Use the terminal Paper Trading panel with the returned `signalId`, or call:

```js
fetch(`/api/signals/${signalId}/execute`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    mode: "PAPER",
    broker: "PAPER",
    contracts: 1,
    limitPrice: 1.25
  })
}).then(r => r.json()).then(console.log)
```

Then verify:

- `executions` has one open paper execution.
- `signal_events` includes `TRADE_EXECUTED`.
- `signals.status` is `EXECUTED`.
- `/api/paper/positions` returns the open position.
