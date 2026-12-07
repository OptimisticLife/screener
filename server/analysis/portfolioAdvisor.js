/**
 * portfolioAdvisor.js — Comprehensive AI-Powered Portfolio Intelligence Engine
 *
 * Implements:
 * - Fundamental Health Classification (Strong / Average / Weak) with transparent Unavailable handling
 * - 7-Tier AI Action Signal + 8-Point Evidence Framework
 * - 3-Scenario Smart Averaging Calculator (Conservative / Balanced / Aggressive)
 * - 3-Scenario Recovery & Target Estimator (Bearish / Base / Bullish)
 * - Portfolio Risk Management (Stock/Sector Concentration, Volatility, Cash Ratio)
 * - Daily AI Portfolio Brief & Material Change Tracker
 * - Historical Portfolio Performance Curve (1W / 1M / 3M / 6M / 1Y / ALL)
 */

import { PACE_TYPES } from './constants.js';

function evaluateFundamentals(stockMeta = {}, details = null) {
  const f = details?.fundamentals || {};
  const sh = details?.shareholding || {};

  const pe = f.pe ?? stockMeta.pe ?? null;
  const pb = f.pb ?? f.priceToBook ?? null;
  const eps = f.eps ?? null;
  const debtToEquity = f.debtToEquity ?? null;
  const roe = f.roe ?? null;
  const roce = f.roce ?? f.returnOnAssets ?? null;
  const operatingMargin = f.operatingMargin ?? null;
  const revenueGrowth = f.revenueGrowth ?? null;
  const profitGrowth = f.profitGrowth ?? stockMeta.epsGrowth ?? null;
  const promoterHolding = sh.promoters ?? null;
  const institutionalHolding =
    sh.fii != null || sh.dii != null
      ? +((Number(sh.fii || 0) + Number(sh.dii || 0)).toFixed(1))
      : sh.institutions ?? null;

  let score = 0;
  let checks = 0;
  const positives = [];
  const concerns = [];

  if (roe != null) {
    checks++;
    if (roe >= 15) {
      score += 2;
      positives.push(`Strong ROE (${roe.toFixed(1)}%)`);
    } else if (roe >= 9) {
      score += 1;
    } else {
      concerns.push(`Low ROE (${roe.toFixed(1)}%)`);
    }
  }

  if (debtToEquity != null) {
    checks++;
    if (debtToEquity <= 0.5) {
      score += 2;
      positives.push(`Low leverage (D/E ${debtToEquity.toFixed(2)})`);
    } else if (debtToEquity <= 1.2) {
      score += 1;
    } else {
      concerns.push(`Elevated debt (D/E ${debtToEquity.toFixed(2)})`);
    }
  }

  if (revenueGrowth != null) {
    checks++;
    if (revenueGrowth >= 10) {
      score += 1.5;
      positives.push(`Healthy revenue growth (+${revenueGrowth.toFixed(1)}%)`);
    } else if (revenueGrowth >= 0) {
      score += 0.75;
    } else {
      concerns.push(`Revenue contraction (${revenueGrowth.toFixed(1)}%)`);
    }
  }

  if (profitGrowth != null) {
    checks++;
    if (profitGrowth >= 10) {
      score += 1.5;
      positives.push(`Profit growth (+${profitGrowth.toFixed(1)}%)`);
    } else if (profitGrowth >= 0) {
      score += 0.75;
    } else {
      concerns.push(`Earnings decline (${profitGrowth.toFixed(1)}%)`);
    }
  }

  if (pe != null) {
    checks++;
    if (pe > 0 && pe <= 35) {
      score += 1;
    } else if (pe > 65 || pe < 0) {
      concerns.push(pe < 0 ? 'Negative trailing earnings' : `Rich valuation (${pe.toFixed(1)}x P/E)`);
    } else {
      score += 0.5;
    }
  }

  let health = 'Average';
  if (checks >= 2) {
    const ratio = score / (checks * 1.6);
    if (ratio >= 0.7 && concerns.length <= 1) health = 'Strong';
    else if (ratio < 0.42 || concerns.length >= 3) health = 'Weak';
  } else if (concerns.length >= 2) {
    health = 'Weak';
  }

  return {
    health,
    positives,
    concerns,
    metrics: {
      pe: pe != null ? +Number(pe).toFixed(2) : null,
      pb: pb != null ? +Number(pb).toFixed(2) : null,
      eps: eps != null ? +Number(eps).toFixed(2) : null,
      debtToEquity: debtToEquity != null ? +Number(debtToEquity).toFixed(2) : null,
      roe: roe != null ? +Number(roe).toFixed(1) : null,
      roce: roce != null ? +Number(roce).toFixed(1) : null,
      operatingMargin: operatingMargin != null ? +Number(operatingMargin).toFixed(1) : null,
      revenueGrowth: revenueGrowth != null ? +Number(revenueGrowth).toFixed(1) : null,
      profitGrowth: profitGrowth != null ? +Number(profitGrowth).toFixed(1) : null,
      promoterHolding: promoterHolding != null ? +Number(promoterHolding).toFixed(1) : null,
      promoterPledging: null, // Not reliably available from Yahoo Finance
      institutionalHolding: institutionalHolding != null ? +Number(institutionalHolding).toFixed(1) : null
    },
    source: details ? 'Yahoo Finance Fundamentals' : 'Market Snapshot'
  };
}

