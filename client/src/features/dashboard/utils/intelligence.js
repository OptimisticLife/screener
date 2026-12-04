import { cleanSector } from '../../../utils/formatters.js';

export const INDEX_UNIVERSE_LIMITS = {
  NIFTY_500: 500,
  NIFTY_200: 200,
  NIFTY_100: 100,
  NIFTY_50: 50
};

export function filterByUniverse(stocks = [], indexId = 'NIFTY_500') {
  const limit = INDEX_UNIVERSE_LIMITS[indexId] || 500;
  return [...stocks]
    .sort((a, b) => (b.marketCap || b.mcap || 0) - (a.marketCap || a.mcap || 0))
    .slice(0, limit);
}

function getClose(bar) {
  if (!bar) return 0;
  return Number(bar.c !== undefined ? bar.c : (bar[4] || 0));
}

export function getReturnForPeriod(stock, period = '1D') {
  const p = String(period || '1D').toUpperCase();
  const ind = stock.indicators || {};
  const candles = stock.candles || [];

  if (p === '1D') {
    return stock.changePercent != null ? Number(stock.changePercent) : Number(ind.dailyChangePercent || 0);
  }

  if (p === '30D' || p === '1M') {
    if (stock.monthlyChangePercent != null) return Number(stock.monthlyChangePercent);
  }

  if (candles.length >= 2) {
    const last = getClose(candles[candles.length - 1]);
    if (last > 0) {
      let lookback = 22;
      if (p === '5D') lookback = 5;
      else if (p === '30D' || p === '1M') lookback = 22;
      else if (p === '3M') lookback = 63;
      else if (p === '6M') lookback = 126;
      else if (p === '1Y') lookback = candles.length - 1;

      const idx = Math.max(0, candles.length - 1 - lookback);
      const base = getClose(candles[idx]);
      if (base > 0) {
        return +(((last - base) / base) * 100).toFixed(2);
      }
    }
  }

  return Number(stock.monthlyChangePercent ?? ind.monthlyChangePercent ?? stock.changePercent ?? 0);
}

export function getSparklineData(stock, period = '30D') {
  const candles = stock.candles || [];
  if (candles.length === 0) return [];
  const p = String(period || '30D').toUpperCase();
  let count = 22;
  if (p === '1D' || p === '5D') count = 12;
  else if (p === '30D' || p === '1M') count = 22;
  else if (p === '3M') count = 42;
  else if (p === '6M') count = 60;
  else if (p === '1Y') count = 90;

  return candles.slice(-count).map((bar, idx) => ({
    i: idx,
    v: getClose(bar)
  })).filter((pt) => pt.v > 0);
}

/**
 * Period-aware opportunity discovery (returns 0–5 quality candidates, never raw top gainers)
 */
export function selectOpportunities(stocks = [], period = '30D') {
  const p = String(period || '30D').toUpperCase();
  const scored = [];

  for (const s of stocks) {
    if (s.catalyst?.hasAdverseCatalyst) continue;

    const ind = s.indicators || {};
    const setup = s.setup || {};
    const ret = getReturnForPeriod(s, p);
    const dayRet = getReturnForPeriod(s, '1D');
    const relVol = Number(s.relVol ?? ind.relVol ?? 1);
    const conf = Number(s.confidenceScore ?? s.confidence?.score ?? setup.score ?? 0);
    const isBreakout = Boolean(s._breakout || setup.type === 'breakout');
    const isReversal = Boolean(s._reversal || setup.type === 'reversal');

    // Exclude already-overextended 1D spikes (> 9%) or deeply broken stocks
    if (dayRet > 9 || conf < 6.5) continue;

    let rank = conf * 10;
    let label = null;

    if (p === '1D') {
      if (relVol < 1.15) continue;
      rank += Math.min(relVol, 4) * 12 + (isBreakout ? 18 : 0) + (dayRet > 0.5 && dayRet <= 6 ? 10 : 0);
      label = isBreakout ? 'Breakout' : 'Momentum';
    } else if (p === '5D') {
      if (ret <= 0 && !isReversal) continue;
      rank += (isBreakout ? 16 : isReversal ? 12 : 0) + Math.min(relVol, 3) * 8 + Math.min(Math.max(ret, 0), 12);
      label = isBreakout ? 'Continuation' : isReversal ? 'Pullback' : 'Trend';
    } else if (p === '30D') {
      if (!isBreakout && !isReversal && ret < 2) continue;
      rank += (isBreakout ? 15 : isReversal ? 14 : 0) + Math.min(Math.max(ret, 0), 20) * 0.8;
      label = isBreakout ? 'Breakout' : isReversal ? 'Pullback' : 'Sustained';
    } else if (p === '6M') {
      if (ret < 8) continue;
      rank += Math.min(ret, 45) * 0.6 + (s.pe > 0 && s.pe < 45 ? 10 : 0);
      label = 'Structural';
    } else {
      // 1Y
      if (ret < 12) continue;
      rank += Math.min(ret, 60) * 0.5 + (s.pe > 0 && s.pe < 40 ? 12 : 0);
      label = 'Compounder';
    }

    scored.push({
      stock: s,
      rank,
      periodReturn: ret,
      setupLabel: label
    });
  }

  return scored
    .sort((a, b) => b.rank - a.rank)
    .slice(0, 5);
}

