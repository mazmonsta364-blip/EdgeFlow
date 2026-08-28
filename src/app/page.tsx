import Link from "next/link";

const lanes = [
  {
    title: "Options Terminal",
    href: "/terminal",
    description: "Open the main EdgeFlow trading workspace with signals, order flow, execution context, and paper trading tools.",
  },
  {
    title: "Mental Edge",
    href: "/mental-edge",
    description: "Review psychology, check-ins, coaching, replay notes, and discipline tracking before trading.",
  },
  {
    title: "Tax Center",
    href: "/tax",
    description: "Track trades, estimates, ledger history, and tax snapshots for the EdgeFlow workflow.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#070b12] text-slate-50">
      <section className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center px-5 py-12">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-cyan-300">EdgeFlow</p>
          <h1 className="mt-5 text-4xl font-semibold tracking-tight text-white sm:text-6xl">
            Your options command center is intact.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-300">
            This local project is the EdgeFlow workspace. Probex recovery work should stay in its own folder so the trading terminal,
            mental-edge system, broker routes, risk tools, and tax workflow can move forward separately.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/terminal"
              className="inline-flex rounded-md bg-cyan-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
            >
              Open Terminal
            </Link>
            <Link
              href="/mental-edge"
              className="inline-flex rounded-md border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-100 transition hover:border-slate-500"
            >
              Mental Edge
            </Link>
          </div>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {lanes.map((lane) => (
            <Link
              key={lane.href}
              href={lane.href}
              className="rounded-lg border border-slate-800 bg-slate-900/70 p-5 transition hover:border-cyan-400/70 hover:bg-slate-900"
            >
              <h2 className="text-lg font-semibold text-white">{lane.title}</h2>
              <p className="mt-3 text-sm leading-6 text-slate-300">{lane.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
