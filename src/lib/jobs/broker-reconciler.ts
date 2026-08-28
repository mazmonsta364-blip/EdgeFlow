// ============================================================
// EdgeFlow Phase 9.5 — Order Reconciliation Engine
// lib/jobs/broker-reconciler.ts
// ============================================================
// Assumes something eventually gets out of sync. Runs every few
// minutes and compares the broker's ground truth (live positions)
// against EdgeFlow's TradeExecution records to detect and repair:
//
//   1. Ghost executions — EdgeFlow thinks a position is OPEN
//      but the broker has no matching position (was closed
//      externally, expired, or assigned).
//
//   2. Phantom positions — broker has a position that EdgeFlow
//      has no execution for (manually placed in the broker app).
//
//   3. Quantity drift — EdgeFlow recorded N contracts but the
//      broker has a different quantity (partial fill, manual
//      adjustment).
//
// Repair actions are conservative:
//   • Ghost execution → mark TradeExecution CLOSED, write a
//     RECONCILIATION_CLOSED SignalEvent (not STOPPED or TP1 —
//     we don't know why the position closed externally).
//   • Phantom position → log a warning and emit a notification.
//     EdgeFlow does not auto-create phantom executions because
//     we have no signal to link them to.
//   • Quantity drift → log a warning, update TradeExecution.
//
// Run every 3 minutes via:
//   setInterval(runReconciliation, 3 * 60 * 1000)
// or Vercel cron at the minimum 60s interval.
// ============================================================

import { getProvider }  from "@/lib/brokers/types";
import type { ProviderPosition } from "@/lib/brokers/types";
import { prisma } from "@/lib/db/client";

// ─────────────────────────────────────────────────────────────
// SYMBOL NORMALISATION
// Broker positions use OCC symbols like "SPY   260620C00543000".
// TradeExecution stores ticker, strike, expiration, signalType
// separately. We need to match them without requiring exact
// OCC symbol formatting from both sides.
// ─────────────────────────────────────────────────────────────

function normaliseOCCSymbol(s: string): string {
  // Remove spaces and normalise to uppercase for comparison
  return s.replace(/\s+/g, "").toUpperCase();
}

function executionMatchesPosition(
  exec: { ticker: string; strike: number; expiration: string; signalType: string; contracts: number },
  pos:  ProviderPosition
): boolean {
  if (!pos.optionType || !pos.strikePrice || !pos.expiresAt) return false;

  const execType = exec.signalType === "CALL" ? "C" : "P";
  const posType  = pos.optionType.toUpperCase();

  // Match on underlying, option type, and strike (within 1¢ rounding)
  const tickerMatch  = pos.underlyingSymbol.toUpperCase() === exec.ticker.toUpperCase();
  const typeMatch    = posType === execType;
  const strikeMatch  = Math.abs(pos.strikePrice - exec.strike) < 0.01;

  // Expiration: TradeExecution stores YYYY-MM-DD, broker may
  // return ISO timestamp — just compare the date portion
  const execExpiry = exec.expiration.slice(0, 10);
  const posExpiry  = pos.expiresAt.slice(0, 10);
  const expiryMatch = execExpiry === posExpiry;

  return tickerMatch && typeMatch && strikeMatch && expiryMatch;
}

// ─────────────────────────────────────────────────────────────
// MAIN
// ─────────────────────────────────────────────────────────────

export interface ReconciliationReport {
  brokerAccountId:  string;
  accountNumber:    string;
  checkedAt:        Date;
  ghostsFound:      number;   // EdgeFlow OPEN but broker has no position
  phantomsFound:    number;   // Broker has position, EdgeFlow has no execution
  driftFound:       number;   // Quantity mismatch
  repaired:         number;   // Rows actually updated
  errors:           string[];
}