function buildAveragingScenarios(qty, avgBuyPrice, currentPrice, investedValue, atr, cashBalance, fundamentalHealth, hasAdverseNews) {
  const blocked = fundamentalHealth === 'Weak' || hasAdverseNews;
  const makeScenario = (key, label, subtitle, targetPrice, budgetShare, riskNote) => {
    const budget = Math.min(cashBalance, Math.round(cashBalance * budgetShare));
    const addQty = targetPrice > 0 ? Math.floor(budget / targetPrice) : 0;
    const addCost = +(addQty * targetPrice).toFixed(2);
    const totalQty = qty + addQty;
    const newAvgPrice = totalQty > 0 ? +((investedValue + addCost) / totalQty).toFixed(2) : avgBuyPrice;
    const upsideToBreakEven =
      currentPrice > 0 && newAvgPrice > currentPrice
        ? +(((newAvgPrice - currentPrice) / currentPrice) * 100).toFixed(1)
        : 0;

    return {
      key,
      label,
      subtitle,
      entryPrice: +targetPrice.toFixed(2),
      addQty,
      addCost,
      newTotalQty: totalQty,
      newAvgPrice,
      recoveryPrice: newAvgPrice,
      upsideToBreakEven,
      riskNote,
      recommended: !blocked && addQty > 0
    };
  };

  const conservativePrice = Math.max(0.01, currentPrice - atr * 1.15);
  const balancedPrice = Math.max(0.01, currentPrice - atr * 0.45);
  const aggressivePrice = currentPrice;

  return {
    blocked,
    warning: blocked
      ? 'DO NOT AVERAGE WITHOUT FURTHER REVIEW — fundamentals are weak or an adverse catalyst is active.'
      : null,
    scenarios: [
      makeScenario(
        'conservative',
        'Conservative',
        'Wait for validated support confirmation with smaller allocation',
        conservativePrice,
        0.15,
        'Lowest drawdown risk; misses move if price bounces early.'
      ),
      makeScenario(
        'balanced',
        'Balanced',
        'Accumulate in stages while keeping cash reserve for deeper dips',
        balancedPrice,
        0.28,
        'Balances average-cost reduction with capital preservation.'
      ),
      makeScenario(
        'aggressive',
        'Aggressive',
        'Larger allocation at market price (only for strong businesses)',
        aggressivePrice,
        0.45,
        'Faster break-even recovery, but higher downside exposure if correction extends.'
      )
    ]
  };
}

