import Link from "next/link";

const productLanes = [
  {
    title: "Options Terminal",
    href: "/terminal",
    metric: "Live trade desk",
    description: "Signals, strategy fit, paper execution, and post-trade review in one professional workflow.",
  },
  {
    title: "Market Movers",
    href: "/market-movers",
    metric: "Smart money radar",
    description: "Unusual flow, dark pools, insiders, Congress trades, and sector rotation ranked by conviction.",
  },
  {
    title: "Academy",
    href: "/academy",
    metric: "108 lessons",
    description: "A guided trading curriculum from market structure to professional options, futures, and execution.",
  },
  {
    title: "Mental Edge",
    href: "/mental-edge",
    metric: "Behavior engine",
    description: "Check-ins, discipline scoring, pattern detection, and coaching built around your actual trades.",
  },
];

const intelligenceRows = [
  ["AMD", "Advanced Micro Devices", "Dark Pool", "Bearish", "Watchlist"],
  ["INTU", "Intuit", "Institutional block", "Bearish", "Review"],
  ["GDXJ", "Junior Gold Miners ETF", "Sector + dark pool", "Bearish", "Monitor"],
  ["NVDA", "NVIDIA", "Options flow", "Bullish", "Review"],
];

const stats = [
  ["6", "integrated products"],
  ["30", "launch validation gates"],
  ["108", "Academy lessons"],
  ["24/7", "workflow discipline"],
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#0A0F1E] text-[#F0F4FF]">
      <section className="border-b border-[#1E2A3A] px-5 py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="max-w-3xl">
            <p className="text-sm font-bold uppercase tracking-[0.32em] text-[#C9A84C]">EdgeFlow Financial</p>
            <h1 className="mt-6 font-serif text-5xl font-semibold leading-[0.95] text-white sm:text-7xl">
              The operating system for disciplined options traders.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-[#C7D2E4]">
              EdgeFlow brings signals, execution planning, behavioral discipline, trader education, money intelligence, and tax tracking into one serious trading environment.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/terminal" className="rounded-md bg-[#C9A84C] px-5 py-3 text-sm font-bold text-[#0A0F1E] transition hover:bg-[#D8BB67]">
                Open Terminal
              </Link>
              <Link href="/market-movers" className="rounded-md border border-[#C9A84C]/50 bg-[#0A0F1E]/70 px-5 py-3 text-sm font-bold text-[#F0F4FF] transition hover:border-[#C9A84C]">
                View Market Movers
              </Link>
              <Link href="/academy" className="rounded-md border border-[#1E2A3A] bg-[#0A0F1E]/70 px-5 py-3 text-sm font-bold text-[#C7D2E4] transition hover:border-[#8B9BB4]">
                Enter Academy
              </Link>
            </div>
          </div>

          <div className="min-w-0 rounded-[24px] border border-[#1E2A3A] bg-[#0D1424] p-3 shadow-2xl shadow-black/30">
            <div className="rounded-[18px] border border-[#1E2A3A] bg-[#080D18] p-5">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2A3A] pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#C9A84C]">Signal Deck</p>
                  <h2 className="mt-1 font-serif text-2xl text-white">Market Movers</h2>
                </div>
                <div className="rounded-md border border-[#C9A84C]/40 px-3 py-2 text-xs font-semibold text-[#C9A84C]">
                  27 active
                </div>
              </div>
              <div className="space-y-3">
                {intelligenceRows.map(([ticker, name, source, direction, action]) => (
                  <div key={ticker} className="grid gap-3 rounded-xl border border-[#172236] bg-[#0C1320] px-4 py-3 sm:grid-cols-[72px_1fr_84px] sm:items-center">
                    <div>
                      <p className="font-serif text-xl font-semibold text-white">{ticker}</p>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-[#8B9BB4]">{action}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#F0F4FF]">{name}</p>
                      <p className="mt-1 text-xs text-[#8B9BB4]">Strongest read: {source}</p>
                    </div>
                    <p className={direction === "Bullish" ? "text-left text-xs font-bold uppercase tracking-[0.12em] text-[#7AC7A5] sm:text-right" : "text-left text-xs font-bold uppercase tracking-[0.12em] text-[#D98484] sm:text-right"}>
                      {direction}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[#1E2A3A] bg-[#0C1320] p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8B9BB4]">Trade Plan</p>
                  <p className="mt-2 font-serif text-xl text-white">SPX Credit Spread</p>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                    <div className="rounded-lg bg-[#111B2B] p-3">
                      <p className="text-[#8B9BB4]">Alignment</p>
                      <p className="mt-1 text-xl font-semibold text-[#C9A84C]">82</p>
                    </div>
                    <div className="rounded-lg bg-[#111B2B] p-3">
                      <p className="text-[#8B9BB4]">Risk</p>
                      <p className="mt-1 text-xl font-semibold text-white">Defined</p>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-[#1E2A3A] bg-[#0C1320] p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8B9BB4]">Academy</p>
                  <p className="mt-2 font-serif text-xl text-white">Professional Options</p>
                  <div className="mt-5 h-2 rounded-full bg-[#1E2A3A]">
                    <div className="h-full w-[68%] rounded-full bg-[#C9A84C]" />
                  </div>
                  <p className="mt-3 text-sm text-[#8B9BB4]">68% complete</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-[#1E2A3A] bg-[#0C1320] px-5 py-8">
        <div className="mx-auto grid max-w-7xl gap-4 sm:grid-cols-4">
          {stats.map(([value, label]) => (
            <div key={label} className="border-l border-[#C9A84C]/50 pl-4">
              <p className="font-serif text-3xl font-semibold text-white">{value}</p>
              <p className="mt-1 text-sm text-[#8B9BB4]">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20">
        <div className="max-w-3xl">
          <p className="text-sm font-bold uppercase tracking-[0.28em] text-[#C9A84C]">One Platform</p>
          <h2 className="mt-4 font-serif text-4xl font-semibold text-white">Built around the full trader workflow.</h2>
          <p className="mt-4 text-base leading-8 text-[#8B9BB4]">
            Most tools show another chart. EdgeFlow is built for the decisions around the trade: whether the setup is aligned, whether risk is defined, whether your behavior is clean, and whether the result improves the next decision.
          </p>
        </div>

        <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-[#1E2A3A] bg-[#1E2A3A] md:grid-cols-4">
          {productLanes.map((lane) => (
            <Link key={lane.href} href={lane.href} className="group bg-[#0C1320] p-6 transition hover:bg-[#111B2B]">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#C9A84C]">{lane.metric}</p>
              <h3 className="mt-4 font-serif text-2xl font-semibold text-white">{lane.title}</h3>
              <p className="mt-4 text-sm leading-7 text-[#8B9BB4]">{lane.description}</p>
              <p className="mt-6 text-sm font-bold text-[#F0F4FF] opacity-70 transition group-hover:opacity-100">Open →</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
