export const ME_SCORING_VERSION = "me-v1.0.0";
export const ME_COACH_PROMPT_VERSION = "me-coach-v1.0.0";
export const ME_COACH_MODEL = process.env.MENTAL_EDGE_COACH_MODEL ?? process.env.ME_COACH_MODEL ?? process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-5";

export const DNA_TRADE_GATE = Number.parseInt(process.env.ME_DNA_GATE_TRADES ?? "100", 10);
export const BLUEPRINT_TRADE_GATE = Number.parseInt(process.env.ME_BLUEPRINT_GATE_TRADES ?? "200", 10);

export type CheckInType = "PRE_TRADE" | "POST_TRADE" | "SESSION_START" | "SESSION_END";
export type CoachMode = "PRE_TRADE" | "POST_TRADE" | "SESSION_REVIEW";
export type MentalEdgeCoachMode = CoachMode | "nudge";
export type RiskLevel = "GREEN" | "YELLOW" | "ORANGE" | "RED";
export type MentalEdgeRiskLevel = RiskLevel;
export type TiltType = "REVENGE" | "SIZE_CREEP" | "FOMO" | "EARLY_EXIT" | "PARALYSIS" | "OVERTRADING";
export type TiltSeverity = "MILD" | "MODERATE" | "SEVERE";
export type MentalEdgeFeatureFlag = "FF_ME_DASHBOARD" | "FF_ME_COACH" | "FF_ME_BIOSYNC" | "FF_ME_REPLAY";

export type EmotionalState =
  | "SHARP"
  | "CALM"
  | "NERVOUS"
  | "EXCITED"
  | "FRUSTRATED"
  | "FATIGUED"
  | "OVERCONFIDENT";

export const DISCIPLINE_WEIGHTS = {
  planAdherence: 0.4,
  positionSizing: 0.25,
  entryDiscipline: 0.2,
  exitDiscipline: 0.15,
} as const;

export const BEHAVIORAL_HEALTH_WEIGHTS = {
  emotionalBaseline: 0.4,
  sessionConsistency: 0.35,
  recoveryRate: 0.25,
} as const;

export const EMOTIONAL_STATE_SCORES: Record<EmotionalState, number> = {
  SHARP: 95,
  CALM: 85,
  NERVOUS: 60,
  EXCITED: 50,
  FRUSTRATED: 25,
  FATIGUED: 30,
  OVERCONFIDENT: 20,
};

export const TILT_THRESHOLDS = {
  REVENGE: { reentryMinutes: 10, sizeIncreaseMinPct: 25 },
  SIZE_CREEP: { consecutiveLosses: 2, sizeIncreasePct: 20 },
  FOMO: { winStreakTrigger: 3 },
  EARLY_EXIT: { targetReachedPct: 50 },
  PARALYSIS: { noTradeHours: 2, lookbackDays: 14 },
  OVERTRADING: { stdDeviations: 2, lookbackDays: 30 },
} as const;

export const RISK_LEVEL_THRESHOLDS = {
  DISCIPLINE_YELLOW: 65,
  DISCIPLINE_RED: 45,
  TILT_YELLOW: "MILD",
  TILT_RED: "MODERATE",
  HEALTH_YELLOW: 55,
  HEALTH_RED: 35,
} as const;

export const ME_FLAGS = {
  dashboard: process.env.FF_ME_DASHBOARD !== "false",
  coach: process.env.FF_ME_COACH !== "false",
  biosync: process.env.FF_ME_BIOSYNC === "true",
  replay: process.env.FF_ME_REPLAY === "true",
} as const;

export interface MentalEdgeCoachContext {
  userId: string;
  mode: CoachMode;
  scoringVersion: string;
  disciplineScore: number | null;
  behavioralHealth: number | null;
  tiltScore: number | null;
  confidenceCalibration: number | null;
  predictiveRiskLevel: RiskLevel;
  recentTrades: Array<{
    ticker: string;
    result: string;
    pnl: number;
    followedPlan: boolean | null;
    confidenceRating: number | null;
  }>;
  currentCheckIn?: {
    type: CheckInType;
    emotionalState: EmotionalState;
    confidenceRating: number;
    energyLevel: number;
    focusLevel: number;
    notes?: string;
  };
  activeTiltEvents: Array<{
    type: TiltType;
    severity: TiltSeverity;
    description: string;
  }>;
  biometricContext?: {
    recoveryScore: number | null;
    hrv: number | null;
    sleepScore: number | null;
    riskAdjustment: number;
  };
  sessionStats?: {
    tradesTotal: number;
    wins: number;
    losses: number;
    totalPnl: number;
    startTime: string;
  };
}

export interface MentalEdgeCoachResponse {
  headline: string;
  assessment: string;
  keyObservation: string;
  actionItems: string[];
  watchPoints: string[];
  riskGuidance?: string | null;
  encouragement?: string | null;
  disclaimer: string;
}

export interface ReplayTimelineEvent {
  timestamp: Date;
  type: "TRADE" | "CHECK_IN" | "TILT" | "COACH" | "BIOMETRIC" | "RISK_CHANGE";
  title: string;
  detail: string;
  significance: "LOW" | "MEDIUM" | "HIGH";
  data?: Record<string, unknown>;
}

export function isFeatureEnabled(flag: MentalEdgeFeatureFlag, defaultEnabled = false) {
  const value = process.env[flag];
  if (value === undefined || value === "") return defaultEnabled;
  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
}

export function normalizeRiskLevel(score: number): RiskLevel {
  if (score >= 80) return "GREEN";
  if (score >= 65) return "YELLOW";
  if (score >= 45) return "ORANGE";
  return "RED";
}

export function clampMentalEdgeScore(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}
