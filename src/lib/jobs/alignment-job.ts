// ============================================================
// EdgeFlow Smart Money Alignment Score™ — Phase 8C
// lib/jobs/alignment-job.ts
// ============================================================
// Updates Signal.alignmentScore and related fields whenever
// any of the six input layers changes. Triggered three ways:
//
//   1. Immediately when a signal is created (webhook)
//      → Initial score with whatever data exists at fire time
//
//   2. Nightly after market-close-rollup + bubble-engine jobs
//      → Refreshes all OPEN signals with updated market data
//
//   3. On-demand when Mental Edge behavioral score is recorded
//      → Refreshes the specific signal that just got scored
//
// Add to vercel.json (runs after bubble engine):
//   { "path": "/api/jobs/alignment-refresh", "schedule": "0 7 * * *" }
// ============================================================

import {
  calculateAlignmentScore,
  signalToAlignmentInputs,
  type AlignmentResult,
} from "@/lib/smart-money-alignment";
import { prisma } from "@/lib/db/client";
import { getBehavioralAlignmentFactor } from "@/lib/mental-edge/alignment-factor";

// ─────────────────────────────────────────────────────────────
// GRADE MAPPING — AlignmentGrade → Prisma SignalGrade enum
// Alignment uses finer grades (A-, B-) that the main SignalGrade
// enum doesn't have. Map down to the nearest stored value.
// ─────────────────────────────────────────────────────────────

const gradeToEnum: Record<string, string> = {
  "A+": "A_PLUS", "A": "A",  "A-": "A",
  "B+": "B_PLUS", "B": "B",  "B-": "B",
  "C+": "C_PLUS", "C": "C",
  "D":  "C",
};

// ─────────────────────────────────────────────────────────────
// CORE — compute and persist alignment for a single signal
// ─────────────────────────────────────────────────────────────

export async function refreshSignalAlignment(
  signalId: string,
  traderBaseline?: number
): Promise<AlignmentResult | null> {

  const signal = await prisma.signal.findUnique({
    where:   { id: signalId },
    include: { trader: { select: { defaultRiskPct: true } } },
  });

  if (!signal) {
    console.warn(`[AlignmentJob] Signal ${signalId} not found`);
    return null;
  }

  const baseline = traderBaseline
    ?? signal.trader?.defaultRiskPct
    ?? 1.0;

  // Also fetch the latest behavioral score from Mental Edge —
  // it's not stored on the Signal row itself, but in MentalEdgeScore
  // keyed to this signal (if a journal + score exists)
  const behavioralScore = await getBehavioralAlignmentFactor(signal.traderId);

  // Also fetch the latest market mover snapshot for this ticker
  // to get the most recent flow/congress/institutional scores
  const moverSnapshot = await prisma.marketMoverSnapshot.findFirst({
    where: { ticker: signal.ticker },
    orderBy: { date: "desc" },
    select: {
      flowScore:          true,
      congressScore:      true,
      institutionalScore: true,
      overallConfidence:  true,
    },
  });

  // Build inputs — prefer signal-level scores where available
  // (written at signal creation time), fall back to today's
  // snapshot for scores that weren't present at signal fire time
  const signalWithBehavioral = {
    ...signal,
    behavioralScore: behavioralScore ?? signal.behavioralScore,
    // Snapshot scores fill in gaps, but don't override signal-level values
    flowScore:          signal.flowScore          ?? moverSnapshot?.flowScore,
    congressScore:      signal.congressScore      ?? moverSnapshot?.congressScore,
    institutionalScore: signal.institutionalScore ?? moverSnapshot?.institutionalScore,
  };

  const inputs  = signalToAlignmentInputs(signalWithBehavioral as any, baseline);
  const result  = calculateAlignmentScore(inputs);

  // Persist back to Signal row
  await prisma.signal.update({
    where: { id: signalId },
    data: {
      alignmentScore: result.finalScore,
      alignmentGrade: gradeToEnum[result.grade] as any,
      // Store the AI narrative and permission in a dedicated
      // JSON field so the UI can display without re-computing
      // (Phase 8C adds this field — see migration note below)
      alignmentPayload: {
        // Top-level fields stored redundantly here so the API
        // can serve the full AlignmentResult from one JSON read
        // without joining back to Signal columns.
        finalScore:       result.finalScore,
        grade:            result.grade,
        headline:         result.headline,
        summary:          result.summary,
        bullets:          result.bullets,
        permission:       result.permission,
        suggestedRiskPct: result.suggestedRiskPct,
        cyclePenalty:     result.cyclePenalty,
        cycleWarning:     result.cycleWarning,
        dataCompleteness: result.dataCompleteness,
        contributions:    result.contributions,
        computedAt:       new Date().toISOString(),
      } as any,
    },
  });

  console.info(
    `[AlignmentJob] ${signalId} → score:${result.finalScore} ` +
    `grade:${result.grade} permission:${result.permission} ` +
    `risk:${result.suggestedRiskPct}% completeness:${(result.dataCompleteness * 100).toFixed(0)}%`
  );

  return result;
}

// ─────────────────────────────────────────────────────────────
// NIGHTLY BATCH — refresh all OPEN signals
// Runs after the bubble engine job so cycle data is fresh.
// Only processes OPEN signals — closed trades don't need
// updated alignment scores.
// ─────────────────────────────────────────────────────────────

export async function runNightlyAlignmentRefresh(): Promise<{
  processed: number;
  failed:    number;
  skipped:   number;
}> {
  const startedAt  = Date.now();
  let processed = 0, failed = 0, skipped = 0;

  const openSignals = await prisma.signal.findMany({
    where:  { status: { in: ["OPEN", "EXECUTED"] } },
    select: { id: true, traderId: true },
  });

  // Load all trader baselines in one query rather than N queries
  const traderIds = [...new Set(openSignals.map(s => s.traderId))];
  const traders   = await prisma.user.findMany({
    where:  { id: { in: traderIds } },
    select: { id: true, defaultRiskPct: true },
  });
  const baselineMap = Object.fromEntries(traders.map(t => [t.id, t.defaultRiskPct]));

  for (const signal of openSignals) {
    try {
      const baseline = baselineMap[signal.traderId] ?? 1.0;
      const result   = await refreshSignalAlignment(signal.id, baseline);
      result ? processed++ : skipped++;
    } catch (err) {
      console.error(`[AlignmentJob] Failed for ${signal.id}:`, err);
      failed++;
    }
  }

  console.info(
    `[AlignmentJob] Nightly refresh complete in ${Date.now() - startedAt}ms — ` +
    `processed:${processed} failed:${failed} skipped:${skipped}`
  );

  return { processed, failed, skipped };
}

// ─────────────────────────────────────────────────────────────
// TRIGGER — called immediately after a new signal is created
// in the webhook, so the signal ships with an initial alignment
// score rather than null fields.
// ─────────────────────────────────────────────────────────────

export async function computeInitialAlignment(
  signalId: string,
  traderBaseline: number
): Promise<AlignmentResult | null> {
  // Same as refreshSignalAlignment — the only difference is
  // the name conveys intent at the call site in the webhook
  return refreshSignalAlignment(signalId, traderBaseline);
}

// ─────────────────────────────────────────────────────────────
// MIGRATION NOTE
// ─────────────────────────────────────────────────────────────
// Add this field to the Signal model in schema.prisma:
//
//   alignmentPayload Json?   // stores full AlignmentResult
//                            // so UI never re-computes, just reads
//
// Migration name:
//   npx prisma migrate dev --name phase_8c_alignment_payload
// ─────────────────────────────────────────────────────────────
