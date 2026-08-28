import { TaxDashboard } from "@/components/tax/TaxDashboard";
import TerminalAuthGate from "@/components/TerminalAuthGate";

export default function TaxPage() {
  return (
    <TerminalAuthGate>
      <TaxDashboard />
    </TerminalAuthGate>
  );
}
