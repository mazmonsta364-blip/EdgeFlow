# Money Intelligence

## Safe Migration Flow

Use `--create-only` first so the SQL can be inspected before it touches the shared EdgeFlow database:

```bash
npx.cmd prisma migrate dev --name money_intelligence_foundation --create-only
```

After confirming the generated SQL is additive-only, apply it:

```bash
npx.cmd prisma migrate deploy
node --experimental-strip-types prisma/seed-spending-categories.ts
```

Do not accept a Prisma reset prompt on a database that contains Mental Edge or Tax Wallet verification data.

## Verification Capture

Keep AI categorization off for the first real import:

```env
FF_MI_AI_CATEGORIZE=false
```

After importing one real bank export through `/money`, run:

```bash
npm.cmd run money:measure -- --latestBatch
```

Useful variants:

```bash
npm.cmd run money:measure -- --latestBatch --userId <supabase-user-id>
npm.cmd run money:measure -- --batchId <import-batch-id>
npm.cmd run money:measure -- --start 2026-01-01 --end 2026-06-30
```

The report prints:

- deterministic hit rate by count: `(RULE + MERCHANT_MAP) / measured spending rows`
- deterministic hit rate by spend: `(RULE + MERCHANT_MAP) spend / measured spending volume`
- all-categorized coverage, so AI/user overrides are visible separately
- uncategorized gap by count and spend
- needs-review row count and spend
- top 40 uncategorized merchants by spend, with raw examples

Measured spending rows exclude transfers, user-excluded rows, inflows, and categories marked non-spending. That keeps the coverage number tied to what the Money dashboard actually presents as spend.

The old SQL equivalent for the top-40 backlog is:

```sql
SELECT
  "normalizedName",
  COUNT(*) AS hits,
  SUM(ABS(amount)) AS total
FROM "FinancialTransaction"
WHERE "userId" = '<you>'
  AND "categoryId" IS NULL
  AND amount < 0
GROUP BY "normalizedName"
ORDER BY total DESC
LIMIT 40;
```

That output should decide whether the next sprint is MI-7, merchant-batched review UX, or more deterministic rules.
