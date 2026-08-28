export type OptionStrategy =
  | "DIRECTIONAL_CALL"
  | "DIRECTIONAL_PUT"
  | "BULL_CALL_SPREAD"
  | "BEAR_PUT_SPREAD"
  | "BULL_PUT_SPREAD"
  | "BEAR_CALL_SPREAD"
  | "IRON_CONDOR"
  | "IRON_BUTTERFLY"
  | "CALENDAR_SPREAD"
  | "DIAGONAL_SPREAD";

export type SpreadLegType = "LONG_CALL" | "SHORT_CALL" | "LONG_PUT" | "SHORT_PUT";

export type StrategySelectorInput = {
  signalType: "CALL" | "PUT";
  score: number;
  regime: string;
  entry: number;
  ivRank?: number | null;
  ivPercentile?: number | null;
  earningsWithinDays?: number | null;
  isEarningsWeek?: boolean | null;
  alignmentScore?: number | null;
};

export type StrategyLeg = {
  legType: SpreadLegType;
  action: "Buy to Open" | "Sell to Open";
  role: string;
  strike?: number;
  dteSuggestion: string;
  deltaTarget?: number;
};

export type StrategySelection = {
  strategy: OptionStrategy;
  strategyLabel: string;
  confidence: number;
  isDefinedRisk: boolean;
  primaryReason: string;
  ivContext: string;
  regimeContext: string;
  maxRiskDescription: string;
  maxProfitDescription: string;
  idealExitRule: string;
  warningIfIgnored: string;
  alternativeStrategy?: OptionStrategy;
  alternativeReason?: string;
  suggestedDte: number;
  legs: StrategyLeg[];
};

