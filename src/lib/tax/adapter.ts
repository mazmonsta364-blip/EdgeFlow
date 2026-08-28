import type { TradeExecution } from "@prisma/client";
import { prisma } from "@/lib/db/client";
import { classifyClosedTrade, type TaxExecutionInput } from "./classification";

const BROAD_BASED_INDEXES = new Set(["SPX", "SPXW", "XSP", "NDX", "NDXP", "RUT", "RUTW", "VIX", "VIXW"]);

export function mapExecutionToTaxInput(execution: TradeExecution): TaxExecutionInput {
  if (!execution.exitTime || execution.exitPrice == null) {
    throw new Error(`TradeExecution ${execution.id} is not closed enough for tax classification.`);
  }

  const multiplier = 100;
  const quantity = execution.contracts;
  const costBasis = execution.entryPrice * quantity * multiplier;
  const proceeds = execution.exitPrice * quantity * multiplier;
  const underlyingSymbol = execution.ticker.toUpperCase();

  return {
    executionId: execution.id,
    userId: execution.traderId,
    broker: String(execution.broker),
    symbol: execution.ticker,
    underlyingSymbol,
    instrumentType: BROAD_BASED_INDEXES.has(underlyingSymbol) ? "INDEX_OPTION" : "EQUITY_OPTION",
    openedAt: execution.entryTime ?? null,
    closedAt: execution.exitTime,
    quantity,
    costBasis,
    proceeds,
    fees: 0,
    side: "LONG",
    contractMetadata: {
      isBroadBasedIndex: BROAD_BASED_INDEXES.has(underlyingSymbol),
      multiplier,
      expiration: execution.expiration,
    },
    externalTradeId: execution.brokerOrderId ?? undefined,
  };
}

export async function processClosedTradeForTax(executionId: string) {
  const execution = await prisma.tradeExecution.findUnique({ where: { id: executionId } });
  if (!execution) throw new Error(`TradeExecution ${executionId} not found.`);
  const result = await classifyClosedTrade(mapExecutionToTaxInput(execution));
  void import("./snapshot")
    .then(({ writeTaxLiabilitySnapshot }) =>
      writeTaxLiabilitySnapshot({
        userId: execution.traderId,
        taxYear: (execution.exitTime ?? new Date()).getFullYear(),
        triggerType: "TRADE_CLOSE",
      })
    )
    .catch(error => {
      console.warn("[TaxWallet] post-close snapshot skipped:", {
        executionId,
        error: String(error),
      });
    });
  return result;
}
