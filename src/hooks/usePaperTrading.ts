"use client";

import { useCallback, useState } from "react";

export type PaperTradeStep =
  | "idle"
  | "executing"
  | "open"
  | "closing"
  | "journaling"
  | "scoring"
  | "refreshing"
  | "done"
  | "error";

export type OutcomeType = "TP1_HIT" | "TP2_HIT" | "TP3_HIT" | "STOP_HIT" | "TRADE_CLOSED";

export interface ExecutionParams {
  signalId: string;
  broker?: "PAPER" | "MANUAL" | "TASTYTRADE" | "TRADIER" | "IBKR";
  executionMode?: "PAPER" | "MANUAL" | "BROKER_API";
  contractRecommendationId?: string;
  contracts: number;
  entryPrice: number;
  accountId?: string;
}

export interface OutcomeParams {
  signalId: string;
  outcome: OutcomeType;
  exitPrice?: number;
  pnl?: number;
  pnlPct?: number;
  notes?: string;
}

export interface JournalParams {
  signalId: string;
  type: "pre" | "post";
  preTradeReadiness?: number;
  preTradeSleep?: number;
  preTradeConfidence?: number;
  preTradeStress?: number;
  preTradeMood?: "CONFIDENT" | "NEUTRAL" | "ANXIOUS" | "FEARFUL" | "GREEDY";
  thesis?: string;
  executionNotes?: string;
  followedPlan?: boolean;
  followedSizing?: boolean;
  followedStopLoss?: boolean;
  tookTP1?: boolean;
  tookTP2?: boolean;
  mistakes?: string[];
  lessons?: string;
  exitNotes?: string;
}

export interface PaperTradeState {
  step: PaperTradeStep;
  executionId?: string;
  fillPrice?: number;
  slippage?: number;
  outcome?: OutcomeType;
  pnl?: number;
  scoreId?: string;
  overallScore?: number;
  error?: string;
  lastUpdated?: Date;
}

async function apiPost<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data?.message ?? data?.error ?? `HTTP ${response.status}`);
  }

  return data as T;
}

export function usePaperTrading() {
  const [state, setState] = useState<PaperTradeState>({ step: "idle" });

  const setStep = useCallback((step: PaperTradeStep, extra: Partial<PaperTradeState> = {}) => {
    setState(previous => ({ ...previous, step, error: undefined, lastUpdated: new Date(), ...extra }));
  }, []);

  const setError = useCallback((error: string) => {
    setState(previous => ({ ...previous, step: "error", error, lastUpdated: new Date() }));
  }, []);

  const submitExecution = useCallback(async (params: ExecutionParams) => {
    setStep("executing");
    try {
      const result = await apiPost<{
        execution?: { id: string; entryPrice: number; slippage?: number | null };
        order?: { fillPrice?: number };
      }>(`/api/signals/${params.signalId}/execute`, {
        mode: params.executionMode ?? "PAPER",
        broker: params.broker ?? "PAPER",
        contractRecommendationId: params.contractRecommendationId,
        contracts: params.contracts,
        limitPrice: params.entryPrice,
        accountId: params.accountId,
      });

      setStep("open", {
        executionId: result.execution?.id,
        fillPrice: result.order?.fillPrice ?? result.execution?.entryPrice,
        slippage: result.execution?.slippage ?? undefined,
      });
    } catch (error: any) {
      setError(error.message ?? "Execution failed");
    }
  }, [setError, setStep]);

  const recordOutcome = useCallback(async (params: OutcomeParams) => {
    setStep("closing");
    try {
      await apiPost(`/api/signals/${params.signalId}/events`, {
        eventType: params.outcome,
        price: params.exitPrice,
        notes: params.notes,
        metadata: { pnl: params.pnl, pnlPct: params.pnlPct },
      });

      setStep("journaling", { outcome: params.outcome, pnl: params.pnl });
    } catch (error: any) {
      setError(error.message ?? "Failed to record outcome");
    }
  }, [setError, setStep]);

  const saveJournal = useCallback(async (params: JournalParams) => {
    try {
      const { signalId, type, ...journal } = params;
      await apiPost(`/api/signals/${signalId}/journal`, { type, ...journal });
      if (type === "post") setStep("scoring");
    } catch (error: any) {
      setError(error.message ?? "Failed to save journal");
    }
  }, [setError, setStep]);

  const scoreTrade = useCallback(async (signalId: string) => {
    setStep("scoring");
    try {
      const result = await apiPost<{
        mentalEdgeScore?: { id: string; overallScore: number };
      }>(`/api/signals/${signalId}/mental-edge-score`, {});
      setStep("refreshing", {
        scoreId: result.mentalEdgeScore?.id,
        overallScore: result.mentalEdgeScore?.overallScore,
      });
    } catch (error: any) {
      console.warn("[usePaperTrading] Mental Edge score failed:", error.message);
      setStep("refreshing");
    }
  }, [setStep]);

  const refreshAlignment = useCallback(async (signalId: string) => {
    setStep("refreshing");
    try {
      await apiPost(`/api/signals/${signalId}/alignment/refresh`, {});
    } catch (error: any) {
      console.warn("[usePaperTrading] Alignment refresh failed:", error.message);
    } finally {
      setStep("done");
    }
  }, [setStep]);

  const runFullPostTradeLoop = useCallback(async (params: {
    signalId: string;
    outcome: OutcomeType;
    exitPrice: number;
    pnl: number;
    pnlPct: number;
    journal: Omit<JournalParams, "signalId" | "type">;
  }) => {
    await recordOutcome(params);
    await saveJournal({ signalId: params.signalId, type: "post", ...params.journal });
    await scoreTrade(params.signalId);
    await refreshAlignment(params.signalId);
  }, [recordOutcome, refreshAlignment, saveJournal, scoreTrade]);

  const reset = useCallback(() => setState({ step: "idle" }), []);

  return {
    state,
    submitExecution,
    recordOutcome,
    saveJournal,
    scoreTrade,
    refreshAlignment,
    runFullPostTradeLoop,
    reset,
  };
}