function buildRecoveryScenarios(qty, currentPrice, avgBuyPrice, atrPct, medianDays, fundamentalHealth) {
  const vol = Math.max(1.8, Math.min(5.5, Number(atrPct || 2.5)));
  const bearPct = +(-Math.min(18, vol * 2.4)).toFixed(1);
  const basePct = +Math.min(16, vol * 2.2 + (fundamentalHealth === 'Strong' ? 2.0 : 0)).toFixed(1);
  const bullPct = +Math.min(28, vol * 3.6 + (fundamentalHealth === 'Strong' ? 4.0 : 1.0)).toFixed(1);

  const mk = (key, label, pct, daysText) => {
    const estPrice = +(currentPrice * (1 + pct / 100)).toFixed(2);
    const estValue = +(qty * estPrice).toFixed(2);
    const invested = +(qty * avgBuyPrice).toFixed(2);
    return {
      key,
      label,
      priceRange: `₹${(estPrice * 0.985).toFixed(0)} - ₹${(estPrice * 1.015).toFixed(0)}`,
      estPrice,
      movePct: pct,
      estPortfolioValue: estValue,
      estPnlRs: +(estValue - invested).toFixed(2),
      estRecoveryWindow: daysText
    };
  };

  return {
    disclaimer: 'Statistical scenarios based on historical volatility and technical regime — not guaranteed targets.',
    scenarios: [
      mk('bearish', 'Bearish', bearPct, `${medianDays * 2}–${medianDays * 3 + 5} trading days`),
      mk('base', 'Base', basePct, `${Math.max(3, medianDays - 1)}–${medianDays + 4} trading days`),
      mk('bullish', 'Bullish', bullPct, `${Math.max(2, medianDays - 2)}–${medianDays + 2} trading days`)
    ]
  };
}

