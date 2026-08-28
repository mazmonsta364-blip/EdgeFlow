import { getOrCreateMentalEdgeProfile, todayUtc } from "@/lib/mental-edge/profile";
import { clampMentalEdgeScore, normalizeRiskLevel } from "@/lib/mental-edge/types";

const THRESHOLDS = {
  RECOVERY: { HIGH: 67, LOW: 33 },
  HRV: { GOOD: 65, POOR: 35 },
  SLEEP: { GOOD: 75, POOR: 50 },
  RESTING_HR: { ELEVATED: 80 },
} as const;

export interface BiometricScoreResult {
  riskAdjustment: number;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  readingQuality: "GOOD" | "PARTIAL" | "POOR";
  signals: {
    recovery?: "GOOD" | "NEUTRAL" | "POOR";
    hrv?: "GOOD" | "NEUTRAL" | "POOR";
    sleep?: "GOOD" | "NEUTRAL" | "POOR";
    restingHR?: "ELEVATED" | "NORMAL";
  };
  summary: string;
}

function classifyRecovery(score: number | null): "GOOD" | "NEUTRAL" | "POOR" | null {
  if (score === null) return null;
  if (score >= THRESHOLDS.RECOVERY.HIGH) return "GOOD";
  if (score <= THRESHOLDS.RECOVERY.LOW) return "POOR";
  return "NEUTRAL";
}

function classifyHRV(hrv: number | null): "GOOD" | "NEUTRAL" | "POOR" | null {
  if (hrv === null) return null;
  if (hrv >= THRESHOLDS.HRV.GOOD) return "GOOD";
  if (hrv <= THRESHOLDS.HRV.POOR) return "POOR";
  return "NEUTRAL";
}

function classifySleep(score: number | null): "GOOD" | "NEUTRAL" | "POOR" | null {
  if (score === null) return null;
  if (score >= THRESHOLDS.SLEEP.GOOD) return "GOOD";
  if (score <= THRESHOLDS.SLEEP.POOR) return "POOR";
  return "NEUTRAL";
}

function classifyRestingHR(hr: number | null): "ELEVATED" | "NORMAL" | null {
  if (hr === null) return null;
  return hr > THRESHOLDS.RESTING_HR.ELEVATED ? "ELEVATED" : "NORMAL";
}

export function scoreBiometrics(reading: {
  hrv?: number | null;
  restingHR?: number | null;
  restingHeartRate?: number | null;
  sleepScore?: number | null;
  recoveryScore?: number | null;
  strainScore?: number | null;
}): BiometricScoreResult {
  const restingHR = reading.restingHR ?? reading.restingHeartRate ?? null;
  const recoveryClass = classifyRecovery(reading.recoveryScore ?? null);
  const hrvClass = classifyHRV(reading.hrv ?? null);
  const sleepClass = classifySleep(reading.sleepScore ?? null);
  const hrClass = classifyRestingHR(restingHR);

  const availableCount = [recoveryClass, hrvClass, sleepClass, hrClass].filter(Boolean).length;
  const poorCount = [recoveryClass, hrvClass, sleepClass].filter(signal => signal === "POOR").length;
  const hrElevated = hrClass === "ELEVATED";

  let riskAdjustment = 0;
  if (recoveryClass === "GOOD" && (hrvClass === "GOOD" || sleepClass === "GOOD")) {
    riskAdjustment = 1;
  } else if (recoveryClass === "POOR" || poorCount >= 2 || (hrElevated && poorCount >= 1)) {
    riskAdjustment = -1;
  } else if (recoveryClass === "GOOD") {
    riskAdjustment = 1;
  }

  const summaryParts: string[] = [];
  if (recoveryClass) summaryParts.push(`Recovery ${recoveryClass.toLowerCase()} (${reading.recoveryScore ?? "N/A"}/100)`);
  if (hrvClass) summaryParts.push(`HRV ${hrvClass.toLowerCase()} (${reading.hrv ?? "N/A"}ms)`);
  if (sleepClass) summaryParts.push(`Sleep ${sleepClass.toLowerCase()} (${reading.sleepScore ?? "N/A"}/100)`);
  if (hrElevated) summaryParts.push(`Resting HR elevated (${restingHR ?? "N/A"} BPM)`);

  const adjustmentLabel =
    riskAdjustment > 0 ? "supports reduced risk" : riskAdjustment < 0 ? "supports elevated risk" : "is neutral";

  return {
    riskAdjustment,
    confidence: availableCount >= 3 ? "HIGH" : availableCount >= 1 ? "MEDIUM" : "LOW",
    readingQuality: availableCount >= 3 ? "GOOD" : availableCount >= 1 ? "PARTIAL" : "POOR",
    signals: {
      recovery: recoveryClass ?? undefined,
      hrv: hrvClass ?? undefined,
      sleep: sleepClass ?? undefined,
      restingHR: hrClass ?? undefined,
    },
    summary: summaryParts.length
      ? `Biometrics ${adjustmentLabel}. ${summaryParts.join("; ")}.`
      : "Insufficient biometric data for risk assessment.",
  };
}

