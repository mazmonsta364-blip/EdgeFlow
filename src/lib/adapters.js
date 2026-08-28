export function adaptPolymarketMarkets(rawMarkets = []) {
  return (Array.isArray(rawMarkets) ? rawMarkets : []).map((market) => ({
    id: market.id ?? market.marketId,
    source: "polymarket",
    title: market.name ?? market.title ?? market.description ?? String(market.id),
    category: (market.category ?? market.tags ?? "other").toString().toLowerCase(),
    yesPrice: market.yesPrice ?? market.lastPrice ?? market.bestOutcomeProbability ?? 0.5,
    noPrice: market.noPrice ?? (market.yesPrice != null ? 1 - market.yesPrice : null) ?? 0.5,
    bestBid: market.bestBid ?? market.bid ?? null,
    bestAsk: market.bestAsk ?? market.ask ?? null,
    volume: market.volume ?? market.volumeUsd ?? market.volumeAmount ?? 0,
    liquidity: market.liquidity ?? market.openInterest ?? 0,
    priceChange24h: market.priceChange24h ?? 0,
    priceChange1h: market.priceChange1h ?? 0,
    fairValue: market.fairValue ?? null,
    closesAt: market.closesAt ? new Date(market.closesAt) : null,
  }));
}

export function adaptKalshiMarkets(rawMarkets = []) {
  return (Array.isArray(rawMarkets) ? rawMarkets : []).map((market) => ({
    id: market.id ?? market.marketId,
    source: "kalshi",
    title: market.name ?? market.title ?? market.description ?? String(market.id),
    category: (market.category ?? market.tags ?? "other").toString().toLowerCase(),
    yesPrice: market.yesPrice ?? market.lastPrice ?? market.bestOutcomeProbability ?? 0.5,
    noPrice: market.noPrice ?? (market.yesPrice != null ? 1 - market.yesPrice : null) ?? 0.5,
    bestBid: market.bestBid ?? market.bid ?? null,
    bestAsk: market.bestAsk ?? market.ask ?? null,
    volume: market.volume ?? market.volumeUsd ?? market.volumeAmount ?? 0,
    liquidity: market.liquidity ?? market.openInterest ?? 0,
    priceChange24h: market.priceChange24h ?? 0,
    priceChange1h: market.priceChange1h ?? 0,
    fairValue: market.fairValue ?? null,
    closesAt: market.closesAt ? new Date(market.closesAt) : null,
  }));
}

export function generateAlerts({ markets = [], edgemarks = {}, positions = [], prevMarkets = [] } = {}) {
  const alerts = [];

  const strongMarkets = markets.filter((market) => {
    const score = edgemarks[market.id]?.score ?? 0;
    return score >= 80;
  });

  if (strongMarkets.length > 0) {
    alerts.push({
      id: `probex_alert_${Date.now()}`,
      type: "signal",
      priority: "normal",
      read: false,
      market: strongMarkets[0].title,
      summary: "High-quality market opportunity detected",
      detail: `EdgeMark ${edgemarks[strongMarkets[0].id]?.score ?? "?"} on ${strongMarkets[0].source}`,
      createdAt: Date.now(),
    });
  }

  if (positions.length > 0 && !prevMarkets.length) {
    alerts.push({
      id: `probex_portfolio_${Date.now()}`,
      type: "portfolio",
      priority: "low",
      read: false,
      market: positions[0].marketTitle ?? "Open position",
      summary: "Portfolio positions loaded",
      detail: "Your open positions are now tracked by Probex.",
      createdAt: Date.now(),
    });
  }

  return alerts;
}
