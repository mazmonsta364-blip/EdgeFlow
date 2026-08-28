import "dotenv/config";

let prismaClient: any = null;

async function getPrisma() {
  prismaClient ??= (await import("../src/lib/db/client" + ".ts")).prisma;
  return prismaClient;
}

type SourceKey = "RULE" | "MERCHANT_MAP" | "USER_OVERRIDE" | "AI" | "UNCATEGORIZED";

interface Options {
  userId?: string;
  batchId?: string;
  latestBatch: boolean;
  start?: string;
  end?: string;
  top: number;
}

interface SpendingRow {
  id: string;
  userId: string;
  importBatchId: string | null;
  postedAt: Date;
  amountCents: number;
  rawDescription: string;
  normalizedName: string;
  categoryId: string | null;
  categorySource: SourceKey;
  confidence: number | null;
  merchantDisplayName: string | null;
  categoryName: string | null;
  categoryIsSpending: boolean | null;
  isTransfer: boolean;
  excludedFromSpending: boolean;
}

const DETERMINISTIC = new Set<SourceKey>(["RULE", "MERCHANT_MAP"]);
const SOURCE_KEYS: SourceKey[] = ["RULE", "MERCHANT_MAP", "USER_OVERRIDE", "AI", "UNCATEGORIZED"];

function parseArgs(argv: string[]): Options {
  const options: Options = { latestBatch: false, top: 40 };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = argv[i + 1];

    if (arg === "--latestBatch" || arg === "--latest-batch") {
      options.latestBatch = true;
    } else if (arg === "--userId" || arg === "--user-id") {
      if (!next) throw new Error(`${arg} requires a value`);
      options.userId = next;
      i++;
    } else if (arg === "--batchId" || arg === "--batch-id") {
      if (!next) throw new Error(`${arg} requires a value`);
      options.batchId = next;
      i++;
    } else if (arg === "--start") {
      if (!next) throw new Error("--start requires YYYY-MM-DD");
      options.start = next;
      i++;
    } else if (arg === "--end") {
      if (!next) throw new Error("--end requires YYYY-MM-DD");
      options.end = next;
      i++;
    } else if (arg === "--top") {
      if (!next) throw new Error("--top requires a number");
      const parsed = Number(next);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 200) {
        throw new Error("--top must be an integer from 1 to 200");
      }
      options.top = parsed;
      i++;
    } else if (arg === "--help" || arg === "-h") {
      printHelp();
      process.exit(0);
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  return options;
}

function printHelp() {
  console.log(`
Money Intelligence measurement

Usage:
  node --experimental-strip-types scripts/measure-money-intelligence.ts [options]

Options:
  --latestBatch              Measure the latest committed CSV import batch.
  --batchId <id>             Measure one import batch.
  --userId <id>              Limit to one user.
  --start YYYY-MM-DD         Include rows posted on/after this date.
  --end YYYY-MM-DD           Include rows posted on/before this date.
  --top <n>                  Top uncategorized merchants to print. Default: 40.

Recommended first run after CSV import:
  node --experimental-strip-types scripts/measure-money-intelligence.ts --latestBatch
`);
}

function toUtcDate(iso: string) {
  return new Date(`${iso}T00:00:00.000Z`);
}

function decimalToCents(value: { toString(): string } | null | undefined) {
  if (value === null || value === undefined) return 0;
  const raw = value.toString();
  const negative = raw.startsWith("-");
  const [whole = "0", fraction = ""] = raw.replace("-", "").split(".");
  const cents = Number(whole) * 100 + Number((fraction + "00").slice(0, 2));
  return negative ? -cents : cents;
}

