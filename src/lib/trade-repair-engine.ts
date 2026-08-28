export type RepairAction =
  | "ROLL_OUT"
  | "ROLL_DOWN"
  | "ROLL_UP"
  | "ADD_OPPOSITE_SIDE"
  | "WIDEN_CONDOR"
  | "CONVERT_TO_SPREAD"
  | "CLOSE_AND_REVERSE"
  | "HOLD"
  | "CLOSE_FOR_LOSS";

export interface RepairLeg {
  action: "Buy to Close" | "Sell to Close" | "Buy to Open" | "Sell to Open";
  optionType: "CALL" | "PUT";
  strike: number;
  expiration: string;
  contracts: number;
  estimatedFill: number;
  role: string;
}

export interface RepairOption {
  action: RepairAction;
  label: string;
  priority: number;
  confidence: number;
  netCreditDebit: number;
  newMaxLoss: number | null;
  newBreakeven: number | null;
  legs: RepairLeg[];
  rationale: string;
  tradeoff: string;
  idealWhen: string;
  doNotUseWhen: string;
}

export interface RepairEngineInput {
  executionId: string;
  ticker: string;
  signalType: "CALL" | "PUT";
  strike: number;
  expiration: string;
  contracts: number;
  entryPrice: number;
  executionMode: string;
  originalEntry: number;
  stopLoss: number;
  tp1: number;
  regime: string;
  score: number;
  ivRank?: number | null;
  cycleStage?: string | null;
  currentUnderlyingPrice: number;
  currentMarkPrice: number;
  dteRemaining?: number;
  existingStrategy?: string | null;
  traderExperience?: "beginner" | "intermediate" | "experienced";
  maxAdditionalCapital?: number;
}

export interface TradeRepairAnalysis {
  executionId: string;
  ticker: string;
  currentStatus: "RECOVERING" | "AT_RISK" | "STOP_HIT" | "THESIS_BROKEN";
  urgency: "MONITOR" | "CONSIDER" | "ACT_NOW" | "CLOSE";
  entryPrice: number;
  currentMarkPrice: number;
  unrealizedPnl: number;
  unrealizedPnlPct: number;
  dteRemaining: number;
  percentToStopLoss: number;
  repairs: RepairOption[];
  topRecommendation: RepairOption;
  coachBrief: string;
}

function dte(expiration: string) {
  return Math.max(0, Math.ceil((new Date(expiration).getTime() - Date.now()) / 86_400_000));
}

function nextFriday(expiration: string, weeksOut: number) {
  const date = new Date(expiration);
  date.setDate(date.getDate() + weeksOut * 7);
  const day = date.getDay();
  if (day !== 5) date.setDate(date.getDate() + ((5 - day + 7) % 7));
  return date.toISOString().slice(0, 10);
}

function roundStrike(price: number) {
  return Math.round(price * 2) / 2;
}

function pct(value: number) {
  return Number(value.toFixed(2));
}

function assess(input: RepairEngineInput) {
  const unrealizedPnl = (input.currentMarkPrice - input.entryPrice) * input.contracts * 100;
  const unrealizedPnlPct = ((input.currentMarkPrice - input.entryPrice) / input.entryPrice) * 100;
  const isCall = input.signalType === "CALL";
  const stopHit = isCall
    ? input.currentUnderlyingPrice <= input.stopLoss
    : input.currentUnderlyingPrice >= input.stopLoss;
  const entryToStop = Math.abs(input.originalEntry - input.stopLoss);
  const stopDistance = Math.abs(input.currentUnderlyingPrice - input.stopLoss);
  const percentToStopLoss = entryToStop > 0 ? (stopDistance / entryToStop) * 100 : 100;

  if (stopHit) {
    return { currentStatus: "STOP_HIT" as const, urgency: "CLOSE" as const, unrealizedPnl, unrealizedPnlPct, percentToStopLoss };
  }
  if (unrealizedPnlPct <= -80) {
    return { currentStatus: "THESIS_BROKEN" as const, urgency: "ACT_NOW" as const, unrealizedPnl, unrealizedPnlPct, percentToStopLoss };
  }
  if (unrealizedPnlPct <= -40) {
    return { currentStatus: "AT_RISK" as const, urgency: "CONSIDER" as const, unrealizedPnl, unrealizedPnlPct, percentToStopLoss };
  }
  return { currentStatus: "RECOVERING" as const, urgency: "MONITOR" as const, unrealizedPnl, unrealizedPnlPct, percentToStopLoss };
}