export function scoreFromBiometrics(reading: {
  hrv?: number;
  sleepScore?: number;
  recoveryScore?: number;
  restingHeartRate?: number;
}) {
  const result = scoreBiometrics(reading);
  const hrvScore = reading.hrv === undefined ? 75 : Math.min(100, reading.hrv);
  const sleepScore = reading.sleepScore ?? 75;
  const recoveryScore = reading.recoveryScore ?? 75;
  const heartPenalty = reading.restingHeartRate && reading.restingHeartRate > 75 ? (reading.restingHeartRate - 75) * 1.5 : 0;
  const score = clampMentalEdgeScore(hrvScore * 0.25 + sleepScore * 0.35 + recoveryScore * 0.4 - heartPenalty);

  return {
    score,
    riskLevel: normalizeRiskLevel(score),
    riskAdjustment: result.riskAdjustment,
    readingQuality: result.readingQuality,
    drivers: { hrvScore, sleepScore, recoveryScore, heartPenalty, signals: result.signals },
  };
}

export async function persistBiometricScore(
  userId: string,
  deviceId: string,
  reading: {
    hrv?: number | null;
    restingHR?: number | null;
    sleepScore?: number | null;
    recoveryScore?: number | null;
    strainScore?: number | null;
    readingDate: Date;
  },
): Promise<BiometricScoreResult> {
  const { prisma } = await import("@/lib/db/client");
  const profile = await getOrCreateMentalEdgeProfile(userId);
  const result = scoreBiometrics(reading);

  await prisma.biometricReading.create({
    data: {
      deviceId,
      userId,
      readingDate: reading.readingDate,
      hrv: reading.hrv ?? null,
      restingHR: reading.restingHR ?? null,
      sleepScore: reading.sleepScore ?? null,
      recoveryScore: reading.recoveryScore ?? null,
      strainScore: reading.strainScore ?? null,
      riskAdjustment: result.riskAdjustment,
      readingQuality: result.readingQuality,
    },
  });

  const latestRisk = await prisma.predictiveRisk.findUnique({
    where: { profileId_date: { profileId: profile.id, date: todayUtc() } },
  });

  if (latestRisk) {
    await prisma.predictiveRisk.update({
      where: { id: latestRisk.id },
      data: {
        drivers: {
          ...(latestRisk.drivers && typeof latestRisk.drivers === "object" ? latestRisk.drivers : {}),
          biometric: JSON.parse(JSON.stringify(result)),
        },
        computedAt: new Date(),
      },
    });
  }

  return result;
}

export async function getLatestBiometricContext(userId: string) {
  const { prisma } = await import("@/lib/db/client");
  const reading = await prisma.biometricReading.findFirst({
    where: { userId },
    orderBy: { readingDate: "desc" },
    select: { hrv: true, sleepScore: true, recoveryScore: true, riskAdjustment: true },
  });

  if (!reading) return null;

  return {
    recoveryScore: reading.recoveryScore,
    hrv: reading.hrv === null ? null : Number(reading.hrv),
    sleepScore: reading.sleepScore,
    riskAdjustment: reading.riskAdjustment ?? 0,
  };
}
