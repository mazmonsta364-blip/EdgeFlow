"use client";

import { useCallback, useEffect, useState } from "react";
import { Panel, SecondaryButton, StatusPill } from "@/components/edgeflow-ui";
import RuleOnboarding from "./RuleOnboarding";
import MorningReadiness from "./MorningReadiness";
import TradingSession from "./TradingSession";
import EndOfDayDebrief from "./EndOfDayDebrief";
import WeeklyReview from "./WeeklyReview";
import ScoreRing from "./shared/ScoreRing";

const tabs = ["Morning", "Trading", "Debrief", "Weekly"];

export default function MentalEdgeDailyLoop() {
  const [bundle, setBundle] = useState(null);
  const [tab, setTab] = useState("Morning");
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const response = await fetch("/api/mental-edge/profile");
    const payload = await response.json();
    setBundle(payload);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (loading) {
    return <Panel title="Mental Edge" eyebrow="Loading"><p className="text-sm text-slate-600">Loading profile...</p></Panel>;
  }

  if (!bundle?.profile?.onboardingCompleted) {
    return <RuleOnboarding onComplete={refresh} />;
  }

  const score = bundle.latestScore?.mentalEdgeScore ?? bundle.latestCheckin?.readinessScore ?? 75;

  return (
    <div className="grid gap-4">
      <Panel
        title="Mental Edge"
        eyebrow="Behavioral intelligence"
        action={<StatusPill value={bundle.latestRisk?.riskLevel ?? bundle.latestCheckin?.riskLevel ?? "READY"} />}
      >
        <div className="grid gap-4 md:grid-cols-[120px_1fr] md:items-center">
          <ScoreRing score={score} label="Mental Edge" />
          <div>
            <p className="text-sm text-slate-600">Rules, readiness, behavioral alerts, and score snapshots are wired for the first Mental Edge vertical slice.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {tabs.map(item => (
                <SecondaryButton key={item} onClick={() => setTab(item)}>{item}</SecondaryButton>
              ))}
            </div>
          </div>
        </div>
      </Panel>

      {tab === "Morning" ? <MorningReadiness latestCheckin={bundle.latestCheckin} onSaved={refresh} /> : null}
      {tab === "Trading" ? <TradingSession alerts={bundle.alerts ?? []} onRefresh={refresh} /> : null}
      {tab === "Debrief" ? <EndOfDayDebrief onRefresh={refresh} /> : null}
      {tab === "Weekly" ? <WeeklyReview /> : null}
    </div>
  );
}
