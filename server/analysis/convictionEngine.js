/**
 * convictionEngine.js — Calibrated 0–10 Conviction Scorer & Hard >7.0 Quality Gates
 *
 * Combines 7 independent buy factors and enforces strict gates so scores > 7.0
 * represent high-probability (~80%+) setups with favorable risk-reward and pace alignment.
 */

import {
  ADVERSE_CATALYST_KEYWORDS,
  HIGH_CONVICTION_GATES,
  PACE_TYPES
} from './constants.js';
import { estimateDaysToTarget } from './daysToTarget.js';

export function checkCatalystRisk(news = []) {
  if (!Array.isArray(news) || news.length === 0) {
    return { hasAdverseCatalyst: false, reason: null, headline: null };
  }
  for (const item of news) {
    const text = `${item.title || ''} ${item.summary || ''} ${item.description || ''}`.toLowerCase();
    for (const kw of ADVERSE_CATALYST_KEYWORDS) {
      if (text.includes(kw)) {
        return {
          hasAdverseCatalyst: true,
          reason: `Adverse catalyst detected: "${kw}"`,
          headline: item.title || null
        };
      }
    }
  }
  return { hasAdverseCatalyst: false, reason: null, headline: null };
}

/**
 * Computes pace- and ATR-aware Entry Zone, Exit (Target) Price, and Stop-Loss.
 */
export function buildAdaptiveTradePlan(snapshot, setupType, paceProfile) {
  const price = snapshot.price || snapshot.last?.c || 100;
  const atr = snapshot.atr14 > 0 ? snapshot.atr14 : price * 0.02;

  let targetMultATR = 2.6;
  let stopMultATR = 1.45;

  if (paceProfile.paceType === PACE_TYPES.SPIKE_FADE) {
    // Tighter, faster take-profit before the spike fades
    targetMultATR = 2.1;
    stopMultATR = 1.15;
  } else if (paceProfile.paceType === PACE_TYPES.WEEKLY_SWING) {
    targetMultATR = 2.6;
    stopMultATR = 1.45;
  } else if (paceProfile.paceType === PACE_TYPES.TREND_RUNNER) {
    targetMultATR = 3.0;
    stopMultATR = 1.6;
  }

  let targetPct = (atr * targetMultATR) / price;
  let stopPct = (atr * stopMultATR) / price;

  // Clamp reasonable swing bounds
  targetPct = Math.max(0.032, Math.min(0.14, targetPct));
  stopPct = Math.max(0.018, Math.min(0.055, stopPct));

  // Ensure minimum 1.8x R:R on clean setups
  if (targetPct / stopPct < 1.8) {
    targetPct = Math.min(0.14, stopPct * 1.85);
  }

  const entryLow = +(price * 0.994).toFixed(2);
  const entryHigh = +(price * 1.005).toFixed(2);
  const targetPrice = +(price * (1 + targetPct)).toFixed(2);
  const stopLoss = +(price * (1 - stopPct)).toFixed(2);
  const riskReward = +((targetPrice - price) / Math.max(0.01, price - stopLoss)).toFixed(2);

  return {
    setupType,
    entryPrice: +price.toFixed(2),
    entryLow,
    entryHigh,
    entryZone: `₹${entryLow.toLocaleString('en-IN')} - ₹${entryHigh.toLocaleString('en-IN')}`,
    targetPrice,
    stopLoss,
    targetPct: +(targetPct * 100).toFixed(2),
    stopPct: +(stopPct * 100).toFixed(2),
    riskReward
  };
}

/**
 * Computes calibrated 0.0–10.0 conviction score, factor breakdown, and hard gates.
 */