function formatMoney(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

function formatPct(numerator: number, denominator: number) {
  if (!denominator) return "n/a";
  return `${((numerator / denominator) * 100).toFixed(1)}%`;
}

function isMeasuredSpending(row: SpendingRow) {
  return (
    row.amountCents < 0 &&
    !row.isTransfer &&
    !row.excludedFromSpending &&
    (row.categoryIsSpending ?? true)
  );
}

async function resolveLatestBatch(userId?: string) {
  const prisma = await getPrisma();
  return prisma.importBatch.findFirst({
    where: {
      source: "CSV",
      status: "COMMITTED",
      ...(userId ? { userId } : {}),
    },
    orderBy: { committedAt: "desc" },
    select: {
      id: true,
      userId: true,
      filename: true,
      importedCount: true,
      skippedCount: true,
      errorCount: true,
      committedAt: true,
    },
  });
}

async function loadRows(options: Options): Promise<{ rows: SpendingRow[]; scope: string }> {
  const prisma = await getPrisma();
  let batchId = options.batchId;
  let scope = "all money transactions";

  if (options.latestBatch) {
    const latest = await resolveLatestBatch(options.userId);
    if (!latest) {
      throw new Error("No committed CSV import batch found. Import a CSV first, then rerun this script.");
    }
    batchId = latest.id;
    scope = `latest batch ${latest.id}${latest.filename ? ` (${latest.filename})` : ""}`;
  } else if (batchId) {
    scope = `batch ${batchId}`;
  }

  const rows = await prisma.financialTransaction.findMany({
    where: {
      ...(options.userId ? { userId: options.userId } : {}),
      ...(batchId ? { importBatchId: batchId } : {}),
      ...(options.start || options.end
        ? {
            postedAt: {
              ...(options.start ? { gte: toUtcDate(options.start) } : {}),
              ...(options.end ? { lte: toUtcDate(options.end) } : {}),
            },
          }
        : {}),
    },
    orderBy: [{ postedAt: "desc" }, { id: "desc" }],
    select: {
      id: true,
      userId: true,
      importBatchId: true,
      postedAt: true,
      amount: true,
      rawDescription: true,
      normalizedName: true,
      categoryId: true,
      categorySource: true,
      confidence: true,
      isTransfer: true,
      excludedFromSpending: true,
      merchant: { select: { displayName: true } },
      category: { select: { name: true, isSpending: true } },
    },
  });

  return {
    scope,
    rows: rows.map((row: any) => ({
      id: row.id,
      userId: row.userId,
      importBatchId: row.importBatchId,
      postedAt: row.postedAt,
      amountCents: decimalToCents(row.amount),
      rawDescription: row.rawDescription,
      normalizedName: row.normalizedName,
      categoryId: row.categoryId,
      categorySource: row.categorySource as SourceKey,
      confidence: row.confidence,
      merchantDisplayName: row.merchant?.displayName ?? null,
      categoryName: row.category?.name ?? null,
      categoryIsSpending: row.category?.isSpending ?? null,
      isTransfer: row.isTransfer,
      excludedFromSpending: row.excludedFromSpending,
    })),
  };
}

function printDecisionHints(deterministicSpendRate: number, needsReviewCount: number, measuredCount: number) {
  console.log("");
  console.log("Decision hints");
  console.log("--------------");

  if (deterministicSpendRate >= 0.8 && needsReviewCount / Math.max(1, measuredCount) <= 0.25) {
    console.log("Strong coverage and tolerable review load: MI-7 or deeper coach work is reasonable.");
  } else if (deterministicSpendRate >= 0.8) {
    console.log("Coverage is strong, but review load is high: prioritize merchant-batched review UX.");
  } else {
    console.log("Coverage is weak: prioritize rules hardening using the top uncategorized merchants below.");
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const { rows, scope } = await loadRows(options);
  const measured = rows.filter(isMeasuredSpending);

  const totalSpendCents = measured.reduce((sum, row) => sum + Math.abs(row.amountCents), 0);
  const deterministicRows = measured.filter((row) => row.categoryId && DETERMINISTIC.has(row.categorySource));
  const categorizedRows = measured.filter((row) => row.categoryId);
  const uncategorizedRows = measured.filter((row) => !row.categoryId);
  const needsReviewRows = measured.filter((row) => !row.categoryId || (row.confidence ?? 1) < 0.7);

  const deterministicSpendCents = deterministicRows.reduce((sum, row) => sum + Math.abs(row.amountCents), 0);
  const categorizedSpendCents = categorizedRows.reduce((sum, row) => sum + Math.abs(row.amountCents), 0);
  const uncategorizedSpendCents = uncategorizedRows.reduce((sum, row) => sum + Math.abs(row.amountCents), 0);
  const needsReviewSpendCents = needsReviewRows.reduce((sum, row) => sum + Math.abs(row.amountCents), 0);

  const bySource = new Map<SourceKey, { count: number; cents: number }>(
    SOURCE_KEYS.map((source) => [source, { count: 0, cents: 0 }]),
  );

  for (const row of measured) {
    const bucket = bySource.get(row.categorySource) ?? { count: 0, cents: 0 };
    bucket.count++;
    bucket.cents += Math.abs(row.amountCents);
    bySource.set(row.categorySource, bucket);
  }

  const topUncategorized = new Map<string, { count: number; cents: number; displayName: string; examples: Set<string> }>();
  for (const row of uncategorizedRows) {
    const key = row.normalizedName || "(blank)";
    const bucket = topUncategorized.get(key) ?? {
      count: 0,
      cents: 0,
      displayName: row.merchantDisplayName ?? (row.normalizedName || "(unknown)"),
      examples: new Set<string>(),
    };
    bucket.count++;
    bucket.cents += Math.abs(row.amountCents);
    if (bucket.examples.size < 3) bucket.examples.add(row.rawDescription);
    topUncategorized.set(key, bucket);
  }

  console.log("");
  console.log("Money Intelligence measurement");
  console.log("==============================");
  console.log(`Scope: ${scope}`);
  if (options.userId) console.log(`User: ${options.userId}`);
  if (options.start || options.end) console.log(`Date window: ${options.start ?? "beginning"} to ${options.end ?? "now"}`);
  console.log("");
  console.log("Coverage");
  console.log("--------");
  console.log(`Measured spending rows: ${measured.length}`);
  console.log(`Measured spending volume: ${formatMoney(totalSpendCents)}`);
  console.log("");
  console.log(`Deterministic hit rate by count: ${formatPct(deterministicRows.length, measured.length)} (${deterministicRows.length}/${measured.length})`);
  console.log(`Deterministic hit rate by spend: ${formatPct(deterministicSpendCents, totalSpendCents)} (${formatMoney(deterministicSpendCents)} / ${formatMoney(totalSpendCents)})`);
  console.log("");
  console.log(`All categorized by count: ${formatPct(categorizedRows.length, measured.length)} (${categorizedRows.length}/${measured.length})`);
  console.log(`All categorized by spend: ${formatPct(categorizedSpendCents, totalSpendCents)} (${formatMoney(categorizedSpendCents)} / ${formatMoney(totalSpendCents)})`);
  console.log("");
  console.log(`Uncategorized gap by count: ${formatPct(uncategorizedRows.length, measured.length)} (${uncategorizedRows.length}/${measured.length})`);
  console.log(`Uncategorized gap by spend: ${formatPct(uncategorizedSpendCents, totalSpendCents)} (${formatMoney(uncategorizedSpendCents)} / ${formatMoney(totalSpendCents)})`);
  console.log("");
  console.log(`Needs-review rows: ${needsReviewRows.length}`);
  console.log(`Needs-review spend: ${formatMoney(needsReviewSpendCents)}`);
  console.log("");
  console.log("By source");
  console.log("---------");
  for (const source of SOURCE_KEYS) {
    const bucket = bySource.get(source)!;
    console.log(`${source.padEnd(14)} ${String(bucket.count).padStart(5)} rows   ${formatPct(bucket.cents, totalSpendCents).padStart(7)}   ${formatMoney(bucket.cents).padStart(10)}`);
  }

  console.log("");
  console.log(`Top ${options.top} uncategorized merchants by spend`);
  console.log("------------------------------------------");
  const ranked = [...topUncategorized.entries()]
    .sort(([, a], [, b]) => b.cents - a.cents)
    .slice(0, options.top);

  if (ranked.length === 0) {
    console.log("None. Nice.");
  } else {
    ranked.forEach(([normalizedName, item], index) => {
      console.log(`${String(index + 1).padStart(2)}. ${item.displayName}`);
      console.log(`    normalized: ${normalizedName}`);
      console.log(`    spend: ${formatMoney(item.cents)} | rows: ${item.count}`);
      console.log(`    examples: ${[...item.examples].join(" | ")}`);
    });
  }

  printDecisionHints(totalSpendCents ? deterministicSpendCents / totalSpendCents : 0, needsReviewRows.length, measured.length);
}

main()
  .catch((error) => {
    console.error("");
    console.error("Measurement failed:");
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prismaClient?.$disconnect();
  });
