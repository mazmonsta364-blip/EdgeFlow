"use client";

import { useEffect } from "react";
import { startPaperSync, stopSync } from "../services/dataSync";

export default function ProbexShell() {
  useEffect(() => {
    const stop = startPaperSync();
    return () => {
      stopSync();
      if (typeof stop === "function") {
        stop();
      }
    };
  }, []);

  return null;
}
