// ============================================================
// EdgeFlow Signal Registry — Zustand Store
// Phase 3.5
// ============================================================
// This is the single source of truth for all signals,
// executions, journals, and behavioral data in EdgeFlow.
// Every UI component reads from here.
// The webhook API writes to here.
// ============================================================

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

import type {
  Signal,
  SignalStatus,
  SignalGrade,
  SignalQuality,
  MarketRegime,
  ContractRecommendation,
  TradeExecution,
  TradeJournal,
  MentalEdgeScore,
  TraderDNA,
  SignalRegistryStore,
} from "./signal-registry.types";

import {
  updateSignalStatus,
  calculatePnL,
  buildTraderDNA,
} from "./signal-registry.utils";

// ─────────────────────────────────────────────────────────────
// STORE
// ─────────────────────────────────────────────────────────────

export const useSignalRegistry = create<SignalRegistryStore>()(
  persist(
    (set, get) => ({
      // ── State ──────────────────────────────────────────────
      signals:                [],
      contractRecommendations: [],
      executions:             [],
      journals:               [],
      mentalEdgeScores:       [],
      traderDNA:              null,

      // ── Actions ────────────────────────────────────────────

      addSignal: (signal: Signal) => {
        set(state => ({
          signals: [signal, ...state.signals],
        }));
        console.info(`[SignalRegistry] Signal added: ${signal.id} — ${signal.ticker} ${signal.signalType} score:${signal.score}`);
      },

      updateSignalStatus: (signalId: string, status: SignalStatus) => {
        set(state => ({
          signals: state.signals.map(s =>
            s.id === signalId ? updateSignalStatus(s, status) : s
          ),
        }));
      },

      addContractRecommendation: (rec: ContractRecommendation) => {
        set(state => ({
          contractRecommendations: [...state.contractRecommendations, rec],
        }));
        // Link recommendation to signal
        set(state => ({
          signals: state.signals.map(s =>
            s.id === rec.signalId
              ? {
                  ...s,
                  contractRecommendationIds: [
                    ...(s.contractRecommendationIds ?? []),
                    rec.id,
                  ],
                }
              : s
          ),
        }));
      },

      addExecution: (execution: TradeExecution) => {
        set(state => ({
          executions: [execution, ...state.executions],
        }));
        // Update signal status to EXECUTED and link execution ID
        set(state => ({
          signals: state.signals.map(s =>
            s.id === execution.signalId
              ? updateSignalStatus(
                  { ...s, executionId: execution.id },
                  "EXECUTED"
                )
              : s
          ),
        }));
        console.info(`[SignalRegistry] Execution added: ${execution.id} for signal ${execution.signalId}`);
      },

      closeExecution: (
        executionId: string,
        exitPrice: number,
        exitReason: SignalStatus
      ) => {
        set(state => {
          const execution = state.executions.find(e => e.id === executionId);
          if (!execution) return state;

          const signal = state.signals.find(s => s.id === execution.signalId);
          const pnl    = calculatePnL({ ...execution, exitPrice });

          const updatedExecution: TradeExecution = {
            ...execution,
            exitPrice,
            exitTime: new Date(),
            pnl: pnl ?? undefined,
            pnlPct: pnl && execution.entryPrice
              ? +(pnl / (execution.entryPrice * 100 * execution.contracts) * 100).toFixed(2)
              : undefined,
            exitReason,
            status: "CLOSED",
          };

          return {
            executions: state.executions.map(e =>
              e.id === executionId ? updatedExecution : e
            ),
            signals: state.signals.map(s =>
              s.id === execution.signalId
                ? updateSignalStatus(s, exitReason)
                : s
            ),
          };
        });
      },

      addJournal: (journal: TradeJournal) => {
        set(state => ({
          journals: [journal, ...state.journals],
          signals: state.signals.map(s =>
            s.id === journal.signalId
              ? { ...s, journalId: journal.id }
              : s
          ),
        }));
      },

      addMentalEdgeScore: (score: MentalEdgeScore) => {
        set(state => ({
          mentalEdgeScores: [score, ...state.mentalEdgeScores],
        }));
        // Rebuild Trader DNA whenever a new score is added
        const state = get();
        if (state.mentalEdgeScores.length >= 5) {
          const dna = buildTraderDNA(
            score.traderId,
            get().mentalEdgeScores,
            get().signals,
            get().executions
          );
          set({ traderDNA: dna });
        }
      },

      updateTraderDNA: (dna: TraderDNA) => {
        set({ traderDNA: dna });
      },

      // ── Queries ────────────────────────────────────────────

      getSignalById: (id: string) => {
        return get().signals.find(s => s.id === id);
      },

      getSignalsByStatus: (status: SignalStatus) => {
        return get().signals.filter(s => s.status === status);
      },

      getSignalsByRegime: (regime: MarketRegime) => {
        return get().signals.filter(s => s.regime === regime);
      },

      getSignalsByGrade: (grade: SignalGrade) => {
        return get().signals.filter(s => s.grade === grade);
      },

      getExecutionForSignal: (signalId: string) => {
        return get().executions.find(e => e.signalId === signalId);
      },

      getJournalForSignal: (signalId: string) => {
        return get().journals.find(j => j.signalId === signalId);
      },
    }),

    {
      name: "edgeflow-signal-registry",
      storage: createJSONStorage(() => localStorage),
      // Only persist these keys — keep webhookPayload out of localStorage
      partialize: (state) => ({
        signals: state.signals.map(s => ({ ...s, webhookPayload: undefined })),
        contractRecommendations: state.contractRecommendations,
        executions: state.executions,
        journals: state.journals,
        mentalEdgeScores: state.mentalEdgeScores,
        traderDNA: state.traderDNA,
      }),
    }
  )
);

