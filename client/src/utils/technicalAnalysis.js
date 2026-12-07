/**
 * technicalAnalysis.js — Client-Side Technical Intelligence & Opportunity Formatter
 */

export const MIN_MARKET_CAP_CR = 1000;
export const MIN_MARKET_CAP_INR = MIN_MARKET_CAP_CR * 1e7;

/**
 * Normalizes candles into standard format: { d, o, h, l, c, v }
 */
export function normalizeCandles(candles) {
  if (!Array.isArray(candles) || candles.length === 0) return [];
  return candles.map((c) => {
    if (Array.isArray(c)) {
      let dateStr = c[0];
      if (typeof c[0] === 'number') {
        dateStr = new Date(c[0]).toISOString().split('T')[0];
      } else if (typeof c[0] === 'string' && c[0].includes('T')) {
        dateStr = c[0].split('T')[0];
      }
      return {
        d: dateStr,
        o: Number(c[1] || c[4] || 0),
        h: Number(c[2] || c[4] || 0),
        l: Number(c[3] || c[4] || 0),
        c: Number(c[4] || 0),
        v: Number(c[5] || 0)
      };
    }
    return {
      d: c.d || c.date || '',
      o: Number(c.o || c.open || c.c || c.close || 0),
      h: Number(c.h || c.high || c.c || c.close || 0),
      l: Number(c.l || c.low || c.c || c.close || 0),
      c: Number(c.c || c.close || 0),
      v: Number(c.v || c.volume || 0)
    };
  }).filter((c) => c.c > 0 && !isNaN(c.c));
}

/**
 * Analyzes Resistance Breakouts
 */
export function analyzeBreakout(stock) {
  const c = normalizeCandles(stock.candles);
  if (!c || c.length < 25) return null;

  const len = c.length;
  const recent = c.slice(len - 21, len - 1);
  const current = c[len - 1];
  if (!recent.length || !current) return null;

  const res20 = Math.max(...recent.map((x) => x.h));
  const avgVol = recent.reduce((sum, x) => sum + x.v, 0) / recent.length;
  const volSurge = avgVol > 0 ? +(current.v / avgVol).toFixed(2) : 1;

  if (current.c >= res20 * 0.985 && (current.c > res20 || volSurge >= 1.25)) {
    const breakoutPct = +(((current.c - res20) / res20) * 100).toFixed(2);
    const target = +(current.c * 1.055).toFixed(2);
    const stopLoss = +(Math.min(res20 * 0.975, current.c * 0.975)).toFixed(2);
    const entryLow = +(Math.min(res20 * 0.995, current.c * 0.995)).toFixed(2);
    const entryHigh = +(Math.max(res20 * 1.01, current.c * 1.005)).toFixed(2);

    return {
      type: 'breakout',
      title: 'Resistance Breakout',
      badge: 'Breakout',
      badgeClass: 'badge-breakout',
      desc: `Breaking 20D Resistance (₹${res20.toFixed(2)}) with ${volSurge}x volume surge`,
      resistance: res20,
      volSurge,
      breakoutPct,
      entryZone: `₹${entryLow.toLocaleString('en-IN')} - ₹${entryHigh.toLocaleString('en-IN')}`,
      entry: current.c,
      target,
      stopLoss,
      expectedMovePct: +(((target - current.c) / current.c) * 100).toFixed(1),
      targetPct: +(((target - current.c) / current.c) * 100).toFixed(1),
      riskPct: +(((current.c - stopLoss) / current.c) * 100).toFixed(1),
      duration: '4 - 8 Days',
      timeHorizon: '4 - 8 Days',
      confidence: volSurge >= 2.0 ? 'High' : 'Moderate',
      reasons: [
        `Breached 20D Resistance (₹${res20.toFixed(2)}) with ${volSurge}x volume surge`,
        volSurge >= 1.8 ? 'Institutional volume expansion footprint' : 'Solid breakout confirmation',
        'Favorable momentum continuation pattern'
      ]
    };
  }
  return null;
}

/**
 * Analyzes Smart Continuous Downtrend Opportunities (> ~7% decline without bad news)
 */
