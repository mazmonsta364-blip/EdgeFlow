import AcademySchoolsPage from "@/components/academy/AcademySchoolsPage";
import TerminalAuthGate from "@/components/TerminalAuthGate";

export default function AcademyPage() {
  return (
    <TerminalAuthGate>
      <AcademySchoolsPage />
    </TerminalAuthGate>
  );
}
