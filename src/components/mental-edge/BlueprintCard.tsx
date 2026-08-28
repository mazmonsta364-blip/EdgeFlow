"use client";

import { EmptyState, Panel, useApiResource } from "@/components/edgeflow-ui";

export default function BlueprintCard() {
  const { data, loading } = useApiResource("/api/mental-edge/blueprint");
  if (loading) return <Panel title="Performance Blueprint" eyebrow="Loading"><p className="text-sm text-slate-600">Checking unlock status...</p></Panel>;
  if (data?.locked) return <Panel title="Performance Blueprint" eyebrow="Locked"><EmptyState title="Blueprint locked" detail={`Unlocks after ${data.tradesRemaining} more trades.`} /></Panel>;

  return (
    <Panel title="Performance Blueprint" eyebrow="Personal guardrails">
      <div className="grid gap-2 text-sm text-slate-700">
        {(data?.guardrails ?? []).map((item: string) => <p key={item}>- {item}</p>)}
      </div>
    </Panel>
  );
}
