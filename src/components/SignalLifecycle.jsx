"use client";

import { useState } from "react";
import { EmptyState, Field, Panel, SecondaryButton, StatusPill } from "./edgeflow-ui";

export default function SignalLifecycle({ initialSignalId = "" }) {
  const [signalId, setSignalId] = useState(initialSignalId);
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadEvents() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/signals/${signalId}/events`);
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload?.error ?? "Lifecycle request failed");
      setEvents(payload.events ?? payload.data ?? []);
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Panel title="Signal Lifecycle" eyebrow="Event timeline" action={<StatusPill value={`${events.length} events`} />}>
      <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
        <Field label="Signal ID" value={signalId} onChange={setSignalId} placeholder="EF-..." />
        <SecondaryButton onClick={loadEvents} disabled={!signalId || loading}>Load Events</SecondaryButton>
      </div>
      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      <div className="mt-4 grid gap-2">
        {events.length ? events.map(event => (
          <div key={event.id ?? `${event.eventType}-${event.createdAt}`} className="rounded-md border border-slate-200 p-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold text-slate-950">{event.eventType ?? event.type}</p>
              <StatusPill value={event.source ?? "system"} />
            </div>
            <p className="mt-1 text-slate-500">{event.createdAt ?? event.timestamp}</p>
          </div>
        )) : <EmptyState title="No lifecycle events loaded" detail="Load a signal to inspect its full execution timeline." />}
      </div>
    </Panel>
  );
}
