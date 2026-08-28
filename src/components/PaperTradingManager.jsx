"use client";

import { useState } from "react";
import { usePaperTrading } from "@/hooks/usePaperTrading";
import { Field, Metric, Panel, PrimaryButton, SecondaryButton, StatusPill } from "./edgeflow-ui";

export default function PaperTradingManager() {
  const trading = usePaperTrading();
  const [signalId, setSignalId] = useState("");
  const [contracts, setContracts] = useState("1");
  const [entryPrice, setEntryPrice] = useState("1.25");

  function submit() {
    trading.submitExecution({
      signalId,
      contracts: Number(contracts),
      entryPrice: Number(entryPrice),
      executionMode: "PAPER",
      broker: "PAPER",
    });
  }

  return (
    <Panel title="Paper Trading Manager" eyebrow="Execution rehearsal" action={<StatusPill value={trading.state.step} />}>
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Signal ID" value={signalId} onChange={setSignalId} placeholder="EF-..." />
        <Field label="Contracts" value={contracts} onChange={setContracts} type="number" />
        <Field label="Entry price" value={entryPrice} onChange={setEntryPrice} type="number" />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <PrimaryButton onClick={submit} disabled={!signalId || trading.state.step === "executing"}>Open Paper Trade</PrimaryButton>
        <SecondaryButton onClick={() => trading.refreshAlignment(signalId)} disabled={!signalId}>Refresh Alignment</SecondaryButton>
        <SecondaryButton onClick={trading.reset}>Reset</SecondaryButton>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        <Metric label="Fill price" value={trading.state.fillPrice ?? "-"} />
        <Metric label="Slippage" value={trading.state.slippage ?? "-"} />
        <Metric label="Mental score" value={trading.state.overallScore ?? "-"} tone="blue" />
      </div>
      {trading.state.error ? <p className="mt-3 text-sm text-red-700">{trading.state.error}</p> : null}
    </Panel>
  );
}
