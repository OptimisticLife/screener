/**
 * server/analysis/index.js — Deep Quantitative Stock Analysis Orchestrator
 *
 * Produces:
 * - Lightweight summary fields for `stocks` collection (fast table & watchlist queries)
 * - Full `analytics` payload for `stock_analytics` collection (factor breakdown, pace metrics, past picks)
 */

import { computeTechnicalSnapshot } from './factorLibrary.js';
import { profileStockPace } from './paceProfiler.js';
import { evaluateEntryQuality } from './entryQualityEngine.js';
import {
  buildAdaptiveTradePlan,
  buildDaysAndBacktest,
  checkCatalystRisk,
  computeConviction
} from './convictionEngine.js';

export function analyzeStockDeep(stock, candles = [], options = {}) {
  const { setupType: forcedSetupType = null, seasonality = null } = options;

  const snapshot = computeTechnicalSnapshot(stock, candles);
  const paceProfile = profileStockPace(candles);
  const catalyst = checkCatalystRisk(stock?.news || []);

  if (!snapshot) {
    const price = Number(stock?.price || 0);
    return {
      summary: {
        conviction: 5.0,
        convictionTier: 'Watchlist',
        paceType: paceProfile.paceType,
        paceLabel: paceProfile.label,
        tradePlan: {
          entryZone: price ? `₹${(price * 0.994).toFixed(0)} - ₹${(price * 1.005).toFixed(0)}` : '—',
          targetPrice: price ? +(price * 1.045).toFixed(2) : 0,
          stopLoss: price ? +(price * 0.975).toFixed(2) : 0,
          estimatedDaysRange: '4 - 10 Days',
          medianDaysToTarget: 6,
          calibratedWinRate: 60,
          sampleSize: 0,
          riskReward: 1.8
        },
        buyFactors: ['Insufficient candle history for deep factor calibration'],
        riskFlags: []
      },
      analytics: null
    };
  }

  // Detect setup type if not supplied
  let setupType = forcedSetupType;
  if (!setupType) {
    const isBreakout =
      snapshot.last.c >= snapshot.res20 * 0.985 &&
      (snapshot.last.c > snapshot.res20 || snapshot.relVol >= 1.25);
    const isReversal =
      !isBreakout &&
      (snapshot.ret5d <= -5.0 || snapshot.ret20d <= -7.0) &&
      !catalyst.hasAdverseCatalyst;
    setupType = isBreakout ? 'breakout' : isReversal ? 'reversal' : 'range';
  }

  const tradePlan = buildAdaptiveTradePlan(snapshot, setupType, paceProfile);
  const backtest = buildDaysAndBacktest(snapshot.candles, setupType, tradePlan);

  const convictionResult = computeConviction({
    stock,
    snapshot,
    setupType,
    paceProfile,
    seasonality,
    catalyst,
    tradePlan,
    backtest
  });

  const entryAnalysis = evaluateEntryQuality({
    stock,
    snapshot,
    paceProfile,
    convictionResult,
    backtest,
    catalyst
  });

  const summary = {
    conviction: convictionResult.conviction,
    convictionTier: convictionResult.convictionTier,
    gatePassed: convictionResult.gatePassed,
    paceType: paceProfile.paceType,
    paceLabel: paceProfile.label,
    paceGuidance: paceProfile.guidance,
    entryAnalysis,
    tradePlan: {
      ...tradePlan,
      estimatedDaysMin: backtest.estimatedDaysMin,
      estimatedDaysMax: backtest.estimatedDaysMax,
      estimatedDaysRange: backtest.estimatedDaysRange,
      medianDaysToTarget: backtest.medianDaysToTarget,
      calibratedWinRate: backtest.calibratedWinRate,
      rawWinRate: backtest.rawWinRate,
      sampleSize: backtest.sampleSize
    },
    buyFactors: convictionResult.buyFactors,
    riskFlags: convictionResult.riskFlags
  };

  const analytics = {
    symbol: stock.symbol,
    stockId: stock.stockId || `NSE:${stock.symbol}`,
    analyzedAt: new Date().toISOString(),
    setupType,
    conviction: convictionResult.conviction,
    convictionTier: convictionResult.convictionTier,
    gatePassed: convictionResult.gatePassed,
    factorBreakdown: convictionResult.factorBreakdown,
    buyFactors: convictionResult.buyFactors,
    riskFlags: convictionResult.riskFlags,
    paceProfile,
    entryAnalysis,
    tradePlan: summary.tradePlan,
    backtestSummary: {
      rawWinRate: backtest.rawWinRate,
      calibratedWinRate: backtest.calibratedWinRate,
      sampleSize: backtest.sampleSize,
      wins: backtest.wins,
      losses: backtest.losses,
      medianDaysToTarget: backtest.medianDaysToTarget,
      estimatedDaysRange: backtest.estimatedDaysRange,
      avgMaxDrawdownPct: backtest.avgMaxDrawdownPct
    },
    recentPastPicks: backtest.recentPastPicks,
    technicalSnapshot: {
      sma20: snapshot.sma20 ? +snapshot.sma20.toFixed(2) : null,
      sma50: snapshot.sma50 ? +snapshot.sma50.toFixed(2) : null,
      sma200: snapshot.sma200 ? +snapshot.sma200.toFixed(2) : null,
      ema20: snapshot.ema20 ? +snapshot.ema20.toFixed(2) : null,
      ema50: snapshot.ema50 ? +snapshot.ema50.toFixed(2) : null,
      ema200: snapshot.ema200 ? +snapshot.ema200.toFixed(2) : null,
      macdLine: snapshot.macdLine,
      macdSignal: snapshot.macdSignal,
      macdHist: snapshot.macdHist,
      bbUpper: snapshot.bbUpper,
      bbLower: snapshot.bbLower,
      bbWidthPct: snapshot.bbWidthPct,
      technicalState: snapshot.technicalState,
      support20: snapshot.sup20 ? +snapshot.sup20.toFixed(2) : null,
      resistance20: snapshot.res20 ? +snapshot.res20.toFixed(2) : null,
      rsi14: snapshot.rsi14,
      atr14: +snapshot.atr14.toFixed(2),
      atrPct: snapshot.atrPct,
      volatilityCompression: snapshot.volatilityCompression,
      relVol: snapshot.relVol,
      upDownVolRatio: snapshot.upDownVolRatio,
      ret5d: snapshot.ret5d,
      ret20d: snapshot.ret20d,
      ret60d: snapshot.ret60d,
      distFrom52wHighPct: snapshot.distFrom52wHighPct
    }
  };

  return { summary, analytics };
}

export default {
  analyzeStockDeep
};
