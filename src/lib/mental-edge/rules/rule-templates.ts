export type TradingStyleKey = "SCALPER" | "DAY_TRADER" | "SWING" | "POSITION" | "OPTIONS_INCOME" | "MIXED";

export type RuleTemplate = {
  ruleType: string;
  displayName: string;
  value: Record<string, unknown>;
  unit: string;
  severity: "CRITICAL" | "MAJOR" | "MINOR";
  category: "RISK" | "SETUP" | "BEHAVIORAL" | "PROCESS";
};

const common: RuleTemplate[] = [
  {
    ruleType: "required_stop_loss",
    displayName: "Stop Loss Required",
    value: { required: true },
    unit: "boolean",
    severity: "CRITICAL",
    category: "RISK",
  },
  {
    ruleType: "checklist_required",
    displayName: "Pre-Trade Checklist Required",
    value: { required: true },
    unit: "boolean",
    severity: "MAJOR",
    category: "PROCESS",
  },
  {
    ruleType: "journal_required",
    displayName: "Post-Trade Journal Required",
    value: { hours: 4 },
    unit: "hours",
    severity: "MINOR",
    category: "PROCESS",
  },
];

export const RULE_TEMPLATES: Record<TradingStyleKey, RuleTemplate[]> = {
  SCALPER: [
    { ruleType: "max_risk_per_trade", displayName: "Max Risk Per Trade", value: { percent: 0.5 }, unit: "percent_account", severity: "CRITICAL", category: "RISK" },
    { ruleType: "max_trades_per_day", displayName: "Max Trades Per Day", value: { count: 15 }, unit: "count", severity: "MAJOR", category: "BEHAVIORAL" },
    { ruleType: "min_time_between_trades", displayName: "Min Time Between Trades", value: { minutes: 2 }, unit: "minutes", severity: "MINOR", category: "BEHAVIORAL" },
    { ruleType: "max_daily_loss", displayName: "Max Daily Loss", value: { percent: 3 }, unit: "percent_account", severity: "CRITICAL", category: "RISK" },
    ...common,
  ],
  DAY_TRADER: [
    { ruleType: "max_risk_per_trade", displayName: "Max Risk Per Trade", value: { percent: 1.5 }, unit: "percent_account", severity: "CRITICAL", category: "RISK" },
    { ruleType: "max_trades_per_day", displayName: "Max Trades Per Day", value: { count: 6 }, unit: "count", severity: "MAJOR", category: "BEHAVIORAL" },
    { ruleType: "min_time_between_trades", displayName: "Min Time Between Trades", value: { minutes: 10 }, unit: "minutes", severity: "MINOR", category: "BEHAVIORAL" },
    { ruleType: "cooldown_after_loss", displayName: "Cooldown After Loss", value: { minutes: 15 }, unit: "minutes", severity: "MAJOR", category: "BEHAVIORAL" },
    { ruleType: "max_daily_loss", displayName: "Max Daily Loss", value: { percent: 5 }, unit: "percent_account", severity: "CRITICAL", category: "RISK" },
    { ruleType: "min_risk_reward", displayName: "Min Risk/Reward Ratio", value: { ratio: 1.5 }, unit: "ratio", severity: "MAJOR", category: "SETUP" },
    ...common,
  ],
  SWING: [
    { ruleType: "max_risk_per_trade", displayName: "Max Risk Per Trade", value: { percent: 2 }, unit: "percent_account", severity: "CRITICAL", category: "RISK" },
    { ruleType: "max_concurrent_positions", displayName: "Max Open Positions", value: { count: 5 }, unit: "count", severity: "MAJOR", category: "RISK" },
    { ruleType: "min_risk_reward", displayName: "Min Risk/Reward Ratio", value: { ratio: 2 }, unit: "ratio", severity: "MAJOR", category: "SETUP" },
    ...common,
  ],
  POSITION: [
    { ruleType: "max_risk_per_trade", displayName: "Max Risk Per Trade", value: { percent: 2 }, unit: "percent_account", severity: "CRITICAL", category: "RISK" },
    { ruleType: "max_concurrent_positions", displayName: "Max Open Positions", value: { count: 8 }, unit: "count", severity: "MAJOR", category: "RISK" },
    { ruleType: "min_risk_reward", displayName: "Min Risk/Reward Ratio", value: { ratio: 2.5 }, unit: "ratio", severity: "MAJOR", category: "SETUP" },
    ...common,
  ],
  OPTIONS_INCOME: [
    { ruleType: "max_risk_per_trade", displayName: "Max Risk Per Trade", value: { percent: 1 }, unit: "percent_account", severity: "CRITICAL", category: "RISK" },
    { ruleType: "max_concurrent_positions", displayName: "Max Open Positions", value: { count: 10 }, unit: "count", severity: "MAJOR", category: "RISK" },
    { ruleType: "no_trade_after_daily_limit", displayName: "No Trades After Daily Limit", value: { required: true }, unit: "boolean", severity: "CRITICAL", category: "RISK" },
    ...common,
  ],
  MIXED: [
    { ruleType: "max_risk_per_trade", displayName: "Max Risk Per Trade", value: { percent: 1 }, unit: "percent_account", severity: "CRITICAL", category: "RISK" },
    { ruleType: "max_trades_per_day", displayName: "Max Trades Per Day", value: { count: 5 }, unit: "count", severity: "MAJOR", category: "BEHAVIORAL" },
    { ruleType: "min_risk_reward", displayName: "Min Risk/Reward Ratio", value: { ratio: 1.5 }, unit: "ratio", severity: "MAJOR", category: "SETUP" },
    ...common,
  ],
};

export const DEFAULT_CHECKLIST_ITEMS = [
  { itemId: "trend", text: "Trend and market regime support the setup", required: true },
  { itemId: "risk", text: "Risk amount and stop are defined before entry", required: true },
  { itemId: "rr", text: "Reward is worth the risk", required: true },
  { itemId: "state", text: "Mental state is calm enough to execute", required: true },
];
