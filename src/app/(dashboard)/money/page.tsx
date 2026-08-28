import { MoneyDashboard } from "@/components/money/MoneyDashboard";
import TerminalAuthGate from "@/components/TerminalAuthGate";

export default function MoneyPage() {
  return (
    <TerminalAuthGate>
      <MoneyDashboard />
    </TerminalAuthGate>
  );
}
