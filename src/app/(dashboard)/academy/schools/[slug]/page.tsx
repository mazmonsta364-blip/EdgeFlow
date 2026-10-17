import AcademySchoolDetailPage from "@/components/academy/AcademySchoolDetailPage";
import TerminalAuthGate from "@/components/TerminalAuthGate";

export default function AcademySchoolPage() {
  return (
    <TerminalAuthGate>
      <AcademySchoolDetailPage />
    </TerminalAuthGate>
  );
}