const labels: Record<OptionStrategy, string> = {
  DIRECTIONAL_CALL: "Directional Call",
  DIRECTIONAL_PUT: "Directional Put",
  BULL_CALL_SPREAD: "Bull Call Spread",
  BEAR_PUT_SPREAD: "Bear Put Spread",
  BULL_PUT_SPREAD: "Bull Put Spread",
  BEAR_CALL_SPREAD: "Bear Call Spread",
  IRON_CONDOR: "Iron Condor",
  IRON_BUTTERFLY: "Iron Butterfly",
  CALENDAR_SPREAD: "Calendar Spread",
  DIAGONAL_SPREAD: "Diagonal Spread",
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function roundStrike(value: number) {
  return Math.round(value);
}

function buildLegs(strategy: OptionStrategy, entry: number): StrategyLeg[] {
  const atm = roundStrike(entry);
  const width = Math.max(1, Math.round(entry * 0.01));

  switch (strategy) {
    case "DIRECTIONAL_CALL":
      return [{ legType: "LONG_CALL", action: "Buy to Open", role: "Directional long call", strike: atm, dteSuggestion: "7-21 DTE", deltaTarget: 0.45 }];
    case "DIRECTIONAL_PUT":
      return [{ legType: "LONG_PUT", action: "Buy to Open", role: "Directional long put", strike: atm, dteSuggestion: "7-21 DTE", deltaTarget: -0.45 }];
    case "BULL_CALL_SPREAD":
      return [
        { legType: "LONG_CALL", action: "Buy to Open", role: "Long lower strike", strike: atm, dteSuggestion: "14-35 DTE", deltaTarget: 0.45 },
        { legType: "SHORT_CALL", action: "Sell to Open", role: "Short upper strike", strike: atm + width, dteSuggestion: "14-35 DTE", deltaTarget: 0.25 },
      ];
    case "BEAR_PUT_SPREAD":
      return [
        { legType: "LONG_PUT", action: "Buy to Open", role: "Long higher strike", strike: atm, dteSuggestion: "14-35 DTE", deltaTarget: -0.45 },
        { legType: "SHORT_PUT", action: "Sell to Open", role: "Short lower strike", strike: atm - width, dteSuggestion: "14-35 DTE", deltaTarget: -0.25 },
      ];
    case "BULL_PUT_SPREAD":
      return [
        { legType: "SHORT_PUT", action: "Sell to Open", role: "Short income leg", strike: atm - width, dteSuggestion: "21-45 DTE", deltaTarget: -0.25 },
        { legType: "LONG_PUT", action: "Buy to Open", role: "Defined-risk hedge", strike: atm - width * 2, dteSuggestion: "21-45 DTE", deltaTarget: -0.15 },
      ];
    case "BEAR_CALL_SPREAD":
      return [
        { legType: "SHORT_CALL", action: "Sell to Open", role: "Short income leg", strike: atm + width, dteSuggestion: "21-45 DTE", deltaTarget: 0.25 },
        { legType: "LONG_CALL", action: "Buy to Open", role: "Defined-risk hedge", strike: atm + width * 2, dteSuggestion: "21-45 DTE", deltaTarget: 0.15 },
      ];
    case "IRON_CONDOR":
      return [
        { legType: "SHORT_PUT", action: "Sell to Open", role: "Lower income wing", strike: atm - width, dteSuggestion: "21-45 DTE", deltaTarget: -0.20 },
        { legType: "LONG_PUT", action: "Buy to Open", role: "Lower hedge", strike: atm - width * 2, dteSuggestion: "21-45 DTE", deltaTarget: -0.10 },
        { legType: "SHORT_CALL", action: "Sell to Open", role: "Upper income wing", strike: atm + width, dteSuggestion: "21-45 DTE", deltaTarget: 0.20 },
        { legType: "LONG_CALL", action: "Buy to Open", role: "Upper hedge", strike: atm + width * 2, dteSuggestion: "21-45 DTE", deltaTarget: 0.10 },
      ];
    default:
      return [{ legType: "LONG_CALL", action: "Buy to Open", role: "Time-spread anchor", strike: atm, dteSuggestion: "Long 45-90 DTE / short 7-21 DTE", deltaTarget: 0.40 }];
  }
}

export function selectStrategy(input: StrategySelectorInput): StrategySelection {
  const ivRank = input.ivRank ?? input.ivPercentile ?? 50;
  const isBullish = input.signalType === "CALL";
  const isRange = input.regime === "RANGE_DAY" || input.regime === "VOL_COMPRESSION";
  const isHighIv = ivRank >= 60;
  const isLowIv = ivRank <= 30;
  const strongSignal = input.score >= 85 && (input.alignmentScore ?? input.score) >= 75;
  const earningsSoon = input.isEarningsWeek || (input.earningsWithinDays ?? 99) <= 7;

  let strategy: OptionStrategy;
  let reason: string;
  let alternative: OptionStrategy | undefined;

  if (isRange && isHighIv && !earningsSoon) {
    strategy = "IRON_CONDOR";
    reason = "Range behavior plus elevated IV favors defined-risk premium collection instead of chasing direction.";
    alternative = isBullish ? "BULL_PUT_SPREAD" : "BEAR_CALL_SPREAD";
  } else if (earningsSoon && isHighIv) {
    strategy = isBullish ? "BULL_PUT_SPREAD" : "BEAR_CALL_SPREAD";
    reason = "Earnings risk and high IV favor a defined-risk credit spread with smaller directional exposure.";
    alternative = isBullish ? "BULL_CALL_SPREAD" : "BEAR_PUT_SPREAD";
  } else if (isHighIv) {
    strategy = isBullish ? "BULL_PUT_SPREAD" : "BEAR_CALL_SPREAD";
    reason = "High IV rewards selling premium while keeping max loss capped.";
    alternative = isBullish ? "BULL_CALL_SPREAD" : "BEAR_PUT_SPREAD";
  } else if (isLowIv && strongSignal) {
    strategy = isBullish ? "DIRECTIONAL_CALL" : "DIRECTIONAL_PUT";
    reason = "Low IV plus a strong directional signal keeps the single-leg contract efficient.";
    alternative = isBullish ? "BULL_CALL_SPREAD" : "BEAR_PUT_SPREAD";
  } else {
    strategy = isBullish ? "BULL_CALL_SPREAD" : "BEAR_PUT_SPREAD";
    reason = "The setup is directional, but a debit spread keeps cost and theta exposure controlled.";
    alternative = isBullish ? "DIRECTIONAL_CALL" : "DIRECTIONAL_PUT";
  }

  const confidence = clamp(
    Math.round(input.score * 0.55 + (input.alignmentScore ?? input.score) * 0.35 + (isHighIv || isLowIv ? 8 : 4)),
    1,
    99
  );
  const credit = strategy.includes("PUT_SPREAD") || strategy.includes("CALL_SPREAD") && strategy.startsWith("BEAR_CALL") || strategy === "IRON_CONDOR";
  const isDefinedRisk = !strategy.startsWith("DIRECTIONAL");
  const suggestedDte = strategy.startsWith("DIRECTIONAL") ? 14 : credit ? 35 : 28;

  return {
    strategy,
    strategyLabel: labels[strategy],
    confidence,
    isDefinedRisk,
    primaryReason: reason,
    ivContext: `IV rank context: ${ivRank}/100 (${isHighIv ? "high" : isLowIv ? "low" : "normal"}).`,
    regimeContext: `Market regime: ${input.regime}.`,
    maxRiskDescription: isDefinedRisk ? "Risk is capped at spread width minus credit or net debit paid." : "Risk is the premium paid for the option contract.",
    maxProfitDescription: credit ? "Max profit is the credit received if the spread expires safely out of the money." : "Max profit is directional upside after debit cost.",
    idealExitRule: credit ? "Target 50-70% of max credit or exit quickly if the short strike is threatened." : "Scale at first target and exit if the signal loses alignment.",
    warningIfIgnored: earningsSoon ? "Earnings week can gap through stops; keep sizing conservative." : "Do not size this like stock; options can lose premium quickly.",
    alternativeStrategy: alternative,
    alternativeReason: alternative ? `Use ${labels[alternative]} if liquidity, spread width, or personal risk rules reject the primary setup.` : undefined,
    suggestedDte,
    legs: buildLegs(strategy, input.entry),
  };
}
