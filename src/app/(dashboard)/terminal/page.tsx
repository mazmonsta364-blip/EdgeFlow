import EdgeFlowOptionsTerminal from "@/components/EdgeFlowOptionsTerminal";
import TerminalAuthGate from "@/components/TerminalAuthGate";

export default function TerminalPage() {
  return (
    <TerminalAuthGate>
      <EdgeFlowOptionsTerminal />
    </TerminalAuthGate>
  );
}