export function computeConviction({
  stock,
  snapshot,
  setupType,
  paceProfile,
  seasonality,
  catalyst,
  tradePlan,
  backtest
}) {
  const buyFactors = [];
  const riskFlags = [];

  // 1. Trend & Moving Average Structure (0 – 2.0)
  let trendScore = 0;
  const { price, sma20, sma50, sma200 } = snapshot;
  if (sma50 && price > sma50) {
    trendScore += 0.9;
    buyFactors.push('Trading above 50-DMA structural support');
  } else if (sma20 && price > sma20) {
    trendScore += 0.45;
  } else {
    riskFlags.push('Below 20-DMA & 50-DMA trend resistance');
  }

  if (sma200 && price > sma200) {
    trendScore += 0.7;
  } else if (sma200 && price < sma200 * 0.94) {
    riskFlags.push('Trading >6% below 200-DMA long-term trend');
  }
  if (sma20 && sma50 && sma20 >= sma50 * 0.995) {
    trendScore += 0.4;
  }
  trendScore = Math.min(2.0, +trendScore.toFixed(2));

  // 2. Relative Strength vs Benchmark / 20D-60D Momentum (0 – 1.5)
  let rsScore = 0;
  if (snapshot.ret20d >= 3 && snapshot.ret60d >= 5) {
    rsScore = 1.5;
    buyFactors.push(`Strong multi-month leadership (+${snapshot.ret20d}% 20D, +${snapshot.ret60d}% 60D)`);
  } else if (setupType === 'reversal' && snapshot.ret60d >= 0) {
    rsScore = 1.1;
    buyFactors.push(`Pullback inside positive 60D trend (+${snapshot.ret60d}%)`);
  } else if (snapshot.ret20d >= 0 || snapshot.ret60d >= 0) {
    rsScore = 0.75;
  } else {
    rsScore = 0.25;
  }

  // 3. Institutional Volume Footprint (0 – 1.5)
  let volumeScore = 0;
  if (snapshot.relVol >= 1.8 && snapshot.upDownVolRatio >= 1.2) {
    volumeScore = 1.5;
    buyFactors.push(`Institutional accumulation (${snapshot.relVol.toFixed(1)}x RVol, ${snapshot.upDownVolRatio}x Up/Down vol)`);
  } else if (snapshot.relVol >= 1.3 || snapshot.upDownVolRatio >= 1.25) {
    volumeScore = 1.05;
    buyFactors.push(`Healthy volume accumulation (${snapshot.upDownVolRatio}x Up/Down ratio)`);
  } else if (snapshot.upDownVolRatio >= 0.95) {
    volumeScore = 0.55;
  } else {
    volumeScore = 0.2;
    riskFlags.push(`Distribution volume bias (${snapshot.upDownVolRatio}x Up/Down)`);
  }

  // 4. Volatility Contraction & Setup Quality (0 – 1.5)
  let setupScore = 0;
  if (setupType === 'breakout') {
    setupScore += 0.9;
    if (snapshot.volatilityCompression <= 0.88) {
      setupScore += 0.6;
      buyFactors.push(`Tight VCP volatility squeeze (ATR10/30 = ${snapshot.volatilityCompression})`);
    } else if (snapshot.rsi14 >= 52 && snapshot.rsi14 <= 72) {
      setupScore += 0.45;
      buyFactors.push(`Clean breakout momentum (RSI ${snapshot.rsi14})`);
    }
  } else if (setupType === 'reversal') {
    setupScore += 0.85;
    if (snapshot.rsi14 >= 28 && snapshot.rsi14 <= 44 && snapshot.rsi14 >= snapshot.prevRsi) {
      setupScore += 0.65;
      buyFactors.push(`Oversold RSI (${snapshot.rsi14}) curling upward at support`);
    } else if (snapshot.rsi14 < 45) {
      setupScore += 0.4;
    }
  } else {
    setupScore = snapshot.volatilityCompression <= 0.85 ? 0.8 : 0.45;
  }
  setupScore = Math.min(1.5, +setupScore.toFixed(2));

  // 5. Historical Backtested Win-Rate (0 – 2.0)
  let backtestScore = 0;
  if (backtest.calibratedWinRate >= 76 && backtest.sampleSize >= 4) {
    backtestScore = 2.0;
    buyFactors.push(
      `Proven ${backtest.calibratedWinRate}% calibrated win-rate (${backtest.wins}/${backtest.sampleSize} past setups, ~${backtest.medianDaysToTarget}d exit)`
    );
  } else if (backtest.calibratedWinRate >= 66) {
    backtestScore = 1.35;
    buyFactors.push(`Solid ${backtest.calibratedWinRate}% historical setup win-rate`);
  } else if (backtest.calibratedWinRate >= 55) {
    backtestScore = 0.75;
  } else {
    backtestScore = 0.25;
    riskFlags.push(`Weak historical setup follow-through (${backtest.calibratedWinRate}%)`);
  }

  // 6. Pace Alignment & Entry Timing (0 – 1.0)
  let paceScore = 0.5;
  if (paceProfile.paceType === PACE_TYPES.WEEKLY_SWING && setupType === 'reversal' && snapshot.ret5d <= -4.5) {
    paceScore = 1.0;
    buyFactors.push(`Matches Weekly Swing rhythm (${paceProfile.weeklyReversalRate}% historical 5d recovery)`);
  } else if (paceProfile.paceType === PACE_TYPES.TREND_RUNNER && setupType === 'breakout') {
    paceScore = 1.0;
    buyFactors.push('Trend Runner breaking out with low chop');
  } else if (paceProfile.paceType === PACE_TYPES.SPIKE_FADE) {
    if (snapshot.dayChgPct >= HIGH_CONVICTION_GATES.maxChasingDayPctForSpikeFade) {
      paceScore = 0.0;
      riskFlags.push(`Spike & Fade warning: already up +${snapshot.dayChgPct}% today (avoid chasing)`);
    } else {
      paceScore = 0.65;
    }
  } else if (paceProfile.paceType === PACE_TYPES.CHOPPY_RANGE) {
    paceScore = 0.25;
    riskFlags.push(`Choppy range behavior (Chop Index ${paceProfile.choppinessIndex})`);
  }

  // 7. Fundamental & Catalyst Safety (0 – 0.5, or -3.0 penalty)
  let fundamentalScore = 0;
  if (stock?.pe && stock.pe > 5 && stock.pe <= 32) {
    fundamentalScore += 0.25;
  }
  if ((stock?.epsGrowth || 0) > 10) {
    fundamentalScore += 0.25;
  }
  if (catalyst?.hasAdverseCatalyst) {
    fundamentalScore -= 3.0;
    riskFlags.push(catalyst.reason);
  }
  if (seasonality?.hasSeasonalEdge) {
    fundamentalScore += 0.2;
  }

  let rawScore =
    trendScore +
    rsScore +
    volumeScore +
    setupScore +
    backtestScore +
    paceScore +
    fundamentalScore;

  // Support-vs-Resistance Entry Timing Gate (applies to ALL opportunity types)
  const channelSpan = (snapshot.res20 || 0) - (snapshot.sup20 || 0);
  const rangePos = channelSpan > 0 ? (price - snapshot.sup20) / channelSpan : 0.5;
  const isRising =
    (snapshot.last?.c || 0) >= (snapshot.prev?.c || 0) ||
    snapshot.rsi14 > snapshot.prevRsi;

  if (setupType === 'breakout') {
    const extAboveRes = snapshot.res20 > 0 ? (price - snapshot.res20) / snapshot.res20 : 0;
    if (extAboveRes > 0.045 || snapshot.relVol < 1.2) {
      rawScore = Math.min(rawScore, 5.9);
      riskFlags.push('Breakout already extended or low volume — wait for pullback to support');
    }
  } else {
    // Swing / Reversal / Range setups should rise from support, NOT enter at resistance peak
    if (rangePos <= 0.45 && isRising) {
      rawScore += 0.4;
      buyFactors.unshift(`Rising from 20D support zone (${Math.round(rangePos * 100)}% of range)`);
    } else if (rangePos >= 0.70) {
      rawScore = Math.min(rawScore, 5.8);
      riskFlags.push(
        `Near 20D resistance (${Math.round(rangePos * 100)}% of range) — swing already extended; wait for pullback`
      );
    }
  }

  // Long-Term Trend Gate: Conviction > 6.0 requires long-term structural strength
  const hasLongTermTrend =
    (!sma200 || price >= sma200 * 0.99) && snapshot.ret60d >= 0;
  if (!hasLongTermTrend && rawScore > 5.9) {
    rawScore = Math.min(rawScore, 5.9);
    riskFlags.push('Capped at 5.9: Fails long-term trend filter (below 200-DMA or negative 60D return)');
  }

  // Hard >7.0 Calibration Gates (targeting 8/10 reliability)
  let gateFailedReason = null;
  if (rawScore > HIGH_CONVICTION_GATES.capWhenGateFails) {
    if (catalyst?.hasAdverseCatalyst) {
      gateFailedReason = 'Adverse news catalyst active';
    } else if (backtest.calibratedWinRate < HIGH_CONVICTION_GATES.minCalibratedWinRate) {
      gateFailedReason = `Calibrated win-rate (${backtest.calibratedWinRate}%) below ${HIGH_CONVICTION_GATES.minCalibratedWinRate}% gate`;
    } else if (tradePlan.riskReward < HIGH_CONVICTION_GATES.minRiskReward) {
      gateFailedReason = `Risk-Reward (${tradePlan.riskReward}x) below ${HIGH_CONVICTION_GATES.minRiskReward}x gate`;
    } else if (
      paceProfile.paceType === PACE_TYPES.SPIKE_FADE &&
      snapshot.dayChgPct >= HIGH_CONVICTION_GATES.maxChasingDayPctForSpikeFade
    ) {
      gateFailedReason = 'Chasing a single-day spike on a Spike & Fade stock';
    } else if (sma200 && price < sma200 * 0.93 && setupType !== 'reversal') {
      gateFailedReason = 'Below 200-DMA without reversal setup';
    }
  }

  if (gateFailedReason) {
    rawScore = Math.min(rawScore, HIGH_CONVICTION_GATES.capWhenGateFails);
    riskFlags.push(`Capped at 6.9: ${gateFailedReason}`);
  }

  const conviction = +Math.max(0, Math.min(10, rawScore)).toFixed(1);
  const convictionTier =
    conviction >= 8.0
      ? 'Strong Buy'
      : conviction >= 7.0
      ? 'High Conviction'
      : conviction >= 5.5
      ? 'Watchlist'
      : 'Low Conviction';

  return {
    conviction,
    convictionTier,
    gatePassed: !gateFailedReason && conviction >= 7.0,
    factorBreakdown: {
      trendStructure: trendScore,
      relativeStrength: rsScore,
      volumeFootprint: volumeScore,
      volatilityAndSetup: setupScore,
      historicalBacktest: backtestScore,
      paceAlignment: paceScore,
      fundamentalAndCatalyst: +fundamentalScore.toFixed(2)
    },
    buyFactors: buyFactors.slice(0, 5),
    riskFlags
  };
}

export function buildDaysAndBacktest(candles, setupType, tradePlan) {
  return estimateDaysToTarget(
    candles,
    setupType,
    tradePlan.targetPct / 100,
    tradePlan.stopPct / 100
  );
}

export default {
  checkCatalystRisk,
  buildAdaptiveTradePlan,
  computeConviction,
  buildDaysAndBacktest
};
