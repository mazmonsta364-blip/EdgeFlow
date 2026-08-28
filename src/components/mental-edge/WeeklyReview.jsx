"use client";

import { useState } from "react";
import { EmptyState, Panel, PrimaryButton } from "@/components/edgeflow-ui";

export default function WeeklyReview() {
  const [review, setReview] = useState(null);

  async function generate() {
    const response = await fetch("/api/mental-edge/weekly-review", { method: "POST" });
    const payload = await response.json();
    setReview(payload.review);
  }

  return (
    <Panel title="Weekly Review" eyebrow="Longitudinal view" action={<PrimaryButton onClick={generate}>Generate</PrimaryButton>}>
      {review ? (
        <div className="text-sm text-slate-700">
          <p className="font-semibold text-slate-950">{review.focusArea}</p>
          <p className="mt-2">{review.coachSummary}</p>
          <p className="mt-2">Trades: {review.tradesTaken} | P/L: {review.totalPnl}</p>
        </div>
      ) : <EmptyState title="No weekly review generated" detail="Generate an on-demand review after scores exist." />}
    </Panel>
  );
}
