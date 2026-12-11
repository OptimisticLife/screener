/**
 * entryQualityEngine.js — Entry-Quality-First Swing Opportunity Scanner
 *
 * Separates "good bullish stocks" from "good opportunities to enter NOW":
 * - Detects overextension (distance from 20/50 EMA, short-term rally, RSI>=68, resistance proximity, large candles, weakening momentum)
 * - Classifies optimal Entry Strategy: Pullback Entry | Breakout Entry | Consolidation Entry
 * - Evaluates Volume Confirmation (20D baseline, Up/Down ratio, dry pullback vs distribution/false breakout)
 * - Calculates realistic Technical Stop-Loss, Entry Zone, Target 1, Target 2, Risk%, Reward%, and R:R
 * - Assigns 3 clear statuses: READY TO ENTER | WAIT FOR ENTRY | AVOID FOR NOW
 */

import { calcATR, sma } from './factorLibrary.js';

function calcEMAAtEnd(values, period) {
  if (!values || values.length < period) return null;
  const k = 2 / (period + 1);
  let e = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  for (let i = period; i < values.length; i++) {
    e = values[i] * k + e * (1 - k);
  }
  return e;
}

export function evaluateEntryQuality({
  stock = {},
  snapshot,
  paceProfile,
  convictionResult,
  backtest,
  catalyst
}) {
  const candles = snapshot.candles || [];
  const closes = candles.map((c) => c.c);
  const price = snapshot.price || snapshot.last?.c || 0;
  const atr = snapshot.atr14 > 0 ? snapshot.atr14 : price * 0.022;

  const ema20 = snapshot.ema20 || calcEMAAtEnd(closes, 20) || price;
  const ema50 = snapshot.ema50 || calcEMAAtEnd(closes, 50) || snapshot.sma50 || price;
  const res20 = snapshot.res20 || price;
  const sup20 = snapshot.sup20 || price * 0.94;
  const high52w = snapshot.high52w || res20;

  // 1. Overextension Detection System
  const distEma20Pct = ema20 > 0 ? +(((price - ema20) / ema20) * 100).toFixed(2) : 0;
  const distEma50Pct = ema50 > 0 ? +(((price - ema50) / ema50) * 100).toFixed(2) : 0;
  const dist52wHighPct = high52w > 0 ? +(((high52w - price) / high52w) * 100).toFixed(2) : 10;
  const distRes20Pct = res20 > 0 ? +(((res20 - price) / res20) * 100).toFixed(2) : 0;

  const bar10Ago = candles[Math.max(0, candles.length - 11)];
  const ret10d = bar10Ago?.c > 0 ? +(((price - bar10Ago.c) / bar10Ago.c) * 100).toFixed(2) : 0;

  const last = snapshot.last || {};
  const lastRange = (last.h || price) - (last.l || price);
  const isLargeRecentCandle = lastRange > atr * 1.9 && snapshot.dayChgPct >= 3.8;
  const nearResistance = distRes20Pct <= 1.8 && price <= res20 * 1.005;
  const near52wHigh = dist52wHighPct <= 2.5;

  const prevMacdDelta = snapshot.macdHist != null && snapshot.rsi14 < snapshot.prevRsi && snapshot.dayChgPct >= 0;

  const overextensionFlags = [];
  if (distEma20Pct >= 5.5) overextensionFlags.push(`+${distEma20Pct}% above 20 EMA`);
  if (snapshot.ret5d >= 7.0 || ret10d >= 11.5) {
    overextensionFlags.push(`Sharp short-term rally (+${Math.max(snapshot.ret5d, ret10d).toFixed(1)}%)`);
  }
  if (snapshot.rsi14 >= 69) overextensionFlags.push(`Elevated RSI (${snapshot.rsi14})`);
  if (nearResistance) overextensionFlags.push('Trading right below 20D resistance');
  if (near52wHigh && distEma20Pct >= 4.0) overextensionFlags.push(`Within ${dist52wHighPct}% of 52W high`);
  if (isLargeRecentCandle) overextensionFlags.push(`Extended single-day candle (+${snapshot.dayChgPct}%)`);
  if (prevMacdDelta && snapshot.rsi14 >= 62) overextensionFlags.push('Momentum softening near highs');

  const isOverextended =
    overextensionFlags.length >= 2 ||
    distEma20Pct >= 7.0 ||
    snapshot.rsi14 >= 74 ||
    isLargeRecentCandle;

  // 2. Volume Confirmation Analysis (Accumulation vs Distribution vs Dry Pullback)
  const slice5 = candles.slice(-5);
  let downVol5 = 0;
  let downCount5 = 0;
  for (let i = 0; i < slice5.length; i++) {
    const cur = slice5[i];
    const prevC = i > 0 ? slice5[i - 1].c : cur.o;
    if (cur.c < prevC) {
      downVol5 += cur.v;
      downCount5++;
    }
  }
  const avgDownVol5 = downCount5 > 0 ? downVol5 / downCount5 : 0;
  const quietPullbackVol = snapshot.avgVol20 > 0 && avgDownVol5 > 0 && avgDownVol5 <= snapshot.avgVol20 * 0.9;

  let volumeConfirmation = 'Neutral Volume';
  let volumeQualityScore = 0.5;
  if (snapshot.relVol >= 1.35 && snapshot.dayChgPct > 0 && snapshot.upDownVolRatio >= 1.15) {
    volumeConfirmation = `Accumulation (${snapshot.relVol.toFixed(1)}x RVol, ${snapshot.upDownVolRatio}x Up/Down)`;
    volumeQualityScore = 1.0;
  } else if (quietPullbackVol && snapshot.upDownVolRatio >= 1.05) {
    volumeConfirmation = `Dry Pullback Vol (${snapshot.upDownVolRatio}x Up/Down)`;
    volumeQualityScore = 0.9;
  } else if (snapshot.upDownVolRatio < 0.85 || (snapshot.relVol >= 1.4 && snapshot.dayChgPct < -1.2)) {
    volumeConfirmation = `Distribution Bias (${snapshot.upDownVolRatio}x Up/Down)`;
    volumeQualityScore = 0.1;
  } else if (price > res20 && snapshot.relVol < 1.2) {
    volumeConfirmation = `Low-Volume Breakout Risk (${snapshot.relVol.toFixed(1)}x RVol)`;
    volumeQualityScore = 0.25;
  }

  // 3. Preferred Entry Strategy Selection (Pullback | Breakout | Consolidation)
  const nearEma20Or50 =
    (ema20 > 0 && Math.abs((price - ema20) / ema20) <= 0.025) ||
    (ema50 > 0 && Math.abs((price - ema50) / ema50) <= 0.028) ||
    (sup20 > 0 && (price - sup20) / sup20 <= 0.035);

  const isTightConsolidation =
    snapshot.volatilityCompression <= 0.86 ||
    (snapshot.bbWidthPct != null && snapshot.bbWidthPct <= 7.5);

  const isConfirmedBreakout =
    price > res20 &&
    (price - res20) / res20 <= 0.03 &&
    snapshot.relVol >= 1.3 &&
    snapshot.dayChgPct > 0;

  let entryStrategy = 'Pullback Entry';
  if (isConfirmedBreakout) {
    entryStrategy = 'Breakout Entry';
  } else if (isTightConsolidation && distEma20Pct >= -1.5 && distEma20Pct <= 4.0) {
    entryStrategy = 'Consolidation Entry';
  } else {
    entryStrategy = 'Pullback Entry';
  }

  // 4. Realistic Entry Zone, Technical Stop-Loss, Target 1 & Target 2
  const supportAnchor = Math.max(
    sup20,
    Math.min(ema20, ema50) > 0 ? Math.min(ema20, ema50) : sup20
  );

  let idealEntryLow;
  let idealEntryHigh;

  if (entryStrategy === 'Breakout Entry') {
    // Prefer retest of broken resistance or shallow pullback
    idealEntryLow = +(res20 * 0.995).toFixed(2);
    idealEntryHigh = +(Math.min(price * 1.005, res20 * 1.02)).toFixed(2);
  } else if (entryStrategy === 'Consolidation Entry') {
    idealEntryLow = +(Math.max(sup20, ema20 * 0.985)).toFixed(2);
    idealEntryHigh = +(Math.min(res20 * 0.995, price * 1.005)).toFixed(2);
  } else {
    // Pullback Entry: anchor to 20 EMA / 50 EMA / 20D support
    const anchor = ema20 > 0 && ema20 < price ? Math.max(ema20, sup20) : supportAnchor;
    idealEntryLow = +(Math.min(price * 0.99, anchor * 0.99)).toFixed(2);
    idealEntryHigh = +(Math.min(price * 1.004, anchor * 1.012)).toFixed(2);
    if (idealEntryLow > idealEntryHigh) {
      idealEntryLow = +(idealEntryHigh * 0.985).toFixed(2);
    }
  }

  const refEntry = +((idealEntryLow + idealEntryHigh) / 2).toFixed(2);

  // Realistic Stop-Loss: below true technical support (at least 1.3x ATR below refEntry, never artificially tight)
  const techStopCandidate = Math.min(sup20 * 0.99, refEntry - atr * 1.35);
  const maxAllowedStop = refEntry - atr * 2.3;
  const stopLoss = +Math.max(maxAllowedStop, Math.min(refEntry * 0.978, techStopCandidate)).toFixed(2);

  // Target 1 (nearest structural resistance / 2.2x ATR) & Target 2 (swing extension / 3.4x ATR)
  const resTarget = res20 > refEntry * 1.03 ? res20 : refEntry + atr * 2.3;
  const target1 = +Math.max(refEntry + atr * 2.1, resTarget).toFixed(2);
  const target2 = +Math.max(target1 * 1.025, refEntry + atr * 3.4).toFixed(2);

  // Evaluate R:R at CURRENT price (for READY vs WAIT) and at IDEAL entry
  const currentRiskPct = price > stopLoss ? +(((price - stopLoss) / price) * 100).toFixed(2) : 3.5;
  const currentReward1Pct = price > 0 ? +(((target1 - price) / price) * 100).toFixed(2) : 0;
  const currentReward2Pct = price > 0 ? +(((target2 - price) / price) * 100).toFixed(2) : 0;

  const idealRiskPct = refEntry > stopLoss ? +(((refEntry - stopLoss) / refEntry) * 100).toFixed(2) : 3.0;
  const idealReward1Pct = refEntry > 0 ? +(((target1 - refEntry) / refEntry) * 100).toFixed(2) : 0;

  const currentRR = currentRiskPct > 0 ? +(currentReward1Pct / currentRiskPct).toFixed(2) : 0;
  const idealRR = idealRiskPct > 0 ? +(idealReward1Pct / idealRiskPct).toFixed(2) : 0;
  const effectiveRR = currentRR >= 1.5 ? currentRR : idealRR;

  // 5. Trend & Momentum Labels
  const trendStrength =
    snapshot.sma200 && price > snapshot.sma200 && snapshot.sma50 && price > snapshot.sma50
      ? 'Strong Uptrend'
      : snapshot.sma50 && price > snapshot.sma50
      ? 'Moderate Uptrend'
      : snapshot.ret60d >= 0
      ? 'Base / Recovering'
      : 'Weak / Downtrend';

  const momentumState =
    snapshot.rsi14 >= 70
      ? 'Overbought / Stretched'
      : snapshot.rsi14 <= 34
      ? 'Oversold Turning'
      : snapshot.macdHist != null && snapshot.macdHist > 0 && snapshot.rsi14 >= snapshot.prevRsi
      ? 'Strengthening'
      : 'Cooling / Neutral';

  // 6. Entry Quality Score (0–10): prioritizes ENTRY QUALITY + R:R over raw rally
  let eqScore = 0;
  // Entry timing / non-overextended (0 – 3.5)
  if (!isOverextended && (nearEma20Or50 || isConfirmedBreakout || isTightConsolidation)) {
    eqScore += 3.2;
  } else if (!isOverextended) {
    eqScore += 2.2;
  } else {
    eqScore += 0.8;
  }
  // Realistic R:R at current price (0 – 2.5)
  if (currentRR >= 2.2) eqScore += 2.5;
  else if (currentRR >= 1.8) eqScore += 2.0;
  else if (idealRR >= 2.0) eqScore += 1.2;
  else eqScore += 0.4;

  // Trend strength (0 – 1.8)
  if (trendStrength === 'Strong Uptrend') eqScore += 1.8;
  else if (trendStrength === 'Moderate Uptrend') eqScore += 1.2;
  else if (trendStrength === 'Base / Recovering') eqScore += 0.7;

  // Volume confirmation (0 – 1.2)
  eqScore += +(volumeQualityScore * 1.2).toFixed(2);

  // Distance from resistance headroom (0 – 1.0)
  if (distRes20Pct >= 3.5 || isConfirmedBreakout) eqScore += 1.0;
  else if (distRes20Pct >= 1.5) eqScore += 0.5;

  if (catalyst?.hasAdverseCatalyst || volumeQualityScore <= 0.15) {
    eqScore = Math.min(eqScore, 4.5);
  }

  const entryQualityScore = +Math.max(0, Math.min(10, eqScore)).toFixed(1);

  // 7. Three Opportunity Statuses: READY TO ENTER | WAIT FOR ENTRY | AVOID FOR NOW
  let status = 'WAIT FOR ENTRY';
  let whyEnterOrWait = '';

  const weakStructure =
    catalyst?.hasAdverseCatalyst ||
    trendStrength === 'Weak / Downtrend' ||
    volumeQualityScore <= 0.15 ||
    (currentRR < 1.1 && idealRR < 1.5) ||
    convictionResult.conviction < 5.2;

  if (weakStructure) {
    status = 'AVOID FOR NOW';
    whyEnterOrWait = catalyst?.hasAdverseCatalyst
      ? `Avoid: ${catalyst.reason}.`
      : trendStrength === 'Weak / Downtrend'
      ? 'Avoid: Weak trend below long-term moving averages with poor risk/reward.'
      : 'Avoid: Distribution volume or insufficient upside to justify stop risk.';
  } else if (
    !isOverextended &&
    currentRR >= 1.75 &&
    entryQualityScore >= 6.4 &&
    (nearEma20Or50 || isConfirmedBreakout || isTightConsolidation) &&
    price <= idealEntryHigh * 1.015
  ) {
    status = 'READY TO ENTER';
    whyEnterOrWait =
      entryStrategy === 'Breakout Entry'
        ? `Enter now: Confirmed volume breakout above ₹${res20.toFixed(0)} with 1:${currentRR} R:R and clear stop at ₹${stopLoss.toFixed(0)}.`
        : entryStrategy === 'Consolidation Entry'
        ? `Enter now: Tight volatility squeeze above support with 1:${currentRR} R:R and low pullback risk.`
        : `Enter now: Favorable pullback near support/20-EMA (₹${idealEntryLow.toFixed(0)}–₹${idealEntryHigh.toFixed(0)}) with 1:${currentRR} R:R.`;
  } else {
    status = 'WAIT FOR ENTRY';
    if (isOverextended) {
      whyEnterOrWait = `Wait: Overextended (${overextensionFlags.slice(0, 2).join(', ')}). Wait for pullback toward ₹${idealEntryLow.toFixed(0)}–₹${idealEntryHigh.toFixed(0)}.`;
    } else if (currentRR < 1.75) {
      whyEnterOrWait = `Wait: Current price offers 1:${currentRR} R:R (too close to resistance ₹${res20.toFixed(0)}). Better R:R (1:${idealRR}) near ₹${idealEntryLow.toFixed(0)}–₹${idealEntryHigh.toFixed(0)}.`;
    } else {
      whyEnterOrWait = `Wait: Constructive trend, awaiting confirmation or pullback into ₹${idealEntryLow.toFixed(0)}–₹${idealEntryHigh.toFixed(0)}.`;
    }
  }

  return {
    status,
    entryStrategy,
    entryQualityScore,
    trendStrength,
    momentumState,
    volumeConfirmation,
    isOverextended,
    overextensionFlags,
    nearestSupport: +sup20.toFixed(2),
    nearestResistance: +res20.toFixed(2),
    distEma20Pct,
    distEma50Pct,
    dist52wHighPct,
    idealEntryLow,
    idealEntryHigh,
    idealEntryZone: `₹${idealEntryLow.toLocaleString('en-IN')} - ₹${idealEntryHigh.toLocaleString('en-IN')}`,
    stopLoss,
    target1,
    target2,
    riskPct: currentRiskPct,
    rewardPct: currentReward1Pct,
    reward2Pct: currentReward2Pct,
    riskReward: currentRR,
    idealRiskReward: idealRR,
    holdingPeriod: backtest?.estimatedDaysRange || '5 - 12 Days',
    whyEnterOrWait
  };
}

export default {
  evaluateEntryQuality
};