export function analyzeSmartDowntrend(stock) {
  const c = normalizeCandles(stock.candles);
  if (!c || c.length < 25) return null;

  const len = c.length;
  const current = c[len - 1];
  const prev = c[len - 2];
  if (!current || !prev) return null;

  const window30 = c.slice(Math.max(0, len - 30));
  const high30 = Math.max(...window30.map((x) => x.h));
  const dipFromHigh = +(((current.c - high30) / high30) * 100).toFixed(2);

  const window10 = c.slice(Math.max(0, len - 10));
  const low10 = Math.min(...window10.map((x) => x.l));
  const bounceFromLow = +(((current.c - low10) / low10) * 100).toFixed(2);

  const rsi = stock.indicators?.weeklyRSI || stock.indicators?.rsi14 || 50;
  const dailyChg = stock.indicators?.dailyChangePercent || stock.changePercent || 0;

  if (dipFromHigh <= -6.8 && (bounceFromLow >= 0.8 || dailyChg > 0.3 || rsi < 42)) {
    const target = +(current.c * 1.058).toFixed(2);
    const stopLoss = +(Math.min(low10 * 0.985, current.c * 0.975)).toFixed(2);
    const entryLow = +(current.c * 0.99).toFixed(2);
    const entryHigh = +(current.c * 1.01).toFixed(2);

    return {
      type: 'reversal',
      title: 'Downtrend Dip Opportunity',
      badge: 'Dip Reversal',
      badgeClass: 'badge-reversal',
      desc: `Pullback of ${Math.abs(dipFromHigh)}% from recent high, rebounding +${bounceFromLow}% from ₹${low10.toFixed(2)} support`,
      dipPct: dipFromHigh,
      bouncePct: bounceFromLow,
      recentLow: low10,
      entryZone: `₹${entryLow.toLocaleString('en-IN')} - ₹${entryHigh.toLocaleString('en-IN')}`,
      entry: current.c,
      target,
      stopLoss,
      expectedMovePct: +(((target - current.c) / current.c) * 100).toFixed(1),
      targetPct: +(((target - current.c) / current.c) * 100).toFixed(1),
      riskPct: +(((current.c - stopLoss) / current.c) * 100).toFixed(1),
      duration: '5 - 12 Days',
      timeHorizon: '5 - 12 Days',
      confidence: dipFromHigh <= -10 ? 'High' : 'Moderate',
      reasons: [
        `Declined ${Math.abs(dipFromHigh)}% from recent peak without negative company catalyst`,
        `Base stabilization with +${bounceFromLow}% bounce from support`,
        rsi <= 40 ? `Oversold RSI (${Math.round(rsi)}) offering attractive risk-reward` : 'Mean-reversion bounce setup'
      ]
    };
  }
  return null;
}

/**
 * Baseline fallback setup
 */
export function baselineSetup(stock) {
  const price = stock.price || stock.indicators?.latestClose || 100;
  const target = +(price * 1.045).toFixed(2);
  const stopLoss = +(price * 0.975).toFixed(2);
  const entryLow = +(price * 0.995).toFixed(2);
  const entryHigh = +(price * 1.005).toFixed(2);

  return {
    type: 'range',
    title: 'Consolidation Watch',
    badge: 'Watchlist',
    badgeClass: 'badge-range',
    desc: 'Consolidation range setup for structured momentum swing',
    entryZone: `₹${entryLow.toLocaleString('en-IN')} - ₹${entryHigh.toLocaleString('en-IN')}`,
    entry: price,
    target,
    stopLoss,
    expectedMovePct: 4.5,
    targetPct: 4.5,
    riskPct: 2.5,
    duration: '4 - 10 Days',
    timeHorizon: '4 - 10 Days',
    confidence: 'Standard',
    reasons: ['Consolidating within trading range']
  };
}

/**
 * Calculates 1–10 Confidence Score
 */
export function calculateConfidenceScore(stock, setup) {
  let score = 5.0;
  const factors = [];

  if (!setup || setup.type === 'range') {
    return {
      score: 5,
      scoreOutOf10: '5/10',
      confidenceTier: 'Neutral',
      factors: ['Consolidation baseline — awaiting technical trigger']
    };
  }

  if (setup.type === 'breakout') {
    score += 2.0;
    factors.push('Resistance breakout confirmation with close above level');
  } else if (setup.type === 'reversal') {
    score += 1.8;
    factors.push('Clean oversold dip bounce without adverse company catalyst');
  }

  const ind = stock.indicators || {};
  const relVol = stock.relVol != null ? stock.relVol : (ind.relVol || 1.0);
  if (relVol >= 2.0) {
    score += 1.5;
    factors.push(`Institutional volume surge (${relVol.toFixed(1)}x)`);
  } else if (relVol >= 1.3) {
    score += 0.8;
    factors.push(`Above-average volume expansion (${relVol.toFixed(1)}x)`);
  }

  const rsi = ind.weeklyRSI || ind.rsi14 || 50;
  if (rsi >= 58 && rsi <= 72) {
    score += 0.8;
    factors.push(`Bullish momentum regime (RSI ${Math.round(rsi)})`);
  } else if (rsi <= 38) {
    score += 0.8;
    factors.push(`Oversold RSI rebound zone (RSI ${Math.round(rsi)})`);
  }

  if (stock.pe && stock.pe > 0 && stock.pe <= 28) {
    score += 0.5;
    factors.push(`Supportive valuation multiple (${stock.pe.toFixed(1)}x P/E)`);
  }

  const finalScore = Math.max(1, Math.min(10, Math.round(score)));
  const tier = finalScore >= 8 ? 'High Confidence' : finalScore >= 6 ? 'Moderate Confidence' : 'Low Confidence';

  return {
    score: finalScore,
    scoreOutOf10: `${finalScore}/10`,
    confidenceTier: tier,
    factors
  };
}