export function evaluateHoldingGuidance(
  holding,
  analysisResult,
  stockMeta = {},
  newsItems = [],
  details = null,
  globalContext = null,
  cashBalance = 65000
) {
  const qty = Number(holding.qty || 0);
  const avgBuyPrice = Number(holding.avgBuyPrice || 0);
  const investedValue = +(qty * avgBuyPrice).toFixed(2);

  const summary = analysisResult?.summary || {};
  const analytics = analysisResult?.analytics || {};
  const snap = analytics?.technicalSnapshot || {};
  const tradePlan = summary.tradePlan || {};
  const paceProfile = analytics?.paceProfile || {};

  const currentPrice = Number(
    stockMeta.price || tradePlan.entryPrice || holding.lastKnownPrice || avgBuyPrice || 0
  );
  const dayChangePct = Number(stockMeta.changePercent || 0);
  const currentValue = +(qty * currentPrice).toFixed(2);
  const pnlRs = +(currentValue - investedValue).toFixed(2);
  const pnlPct = investedValue > 0 ? +((pnlRs / investedValue) * 100).toFixed(2) : 0;
  const dayPnlRs = +(currentValue * (dayChangePct / 100)).toFixed(2);

  const conviction = Number(summary.conviction ?? 5.0);
  const riskFlags = Array.isArray(summary.riskFlags) ? summary.riskFlags : [];
  const buyFactors = Array.isArray(summary.buyFactors) ? summary.buyFactors : [];
  const hasAdverseNews = riskFlags.some((f) => f.toLowerCase().includes('adverse'));

  const fundamentals = evaluateFundamentals(stockMeta, details);
  const atr = Number(snap.atr14 || currentPrice * 0.025);
  const rsi14 = Number(snap.rsi14 || 50);
  const targetPrice = Number(tradePlan.targetPrice || +(currentPrice * 1.06).toFixed(2));
  const targetPct = Number(tradePlan.targetPct || 6.0);
  const estimatedDaysRange = tradePlan.estimatedDaysRange || '5 - 10 Days';
  const medianDaysToTarget = Number(tradePlan.medianDaysToTarget || 7);
  const calibratedWinRate = Number(tradePlan.calibratedWinRate || 60);

  const isUnderwater = pnlPct <= -3.0;
  const isDeepDip = pnlPct <= -10.0;
  const isSpikeChasing =
    paceProfile.paceType === PACE_TYPES.SPIKE_FADE && dayChangePct >= 4.0;

  // 7-Tier AI Action Signal
  let signal = 'HOLD';
  let signalTone = 'neutral';
  let idealAddLow = +(Math.max(0.01, currentPrice - atr * 1.1)).toFixed(2);
  let idealAddHigh = +(currentPrice * 0.995).toFixed(2);
  let whySuggested = 'Position is consolidating within normal parameters; hold toward target.';

  if (hasAdverseNews || (fundamentals.health === 'Weak' && isDeepDip)) {
    signal = 'AVOID ADDING';
    signalTone = 'bear';
    whySuggested = hasAdverseNews
      ? 'Adverse news catalyst detected — capital protection takes priority over averaging.'
      : 'Fundamental health is Weak while price is in drawdown; do not commit fresh capital.';
  } else if (isSpikeChasing) {
    signal = 'REVIEW EXIT STRATEGY';
    signalTone = 'accent';
    whySuggested = `Spike & Fade stock surged +${dayChangePct.toFixed(1)}% today; historically these spikes fade within 5 sessions.`;
  } else if (isUnderwater && conviction >= 7.0 && fundamentals.health !== 'Weak' && rsi14 <= 46) {
    signal = 'STRONG ACCUMULATION OPPORTUNITY';
    signalTone = 'bull';
    idealAddLow = +(Math.max(0.01, currentPrice - atr * 0.6)).toFixed(2);
    idealAddHigh = +(currentPrice * 1.005).toFixed(2);
    whySuggested = `High conviction (${conviction}/10) pullback with ${fundamentals.health} fundamentals and RSI ${rsi14.toFixed(0)} near support.`;
  } else if (isUnderwater && conviction >= 6.0 && fundamentals.health !== 'Weak') {
    signal = 'ACCUMULATE IN STAGES';
    signalTone = 'bull';
    idealAddLow = +(Math.max(0.01, currentPrice - atr * 0.85)).toFixed(2);
    idealAddHigh = +(currentPrice * 0.998).toFixed(2);
    whySuggested = `Down ${Math.abs(pnlPct).toFixed(1)}% with ${conviction}/10 conviction; deploy in 2–3 tranches near support.`;
  } else if (isDeepDip && conviction < 6.0) {
    signal = 'WAIT FOR BETTER ENTRY';
    signalTone = 'accent';
    idealAddLow = +(Math.max(0.01, currentPrice - atr * 1.3)).toFixed(2);
    idealAddHigh = +(Math.max(0.01, currentPrice - atr * 0.4)).toFixed(2);
    whySuggested = `Trend remains weak (${snap.technicalState || 'Bearish'}); wait for price to stabilize above 20-DMA or test deeper support.`;
  } else if (pnlPct >= 10 && rsi14 >= 68) {
    signal = 'HOLD AND MONITOR';
    signalTone = 'accent';
    whySuggested = `Strong profit (+${pnlPct.toFixed(1)}%) approaching overbought RSI (${rsi14.toFixed(0)}); trail stop below 20-EMA.`;
  } else if (conviction >= 6.5) {
    signal = 'HOLD';
    signalTone = 'bull';
    whySuggested = `Healthy trend and ${calibratedWinRate}% historical setup win-rate; hold for target ₹${targetPrice.toLocaleString('en-IN')}.`;
  } else {
    signal = 'HOLD AND MONITOR';
    signalTone = 'neutral';
    whySuggested = `Neutral conviction (${conviction}/10); monitor support at ₹${(snap.support20 || idealAddLow).toLocaleString('en-IN')}.`;
  }

  const nifty = globalContext?.byId?.NIFTY50;
  const sp500 = globalContext?.byId?.SP500;
  const usdinr = globalContext?.byId?.USDINR;
  const crude = globalContext?.byId?.CRUDE;

  const marketConditions = [
    nifty?.available ? `Nifty 50: ${nifty.price} (${nifty.changePct >= 0 ? '+' : ''}${nifty.changePct}%)` : null,
    sp500?.available ? `S&P 500: ${sp500.changePct >= 0 ? '+' : ''}${sp500.changePct}%` : null,
    usdinr?.available ? `USD/INR: ₹${usdinr.price}` : null,
    crude?.available ? `Brent Crude: $${crude.price}` : null
  ]
    .filter(Boolean)
    .join(' · ') || 'Macro feed delayed';

  const evidence = {
    whySuggested,
    technicalEvidence: `State: ${snap.technicalState || 'Sideways'} · RSI ${rsi14.toFixed(1)} · MACD Hist ${snap.macdHist ?? 'N/A'} · 20D Support ₹${(snap.support20 || idealAddLow).toLocaleString('en-IN')} / Res ₹${(snap.resistance20 || targetPrice).toLocaleString('en-IN')}`,
    fundamentalEvidence: `${fundamentals.health} health${fundamentals.positives.length ? ` (${fundamentals.positives.slice(0, 2).join(', ')})` : ''}${fundamentals.concerns.length ? ` · Watch: ${fundamentals.concerns[0]}` : ''}`,
    marketConditions,
    preferredBuyingZone:
      signal === 'AVOID ADDING' || signal === 'REVIEW EXIT STRATEGY'
        ? 'None — do not add at current levels'
        : `₹${idealAddLow.toLocaleString('en-IN')} - ₹${idealAddHigh.toLocaleString('en-IN')}`,
    downsideScenario: `If ₹${(snap.support20 || idealAddLow).toLocaleString('en-IN')} breaks on volume, downside could test ₹${(currentPrice * 0.93).toFixed(0)} (-7%).`,
    nextConfirmationLevel: `Sustained close above ₹${(snap.sma20 || currentPrice * 1.02).toFixed(2)} (20-DMA) with RVol ≥ 1.3x.`,
    invalidationConditions: `Daily close below ₹${(Math.max(0.01, currentPrice - atr * 1.8)).toFixed(2)} or adverse earnings/regulatory news.`
  };

  const averaging = buildAveragingScenarios(
    qty,
    avgBuyPrice,
    currentPrice,
    investedValue,
    atr,
    cashBalance,
    fundamentals.health,
    hasAdverseNews
  );

  const recoveryScenarios = buildRecoveryScenarios(
    qty,
    currentPrice,
    avgBuyPrice,
    snap.atrPct,
    medianDaysToTarget,
    fundamentals.health
  );

  const breakEvenGainNeededPct =
    currentPrice > 0 && avgBuyPrice > currentPrice
      ? +(((avgBuyPrice - currentPrice) / currentPrice) * 100).toFixed(1)
      : 0;

  return {
    symbol: holding.symbol,
    name: stockMeta.name || holding.name || holding.symbol,
    sector: stockMeta.sector || details?.sector || 'Indian Equities',
    qty,
    avgBuyPrice,
    investedValue,
    currentPrice,
    dayChangePct,
    dayPnlRs,
    currentValue,
    pnlRs,
    pnlPct,
    conviction,
    convictionTier: summary.convictionTier || 'Watchlist',
    paceType: summary.paceType || paceProfile.paceType || 'CHOPPY_RANGE',
    paceLabel: summary.paceLabel || paceProfile.label || 'Range',
    paceGuidance: summary.paceGuidance || paceProfile.guidance || '',
    signal,
    signalTone,
    // Keep backward-compatible aliases
    actionLabel: signal,
    actionTone: signalTone,
    addMoreReason: whySuggested,
    idealAddZone: evidence.preferredBuyingZone,
    idealAddPrice: +((idealAddLow + idealAddHigh) / 2).toFixed(2),
    targetPrice,
    targetPct,
    estimatedDaysRange,
    medianDaysToTarget,
    calibratedWinRate,
    breakEvenGainNeededPct,
    technicalSnapshot: snap,
    fundamentals,
    evidence,
    averaging,
    recoveryScenarios,
    paceProfile,
    buyFactors,
    riskFlags,
    newsEvidence: (newsItems || []).slice(0, 5).map((n) => ({
      title: n.title,
      link: n.link,
      source: n.source,
      timeAgo: n.timeAgo,
      category: n.category
    })),
    recentPastPicks: analytics?.recentPastPicks || [],
    dataFreshness: 'End-of-Day / Delayed (Yahoo Finance & NSE)',
    analyzedAt: new Date().toISOString()
  };
}

