import { ReviewQueue } from "@/components/money/ReviewQueue";
import TerminalAuthGate from "@/components/TerminalAuthGate";

export default function MoneyReviewPage() {
  return (
    <TerminalAuthGate>
      <main className="min-h-screen bg-[#081020] p-6 text-white">
        <div className="mx-auto max-w-6xl">
          <ReviewQueue />
        </div>
      </main>
    </TerminalAuthGate>
  );
}