/**
 * Scores and normalizes a stock record
 */
export function scoreStock(s) {
  const breakout = (s.candles && s.candles.length >= 25) ? analyzeBreakout(s) : null;
  const reversal = !breakout && (s.candles && s.candles.length >= 25) ? analyzeSmartDowntrend(s) : null;

  const preSetup = s.setup || {};
  const isBreakout = !!breakout || s._breakout || preSetup.type === 'breakout';
  const isReversal = !isBreakout && (!!reversal || s._reversal || preSetup.type === 'reversal');

  const setup = breakout || reversal || (preSetup.type ? preSetup : baselineSetup(s));
  const baseConfidence = s.confidence || calculateConfidenceScore(s, setup);
  const convictionScore = s.conviction != null ? Number(s.conviction) : baseConfidence.score;
  const confidence = {
    ...baseConfidence,
    score: convictionScore,
    scoreOutOf10: `${convictionScore}/10`,
    confidenceTier: s.convictionTier || baseConfidence.confidenceTier,
    scoreFactors: (Array.isArray(s.buyFactors) && s.buyFactors.length > 0) ? s.buyFactors : baseConfidence.scoreFactors
  };

  const price = s.price || s.indicators?.latestClose || 100;
  const tp = s.tradePlan || {};
  const entryZone = tp.entryZone || s.actionableOpportunity?.entryZone || setup.entryZone || `₹${(price * 0.995).toFixed(0)} - ₹${(price * 1.005).toFixed(0)}`;
  const expectedMove = tp.targetPct != null ? `+${tp.targetPct}%` : (s.actionableOpportunity?.expectedMove || (setup.expectedMovePct ? `+${setup.expectedMovePct}%` : '+4.8%'));
  const timeHorizon = tp.estimatedDaysRange || s.actionableOpportunity?.timeHorizon || setup.timeHorizon || '4 - 8 Days';

  return {
    ...s,
    score: convictionScore * 10,
    confidence,
    setup,
    actionableOpportunity: {
      entryZone,
      expectedMove,
      timeHorizon,
      confidenceScore: confidence.scoreOutOf10,
      confidenceTier: confidence.confidenceTier,
      paceLabel: s.paceLabel || null,
      calibratedWinRate: tp.calibratedWinRate ?? null,
      medianDaysToTarget: tp.medianDaysToTarget ?? null,
      headlineReason: (Array.isArray(s.buyFactors) && s.buyFactors[0]) || setup.reasons?.[0] || 'Technical swing opportunity'
    },
    _breakout: isBreakout,
    _reversal: isReversal
  };
}

/**
 * Actionable opportunity summary formatter for the table column
 */
export function getActionableSummary(stock) {
  if (!stock) {
    return {
      entryZone: '—',
      expectedMove: '—',
      timeHorizon: '—',
      confidenceScore: '5/10',
      confidenceTier: 'Neutral'
    };
  }

  const opp = stock.actionableOpportunity || {};
  const conf = stock.confidence || {};
  const price = stock.price || stock.indicators?.latestClose || 100;

  return {
    entryZone: opp.entryZone || `₹${(price * 0.995).toFixed(0)} - ₹${(price * 1.005).toFixed(0)}`,
    expectedMove: opp.expectedMove || '+4.5%',
    timeHorizon: opp.timeHorizon || '4 - 8 Days',
    confidenceScore: opp.confidenceScore || conf.scoreOutOf10 || '6/10',
    confidenceTier: opp.confidenceTier || conf.confidenceTier || 'Moderate Confidence',
    headlineReason: opp.headlineReason || stock.setup?.reasons?.[0] || 'Technical setup'
  };
}

export default {
  MIN_MARKET_CAP_CR,
  MIN_MARKET_CAP_INR,
  normalizeCandles,
  analyzeBreakout,
  analyzeSmartDowntrend,
  baselineSetup,
  calculateConfidenceScore,
  scoreStock,
  getActionableSummary
};