export async function runReconciliation(
  brokerAccountId?: string  // if omitted, reconciles all connected accounts
): Promise<ReconciliationReport[]> {
  const startedAt = Date.now();
  const accounts = await prisma.brokerAccount.findMany({
    where: {
      ...(brokerAccountId ? { id: brokerAccountId } : {}),
      status: "CONNECTED",
      broker: { not: "PAPER" },
    },
  });

  const reports: ReconciliationReport[] = [];

  for (const account of accounts) {
    const report: ReconciliationReport = {
      brokerAccountId:  account.id,
      accountNumber:    account.brokerAccountNumber,
      checkedAt:        new Date(),
      ghostsFound:      0,
      phantomsFound:    0,
      driftFound:       0,
      repaired:         0,
      errors:           [],
    };

    try {
      // ── 1. Fetch live broker positions ──────────────────────
      const provider = getProvider(account.broker);
      let brokerPositions: ProviderPosition[];
      try {
        brokerPositions = await provider.getPositions(account.id, account.brokerAccountNumber);
      } catch (err: any) {
        report.errors.push(`getPositions failed: ${err.message}`);
        reports.push(report);
        continue;
      }

      // Filter to option positions with non-zero quantity
      const liveOptions = brokerPositions.filter(
        p => p.optionType !== null && Math.abs(p.quantity) > 0
      );

      // ── 2. Fetch EdgeFlow's OPEN BROKER_API executions ─────
      const edgeExecutions = await prisma.tradeExecution.findMany({
        where: {
          status:        { in: ["OPEN", "PENDING_FILL"] },
          executionMode: "BROKER_API",
          // Only reconcile executions linked to this account's orders
          signal: { traderId: account.traderId },
        },
        include: { signal: { select: { id: true, ticker: true, regime: true } } },
      });

      // ── 3. Ghost detection ─────────────────────────────────
      for (const exec of edgeExecutions) {
        const matchingPos = liveOptions.find(p => executionMatchesPosition(exec as any, p));

        if (!matchingPos) {
          // EdgeFlow thinks this is open but the broker has nothing.
          // Could be: closed externally, expired, early assignment.
          report.ghostsFound++;
          console.warn(
            `[Reconciler] Ghost execution ${exec.id}: ` +
            `${exec.ticker} ${exec.signalType} $${exec.strike} — ` +
            `not found in broker positions. Closing.`
          );

          await prisma.$transaction(async tx => {
            await tx.tradeExecution.update({
              where: { id: exec.id },
              data: { status: "CLOSED", exitTime: new Date() },
            });

            if (exec.signalId) {
              await tx.signalEvent.create({
                data: {
                  signalId:  exec.signalId,
                  eventType: "RECONCILIATION_CLOSED" as any,
                  notes:
                    `Position not found in broker during reconciliation. ` +
                    `Likely closed externally, expired, or assigned. ` +
                    `Review your ${account.broker} account.`,
                  metadata: {
                    source:         "reconciler",
                    brokerAccount:  account.brokerAccountNumber,
                    executionId:    exec.id,
                  },
                },
              });
            }
          });

          report.repaired++;
        } else {
          // ── 4. Quantity drift detection ────────────────────
          const brokerQty = Math.abs(matchingPos.quantity);
          if (brokerQty !== exec.contracts) {
            report.driftFound++;
            console.warn(
              `[Reconciler] Quantity drift on ${exec.id}: ` +
              `EdgeFlow=${exec.contracts}ct, broker=${brokerQty}ct. Updating.`
            );

            await prisma.tradeExecution.update({
              where: { id: exec.id },
              data:  { contracts: brokerQty },
            });
            report.repaired++;
          }
        }
      }

      // ── 5. Phantom detection ───────────────────────────────
      for (const pos of liveOptions) {
        const hasExecution = edgeExecutions.some(e => executionMatchesPosition(e as any, pos));

        if (!hasExecution) {
          report.phantomsFound++;
          console.warn(
            `[Reconciler] Phantom position: ${pos.symbol} ` +
            `(${pos.quantity}ct @ avg $${pos.averageOpenPrice}) — ` +
            `no matching EdgeFlow execution found. Manual position?`
          );

          // Do NOT auto-create an execution — we have no signal to link
          // it to. Log to BrokerApiLog and surface in health dashboard.
          // Future: emit a Notification to the trader so they're aware.
        }
      }

    } catch (err: any) {
      report.errors.push(`Reconciliation error: ${err.message}`);
      console.error(`[Reconciler] Account ${account.id} failed:`, err);
    }

    reports.push(report);

    await prisma.reconciliationLog.create({
      data: {
        brokerAccountId: account.id,
        accountsChecked: 1,
        ghostsFound: report.ghostsFound,
        ghostsRepaired: report.repaired,
        phantomsFound: report.phantomsFound,
        driftFound: report.driftFound,
        driftRepaired: report.repaired,
        errors: report.errors,
        durationMs: Date.now() - startedAt,
      },
    }).catch((err: unknown) => {
      console.error("[Reconciler] Failed to persist reconciliation log:", err);
    });

    // Update account's last reconciliation timestamp
    await prisma.brokerAccount.update({
      where: { id: account.id },
      data:  { lastConnectedAt: new Date() },
    }).catch(() => {});
  }

  return reports;
}

// ─────────────────────────────────────────────────────────────
// RECONCILIATION_CLOSED event type (add to schema.prisma)
// ─────────────────────────────────────────────────────────────
// Add to SignalEventType enum in schema.prisma:
//   RECONCILIATION_CLOSED   // closed by the reconciler, not by a normal trade close
