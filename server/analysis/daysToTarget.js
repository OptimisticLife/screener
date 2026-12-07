/**
 * daysToTarget.js — Historical Setup Backtester & Days-to-Exit Estimator
 *
 * Scans the stock's 250-day candle history for past occurrences of the active setup,
 * simulates Entry -> Target vs. Stop-Loss over up to 25 trading days,
 * and computes calibrated win-rate + median/IQR days to reach the exit price.
 */

import { WIN_RATE_PRIOR } from './constants.js';
import { calcATR, calcRSI, normalizeCandles } from './factorLibrary.js';

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

/**
 * Simulates a single historical setup trigger forward up to maxHoldDays.
 */
function simulateTrade(candles, entryIdx, targetPct, stopPct, maxHoldDays = 22) {
  const entryBar = candles[entryIdx];
  const entryPrice = entryBar.c;
  const targetPrice = entryPrice * (1 + targetPct);
  const stopPrice = entryPrice * (1 - stopPct);

  let maxDrawdownPct = 0;
  const endIdx = Math.min(candles.length - 1, entryIdx + maxHoldDays);

  for (let j = entryIdx + 1; j <= endIdx; j++) {
    const bar = candles[j];
    const dd = ((entryPrice - bar.l) / entryPrice) * 100;
    if (dd > maxDrawdownPct) maxDrawdownPct = dd;

    // Conservative tie-breaker: check stop first if both hit in same candle
    if (bar.l <= stopPrice) {
      return {
        entryDate: entryBar.d,
        exitDate: bar.d,
        entryPrice: +entryPrice.toFixed(2),
        targetPrice: +targetPrice.toFixed(2),
        outcome: 'LOSS',
        returnPct: +(-stopPct * 100).toFixed(2),
        daysTaken: j - entryIdx,
        maxDrawdownPct: +maxDrawdownPct.toFixed(2)
      };
    }

    if (bar.h >= targetPrice) {
      return {
        entryDate: entryBar.d,
        exitDate: bar.d,
        entryPrice: +entryPrice.toFixed(2),
        targetPrice: +targetPrice.toFixed(2),
        outcome: 'WIN',
        returnPct: +(targetPct * 100).toFixed(2),
        daysTaken: j - entryIdx,
        maxDrawdownPct: +maxDrawdownPct.toFixed(2)
      };
    }
  }

  const lastBar = candles[endIdx];
  const timeoutRet = ((lastBar.c - entryPrice) / entryPrice) * 100;
  return {
    entryDate: entryBar.d,
    exitDate: lastBar.d,
    entryPrice: +entryPrice.toFixed(2),
    targetPrice: +targetPrice.toFixed(2),
    outcome: timeoutRet >= targetPct * 50 ? 'WIN' : 'TIMEOUT',
    returnPct: +timeoutRet.toFixed(2),
    daysTaken: endIdx - entryIdx,
    maxDrawdownPct: +maxDrawdownPct.toFixed(2)
  };
}

/**
 * Estimates historical win-rate and days-to-exit for a setup on this stock's candles.
 */
export function estimateDaysToTarget(candles, setupType = 'breakout', targetPct = 0.055, stopPct = 0.025) {
  const norm = normalizeCandles(candles);
  const defaultMin = setupType === 'reversal' ? 3 : 4;
  const defaultMax = setupType === 'reversal' ? 7 : 10;

  if (norm.length < 50) {
    return {
      rawWinRate: 60,
      calibratedWinRate: 60,
      sampleSize: 0,
      wins: 0,
      losses: 0,
      medianDaysToTarget: Math.round((defaultMin + defaultMax) / 2),
      estimatedDaysMin: defaultMin,
      estimatedDaysMax: defaultMax,
      estimatedDaysRange: `${defaultMin} - ${defaultMax} Days`,
      avgMaxDrawdownPct: 2.0,
      recentPastPicks: []
    };
  }

  const pastPicks = [];
  let lastTriggerIdx = -10;

  for (let i = 25; i < norm.length - 8; i++) {
    // Cooldown of 5 bars between distinct historical setups
    if (i - lastTriggerIdx < 5) continue;

    const slice20 = norm.slice(i - 20, i);
    const res20 = Math.max(...slice20.map((x) => x.h));
    const avgVol = slice20.reduce((s, x) => s + x.v, 0) / 20;
    const bar = norm[i];
    const atr = calcATR(norm.slice(0, i + 1), 14);
    const barMoveRatio = atr > 0 ? Math.abs(bar.c - norm[i - 1].c) / atr : 1;

    let triggered = false;

    if (setupType === 'breakout') {
      triggered = bar.c > res20 && (avgVol <= 0 || bar.v >= avgVol * 1.2);
    } else if (setupType === 'reversal') {
      const base5 = norm[i - 5].c;
      const drop5Pct = base5 > 0 ? ((bar.c - base5) / base5) * 100 : 0;
      const rsi = calcRSI(norm.slice(Math.max(0, i - 20), i + 1).map((x) => x.c), 14);
      triggered = drop5Pct <= -5.0 && rsi <= 44 && barMoveRatio >= 0.3;
    } else {
      // Range / pullback near 20D support
      const sup20 = Math.min(...slice20.map((x) => x.l));
      triggered = sup20 > 0 && bar.c <= sup20 * 1.03 && bar.c >= norm[i - 1].c;
    }

    if (triggered) {
      lastTriggerIdx = i;
      const sim = simulateTrade(norm, i, targetPct, stopPct, 22);
      pastPicks.push(sim);
    }
  }

  const sampleSize = pastPicks.length;
  const wins = pastPicks.filter((p) => p.outcome === 'WIN');
  const losses = pastPicks.filter((p) => p.outcome === 'LOSS');

  const rawWinRate = sampleSize > 0 ? Math.round((wins.length / sampleSize) * 100) : 60;
  // Bayesian shrinkage so small sample sizes pull toward 60% prior
  const calibratedWinRate = Math.round(
    ((wins.length + WIN_RATE_PRIOR.alpha) /
      (sampleSize + WIN_RATE_PRIOR.alpha + WIN_RATE_PRIOR.beta)) *
      100
  );

  const winDays = wins.map((w) => w.daysTaken).sort((a, b) => a - b);
  const medianDaysToTarget = winDays.length
    ? Math.max(1, Math.round(percentile(winDays, 0.5)))
    : Math.round((defaultMin + defaultMax) / 2);
  const p25 = winDays.length ? Math.max(1, Math.floor(percentile(winDays, 0.25))) : defaultMin;
  const p75 = winDays.length
    ? Math.max(p25 + 1, Math.ceil(percentile(winDays, 0.75)))
    : defaultMax;

  const avgMaxDrawdownPct = sampleSize
    ? +(
        pastPicks.reduce((s, p) => s + p.maxDrawdownPct, 0) / sampleSize
      ).toFixed(2)
    : 2.0;

  return {
    rawWinRate,
    calibratedWinRate,
    sampleSize,
    wins: wins.length,
    losses: losses.length,
    medianDaysToTarget,
    estimatedDaysMin: p25,
    estimatedDaysMax: p75,
    estimatedDaysRange: `${p25} - ${p75} Days`,
    avgMaxDrawdownPct,
    recentPastPicks: pastPicks.slice(-10).reverse()
  };
}

export default {
  estimateDaysToTarget
};
