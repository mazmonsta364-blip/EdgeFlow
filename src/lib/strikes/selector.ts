export type StrikeTier = "CONSERVATIVE" | "BALANCED" | "AGGRESSIVE";

export interface OptionContract {
  symbol: string;
  strike: number;
  expiration: string;
  type: "call" | "put";
  delta: number;
  gamma: number;
  theta: number;
  vega: number;
  iv: number;
  bid: number;
  ask: number;
  volume: number;
  openInterest: number;
  dte: number;
}

export interface TierConfig {
  tier: StrikeTier;
  deltaMin: number;
  deltaMax: number;
  dteMin: number;
  dteMax: number;
  label: string;
  description: string;
}

export interface StrikeRecommendation {
  tier: StrikeTier;
  contract: OptionContract;
  mid: number;
  score: number;
  reasoning: string[];
  liquidityOk: boolean;
  warnings: string[];
}

export interface SmartStrikeResult {
  ticker: string;
  direction: "call" | "put";
  strategyType: string;
  recommendations: StrikeRecommendation[];
  generatedAt: string;
  chainFreshnessMs: number;
}

export const TIER_CONFIGS: Record<StrikeTier, TierConfig> = {
  CONSERVATIVE: {
    tier: "CONSERVATIVE",
    deltaMin: 0.20,
    deltaMax: 0.30,
    dteMin: 7,
    dteMax: 14,
    label: "Conservative",
    description: "20-30 delta, 7-14 DTE",
  },
  BALANCED: {
    tier: "BALANCED",
    deltaMin: 0.35,
    deltaMax: 0.45,
    dteMin: 3,
    dteMax: 7,
    label: "Balanced",
    description: "35-45 delta, 3-7 DTE",
  },
  AGGRESSIVE: {
    tier: "AGGRESSIVE",
    deltaMin: 0.50,
    deltaMax: 0.65,
    dteMin: 0,
    dteMax: 3,
    label: "Aggressive",
    description: "50-65 delta, 0-3 DTE",
  },
};

const TIER_ORDER: StrikeTier[] = ["CONSERVATIVE", "BALANCED", "AGGRESSIVE"];

export function selectStrikes(
  chain: OptionContract[],
  direction: "call" | "put",
  strategyType: string,
  chainFetchedAt: Date,
): SmartStrikeResult {
  const typed = chain.filter(contract => contract.type === direction);
  const recommendations: StrikeRecommendation[] = [];

  for (const tier of TIER_ORDER) {
    const config = TIER_CONFIGS[tier];
    const candidates = typed.filter(contract => {
      const delta = Math.abs(contract.delta);
      return delta >= config.deltaMin &&
        delta <= config.deltaMax &&
        contract.dte >= config.dteMin &&
        contract.dte <= config.dteMax;
    });

    const pool = candidates.length > 0 ? candidates : findNearest(typed, config);
    if (!pool.length) continue;

    const [best] = pool
      .map(contract => scoreContract(contract, config, strategyType, candidates.length === 0))
      .sort((a, b) => b.score - a.score);
    recommendations.push(best);
  }

  return {
    ticker: chain[0]?.symbol?.split(/\s+/)[0] ?? "",
    direction,
    strategyType,
    recommendations,
    generatedAt: new Date().toISOString(),
    chainFreshnessMs: Date.now() - chainFetchedAt.getTime(),
  };
}

function scoreContract(
  contract: OptionContract,
  config: TierConfig,
  strategyType: string,
  nearestFallback = false,
): StrikeRecommendation {
  const mid = (contract.bid + contract.ask) / 2;
  const spread = contract.ask - contract.bid;
  const spreadPct = mid > 0 ? spread / mid : 1;
  const warnings: string[] = [];
  const reasoning: string[] = [];

  const liquidityOk = spreadPct < 0.10 && contract.openInterest >= 100;
  if (spreadPct >= 0.10) warnings.push(`Wide bid-ask spread (${(spreadPct * 100).toFixed(1)}%)`);
  if (contract.openInterest < 100) warnings.push(`Low open interest (${contract.openInterest})`);
  if (contract.volume < 10) warnings.push(`Low volume (${contract.volume})`);
  if (nearestFallback) warnings.push(`No contracts in ideal ${config.label} window — nearest available selected`);

  const tierCenter = (config.deltaMin + config.deltaMax) / 2;
  const deltaDistance = Math.abs(Math.abs(contract.delta) - tierCenter);
  const deltaRange = Math.max(0.01, (config.deltaMax - config.deltaMin) / 2);
  const deltaScore = Math.max(0, 100 - (deltaDistance / deltaRange) * 100);

  const dteCenter = (config.dteMin + config.dteMax) / 2;
  const dteDistance = Math.abs(contract.dte - dteCenter);
  const dteRange = Math.max(1, (config.dteMax - config.dteMin) / 2);
  const dteScore = Math.max(0, 100 - (dteDistance / dteRange) * 50);

  const liquidityScore = liquidityOk
    ? 100
    : Math.max(0, 100 - spreadPct * 500 - Math.max(0, 100 - contract.openInterest));

  const ivScore = contract.iv >= 0.15 && contract.iv <= 0.60
    ? 100
    : contract.iv < 0.15
      ? contract.iv * 667
      : Math.max(0, 100 - (contract.iv - 0.60) * 200);

  const score = Math.round(
    deltaScore * 0.40 +
    dteScore * 0.25 +
    liquidityScore * 0.20 +
    ivScore * 0.15,
  );

  reasoning.push(`Delta ${Math.abs(contract.delta).toFixed(2)} — ${config.label} target is ${config.deltaMin}-${config.deltaMax}`);
  reasoning.push(`${contract.dte} DTE — target window is ${config.dteMin}-${config.dteMax} DTE`);
  reasoning.push(`Mid $${mid.toFixed(2)} · spread $${spread.toFixed(2)} (${(spreadPct * 100).toFixed(1)}%)`);
  reasoning.push(`Open interest ${contract.openInterest.toLocaleString()} · volume ${contract.volume.toLocaleString()}`);
  reasoning.push(`IV ${(contract.iv * 100).toFixed(1)}%`);

  if (strategyType.includes("IRON_CONDOR") || strategyType.includes("SPREAD")) {
    reasoning.push("Use as candidate short leg — add protection further out of the money.");
  }
  if (config.tier === "AGGRESSIVE") {
    reasoning.push("High gamma risk — monitor closely and consider faster profit targets.");
  }

  return { tier: config.tier, contract, mid, score, reasoning, liquidityOk, warnings };
}

function findNearest(contracts: OptionContract[], config: TierConfig): OptionContract[] {
  if (!contracts.length) return [];

  const tierCenterDelta = (config.deltaMin + config.deltaMax) / 2;
  const tierCenterDte = (config.dteMin + config.dteMax) / 2;

  return [...contracts]
    .sort((a, b) => {
      const distA = Math.abs(Math.abs(a.delta) - tierCenterDelta) + Math.abs(a.dte - tierCenterDte) * 0.1;
      const distB = Math.abs(Math.abs(b.delta) - tierCenterDelta) + Math.abs(b.dte - tierCenterDte) * 0.1;
      return distA - distB;
    })
    .slice(0, 1);
}
