import { fmt, fmtPrice } from '../../../utils/formatters.js';
import { getEntryStatus } from './watchlistStore.js';

/**
 * Derive real, rule-based watchlist observations from live stock data, user entry plans, and matched news.
 * Never fabricates signals when underlying data is missing.
 */
export function buildWatchlistIntelligence({ stocks = [], plans = {}, news = [] }) {
  const observations = [];

  for (const s of stocks) {
    const ind = s.indicators || {};
    const setup = s.setup || {};
    const price = Number(s.price ?? ind.latestClose ?? setup.entry ?? 0);
    if (!price) continue;

    const plan = plans[s.symbol];
    const name = s.name || s.symbol;

    // 1. Entry level crossed or approaching (highest personal priority)
    if (plan?.entryPrice) {
      const status = getEntryStatus(price, plan);
      if (status?.state === 'crossed') {
        observations.push({
          id: `entry-crossed-${s.symbol}`,
          priority: 100,
          symbol: s.symbol,
          name,
          title: 'Planned entry level reached',
          explanation: `Trading at ₹${fmtPrice(price)} vs planned ₹${fmtPrice(plan.entryPrice)} (${status.distPct >= 0 ? '+' : ''}${fmt(status.distPct)}%).`,
          metricLabel: `₹${fmtPrice(price)}`,
          tone: 'bull',
          stock: s
        });
      } else if (status?.state === 'approaching') {
        observations.push({
          id: `entry-near-${s.symbol}`,
          priority: 92,
          symbol: s.symbol,
          name,
          title: 'Entry zone approaching',
          explanation: `Within ${Math.abs(status.distPct).toFixed(1)}% of your planned ₹${fmtPrice(plan.entryPrice)} level.`,
          metricLabel: `${status.distPct >= 0 ? '+' : ''}${fmt(status.distPct)}%`,
          tone: 'accent',
          stock: s
        });
      }
    }

    // 2. Price alert threshold triggered
    if (plan?.alertAbove && price >= Number(plan.alertAbove)) {
      observations.push({
        id: `alert-above-${s.symbol}`,
        priority: 95,
        symbol: s.symbol,
        name,
        title: 'Price alert above target',
        explanation: `Current price ₹${fmtPrice(price)} crossed your ₹${fmtPrice(plan.alertAbove)} alert.`,
        metricLabel: `≥ ₹${fmtPrice(plan.alertAbove)}`,
        tone: 'bull',
        stock: s
      });
    } else if (plan?.alertBelow && price <= Number(plan.alertBelow)) {
      observations.push({
        id: `alert-below-${s.symbol}`,
        priority: 94,
        symbol: s.symbol,
        name,
        title: 'Price alert below level',
        explanation: `Current price ₹${fmtPrice(price)} moved below your ₹${fmtPrice(plan.alertBelow)} alert.`,
        metricLabel: `≤ ₹${fmtPrice(plan.alertBelow)}`,
        tone: 'warn',
        stock: s
      });
    }

    // 3. Unusual volume activity
    const relVol = Number(s.relVol ?? ind.relVol ?? 0);
    if (relVol >= 1.8) {
      observations.push({
        id: `vol-${s.symbol}`,
        priority: 82,
        symbol: s.symbol,
        name,
        title: 'Unusual volume expansion',
        explanation: `Volume is ${fmt(relVol, 1)}× its 20-day average with ${s.changePercent >= 0 ? '+' : ''}${fmt(s.changePercent || 0)}% move today.`,
        metricLabel: `${fmt(relVol, 1)}× Vol`,
        tone: s.changePercent >= 0 ? 'bull' : 'warn',
        stock: s
      });
    }

    // 4. Active technical breakout or reversal setup
    if (setup.type === 'breakout' || s._breakout) {
      observations.push({
        id: `setup-bo-${s.symbol}`,
        priority: 76,
        symbol: s.symbol,
        name,
        title: 'Breakout structure active',
        explanation: `Price action is holding a resistance breakout setup${ind.weeklyRSI ? ` with Weekly RSI at ${fmt(ind.weeklyRSI, 1)}` : ''}.`,
        metricLabel: 'Breakout',
        tone: 'bull',
        stock: s
      });
    } else if (setup.type === 'reversal' || s._reversal) {
      observations.push({
        id: `setup-rev-${s.symbol}`,
        priority: 74,
        symbol: s.symbol,
        name,
        title: 'Dip reversal setup',
        explanation: `Pullback structure near support${ind.weeklyRSI ? ` (Weekly RSI ${fmt(ind.weeklyRSI, 1)})` : ''}.`,
        metricLabel: 'Reversal',
        tone: 'accent',
        stock: s
      });
    }

    // 5. Approaching 52-week high or low
    const high52 = Number(ind.high52w || s.high52w || 0);
    const low52 = Number(ind.low52w || s.low52w || 0);
    if (high52 > 0 && ((high52 - price) / high52) * 100 <= 2.5) {
      const dist = (((high52 - price) / high52) * 100).toFixed(1);
      observations.push({
        id: `52h-${s.symbol}`,
        priority: 70,
        symbol: s.symbol,
        name,
        title: 'Near 52-week high',
        explanation: `Trading ${dist}% below its 52-week high of ₹${fmtPrice(high52)}.`,
        metricLabel: `₹${fmtPrice(high52)}`,
        tone: 'bull',
        stock: s
      });
    } else if (low52 > 0 && ((price - low52) / low52) * 100 <= 3.5) {
      const dist = (((price - low52) / low52) * 100).toFixed(1);
      observations.push({
        id: `52l-${s.symbol}`,
        priority: 68,
        symbol: s.symbol,
        name,
        title: 'Near 52-week low',
        explanation: `Trading ${dist}% above its 52-week low of ₹${fmtPrice(low52)}.`,
        metricLabel: `₹${fmtPrice(low52)}`,
        tone: 'bear',
        stock: s
      });
    }

    // 6. RSI momentum threshold
    const rsi = Number(ind.weeklyRSI || ind.rsi14 || 0);
    if (rsi >= 72) {
      observations.push({
        id: `rsi-ob-${s.symbol}`,
        priority: 62,
        symbol: s.symbol,
        name,
        title: 'Strong momentum (RSI elevated)',
        explanation: `RSI is at ${fmt(rsi, 1)}, indicating stretched upside momentum.`,
        metricLabel: `RSI ${fmt(rsi, 0)}`,
        tone: 'warn',
        stock: s
      });
    } else if (rsi > 0 && rsi <= 34) {
      observations.push({
        id: `rsi-os-${s.symbol}`,
        priority: 64,
        symbol: s.symbol,
        name,
        title: 'Oversold RSI zone',
        explanation: `RSI dropped to ${fmt(rsi, 1)}, approaching typical mean-reversion levels.`,
        metricLabel: `RSI ${fmt(rsi, 0)}`,
        tone: 'accent',
        stock: s
      });
    }
  }

  // 7. Recent significant company news for saved stocks
  if (Array.isArray(news) && news.length > 0) {
    const stockBySym = new Map(stocks.map((s) => [s.symbol, s]));
    for (const n of news.slice(0, 3)) {
      const s = stockBySym.get(n.symbol);
      if (!s) continue;
      observations.push({
        id: `news-${n.symbol}-${n.title?.slice(0, 20)}`,
        priority: 72,
        symbol: n.symbol,
        name: s.name || n.symbol,
        title: 'Recent company headline',
        explanation: n.title,
        metricLabel: n.publisher || 'News',
        tone: n.sentiment === 'negative' ? 'bear' : n.sentiment === 'positive' ? 'bull' : 'neutral',
        timestamp: n.publishedAt,
        stock: s
      });
    }
  }

  // Deduplicate by symbol+id and return top 6 highest priority observations
  const seen = new Set();
  return observations
    .sort((a, b) => b.priority - a.priority)
    .filter((obs) => {
      if (seen.has(obs.id)) return false;
      seen.add(obs.id);
      return true;
    })
    .slice(0, 6);
}