export function getMarketMovers(stocks = [], period = '1D', direction = 'gainers') {
  const mapped = stocks
    .map((s) => {
      const pct = getReturnForPeriod(s, period);
      const price = Number(s.price ?? s.indicators?.latestClose ?? 0);
      const absChange = price > 0 ? +((price * pct) / (100 + pct)).toFixed(2) : 0;
      return { stock: s, pct, price, absChange };
    })
    .filter((item) => item.price > 0 && !isNaN(item.pct));

  if (direction === 'losers') {
    return mapped.filter((m) => m.pct < 0).sort((a, b) => a.pct - b.pct).slice(0, 6);
  }
  return mapped.filter((m) => m.pct > 0).sort((a, b) => b.pct - a.pct).slice(0, 6);
}

export function getSectorPerformance(stocks = [], period = '1D') {
  const groups = new Map();
  for (const s of stocks) {
    const sec = cleanSector(s.sector || 'Other Sectors');
    if (sec === 'Other Sectors') continue;
    const ret = getReturnForPeriod(s, period);
    if (isNaN(ret)) continue;
    if (!groups.has(sec)) groups.set(sec, { sector: sec, sum: 0, count: 0, stocks: [] });
    const g = groups.get(sec);
    g.sum += ret;
    g.count += 1;
    g.stocks.push(s);
  }

  return Array.from(groups.values())
    .filter((g) => g.count >= 3)
    .map((g) => ({
      sector: g.sector,
      avgReturn: +(g.sum / g.count).toFixed(2),
      count: g.count,
      stocks: g.stocks
    }))
    .sort((a, b) => b.avgReturn - a.avgReturn);
}

export function getMarketBreadth(stocks = [], period = '1D') {
  let advancing = 0;
  let declining = 0;
  let unchanged = 0;

  for (const s of stocks) {
    const ret = getReturnForPeriod(s, period);
    if (ret > 0.05) advancing++;
    else if (ret < -0.05) declining++;
    else unchanged++;
  }

  const total = advancing + declining + unchanged || 1;
  return {
    advancing,
    declining,
    unchanged,
    total,
    advPct: +((advancing / total) * 100).toFixed(1),
    decPct: +((declining / total) * 100).toFixed(1),
    uncPct: +((unchanged / total) * 100).toFixed(1)
  };
}

export function getMarketExtremes(stocks = []) {
  const newHighs = [];
  const newLows = [];
  const nearHighs = [];
  const nearLows = [];

  for (const s of stocks) {
    const ind = s.indicators || {};
    const price = Number(s.price ?? ind.latestClose ?? 0);
    const w52H = Number(ind.week52High || 0);
    const w52L = Number(ind.week52Low || 0);
    if (price <= 0 || w52H <= 0 || w52L <= 0 || w52H <= w52L) continue;

    const distFromHigh = ((w52H - price) / w52H) * 100;
    const distFromLow = ((price - w52L) / w52L) * 100;

    if (distFromHigh <= 1.5) newHighs.push({ stock: s, dist: +distFromHigh.toFixed(1) });
    else if (distFromHigh <= 5) nearHighs.push({ stock: s, dist: +distFromHigh.toFixed(1) });

    if (distFromLow <= 2.5) newLows.push({ stock: s, dist: +distFromLow.toFixed(1) });
    else if (distFromLow <= 7) nearLows.push({ stock: s, dist: +distFromLow.toFixed(1) });
  }

  return {
    newHighs: newHighs.sort((a, b) => a.dist - b.dist),
    newLows: newLows.sort((a, b) => a.dist - b.dist),
    nearHighs: nearHighs.sort((a, b) => a.dist - b.dist),
    nearLows: nearLows.sort((a, b) => a.dist - b.dist)
  };
}