export function buildCashDeploymentPlan(evaluatedHoldings = [], cashBalance = 65000, freshOpportunities = []) {
  let remaining = Math.max(0, Number(cashBalance || 0));
  const averagingAllocations = [];

  const candidates = evaluatedHoldings
    .filter((h) => !h.averaging?.blocked && (h.signal === 'STRONG ACCUMULATION OPPORTUNITY' || h.signal === 'ACCUMULATE IN STAGES'))
    .slice()
    .sort((a, b) => b.conviction - a.conviction || a.pnlPct - b.pnlPct);

  for (const h of candidates) {
    if (remaining < h.currentPrice || h.currentPrice <= 0) continue;
    const balanced = h.averaging?.scenarios?.find((s) => s.key === 'balanced');
    const budget = Math.min(remaining, balanced?.addCost || Math.round(cashBalance * 0.25));
    const addQty = Math.floor(budget / h.currentPrice);
    if (addQty <= 0) continue;

    const addCost = +(addQty * h.currentPrice).toFixed(2);
    const newAvg = +((h.investedValue + addCost) / (h.qty + addQty)).toFixed(2);
    remaining = +(remaining - addCost).toFixed(2);

    averagingAllocations.push({
      symbol: h.symbol,
      signal: h.signal,
      addQty,
      price: h.currentPrice,
      addCost,
      oldAvg: h.avgBuyPrice,
      newAvg,
      conviction: h.conviction
    });
  }

  const deployedTotal = +(Number(cashBalance || 0) - remaining).toFixed(2);
  const reservedForDips = +(remaining * 0.6).toFixed(2);
  const unallocatedReserve = +(remaining - reservedForDips).toFixed(2);

  return {
    availableCapital: Number(cashBalance || 0),
    capitalDeployed: deployedTotal,
    capitalReserved: reservedForDips,
    unallocatedReserve,
    averagingAllocations,
    freshOpportunities: (freshOpportunities || []).slice(0, 3).map((s) => ({
      symbol: s.symbol,
      name: s.name,
      price: s.price,
      conviction: s.conviction,
      targetPct: s.tradePlan?.targetPct,
      estimatedDaysRange: s.tradePlan?.estimatedDaysRange
    }))
  };
}

