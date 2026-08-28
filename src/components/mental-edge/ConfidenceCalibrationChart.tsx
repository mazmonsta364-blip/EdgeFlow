"use client";

import { Panel, useApiResource } from "@/components/edgeflow-ui";

export default function ConfidenceCalibrationChart() {
  const { data } = useApiResource("/api/mental-edge/scores");
  const samples = data?.scores?.filter((score: any) => score.confidenceCalibrationScore !== null).slice(0, 8) ?? [];
  return (
    <Panel title="Confidence Calibration" eyebrow="Closed trade accuracy">
      <div className="flex h-28 items-end gap-2">
        {samples.length ? samples.map((score: any) => (
          <div key={score.id} className="w-8 rounded-t bg-sky-500" style={{ height: `${Math.max(8, score.confidenceCalibrationScore)}%` }} title={`${Math.round(score.confidenceCalibrationScore)}%`} />
        )) : <p className="text-sm text-slate-600">Calibration appears after closed trades with pre-trade confidence.</p>}
      </div>
    </Panel>
  );
}
