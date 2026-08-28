"use client";

import { EmptyState, StatusPill } from "@/components/edgeflow-ui";

export default function CoachFeed({ alerts = [], coachMessage }) {
  return (
    <div className="grid gap-2">
      {coachMessage ? (
        <div className="rounded-md border-l-4 border-sky-500 bg-white p-3 text-sm text-slate-700">
          {coachMessage}
        </div>
      ) : null}
      {alerts.length ? alerts.map(alert => (
        <div key={alert.id} className="rounded-md border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between gap-3">
            <p className="font-semibold text-slate-950">{alert.message}</p>
            <StatusPill value={alert.severity} />
          </div>
          <p className="mt-1 text-sm text-slate-600">{alert.recommendation}</p>
        </div>
      )) : <EmptyState title="No active nudges" detail="Coach alerts appear here when behavior patterns need attention." />}
    </div>
  );
}
