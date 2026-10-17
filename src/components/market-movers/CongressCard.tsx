"use client";

import type { FeaturedCongressMember } from "@/data/congress-featured";
import { DisclosureActivity } from "./DisclosureActivity";

export function CongressCard({
  member,
  onClick,
}: {
  member: FeaturedCongressMember;
  onClick: (member: FeaturedCongressMember) => void;
}) {
  const accent = member.party === "D" ? "#5B8CFF" : "#D85B5B";

  return (
    <button
      onClick={() => onClick(member)}
      style={{
        width: "100%",
        textAlign: "left",
        border: `1px solid ${accent}55`,
        borderTop: `3px solid ${accent}`,
        borderRadius: 10,
        background: "#0C1320",
        overflow: "hidden",
        cursor: "pointer",
        padding: 0,
        transition: "transform 160ms ease, border-color 160ms ease",
      }}
    >
      <div style={{ margin: 12, height: 164, borderRadius: 9, overflow: "hidden", background: "#F3E8D1", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <img src={member.portrait} alt={`${member.name} editorial portrait`} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
      </div>
      <div style={{ padding: "0 13px 13px" }}>
        <div style={{ borderTop: "1px solid #1A2535", paddingTop: 10, marginBottom: 9 }}>
          <p style={{ margin: "0 0 3px", fontFamily: '"Playfair Display", Georgia, serif', color: "#EEF2FF", fontSize: 17, lineHeight: 1.05, fontWeight: 700 }}>{member.name}</p>
          <p style={{ margin: 0, fontFamily: "Inter, sans-serif", color: "#8B9BB4", fontSize: 11 }}>
            {member.chamber} · {member.state} <span style={{ color: accent }}>({member.party})</span>
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 7 }}>
          <span style={{ fontFamily: "Inter, sans-serif", color: accent, fontSize: 11, fontWeight: 850 }}>STOCK Act</span>
          <span style={{ fontFamily: "Inter, sans-serif", color: "#A3D9B1", fontSize: 11, fontWeight: 800 }}>{member.volumeLabel}</span>
        </div>
        <p style={{ margin: "0 0 8px", fontFamily: "Inter, sans-serif", color: "#B0C0D8", fontSize: 11, lineHeight: 1.45 }}>{member.highlight}</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
          {member.tickers.slice(0, 4).map((ticker) => (
            <span key={ticker} style={{ border: "1px solid #243247", background: "#0A0F1E", color: "#B0C0D8", borderRadius: 5, padding: "3px 6px", fontFamily: "Inter, sans-serif", fontSize: 10, fontWeight: 750 }}>
              {ticker}
            </span>
          ))}
        </div>
        <DisclosureActivity name={member.name} kind="CONGRESS" />
      </div>
    </button>
  );
}
