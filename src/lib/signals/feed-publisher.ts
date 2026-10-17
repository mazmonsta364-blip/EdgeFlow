type FeedEvent = "signal:new" | "signal:updated" | "signal:expired" | "snapshot:market";

type Listener = (event: FeedEvent, data: Record<string, unknown>) => void;

const listeners = new Set<Listener>();

export function subscribeSignalFeed(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function publishSignalEvent(event: FeedEvent, data: Record<string, unknown>) {
  for (const listener of listeners) {
    try {
      listener(event, data);
    } catch {
      // A broken local listener should not block the signal pipeline.
    }
  }
}
