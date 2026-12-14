import EdgeFlowOptionsTerminal from "@/components/EdgeFlowOptionsTerminal";
import TerminalAuthGate from "@/components/TerminalAuthGate";
import { getServerAuthenticatedUser } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { getTradeCheckAccess } from "@/lib/whop-discord/access";

function AccessRequiredState({ unavailable = false }: { unavailable?: boolean }) {
  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 text-slate-950">
      <div className="mx-auto max-w-md rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Trade Check</p>
        <h1 className="mt-1 text-base font-semibold">{unavailable ? "Access check unavailable" : "Whop membership required"}</h1>
        <p className="mt-3 text-sm text-slate-600">
          {unavailable
            ? "We could not verify your Whop membership right now. Please try again after the membership service recovers."
            : "Trade Check is available to active Daily Intelligence Suite and Ultimate Bundle members. If you just purchased, wait for the Whop webhook or reconciliation job, then reload this page."}
        </p>
      </div>
    </main>
  );
}

export default async function TerminalPage() {
  const user = await getServerAuthenticatedUser();
  if (user) {
    try {
      const access = await getTradeCheckAccess(user.id, { prisma });
      if (!access.allowed) return <AccessRequiredState />;
    } catch (error) {
      console.error("[terminal] Whop access check failed", error);
      return <AccessRequiredState unavailable />;
    }
  }

  return (
    <TerminalAuthGate>
      <EdgeFlowOptionsTerminal />
    </TerminalAuthGate>
  );
}