function closeRepair(input: RepairEngineInput, priority: number): RepairOption {
  return {
    action: "CLOSE_FOR_LOSS",
    label: "Close For Loss",
    priority,
    confidence: 86,
    netCreditDebit: input.currentMarkPrice * input.contracts * 100,
    newMaxLoss: 0,
    newBreakeven: null,
    legs: [{
      action: "Sell to Close",
      optionType: input.signalType,
      strike: input.strike,
      expiration: input.expiration,
      contracts: input.contracts,
      estimatedFill: input.currentMarkPrice,
      role: "close current position",
    }],
    rationale: "The stop is hit or the option has lost too much value for a clean repair. Protect the account and clear the position.",
    tradeoff: "You realize the loss now, but you remove the risk of a larger unmanaged loss.",
    idealWhen: "The underlying has crossed the stop, DTE is too low, or the original thesis is invalid.",
    doNotUseWhen: "The position is only in normal drawdown and the original setup remains intact.",
  };
}

function holdRepair(input: RepairEngineInput): RepairOption {
  return {
    action: "HOLD",
    label: "Hold And Monitor",
    priority: 1,
    confidence: 78,
    netCreditDebit: 0,
    newMaxLoss: null,
    newBreakeven: null,
    legs: [],
    rationale: "The drawdown is still inside the planned risk envelope. No repair is cleaner than forcing a repair too early.",
    tradeoff: "No cost, but you must respect the stop if the position keeps moving against you.",
    idealWhen: "Loss is below roughly 40%, the underlying is still above the stop for calls or below the stop for puts, and DTE remains workable.",
    doNotUseWhen: "The stop is hit, DTE is very low, or the thesis has flipped.",
  };
}

function convertToSpread(input: RepairEngineInput, priority: number): RepairOption {
  const isCall = input.signalType === "CALL";
  const shortStrike = roundStrike(isCall ? Math.max(input.strike + 1, input.currentUnderlyingPrice + 2) : Math.min(input.strike - 1, input.currentUnderlyingPrice - 2));
  const credit = Math.max(0.05, input.currentMarkPrice * 0.28);
  const width = Math.abs(shortStrike - input.strike);

  return {
    action: "CONVERT_TO_SPREAD",
    label: "Convert To Spread",
    priority,
    confidence: 72,
    netCreditDebit: credit * input.contracts * 100,
    newMaxLoss: width > 0 ? Math.max(0, (width - credit) * input.contracts * 100) : null,
    newBreakeven: isCall ? input.strike + input.entryPrice - credit : input.strike - input.entryPrice + credit,
    legs: [{
      action: "Sell to Open",
      optionType: input.signalType,
      strike: shortStrike,
      expiration: input.expiration,
      contracts: input.contracts,
      estimatedFill: credit,
      role: "sell against current long option",
    }],
    rationale: `Sell the ${shortStrike} ${input.signalType} against the current long option to reduce cost basis and define the remaining risk.`,
    tradeoff: "You cap the upside if the trade recovers hard.",
    idealWhen: "The trade is stressed but not broken, and you want to reduce premium risk without adding a second directional thesis.",
    doNotUseWhen: "The stop is already hit or you still expect a fast full recovery to TP1.",
  };
}

function rollOut(input: RepairEngineInput, priority: number): RepairOption {
  const newExpiry = nextFriday(input.expiration, 2);
  const estimatedDebit = Math.max(0.05, input.currentMarkPrice * 0.35);

  return {
    action: "ROLL_OUT",
    label: "Roll Out In Time",
    priority,
    confidence: input.dteRemaining && input.dteRemaining >= 5 ? 68 : 42,
    netCreditDebit: -estimatedDebit * input.contracts * 100,
    newMaxLoss: null,
    newBreakeven: null,
    legs: [
      {
        action: "Sell to Close",
        optionType: input.signalType,
        strike: input.strike,
        expiration: input.expiration,
        contracts: input.contracts,
        estimatedFill: input.currentMarkPrice,
        role: "close current expiration",
      },
      {
        action: "Buy to Open",
        optionType: input.signalType,
        strike: input.strike,
        expiration: newExpiry,
        contracts: input.contracts,
        estimatedFill: input.currentMarkPrice + estimatedDebit,
        role: "buy more time",
      },
    ],
    rationale: `Move the same ${input.strike} ${input.signalType} to ${newExpiry} to buy more time for the thesis.`,
    tradeoff: "You add debit and extend exposure. This is only a repair if the direction is still valid.",
    idealWhen: "The setup is still valid, the stop has not been hit, and the position needs more time rather than a different strike.",
    doNotUseWhen: "DTE is under 5, the stop is hit, or the move invalidated the original signal.",
  };
}