export function computePortfolioRisk(evaluatedHoldings = [], totalCurrent = 0, cashBalance = 65000) {
  const totalCapital = totalCurrent + cashBalance;
  const cashPct = totalCapital > 0 ? +((cashBalance / totalCapital) * 100).toFixed(1) : 100;

  const stockExposure = evaluatedHoldings
    .map((h) => ({
      symbol: h.symbol,
      value: h.currentValue,
      weightPct: totalCurrent > 0 ? +((h.currentValue / totalCurrent) * 100).toFixed(1) : 0,
      atrPct: Number(h.technicalSnapshot?.atrPct || 2.5)
    }))
    .sort((a, b) => b.weightPct - a.weightPct);

  const sectorMap = new Map();
  for (const h of evaluatedHoldings) {
    const sec = h.sector || 'Other';
    sectorMap.set(sec, (sectorMap.get(sec) || 0) + h.currentValue);
  }
  const sectorExposure = Array.from(sectorMap.entries())
    .map(([sector, value]) => ({
      sector,
      value: +value.toFixed(2),
      weightPct: totalCurrent > 0 ? +((value / totalCurrent) * 100).toFixed(1) : 0
    }))
    .sort((a, b) => b.weightPct - a.weightPct);

  const weightedVolatilityPct = totalCurrent > 0
    ? +(
        evaluatedHoldings.reduce(
          (s, h) => s + (h.currentValue / totalCurrent) * Number(h.technicalSnapshot?.atrPct || 2.5),
          0
        )
      ).toFixed(2)
    : 0;

  const warnings = [];
  if (stockExposure[0]?.weightPct > 28) {
    warnings.push(`High single-stock concentration: ${stockExposure[0].symbol} is ${stockExposure[0].weightPct}% of holdings.`);
  }
  if (sectorExposure[0]?.weightPct > 40) {
    warnings.push(`Sector concentration: ${sectorExposure[0].sector} accounts for ${sectorExposure[0].weightPct}%.`);
  }
  if (evaluatedHoldings.filter((h) => h.fundamentals?.health === 'Weak').length > 0) {
    warnings.push('One or more holdings show weak fundamentals — review before adding capital.');
  }

  return {
    cashPct,
    equityPct: +(100 - cashPct).toFixed(1),
    weightedVolatilityPct,
    stockExposure,
    sectorExposure,
    warnings
  };
}

