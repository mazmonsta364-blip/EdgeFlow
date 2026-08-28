"use client";

import BrokerHealthDashboard from "./BrokerHealthDashboard";
import LiveReadinessDashboard from "./LiveReadinessDashboard";
import MarketCycleIntelligence from "./MarketCycleIntelligence";
import PaperPositionMonitor from "./PaperPositionMonitor";
import SignalRegistryDashboard from "./SignalRegistryDashboard";
import SmartMoneyAlignmentPanel from "./SmartMoneyAlignmentPanel";

export default function EdgeFlowOptionsDashboard() {
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <SignalRegistryDashboard />
        <BrokerHealthDashboard />
      </div>
      <LiveReadinessDashboard />
      <div className="grid gap-4 xl:grid-cols-2">
        <SmartMoneyAlignmentPanel />
        <MarketCycleIntelligence />
      </div>
      <PaperPositionMonitor />
    </div>
  );
}
