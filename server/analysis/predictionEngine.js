/**
 * predictionEngine.js — Reusable Next-Day Stock Prediction & Verification Engine
 *
 * Predicts next trading day's direction, expected % move, opening tendency, and ±1% target band
 * using technical factors, pace archetype, and empirical 250-day conditional next-day returns.
 *
 * Scoring rules (0–2 points per prediction):
 * - +1 point: Direction match (predicted >0 and actual >0; or predicted <0 and actual <0; or flat match)
 * - +1 point: Magnitude band match (actual open% or close% falls within (predictedPct - 1, predictedPct + 1))
 */

import { PACE_TYPES } from './constants.js';
import { calcRSI, computeTechnicalSnapshot, normalizeCandles } from './factorLibrary.js';
import { profileStockPace } from './paceProfiler.js';

function median(arr) {
  if (!arr.length) return 0;
  const s = arr.slice().sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 !== 0 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/**
 * Computes next-day empirical open% and close% medians from similar historical bars.
 */
function findEmpiricalNextDayReturns(candles, currentRsi, currentRelVol, avgVol20) {
  const closeRets = [];
  const openRets = [];

  for (let i = 20; i < candles.length - 1; i++) {
    const cur = candles[i];
    const next = candles[i + 1];
    if (!cur.c || !next.c || !next.o) continue;

    const rsiAtI = calcRSI(candles.slice(Math.max(0, i - 18), i + 1).map((x) => x.c), 14);
    const volRatio = avgVol20 > 0 ? cur.v / avgVol20 : 1;

    // Match similar RSI regime (±12) and volume regime
    const rsiMatch = Math.abs(rsiAtI - currentRsi) <= 12;
    const volMatch = currentRelVol >= 1.3 ? volRatio >= 1.15 : volRatio < 1.6;

    if (rsiMatch && volMatch) {
      openRets.push(((next.o - cur.c) / cur.c) * 100);
      closeRets.push(((next.c - cur.c) / cur.c) * 100);
    }
  }

  return {
    sampleCount: closeRets.length,
    medianOpenPct: +median(openRets).toFixed(2),
    medianClosePct: +median(closeRets).toFixed(2)
  };
}

/**
 * Generates a structured next-day prediction for any stock given its candles & metadata.
 */
export function generateNextDayPrediction(stock, candles = []) {
  const norm = normalizeCandles(candles.length ? candles : (stock?.candles || []));
  if (norm.length < 25) return null;

  const snap = computeTechnicalSnapshot(stock, norm);
  const pace = profileStockPace(norm);
  if (!snap) return null;

  const last = snap.last;
  const emp = findEmpiricalNextDayReturns(norm, snap.rsi14, snap.relVol, snap.avgVol20);

  let modelPct = 0;
  const reasons = [];

  // 1. Trend & EMA/SMA alignment
  if (snap.sma20 && last.c > snap.sma20 && (snap.macdHist == null || snap.macdHist > 0)) {
    modelPct += 0.75;
    reasons.push('Bullish momentum above 20-DMA');
  } else if (snap.sma50 && last.c < snap.sma50 && (snap.macdHist == null || snap.macdHist < 0)) {
    modelPct -= 0.65;
    reasons.push('Below 50-DMA with negative MACD momentum');
  }

  // 2. Volume expansion
  if (snap.relVol >= 1.5 && snap.dayChgPct > 0) {
    modelPct += 0.65;
    reasons.push(`Volume expansion (${snap.relVol.toFixed(1)}x) on up move`);
  } else if (snap.relVol >= 1.5 && snap.dayChgPct < -1.0) {
    modelPct -= 0.6;
    reasons.push(`Heavy selling volume (${snap.relVol.toFixed(1)}x)`);
  }

  // 3. Pace-specific next-day edge
  if (pace.paceType === PACE_TYPES.SPIKE_FADE && snap.dayChgPct >= 4.0) {
    modelPct -= Math.min(2.2, snap.dayChgPct * 0.35);
    reasons.push(`Spike & Fade pullback risk after +${snap.dayChgPct}% surge`);
  } else if (pace.paceType === PACE_TYPES.WEEKLY_SWING && snap.ret5d <= -4.5 && snap.rsi14 <= 44) {
    modelPct += 1.45;
    reasons.push(`Weekly Swing oversold rebound zone (5D ${snap.ret5d}%)`);
  } else if (pace.paceType === PACE_TYPES.TREND_RUNNER && snap.dayChgPct > 0 && snap.rsi14 < 70) {
    modelPct += 0.65;
    reasons.push('Trend Runner continuation bias');
  }

  // 4. RSI extreme mean reversion
  if (snap.rsi14 <= 30) {
    modelPct += 1.1;
    reasons.push(`Deeply oversold RSI (${snap.rsi14})`);
  } else if (snap.rsi14 >= 75) {
    modelPct -= 0.9;
    reasons.push(`Overbought RSI (${snap.rsi14}) cooling risk`);
  }

  // Blend 60% factor model + 40% empirical 250D conditional median
  const blendedPct =
    emp.sampleCount >= 4 ? modelPct * 0.6 + emp.medianClosePct * 0.4 : modelPct;

  // Clamp within realistic ±2.2x ATR%
  const maxMove = Math.max(1.5, Math.min(6.0, snap.atrPct * 1.8));
  const predictedPct = +Math.max(-maxMove, Math.min(maxMove, blendedPct)).toFixed(2);
  const predictedOpenPct = +((emp.sampleCount >= 4 ? emp.medianOpenPct : predictedPct * 0.35)).toFixed(2);

  const predictedPrice = +(last.c * (1 + predictedPct / 100)).toFixed(2);
  const bandMinPct = +(predictedPct - 1).toFixed(2);
  const bandMaxPct = +(predictedPct + 1).toFixed(2);

  const predictedDirection =
    predictedPct > 0.2 ? 'POSITIVE' : predictedPct < -0.2 ? 'NEGATIVE' : 'NEUTRAL';

  // Confidence (0-10) scaled by signal alignment & empirical sample support
  let conf = 5.0 + Math.min(2.5, Math.abs(predictedPct) * 0.7);
  if (emp.sampleCount >= 6 && Math.sign(emp.medianClosePct) === Math.sign(predictedPct)) {
    conf += 1.2;
  }
  if (snap.relVol >= 1.3) conf += 0.5;
  const confidence = +Math.max(3.0, Math.min(9.5, conf)).toFixed(1);

  // Next trading day date (skip Sat/Sun)
  const baseDateObj = new Date(`${last.d}T00:00:00Z`);
  let nextDateObj = new Date(baseDateObj.getTime() + 86400000);
  while (nextDateObj.getUTCDay() === 0 || nextDateObj.getUTCDay() === 6) {
    nextDateObj = new Date(nextDateObj.getTime() + 86400000);
  }
  const targetDate = nextDateObj.toISOString().split('T')[0];

  if (reasons.length === 0) {
    reasons.push(`Neutral consolidation (${pace.label}, RSI ${snap.rsi14})`);
  }

  return {
    symbol: stock.symbol,
    stockId: stock.stockId || `NSE:${stock.symbol}`,
    name: stock.name || stock.symbol,
    baseDate: last.d,
    targetDate,
    baseClose: last.c,
    predictedPrice,
    predictedPct,
    predictedOpenPct,
    predictedDirection,
    bandMinPct,
    bandMaxPct,
    confidence,
    paceType: pace.paceType,
    paceLabel: pace.label,
    empiricalSamples: emp.sampleCount,
    reasons: reasons.slice(0, 3),
    status: 'PENDING',
    verification: null,
    createdAt: new Date().toISOString()
  };
}

/**
 * Evaluates a PENDING prediction against the actual next trading day's candle.
 * Awards:
 * - +1 for Direction match (Positive->Positive, Negative->Negative, Neutral->within ±0.5%)
 * - +1 for Magnitude Band match (actual open% or close% falls strictly between (predictedPct - 1, predictedPct + 1))
 */
export function evaluatePredictionOutcome(prediction, candles = []) {
  if (!prediction || prediction.status === 'VERIFIED') return null;

  const norm = normalizeCandles(candles);
  if (norm.length === 0) return null;

  // Find the first actual trading candle strictly after baseDate
  const nextBar = norm.find((c) => c.d > prediction.baseDate);
  if (!nextBar || !prediction.baseClose) return null;

  const actualOpenPct = +(((nextBar.o - prediction.baseClose) / prediction.baseClose) * 100).toFixed(2);
  const actualClosePct = +(((nextBar.c - prediction.baseClose) / prediction.baseClose) * 100).toFixed(2);

  // Check Point 1: Direction match (day-end close or opening direction)
  let directionHit = false;
  if (prediction.predictedDirection === 'POSITIVE') {
    directionHit = actualClosePct > 0 || (actualOpenPct > 0 && actualClosePct >= 0);
  } else if (prediction.predictedDirection === 'NEGATIVE') {
    directionHit = actualClosePct < 0 || (actualOpenPct < 0 && actualClosePct <= 0);
  } else {
    directionHit = Math.abs(actualClosePct) <= 0.5;
  }

  // Check Point 2: Magnitude band match: result > (pred - 1) && result < (pred + 1)
  const low = prediction.predictedPct - 1;
  const high = prediction.predictedPct + 1;
  const closeInBand = actualClosePct > low && actualClosePct < high;
  const openInBand = actualOpenPct > low && actualOpenPct < high;
  const bandHit = closeInBand || openInBand;

  const pointsEarned = (directionHit ? 1 : 0) + (bandHit ? 1 : 0);

  return {
    status: 'VERIFIED',
    verification: {
      actualDate: nextBar.d,
      actualOpen: nextBar.o,
      actualClose: nextBar.c,
      actualOpenPct,
      actualClosePct,
      directionHit,
      bandHit,
      pointsEarned,
      maxPoints: 2,
      evaluatedAt: new Date().toISOString()
    }
  };
}

export default {
  generateNextDayPrediction,
  evaluatePredictionOutcome
};
