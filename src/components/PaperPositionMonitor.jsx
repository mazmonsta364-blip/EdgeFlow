"use client";

import { useMemo, useState } from "react";
import { quoteStreamStatusDisplay, useLiveQuotes } from "@/hooks/useLiveQuotes";
import { usePaperPositions } from "@/hooks/usePaperPositions";
import { EmptyState, formatMoney, formatPct, Panel, SecondaryButton, StatusPill } from "./edgeflow-ui";
import TradeFixerPanel from "./TradeFixerPanel";

export default function PaperPositionMonitor({ symbols = ["SPY", "QQQ", "NVDA"], onCloseComplete }) {
  const [watchlist, setWatchlist] = useState(symbols.join(","));
  const [expandedFixer, setExpandedFixer] = useState(null);
  const symbolList = useMemo(() => watchlist.split(",").map(item => item.trim().toUpperCase()).filter(Boolean), [watchlist]);
  const quotes = useLiveQuotes(symbolList);
  const positions = usePaperPositions({
    liveQuotes: quotes.quotes,
    onAutoClose: onCloseComplete,
  });
  const stream = quoteStreamStatusDisplay(quotes.streamStatus);

  return (
    <Panel
      title="Paper Position Monitor"
      eyebrow="Live quotes"
      action={<StatusPill value={`${stream.label}${quotes.fallbackActive ? " fallback" : ""}`} />}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          value={watchlist}
          onChange={event => setWatchlist(event.target.value)}
          className="min-h-10 flex-1 rounded-md border border-slate-300 px-3 text-sm"
        />
        <SecondaryButton onClick={positions.refresh} disabled={positions.loading}>Refresh</SecondaryButton>
      </div>

      <div className="grid gap-2">
        {positions.positions.length ? positions.positions.map(position => (
          <div key={position.executionId} className="rounded-md border border-slate-200 p-3 text-sm">
            <div className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto_auto] md:items-center">
              <div>
                <p className="font-semibold text-slate-950">{position.ticker} {position.signalType} {position.strike}</p>
                <p className="text-slate-500">{position.signalId}</p>
              </div>
              <StatusPill value={position.nearestLevel} />
              <span className="font-semibold text-slate-900">{formatMoney(position.livePnL)}</span>
              <button
                type="button"
                onClick={() => setExpandedFixer(previous => previous === position.executionId ? null : position.executionId)}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold"
              >
                Fix Trade
              </button>
              <button
                type="button"
                onClick={() => positions.manualClose(position.executionId, position.liveOptionPrice, "Manual close from monitor")}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold"
              >
                Close
              </button>
              <p className="md:col-span-5 text-xs text-slate-500">
                Underlying {formatMoney(position.liveUnderlyingPrice)} | Option {formatMoney(position.liveOptionPrice)} | P/L {formatPct(position.livePnLPct)}
              </p>
            </div>
            {expandedFixer === position.executionId ? (
              <TradeFixerPanel
                position={position}
                onRepairComplete={(result) => {
                  if (result?.closed) {
                    positions.refresh();
                    setExpandedFixer(null);
                  }
                }}
              />
            ) : null}
          </div>
        )) : <EmptyState title="No open paper positions" detail={positions.error ?? "Open a paper trade to watch live position behavior here."} />}
      </div>
    </Panel>
  );
}
