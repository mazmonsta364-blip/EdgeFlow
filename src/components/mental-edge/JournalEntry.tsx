"use client";

const T = { surf: "#141C2F", el: "#1A2540", border: "#1E2D45", green: "#00C389", orange: "#F59E0B", red: "#EF4444", t1: "#F1F5F9", t2: "#94A3B8", t3: "#64748B", t4: "#475569" };
const STATE_LABELS: Record<string, string> = { SHARP: "Focused", CALM: "Calm", NERVOUS: "Nervous", EXCITED: "Excited", FRUSTRATED: "Frustrated", FATIGUED: "Fatigued", OVERCONFIDENT: "Overconfident" };

export default function JournalEntry({ entry, onNotesSave }: { entry: Record<string, unknown>; onNotesSave?: (id: string, notes: string) => void }) {
  const result = entry.result as string | null;
  const resultColor = result === "WIN" ? T.green : result === "LOSS" ? T.red : T.orange;
  const pre = entry.preTradeState as Record<string, unknown> | null;
  const post = entry.postTradeState as Record<string, unknown> | null;
  const ticker = String(entry.ticker ?? entry.instrument ?? "Trade");
  const tradeDate = String(entry.tradeDate ?? entry.openedAt ?? new Date().toISOString());
  const notes = String(entry.notes ?? entry.journalText ?? "");

  return (
    <div style={{ background: T.surf, borderRadius: 14, border: `1px solid ${T.border}`, overflow: "hidden", marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px", borderBottom: `1px solid ${T.border}` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ color: T.t1, fontSize: 16, fontWeight: 700 }}>{ticker}</div>
          {entry.strategy ? <span style={{ color: T.t3, fontSize: 12 }}>{String(entry.strategy)}</span> : null}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {result ? <span style={{ background: `${resultColor}15`, color: resultColor, fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 4 }}>{result}</span> : null}
          <span style={{ color: T.t4, fontSize: 11 }}>{new Date(tradeDate).toLocaleDateString()}</span>
        </div>
      </div>
      <div style={{ padding: "14px 18px", display: "flex", flexDirection: "column", gap: 10 }}>
        {(pre || post) ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
            {[["Pre-Trade", pre], ["Post-Trade", post]].map(([label, state]) => state ? (
              <div key={String(label)} style={{ background: T.el, borderRadius: 10, padding: "10px 12px" }}>
                <div style={{ color: T.t4, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6 }}>{String(label)}</div>
                <div style={{ color: T.t2, fontSize: 12 }}>{STATE_LABELS[String((state as Record<string, unknown>).emotionalState)] ?? String((state as Record<string, unknown>).emotionalState ?? "")}</div>
                {(state as Record<string, unknown>).confidenceRating ? <div style={{ color: T.t4, fontSize: 11, marginTop: 4 }}>Confidence: {Number((state as Record<string, unknown>).confidenceRating)}/5</div> : null}
              </div>
            ) : null)}
          </div>
        ) : null}
        {entry.followedPlan !== null && entry.followedPlan !== undefined ? (
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <span style={{ color: entry.followedPlan as boolean ? T.green : T.red, fontSize: 12, fontWeight: 600 }}>
              {entry.followedPlan as boolean ? "Followed plan" : "Deviated from plan"}
            </span>
            {entry.executionRating ? <span style={{ color: T.t4, fontSize: 11 }}>Execution quality: {Number(entry.executionRating)}/5</span> : null}
          </div>
        ) : null}
        {entry.coachAnnotation ? (
          <div style={{ borderLeft: `2px solid ${T.green}`, paddingLeft: 12 }}>
            <div style={{ color: T.green, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 4 }}>Coach Note</div>
            <div style={{ color: T.t2, fontSize: 12, lineHeight: 1.6 }}>{String(entry.coachAnnotation)}</div>
          </div>
        ) : null}
        {notes ? <p style={{ color: T.t2, fontSize: 13, lineHeight: 1.6, margin: 0 }}>{notes}</p> : null}
        {Array.isArray(entry.tags) && entry.tags.length ? (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {entry.tags.map((tag, index) => <span key={index} style={{ background: T.el, color: T.t3, fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 4 }}>#{String(tag)}</span>)}
          </div>
        ) : null}
      </div>
    </div>
  );
}
