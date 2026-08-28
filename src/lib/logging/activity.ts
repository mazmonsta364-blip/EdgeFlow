export type ActivityEvent = {
  userId?: string;
  action: string;
  metadata?: Record<string, unknown>;
};

export async function logActivity(event: ActivityEvent) {
  // This becomes a database-backed audit/event log once the full schema lands.
  console.info("[activity]", event);
}
