import { MarketMoversDashboard } from "@/components/market-movers/MarketMoversDashboard";
import TerminalAuthGate from "@/components/TerminalAuthGate";

export default function MarketMoversPage() {
  if (process.env.FF_MM_DASHBOARD === "false") {
    return (
      <main style={{ minHeight: "100vh", background: "#0A0F1E", color: "#EEF2FF", padding: 32 }}>
        Market Movers is not enabled.
      </main>
    );
  }

  return (
    <TerminalAuthGate>
      <MarketMoversDashboard />
    </TerminalAuthGate>
  );
}
