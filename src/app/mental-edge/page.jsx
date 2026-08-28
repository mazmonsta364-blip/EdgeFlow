"use client";

import TerminalAuthGate from "@/components/TerminalAuthGate";
import BehavioralHealthMeter from "@/components/mental-edge/BehavioralHealthMeter";
import BioSyncStatus from "@/components/mental-edge/BioSyncStatus";
import BlueprintCard from "@/components/mental-edge/BlueprintCard";
import DisciplineScoreCard from "@/components/mental-edge/DisciplineScoreCard";
import MentalEdgeDailyLoop from "@/components/mental-edge/MentalEdgeDailyLoop";
import PredictiveRiskLevel from "@/components/mental-edge/PredictiveRiskLevel";
import ReplayViewer from "@/components/mental-edge/ReplayViewer";
import TiltSignatureBadge from "@/components/mental-edge/TiltSignatureBadge";
import TraderDNACard from "@/components/mental-edge/TraderDNACard";

export default function MentalEdgePage() {
  return (
    <TerminalAuthGate>
      <main className="min-h-screen bg-slate-100 px-4 py-6 text-slate-950">
        <div className="mx-auto grid max-w-6xl gap-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <DisciplineScoreCard />
            <BehavioralHealthMeter />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <TiltSignatureBadge />
            <PredictiveRiskLevel />
          </div>
          <MentalEdgeDailyLoop />
          <div className="grid gap-4 lg:grid-cols-2">
            <TraderDNACard />
            <BlueprintCard />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <ReplayViewer />
            <BioSyncStatus />
          </div>
        </div>
      </main>
    </TerminalAuthGate>
  );
}
