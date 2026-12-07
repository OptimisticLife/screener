/**
 * paceProfiler.js — Stock Rhythm & Pace Archetype Classifier
 *
 * Identifies how a stock moves over its 250-day history:
 * - SPIKE_FADE: Sideways drift with sudden 5-8%+ pops that fade back slowly
 * - WEEKLY_SWING: Weak for ~1 week (4-6 sessions), recovers in 3-5 sessions
 * - TREND_RUNNER: Steady directional momentum along EMA20/SMA50
 * - CHOPPY_RANGE: High whipsaw / low follow-through
 */

import { PACE_LABELS, PACE_TYPES } from './constants.js';
import { calcATR, calcChoppinessIndex, normalizeCandles, sma } from './factorLibrary.js';

export function profileStockPace(candles) {
  const norm = normalizeCandles(candles);
  if (norm.length < 40) {
    return {
      paceType: PACE_TYPES.CHOPPY_RANGE,
      ...PACE_LABELS[PACE_TYPES.CHOPPY_RANGE],
      avgGreenStreak: 2.0,
      avgRedStreak: 2.0,
      currentStreak: 0,
      spikeCount: 0,
      spikeFadeRate: 0,
      weeklyReversalRate: 50,
      atrPct: 2.2,
      choppinessIndex: 55
    };
  }

  let greenStreaks = [];
  let redStreaks = [];
  let curDir = 0; // 1 = up, -1 = down
  let curLen = 0;

  let spikeCount = 0;
  let spikeFadeCount = 0;
  let weakWeekCount = 0;
  let weakWeekRecoverCount = 0;

  for (let i = 1; i < norm.length; i++) {
    const prev = norm[i - 1];
    const bar = norm[i];
    const ret = prev.c > 0 ? ((bar.c - prev.c) / prev.c) * 100 : 0;

    // Streak tracking
    const dir = ret >= 0 ? 1 : -1;
    if (dir === curDir) {
      curLen++;
    } else {
      if (curDir === 1 && curLen > 0) greenStreaks.push(curLen);
      if (curDir === -1 && curLen > 0) redStreaks.push(curLen);
      curDir = dir;
      curLen = 1;
    }

    // Spike & Fade detection (>= +4.8% single-day surge)
    if (ret >= 4.8 && i + 5 < norm.length) {
      spikeCount++;
      const gainAbs = bar.c - prev.c;
      const slice5 = norm.slice(i + 1, i + 6);
      const min5 = Math.min(...slice5.map((x) => x.c));
      // Gave back >= 50% of the spike within 5 sessions
      if (gainAbs > 0 && bar.c - min5 >= gainAbs * 0.5) {
        spikeFadeCount++;
      }
    }

    // Weekly Swing detection: 4-6 day weak streak (-4% or worse) followed by recovery
    if (i >= 5 && i + 5 < norm.length) {
      const base5 = norm[i - 5].c;
      const dropPct = base5 > 0 ? ((bar.c - base5) / base5) * 100 : 0;
      if (dropPct <= -4.5) {
        weakWeekCount++;
        const dropAbs = base5 - bar.c;
        const next5 = norm.slice(i + 1, i + 6);
        const maxNext5 = Math.max(...next5.map((x) => x.h));
        if (dropAbs > 0 && maxNext5 - bar.c >= dropAbs * 0.55) {
          weakWeekRecoverCount++;
        }
      }
    }
  }

  const currentStreak = curDir === 1 ? curLen : -curLen;
  const avgGreenStreak = greenStreaks.length
    ? +(greenStreaks.reduce((a, b) => a + b, 0) / greenStreaks.length).toFixed(1)
    : 2.0;
  const avgRedStreak = redStreaks.length
    ? +(redStreaks.reduce((a, b) => a + b, 0) / redStreaks.length).toFixed(1)
    : 2.0;

  const spikeFadeRate = spikeCount > 0 ? Math.round((spikeFadeCount / spikeCount) * 100) : 0;
  const weeklyReversalRate =
    weakWeekCount > 0 ? Math.round((weakWeekRecoverCount / weakWeekCount) * 100) : 50;

  const last = norm[norm.length - 1];
  const atr14 = calcATR(norm, 14);
  const atrPct = last.c > 0 ? +((atr14 / last.c) * 100).toFixed(2) : 2.2;
  const choppinessIndex = calcChoppinessIndex(norm, 14);

  const closes = norm.map((x) => x.c);
  const sma20 = sma(closes, 20) || last.c;
  const sma50 = sma(closes, 50) || last.c;

  // Classify dominant archetype
  let paceType = PACE_TYPES.CHOPPY_RANGE;
  if (spikeCount >= 3 && spikeFadeRate >= 58) {
    paceType = PACE_TYPES.SPIKE_FADE;
  } else if (weakWeekCount >= 3 && weeklyReversalRate >= 58) {
    paceType = PACE_TYPES.WEEKLY_SWING;
  } else if (choppinessIndex < 50 && last.c >= sma50 && sma20 >= sma50 * 0.99) {
    paceType = PACE_TYPES.TREND_RUNNER;
  } else if (avgGreenStreak >= 2.3 && choppinessIndex < 56) {
    paceType = PACE_TYPES.TREND_RUNNER;
  }

  return {
    paceType,
    ...PACE_LABELS[paceType],
    avgGreenStreak,
    avgRedStreak,
    currentStreak,
    spikeCount,
    spikeFadeRate,
    weakWeekCount,
    weeklyReversalRate,
    atrPct,
    choppinessIndex
  };
}

export default {
  profileStockPace
};
