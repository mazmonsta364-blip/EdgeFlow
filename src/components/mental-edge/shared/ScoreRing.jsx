"use client";

export default function ScoreRing({ score = 0, label = "Score", size = 92 }) {
  const normalized = Math.max(0, Math.min(100, Number(score) || 0));
  const tone = normalized >= 80 ? "#059669" : normalized >= 65 ? "#d97706" : normalized >= 45 ? "#ea580c" : "#dc2626";

  return (
    <div className="grid place-items-center gap-2">
      <div
        className="grid place-items-center rounded-full"
        style={{
          width: size,
          height: size,
          background: `conic-gradient(${tone} ${normalized * 3.6}deg, #e2e8f0 0deg)`,
        }}
      >
        <div className="grid h-[76%] w-[76%] place-items-center rounded-full bg-white text-xl font-semibold text-slate-950">
          {Math.round(normalized)}
        </div>
      </div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
    </div>
  );
}
