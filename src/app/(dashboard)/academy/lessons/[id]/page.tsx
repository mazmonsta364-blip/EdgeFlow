import AcademyLessonPlayerPage from "@/components/academy/AcademyLessonPlayerPage";
import TerminalAuthGate from "@/components/TerminalAuthGate";

export default function AcademyLessonPage() {
  return (
    <TerminalAuthGate>
      <AcademyLessonPlayerPage />
    </TerminalAuthGate>
  );
}
