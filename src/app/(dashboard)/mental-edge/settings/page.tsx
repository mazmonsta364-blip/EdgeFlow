"use client";

import { useEffect, useState, type ReactNode } from "react";
import TerminalAuthGate from "@/components/TerminalAuthGate";

const T = {
  bg: "#081020",
  surf: "#141C2F",
  el: "#1A2540",
  border: "#1E2D45",
  green: "#00C389",
  red: "#EF4444",
  t1: "#F1F5F9",
  t3: "#64748B",
  t4: "#475569",
};

interface Settings {
  tiltAlerts: boolean;
  checkInReminders: boolean;
  sessionEndPrompts: boolean;
  alertFrequency: string;
  defaultCoachMode: string;
  autoCoachPost: boolean;
  autoCoachSession: boolean;
  biosyncEnabled: boolean;
  replayEnabled: boolean;
}

const DEFAULTS: Settings = {
  tiltAlerts: true,
  checkInReminders: true,
  sessionEndPrompts: true,
  alertFrequency: "immediate",
  defaultCoachMode: "SESSION_REVIEW",
  autoCoachPost: false,
  autoCoachSession: true,
  biosyncEnabled: false,
  replayEnabled: false,
};

const PROVIDER_LABELS: Record<string, string> = {
  WHOOP: "Whoop",
  GARMIN: "Garmin",
  APPLE_HEALTH: "Apple Health",
  OURA: "Oura Ring",
};

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div style={{ background: T.surf, borderRadius: 14, border: `1px solid ${T.border}`, overflow: "hidden", marginBottom: 16 }}>
      <div style={{ padding: "18px 22px", borderBottom: `1px solid ${T.border}` }}>
        <div style={{ color: T.t1, fontSize: 14, fontWeight: 700 }}>{title}</div>
        {subtitle ? <div style={{ color: T.t3, fontSize: 12, marginTop: 3 }}>{subtitle}</div> : null}
      </div>
      <div style={{ padding: "6px 0" }}>{children}</div>
    </div>
  );
}

function Row({ label, description, children }: { label: string; description?: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20, padding: "14px 22px", borderBottom: `1px solid ${T.border}` }}>
      <div>
        <div style={{ color: T.t1, fontSize: 13, fontWeight: 500 }}>{label}</div>
        {description ? <div style={{ color: T.t4, fontSize: 11, marginTop: 2 }}>{description}</div> : null}
      </div>
      <div style={{ flexShrink: 0 }}>{children}</div>
    </div>
  );
}

function Toggle({ value, onChange }: { value: boolean; onChange: (value: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!value)}
      aria-label="Toggle setting"
      style={{ width: 44, height: 24, borderRadius: 12, border: "none", cursor: "pointer", position: "relative", background: value ? T.green : T.el, transition: "background .2s" }}
    >
      <div style={{ width: 18, height: 18, borderRadius: "50%", background: "#fff", position: "absolute", top: 3, left: value ? 23 : 3, transition: "left .2s" }} />
    </button>
  );
}