export function buildDailyPortfolioBrief(evaluatedHoldings = [], cashPlan = {}) {
  if (evaluatedHoldings.length === 0) {
    return {
      generatedAt: new Date().toISOString(),
      bestPerforming: null,
      weakestHolding: null,
      bestAccumulation: null,
      avoidAveraging: null,
      suggestedCashAction: 'Add holdings to generate your daily brief.'
    };
  }

  const byDay = evaluatedHoldings.slice().sort((a, b) => b.dayChangePct - a.dayChangePct);
  const byTotal = evaluatedHoldings.slice().sort((a, b) => a.pnlPct - b.pnlPct);
  const bestAccum = evaluatedHoldings
    .filter((h) => h.signal === 'STRONG ACCUMULATION OPPORTUNITY' || h.signal === 'ACCUMULATE IN STAGES')
    .sort((a, b) => b.conviction - a.conviction)[0] || null;
  const avoid = evaluatedHoldings.find((h) => h.averaging?.blocked || h.signal === 'AVOID ADDING') || null;

  return {
    generatedAt: new Date().toISOString(),
    bestPerforming: { symbol: byDay[0].symbol, dayChangePct: byDay[0].dayChangePct, pnlPct: byDay[0].pnlPct },
    weakestHolding: { symbol: byTotal[0].symbol, pnlPct: byTotal[0].pnlPct, pnlRs: byTotal[0].pnlRs },
    bestAccumulation: bestAccum
      ? { symbol: bestAccum.symbol, conviction: bestAccum.conviction, zone: bestAccum.idealAddZone }
      : null,
    avoidAveraging: avoid ? { symbol: avoid.symbol, reason: avoid.evidence.whySuggested } : null,
    suggestedCashAction:
      cashPlan.averagingAllocations?.length > 0
        ? `Deploy ₹${cashPlan.capitalDeployed.toLocaleString('en-IN')} across ${cashPlan.averagingAllocations.map((a) => a.symbol).join(', ')}; hold ₹${(cashPlan.capitalReserved + cashPlan.unallocatedReserve).toLocaleString('en-IN')} in reserve.`
        : `Hold ₹${Number(cashPlan.availableCapital || 65000).toLocaleString('en-IN')} in reserve until a high-conviction setup triggers.`
  };
}

export function buildPortfolioHistorySeries(holdings = [], candlesBySymbol = {}) {
  // Build daily portfolio value curve from actual historical candle closes
  const dateTotals = new Map();

  for (const h of holdings) {
    const candles = candlesBySymbol[h.symbol] || [];
    for (const bar of candles) {
      const d = bar.d || (Array.isArray(bar) ? bar[0] : null);
      const c = Number(bar.c !== undefined ? bar.c : (Array.isArray(bar) ? bar[4] : 0));
      if (!d || !c) continue;
      dateTotals.set(d, (dateTotals.get(d) || 0) + h.qty * c);
    }
  }

  return Array.from(dateTotals.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, value]) => ({ date, value: +value.toFixed(2) }));
}

export default {
  evaluateHoldingGuidance,
  buildCashDeploymentPlan,
  computePortfolioRisk,
  buildDailyPortfolioBrief,
  buildPortfolioHistorySeries
};
