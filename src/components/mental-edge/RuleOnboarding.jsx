"use client";

import { useState } from "react";
import { Panel, PrimaryButton, StatusPill } from "@/components/edgeflow-ui";

const styles = ["SCALPER", "DAY_TRADER", "SWING", "POSITION", "OPTIONS_INCOME", "MIXED"];

export default function RuleOnboarding({ onComplete }) {
  const [style, setStyle] = useState("MIXED");
  const [loading, setLoading] = useState(false);

  async function save() {
    setLoading(true);
    await fetch("/api/mental-edge/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tradingStyle: style }),
    });
    await fetch("/api/mental-edge/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tradingStyle: style, onboardingCompleted: true }),
    });
    setLoading(false);
    onComplete?.();
  }

  return (
    <Panel title="Mental Edge Setup" eyebrow="Rule engine" action={<StatusPill value={style} />}>
      <p className="text-sm text-slate-600">Choose the trading style that best matches your current process. EdgeFlow will seed rules and a checklist from that style.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {styles.map(item => (
          <button
            key={item}
            type="button"
            onClick={() => setStyle(item)}
            className={`rounded-md border p-3 text-sm font-semibold ${style === item ? "border-slate-950 bg-slate-950 text-white" : "border-slate-300 bg-white text-slate-800"}`}
          >
            {item.replaceAll("_", " ")}
          </button>
        ))}
      </div>
      <div className="mt-4">
        <PrimaryButton onClick={save} disabled={loading}>{loading ? "Saving" : "Create Rules"}</PrimaryButton>
      </div>
    </Panel>
  );
}