function addOppositeSide(input: RepairEngineInput, priority: number): RepairOption {
  const opposite = input.signalType === "CALL" ? "PUT" : "CALL";
  const sellStrike = roundStrike(input.signalType === "CALL" ? input.currentUnderlyingPrice - 4 : input.currentUnderlyingPrice + 4);
  const buyStrike = roundStrike(input.signalType === "CALL" ? sellStrike - 5 : sellStrike + 5);
  const credit = Math.max(0.15, input.currentMarkPrice * 0.22);

  return {
    action: "ADD_OPPOSITE_SIDE",
    label: "Add Opposite Side",
    priority,
    confidence: input.regime === "RANGE_DAY" ? 74 : 55,
    netCreditDebit: credit * input.contracts * 100,
    newMaxLoss: null,
    newBreakeven: null,
    legs: [
      {
        action: "Sell to Open",
        optionType: opposite,
        strike: sellStrike,
        expiration: input.expiration,
        contracts: input.contracts,
        estimatedFill: credit,
        role: "collect credit on opposite side",
      },
      {
        action: "Buy to Open",
        optionType: opposite,
        strike: buyStrike,
        expiration: input.expiration,
        contracts: input.contracts,
        estimatedFill: Math.max(0.05, credit * 0.35),
        role: "define opposite-side risk",
      },
    ],
    rationale: "Add a small defined-risk credit spread on the opposite side to offset premium decay.",
    tradeoff: "You add a second side. A strong trend can turn this into a bigger management problem.",
    idealWhen: "The market has shifted into a range and the original direction is no longer clear.",
    doNotUseWhen: "Trend strength is increasing or the position is already through the stop.",
  };
}

function widenCondor(input: RepairEngineInput, priority: number): RepairOption {
  const isCallTested = input.signalType === "CALL";
  const optionType = isCallTested ? "PUT" : "CALL";
  const sellStrike = roundStrike(isCallTested ? input.currentUnderlyingPrice - 6 : input.currentUnderlyingPrice + 6);
  const buyStrike = roundStrike(isCallTested ? sellStrike - 5 : sellStrike + 5);
  const credit = Math.max(0.2, input.currentMarkPrice * 0.2);

  return {
    action: "WIDEN_CONDOR",
    label: "Widen Untested Wing",
    priority,
    confidence: 64,
    netCreditDebit: credit * input.contracts * 100,
    newMaxLoss: null,
    newBreakeven: null,
    legs: [
      {
        action: "Sell to Open",
        optionType,
        strike: sellStrike,
        expiration: input.expiration,
        contracts: input.contracts,
        estimatedFill: credit,
        role: "sell untested wing",
      },
      {
        action: "Buy to Open",
        optionType,
        strike: buyStrike,
        expiration: input.expiration,
        contracts: input.contracts,
        estimatedFill: Math.max(0.05, credit * 0.35),
        role: "buy protection",
      },
    ],
    rationale: "Collect credit on the untested side to reduce the pressure from the tested wing.",
    tradeoff: "The position becomes wider and needs active monitoring.",
    idealWhen: "An existing condor is stressed on one side but the untested side still has room.",
    doNotUseWhen: "The whole range is breaking or volatility is expanding aggressively.",
  };
}

export function analyseRepair(input: RepairEngineInput): TradeRepairAnalysis {
  const resolvedDte = input.dteRemaining ?? dte(input.expiration);
  const normalized = { ...input, dteRemaining: resolvedDte };
  const status = assess(normalized);
  const repairs: RepairOption[] = [];

  if (status.urgency === "MONITOR") {
    repairs.push(holdRepair(normalized));
    repairs.push(convertToSpread(normalized, 2));
  } else if (status.currentStatus === "STOP_HIT" || status.currentStatus === "THESIS_BROKEN" || resolvedDte <= 2) {
    repairs.push(closeRepair(normalized, 1));
    repairs.push(convertToSpread(normalized, 2));
  } else {
    repairs.push(convertToSpread(normalized, 1));
    if (resolvedDte >= 5) repairs.push(rollOut(normalized, 2));
    repairs.push(addOppositeSide(normalized, 3));
    repairs.push(closeRepair(normalized, 4));
  }

  if (String(input.existingStrategy ?? "").includes("CONDOR")) {
    repairs.splice(Math.min(1, repairs.length), 0, widenCondor(normalized, 2));
  }

  const sorted = repairs
    .map((repair, index) => ({ ...repair, priority: index + 1 }))
    .sort((a, b) => a.priority - b.priority);
  const topRecommendation = sorted[0] ?? holdRepair(normalized);
  const coachBrief = [
    `${input.ticker} ${input.signalType} ${input.strike} expiring ${input.expiration}.`,
    `Entry premium ${input.entryPrice}, current mark ${input.currentMarkPrice}, P/L ${pct(status.unrealizedPnlPct)}%.`,
    `Underlying is ${input.currentUnderlyingPrice}; original entry ${input.originalEntry}, stop ${input.stopLoss}, TP1 ${input.tp1}.`,
    `Status ${status.currentStatus}; top repair ${topRecommendation.label}.`,
  ].join(" ");

  return {
    executionId: input.executionId,
    ticker: input.ticker,
    currentStatus: status.currentStatus,
    urgency: status.urgency,
    entryPrice: input.entryPrice,
    currentMarkPrice: input.currentMarkPrice,
    unrealizedPnl: pct(status.unrealizedPnl),
    unrealizedPnlPct: pct(status.unrealizedPnlPct),
    dteRemaining: resolvedDte,
    percentToStopLoss: pct(status.percentToStopLoss),
    repairs: sorted,
    topRecommendation,
    coachBrief,
  };
}
