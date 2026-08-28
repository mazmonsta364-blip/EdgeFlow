"use client";

import { useEffect, useState } from "react";

const T = { surf: "#141C2F", el: "#1A2540", border: "#1E2D45", green: "#00C389", orange: "#F59E0B", t1: "#F1F5F9", t3: "#64748B", t4: "#475569" };
const PROVIDER_LABELS: Record<string, string> = { WHOOP: "Whoop", GARMIN: "Garmin", APPLE_HEALTH: "Apple Health", OURA: "Oura Ring" };

function StatusView({ device, biometrics }: { device?: Record<string, unknown> | null; biometrics?: { recoveryScore?: number | null; hrv?: number | null; riskAdjustment?: number } }) {
  if (!device?.isActive && !device?.connected) {
    return (
      <div style={{ background: T.el, borderRadius: 10, border: `1px solid ${T.border}`, padding: "11px 14px", display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: T.t4, flexShrink: 0 }} />
        <div>
          <div style={{ color: T.t3, fontSize: 12, fontWeight: 500 }}>No wearable connected</div>
          <div style={{ color: T.t4, fontSize: 10, marginTop: 1 }}>Connect in Mental Edge Settings</div>
        </div>
      </div>
    );
  }

  const adj = biometrics?.riskAdjustment ?? 0;
  const adjColor = adj > 0 ? T.green : adj < 0 ? T.orange : T.t3;
  const adjLabel = adj > 0 ? "Lowering risk" : adj < 0 ? "Elevating risk" : "Neutral";

  return (
    <div style={{ background: T.el, borderRadius: 10, border: `1px solid ${T.border}`, padding: "11px 14px", display: "flex", alignItems: "center", gap: 12 }}>
      <div style={{ width: 8, height: 8, borderRadius: "50%", background: T.green, boxShadow: `0 0 6px ${T.green}`, flexShrink: 0 }} />
      <div style={{ flex: 1 }}>
        <div style={{ color: T.t1, fontSize: 12, fontWeight: 600 }}>{PROVIDER_LABELS[String(device.provider)] ?? String(device.provider ?? "Wearable")}</div>
        <div style={{ display: "flex", gap: 10, marginTop: 3, flexWrap: "wrap" }}>
          {biometrics?.recoveryScore != null ? <span style={{ color: T.t4, fontSize: 10 }}>Recovery: {biometrics.recoveryScore}</span> : null}
          {biometrics?.hrv != null ? <span style={{ color: T.t4, fontSize: 10 }}>HRV: {biometrics.hrv}ms</span> : null}
          {device.lastSyncedAt ? <span style={{ color: T.t4, fontSize: 10 }}>Sync: {new Date(String(device.lastSyncedAt)).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span> : null}
        </div>
      </div>
      {adj !== 0 ? <span style={{ color: adjColor, fontSize: 10, fontWeight: 700 }}>{adjLabel}</span> : null}
    </div>
  );
}

export default function BioSyncStatus({ device, biometrics }: { device?: Record<string, unknown> | null; biometrics?: { recoveryScore?: number | null; hrv?: number | null; riskAdjustment?: number } }) {
  const [liveDevice, setLiveDevice] = useState<Record<string, unknown> | null>(device ?? null);

  useEffect(() => {
    if (device !== undefined) return;
    fetch("/api/mental-edge/biosync/connect")
      .then(response => response.json())
      .then(payload => setLiveDevice(payload.data ?? null))
      .catch(() => setLiveDevice(null));
  }, [device]);

  return (
    <div style={{ background: T.surf, borderRadius: 14, border: `1px solid ${T.border}`, padding: 20 }}>
      <div style={{ color: T.t3, fontSize: 10, fontWeight: 700, letterSpacing: "0.09em", textTransform: "uppercase", marginBottom: 12 }}>BioSync</div>
      <StatusView device={device ?? liveDevice} biometrics={biometrics} />
    </div>
  );
}