// ─────────────────────────────────────────────────────────────
// SELECTORS  — use these in components for derived data
// ─────────────────────────────────────────────────────────────

export const SignalSelectors = {

  // Open signals ready for execution
  openSignals: (state: SignalRegistryStore) =>
    state.signals.filter(s => s.status === "OPEN"),

  // All signals with grade A or A+
  highGradeSignals: (state: SignalRegistryStore) =>
    state.signals.filter(s => s.grade === "A+" || s.grade === "A"),

  // Win rate across all closed trades
  overallWinRate: (state: SignalRegistryStore) => {
    const closed = state.executions.filter(e => e.status === "CLOSED" && e.pnl !== undefined);
    if (!closed.length) return null;
    const wins = closed.filter(e => (e.pnl ?? 0) > 0).length;
    return +(wins / closed.length * 100).toFixed(1);
  },

  // Total realized P&L
  totalPnL: (state: SignalRegistryStore) =>
    state.executions
      .filter(e => e.pnl !== undefined)
      .reduce((sum, e) => sum + (e.pnl ?? 0), 0),

  // Average Smart Money Score across all signals
  avgScore: (state: SignalRegistryStore) => {
    if (!state.signals.length) return null;
    return Math.round(
      state.signals.reduce((sum, s) => sum + s.score, 0) / state.signals.length
    );
  },

  // Signals by regime for DNA analysis
  signalsByRegime: (state: SignalRegistryStore) =>
    state.signals.reduce((acc, s) => {
      acc[s.regime] = (acc[s.regime] ?? 0) + 1;
      return acc;
    }, {} as Record<MarketRegime, number>),

  // Contracts with recommendations for a signal
  contractsForSignal: (signalId: string) => (state: SignalRegistryStore) =>
    state.contractRecommendations.filter(c => c.signalId === signalId),

  // Full signal bundle (signal + execution + journal + mental edge)
  signalBundle: (signalId: string) => (state: SignalRegistryStore) => ({
    signal:    state.signals.find(s => s.id === signalId),
    execution: state.executions.find(e => e.signalId === signalId),
    journal:   state.journals.find(j => j.signalId === signalId),
    mentalEdge: state.mentalEdgeScores.find(m => m.signalId === signalId),
    contracts: state.contractRecommendations.filter(c => c.signalId === signalId),
  }),
};