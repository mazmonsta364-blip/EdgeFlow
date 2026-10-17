import AcademyPlacementPage from "@/components/academy/AcademyPlacementPage";
import TerminalAuthGate from "@/components/TerminalAuthGate";

export default function PlacementPage() {
  return (
    <TerminalAuthGate>
      <AcademyPlacementPage />
    </TerminalAuthGate>
  );
}