function Select({ value, onChange, options }: { value: string; onChange: (value: string) => void; options: { value: string; label: string }[] }) {
  return (
    <select value={value} onChange={event => onChange(event.target.value)} style={{ background: T.el, color: T.t1, border: `1px solid ${T.border}`, borderRadius: 8, padding: "6px 10px", fontSize: 12 }}>
      {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  );
}

function BioSyncSection() {
  const [device, setDevice] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [provider, setProvider] = useState("WHOOP");
  const [token, setToken] = useState("");
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    fetch("/api/mental-edge/biosync/connect")
      .then(response => response.json())
      .then(payload => {
        setDevice(payload.data?.connected ? payload.data : null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function connect() {
    if (!token.trim()) return;
    setConnecting(true);
    const payload = await fetch("/api/mental-edge/biosync/connect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, accessToken: token }),
    }).then(response => response.json());
    if (payload.data?.connected) {
      setDevice(payload.data);
      setToken("");
    }
    setConnecting(false);
  }

  async function disconnect() {
    await fetch("/api/mental-edge/biosync/connect", { method: "DELETE" });
    setDevice(null);
  }

  return (
    <Section title="BioSync - Wearable Integration" subtitle="Connect recovery data to predictive risk">
      {loading ? (
        <div style={{ padding: "18px 22px", color: T.t3, fontSize: 13 }}>Loading...</div>
      ) : device?.connected ? (
        <Row label={`${PROVIDER_LABELS[String(device.provider)] ?? String(device.provider)} connected`} description={device.lastSyncedAt ? `Last sync: ${new Date(String(device.lastSyncedAt)).toLocaleString()}` : "Sync pending"}>
          <button onClick={disconnect} style={{ background: T.el, color: T.red, border: "1px solid rgba(239,68,68,0.3)", borderRadius: 8, padding: "6px 14px", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>
            Disconnect
          </button>
        </Row>
      ) : (
        <div style={{ padding: "18px 22px" }}>
          <p style={{ color: T.t3, fontSize: 13, margin: "0 0 16px", lineHeight: 1.6 }}>
            No device connected. Supported providers: Whoop, Garmin, Oura Ring, and Apple Health.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <select value={provider} onChange={event => setProvider(event.target.value)} style={{ background: T.el, color: T.t1, border: `1px solid ${T.border}`, borderRadius: 8, padding: "8px 10px", fontSize: 12 }}>
              {Object.entries(PROVIDER_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <input value={token} onChange={event => setToken(event.target.value)} placeholder="Access token" style={{ flex: 1, minWidth: 220, background: T.el, color: T.t1, border: `1px solid ${T.border}`, borderRadius: 8, padding: "8px 12px", fontSize: 12 }} />
            <button onClick={connect} disabled={connecting || !token.trim()} style={{ background: T.green, color: "#000", fontWeight: 700, fontSize: 12, border: "none", borderRadius: 8, padding: "8px 18px", cursor: "pointer", opacity: connecting || !token.trim() ? 0.5 : 1 }}>
              {connecting ? "Connecting..." : "Connect"}
            </button>
          </div>
        </div>
      )}
    </Section>
  );
}

export default function MentalEdgeSettingsPage() {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("me_settings");
    if (stored) {
      try {
        setSettings({ ...DEFAULTS, ...JSON.parse(stored) });
      } catch {}
    }
  }, []);

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings(previous => ({ ...previous, [key]: value }));
    setSaved(false);
  }

  async function save() {
    setSaving(true);
    localStorage.setItem("me_settings", JSON.stringify(settings));
    await new Promise(resolve => setTimeout(resolve, 350));
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <TerminalAuthGate>
      <main style={{ minHeight: "100vh", background: T.bg, fontFamily: "'Inter',system-ui,sans-serif", color: T.t1 }}>
        <div style={{ padding: "28px 28px 20px", borderBottom: `1px solid ${T.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 4px" }}>Mental Edge Settings</h1>
            <p style={{ color: T.t3, fontSize: 11, margin: 0, letterSpacing: "0.06em", textTransform: "uppercase" }}>
              Notifications / Coach / BioSync / Features
            </p>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            {saved ? <span style={{ color: T.green, fontSize: 12, fontWeight: 600 }}>Saved</span> : null}
            <button onClick={save} disabled={saving} style={{ background: T.green, color: "#000", fontWeight: 700, fontSize: 13, border: "none", borderRadius: 10, padding: "10px 24px", cursor: "pointer", opacity: saving ? 0.6 : 1 }}>
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
        <div style={{ padding: 28, maxWidth: 760 }}>
          <Section title="Notifications" subtitle="Control when Mental Edge alerts reach you">
            <Row label="Tilt alerts" description="Notify when a tilt pattern is detected"><Toggle value={settings.tiltAlerts} onChange={value => set("tiltAlerts", value)} /></Row>
            <Row label="Pre-trade check-in reminders" description="Prompt before executing a trade setup"><Toggle value={settings.checkInReminders} onChange={value => set("checkInReminders", value)} /></Row>
            <Row label="Session end prompts" description="Remind you to complete a session review"><Toggle value={settings.sessionEndPrompts} onChange={value => set("sessionEndPrompts", value)} /></Row>
            <Row label="Alert frequency"><Select value={settings.alertFrequency} onChange={value => set("alertFrequency", value)} options={[{ value: "immediate", label: "Immediate" }, { value: "digest", label: "Daily digest" }, { value: "off", label: "Off" }]} /></Row>
          </Section>
          <Section title="AI Coach" subtitle="Customize your coaching experience">
            <Row label="Default coach mode"><Select value={settings.defaultCoachMode} onChange={value => set("defaultCoachMode", value)} options={[{ value: "PRE_TRADE", label: "Pre-Trade" }, { value: "POST_TRADE", label: "Post-Trade" }, { value: "SESSION_REVIEW", label: "Session Review" }]} /></Row>
            <Row label="Auto-coach after each trade" description="Open a post-trade coach session when a trade closes"><Toggle value={settings.autoCoachPost} onChange={value => set("autoCoachPost", value)} /></Row>
            <Row label="Auto-coach at session end" description="Prompt for a review when the session ends"><Toggle value={settings.autoCoachSession} onChange={value => set("autoCoachSession", value)} /></Row>
          </Section>
          <BioSyncSection />
          <Section title="Features" subtitle="Enable or disable Mental Edge modules independently">
            <Row label="BioSync integration" description="Use wearable recovery data in risk context"><Toggle value={settings.biosyncEnabled} onChange={value => set("biosyncEnabled", value)} /></Row>
            <Row label="Mental Edge Replay" description="View timeline reconstructions of trading sessions"><Toggle value={settings.replayEnabled} onChange={value => set("replayEnabled", value)} /></Row>
          </Section>
        </div>
      </main>
    </TerminalAuthGate>
  );
}
