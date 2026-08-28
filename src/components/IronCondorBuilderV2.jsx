"use client";

import { useMemo, useState } from "react";
import { Field, Metric, Panel, StatusPill } from "./edgeflow-ui";

export default function IronCondorBuilderV2() {
  const [ticker, setTicker] = useState("SPY");
  const [price, setPrice] = useState("542");
  const [width, setWidth] = useState("5");
  const [credit, setCredit] = useState("1.25");
  const [expiration, setExpiration] = useState("2026-08-21");

  const spread = useMemo(() => {
    const spot = Number(price);
    const wing = Number(width);
    const netCredit = Number(credit);
    return {
      shortPut: spot - wing,
      longPut: spot - wing * 2,
      shortCall: spot + wing,
      longCall: spot + wing * 2,
      maxLoss: Math.max(0, (wing - netCredit) * 100),
      maxProfit: Math.max(0, netCredit * 100),
    };
  }, [credit, price, width]);

  return (
    <Panel title="Iron Condor Builder V2" eyebrow="Spread lab" action={<StatusPill value={ticker} />}>
      <div className="grid gap-3 md:grid-cols-5">
        <Field label="Ticker" value={ticker} onChange={setTicker} />
        <Field label="Spot" value={price} onChange={setPrice} type="number" />
        <Field label="Wing width" value={width} onChange={setWidth} type="number" />
        <Field label="Credit" value={credit} onChange={setCredit} type="number" />
        <Field label="Expiration" value={expiration} onChange={setExpiration} />
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-4">
        <Metric label="Put side" value={`${spread.longPut} / ${spread.shortPut}`} />
        <Metric label="Call side" value={`${spread.shortCall} / ${spread.longCall}`} />
        <Metric label="Max profit" value={`$${spread.maxProfit.toFixed(0)}`} tone="green" />
        <Metric label="Max loss" value={`$${spread.maxLoss.toFixed(0)}`} tone="amber" />
      </div>
      <p className="mt-3 text-sm text-slate-600">Expiration: {expiration}</p>
    </Panel>
  );
}
