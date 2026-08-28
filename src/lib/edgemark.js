export function computeEdgeMarks(markets = []) {
  return (Array.isArray(markets) ? markets : []).reduce((map, market) => {
    const volumeScore = Math.min(40, (market.volume ?? 0) / 100_000);
    const liquidityScore = Math.min(30, (market.liquidity ?? 0) / 10_000);
    const momentum = Math.abs(market.priceChange24h ?? 0) * 100;
    const changeScore = Math.min(20, momentum * 1.5);
    const base = 30;
    const score = Math.min(100, Math.round(base + volumeScore + liquidityScore + changeScore));
    const grade = score >= 90 ? "A+" : score >= 80 ? "A" : score >= 70 ? "B" : score >= 60 ? "C" : "D";

    map[market.id] = {
      score,
      grade,
      category: market.category ?? "other",
      source: market.source,
    };
    return map;
  }, {});
}
