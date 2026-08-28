import type { Cents, IsoDate, TransferCandidate } from "./types";

export interface TransferOptions {
  windowDays?: number;
  amountTolerance?: Cents;
}

export interface TransferPair {
  outflowId: string;
  inflowId: string;
  amountCents: Cents;
  dayGap: number;
  confidence: number;
}

export interface TransferResult {
  pairs: TransferPair[];
  transferIds: Set<string>;
  unmatchedHints: Array<{ id: string; reason: string }>;
}

const TRANSFER_KEYWORDS = [
  "transfer", "xfer", "payment thank you", "thank you payment", "autopay", "auto pay",
  "online payment", "card payment", "credit card payment", "pymt", "internal transfer",
  "to savings", "from savings", "edgeflow tax reserve", "tax reserve", "zelle",
  "venmo cashout", "ach transfer",
];

function daysBetween(a: IsoDate, b: IsoDate): number {
  const ms = Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`);
  return Math.abs(Math.round(ms / 86_400_000));
}

function hasTransferKeyword(name: string): boolean {
  const n = name.toLowerCase();
  return TRANSFER_KEYWORDS.some(keyword => n.includes(keyword));
}

export function detectTransfers(transactions: TransferCandidate[], options: TransferOptions = {}): TransferResult {
  const windowDays = options.windowDays ?? 4;
  const tolerance = options.amountTolerance ?? 0;
  const outflows = transactions.filter(txn => txn.amountCents < 0);
  const inflows = transactions.filter(txn => txn.amountCents > 0);
  const inflowsByAmount = new Map<number, TransferCandidate[]>();

  for (const txn of inflows) {
    const key = Math.abs(txn.amountCents);
    const bucket = inflowsByAmount.get(key);
    if (bucket) bucket.push(txn);
    else inflowsByAmount.set(key, [txn]);
  }

  const used = new Set<string>();
  const pairs: TransferPair[] = [];
  const sortedOutflows = [...outflows].sort((a, b) =>
    a.postedOn === b.postedOn ? a.id.localeCompare(b.id) : a.postedOn.localeCompare(b.postedOn),
  );

  for (const out of sortedOutflows) {
    if (used.has(out.id)) continue;
    const target = Math.abs(out.amountCents);
    const candidateAmounts = [target];
    for (let delta = 1; delta <= tolerance; delta++) candidateAmounts.push(target - delta, target + delta);

    let best: { txn: TransferCandidate; gap: number } | null = null;
    for (const amount of candidateAmounts) {
      for (const candidate of inflowsByAmount.get(amount) ?? []) {
        if (used.has(candidate.id)) continue;
        if (candidate.accountId === out.accountId) continue;
        const gap = daysBetween(out.postedOn, candidate.postedOn);
        if (gap > windowDays) continue;
        if (!best || gap < best.gap) best = { txn: candidate, gap };
      }
    }

    if (!best) continue;
    used.add(out.id);
    used.add(best.txn.id);
    const keywordSupport = hasTransferKeyword(out.normalizedName) || hasTransferKeyword(best.txn.normalizedName);
    let confidence = 0.8;
    if (keywordSupport) confidence += 0.15;
    if (best.gap === 0) confidence += 0.05;
    pairs.push({
      outflowId: out.id,
      inflowId: best.txn.id,
      amountCents: out.amountCents,
      dayGap: best.gap,
      confidence: Math.min(1, Math.round(confidence * 100) / 100),
    });
  }

  const unmatchedHints: Array<{ id: string; reason: string }> = [];
  for (const txn of transactions) {
    if (!used.has(txn.id) && hasTransferKeyword(txn.normalizedName)) {
      unmatchedHints.push({
        id: txn.id,
        reason: "Description suggests a transfer, but no matching leg was found in a connected account.",
      });
    }
  }

  return { pairs, transferIds: used, unmatchedHints };
}
