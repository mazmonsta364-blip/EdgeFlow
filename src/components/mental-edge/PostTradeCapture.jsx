"use client";

import { useState } from "react";
import { Field, Panel, PrimaryButton } from "@/components/edgeflow-ui";

export default function PostTradeCapture({ onSaved }) {
  const [notes, setNotes] = useState("");
  const [grade, setGrade] = useState("7");

  async function save() {
    await fetch("/api/mental-edge/reflections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ followedProcess: true, overallGrade: Number(grade), notes, improvementFocus: notes }),
    });
    onSaved?.();
  }

  return (
    <Panel title="Post-Trade Capture" eyebrow="Reflection">
      <div className="grid gap-3 md:grid-cols-[1fr_120px]">
        <Field label="Lesson / Reflection" value={notes} onChange={setNotes} />
        <Field label="Grade" value={grade} onChange={setGrade} type="number" />
      </div>
      <div className="mt-3">
        <PrimaryButton onClick={save}>Save Reflection</PrimaryButton>
      </div>
    </Panel>
  );
}
