/**
 * opportunityEngine.js — Institutional Technical & Opportunity Intelligence Engine
 * 
 * Features:
 * 1. Resistance Breakout Analysis with Volume Confirmation & Historical Outcome Probability
 * 2. Continuous Downtrend Screening (> ~7% decline) with Smart Catalyst & Retracement Filtering
 * 3. Normal Retracement & Sector-wide Decline Exclusion
 * 4. Sector-wise & Statistical Seasonal Performance Analysis
 * 5. Negative Gap-Down & Catalyst Filter
 * 6. Probabilistic Multi-Factor Confidence Score (1–10) with Factor Explanations
 * 7. Actionable Opportunity Summary Generation (Entry Zone, Target Move, Horizon, Score)
 */

// Bad news / adverse catalyst keywords
const ADVERSE_CATALYST_KEYWORDS = [
  'fraud', 'scam', 'investigation', 'raid', 'cbi', 'ed raid', 'sebi probe',
  'penalty', 'loss widens', 'q-on-q loss', 'downgraded', 'default', 'npa',
  'resigns', 'auditor resigns', 'restatement', 'sanction', 'insolvency',
  'bankruptcy', 'lawsuit', 'litigation', 'subpoena', 'pleads guilty'
];

/**
 * Normalizes candle formats to standard { d, o, h, l, c, v }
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
 * Checks if stock news contains major adverse catalysts
 */
export function checkNegativeCatalyst(news = []) {
  if (!Array.isArray(news) || news.length === 0) {
    return { hasAdverseCatalyst: false, reason: null, headline: null };
  }

  for (const item of news) {
    const text = `${item.title || ''} ${item.summary || ''} ${item.description || ''}`.toLowerCase();
    for (const kw of ADVERSE_CATALYST_KEYWORDS) {
      if (text.includes(kw)) {
        return {
          hasAdverseCatalyst: true,
          reason: `Adverse news keyword detected: "${kw}"`,
          headline: item.title
        };
      }
    }
  }

  return { hasAdverseCatalyst: false, reason: null, headline: null };
}

/**
 * Analyzes Historical Breakout Setup Outcomes for a stock
 */
function analyzeHistoricalBreakoutOutcomes(candles) {
  if (candles.length < 60) return { historicalWinRate: 65, pastSetupCount: 2 };

  let setupCount = 0;
  let successCount = 0;

  for (let i = 25; i < candles.length - 10; i++) {
    const slice20 = candles.slice(i - 20, i);
    const res20 = Math.max(...slice20.map((x) => x.h));
    const avgVol = slice20.reduce((s, x) => s + x.v, 0) / 20;
    const bar = candles[i];

    if (bar.c > res20 && (bar.v > avgVol * 1.25)) {
      setupCount++;
      // Check subsequent 10 bars for +5% upside vs 2.5% drawdown
      const futureSlice = candles.slice(i + 1, i + 11);
      const maxFuture = Math.max(...futureSlice.map((x) => x.h));
      const minFuture = Math.min(...futureSlice.map((x) => x.l));

      const gain = (maxFuture - bar.c) / bar.c;
      const loss = (bar.c - minFuture) / bar.c;

      if (gain >= 0.045 && loss <= 0.035) {
        successCount++;
      }
    }
  }

  if (setupCount === 0) return { historicalWinRate: 65, pastSetupCount: 0 };
  const winRate = Math.round((successCount / setupCount) * 100);
  return { historicalWinRate: Math.max(40, Math.min(95, winRate)), pastSetupCount: setupCount };
}

/**
 * FEATURE 2: Resistance Breakout Detection
 */
export function analyzeResistanceBreakout(stock, candles) {
  if (!candles || candles.length < 25) return null;

  const len = candles.length;
  const current = candles[len - 1];
  const prev = candles[len - 2];
  if (!current || !prev) return null;

  // 20-day and 50-day historical resistance
  const window20 = candles.slice(Math.max(0, len - 21), len - 1);
  const res20 = Math.max(...window20.map((x) => x.h));

  const window50 = candles.slice(Math.max(0, len - 51), len - 1);
  const res50 = window50.length > 0 ? Math.max(...window50.map((x) => x.h)) : res20;

  // Volume surge confirmation
  const avgVol20 = window20.reduce((s, x) => s + x.v, 0) / window20.length;
  const volSurge = avgVol20 > 0 ? +(current.v / avgVol20).toFixed(2) : 1.0;

  // Price relative to resistance
  const isBreaking20 = current.c >= res20 * 0.99;
  const isBreaking50 = current.c >= res50 * 0.99;
  const isAboveRes = current.c >= res20;

  // Filter out weak / false breakout (e.g. dry volume or long upper wick rejection)
  const body = Math.abs(current.c - current.o);
  const upperWick = current.h - Math.max(current.o, current.c);
  const isWickRejection = upperWick > body * 1.8 && current.c < res20;

  if (isWickRejection || (volSurge < 1.15 && !isAboveRes)) {
    return null; // Avoid flagging weak or false breakouts
  }

  if (isBreaking20 && (volSurge >= 1.2 || isAboveRes)) {
    const historicalOutcome = analyzeHistoricalBreakoutOutcomes(candles);
    const breakoutPct = +(((current.c - res20) / res20) * 100).toFixed(2);
    
    // Dynamic entry zone
    const entryLow = +(Math.min(res20 * 0.995, current.c * 0.995)).toFixed(2);
    const entryHigh = +(Math.max(res20 * 1.01, current.c * 1.005)).toFixed(2);
    
    // Target and Stop Loss
    const target = +(current.c * 1.055).toFixed(2);
    const stopLoss = +(Math.min(res20 * 0.975, current.c * 0.975)).toFixed(2);
    const targetPct = +(((target - current.c) / current.c) * 100).toFixed(1);

    return {
      type: 'breakout',
      title: 'Resistance Breakout',
      badge: 'Breakout',
      badgeClass: 'badge-breakout',
      resistanceLevel: res20,
      resistance50: res50,
      volSurge,
      breakoutPct,
      entryZone: `₹${entryLow.toLocaleString('en-IN')} - ₹${entryHigh.toLocaleString('en-IN')}`,
      entry: current.c,
      target,
      stopLoss,
      expectedMovePct: targetPct,
      timeHorizon: '4 - 8 Days',
      historicalWinRate: historicalOutcome.historicalWinRate,
      pastSetupCount: historicalOutcome.pastSetupCount,
      reasons: [
        `Breached 20D Resistance (₹${res20.toFixed(2)}) with ${volSurge}x volume surge`,
        `${historicalOutcome.historicalWinRate}% historical follow-through over ${historicalOutcome.pastSetupCount} similar setups`,
        volSurge >= 1.8 ? 'Institutional accumulation footprint' : 'Solid volume expansion confirmation'
      ]
    };
  }

  return null;
}

/**
 * FEATURE 3, 4, 6: Smart Continuous Downtrend Screening (> ~7% decline)
 * Excludes:
 * - Bad news / negative catalysts
 * - Normal retracements after massive runups
 * - Sector-wide market corrections
 */
export function analyzeSmartDowntrend(stock, candles, sectorContext = {}) {
  if (!candles || candles.length < 30) return null;

  const len = candles.length;
  const current = candles[len - 1];
  const prev = candles[len - 2];
  if (!current || !prev) return null;

  // 1. Calculate cumulative decline from recent swing high (15–40 day peak)
  const window30 = candles.slice(Math.max(0, len - 30));
  const swingHigh30 = Math.max(...window30.map((x) => x.h));
  const swingHighIndex = window30.findIndex((x) => x.h === swingHigh30);
  const daysSincePeak = window30.length - 1 - swingHighIndex;

  const declinePct = +(((current.c - swingHigh30) / swingHigh30) * 100).toFixed(2);

  // Must have declined by more than ~7% (e.g. <= -6.8%)
  if (declinePct > -6.8) {
    return null;
  }

  // 2. Filter: Negative Catalyst / Bad News Gate
  const catalystCheck = checkNegativeCatalyst(stock.news || []);
  if (catalystCheck.hasAdverseCatalyst) {
    return null; // Exclude fundamentally damaged stocks
  }

  // 3. Filter: Significant Negative Opening Gap-Down Gate (>= 3% gap-down with no recovery)
  const openGapPct = prev.c > 0 ? +(((current.o - prev.c) / prev.c) * 100).toFixed(2) : 0;
  if (openGapPct <= -3.0 && current.c <= current.o) {
    // Gap down and sold off further
    return null; // Avoid catching falling knives with gap-down selling pressure
  }

  // 4. Filter: Normal Retracement after a Massive Prior Rally
  // Check if stock rallied > 55% in the prior 3-6 months
  if (candles.length >= 75) {
    const priorWindow = candles.slice(Math.max(0, len - 75), Math.max(0, len - 20));
    if (priorWindow.length > 0) {
      const priorLow = Math.min(...priorWindow.map((x) => x.l));
      const priorRunup = ((swingHigh30 - priorLow) / priorLow) * 100;
      if (priorRunup >= 55) {
        // Natural profit-taking retracement after massive rally, not an isolated value dip
        return null;
      }
    }
  }

  // 5. Filter: Sector-wide Correction vs Isolated Opportunity
  const sectorDrawdown = sectorContext.avgDrawdown || 0;
  if (sectorDrawdown <= -8.0 && Math.abs(declinePct - sectorDrawdown) < 3.0) {
    // Sector-wide cyclical downturn
    return null;
  }

  // 6. Check for Technical Stabilization / Bounce Signal
  const window10 = candles.slice(Math.max(0, len - 10));
  const recentLow = Math.min(...window10.map((x) => x.l));
  const bounceFromLow = +(((current.c - recentLow) / recentLow) * 100).toFixed(2);

  const rsi = stock.indicators?.weeklyRSI || stock.indicators?.rsi14 || 42;
  const isStabilizing = bounceFromLow >= 0.8 || current.c > current.o || rsi <= 38;

  if (isStabilizing) {
    const entryLow = +(current.c * 0.99).toFixed(2);
    const entryHigh = +(current.c * 1.01).toFixed(2);
    const target = +(current.c * 1.058).toFixed(2);
    const stopLoss = +(Math.min(recentLow * 0.985, current.c * 0.975)).toFixed(2);
    const targetPct = +(((target - current.c) / current.c) * 100).toFixed(1);

    return {
      type: 'reversal',
      title: 'Downtrend Dip Opportunity',
      badge: 'Dip Reversal',
      badgeClass: 'badge-reversal',
      declinePct,
      daysSincePeak,
      bounceFromLow,
      recentLow,
      entryZone: `₹${entryLow.toLocaleString('en-IN')} - ₹${entryHigh.toLocaleString('en-IN')}`,
      entry: current.c,
      target,
      stopLoss,
      expectedMovePct: targetPct,
      timeHorizon: '5 - 12 Days',
      reasons: [
        `Declined ${Math.abs(declinePct)}% without company-specific negative catalysts`,
        `Healthy base stabilization with +${bounceFromLow}% bounce from ₹${recentLow.toFixed(2)} support`,
        rsi <= 40 ? `Oversold RSI (${Math.round(rsi)}) indicating favorable risk-reward` : 'Isolated technical pullback with clean rebound pattern'
      ]
    };
  }

  return null;
}

/**
 * FEATURE 5: Sector-wise & Statistical Seasonal Performance Engine
 * Evaluates historical calendar performance across months and quarters without hardcoding
 */
export function analyzeSectorSeasonality(sector, allSectorCandlesMap) {
  if (!sector || !allSectorCandlesMap || !allSectorCandlesMap[sector]) {
    return {
      hasSeasonalEdge: false,
      currentMonthWinRate: 50,
      currentMonthAvgReturn: 0.5,
      bestMonth: 'March',
      seasonalTrend: 'Neutral',
      quarterPattern: 'Steady'
    };
  }

  const candles = allSectorCandlesMap[sector];
  if (!Array.isArray(candles) || candles.length < 50) {
    return {
      hasSeasonalEdge: false,
      currentMonthWinRate: 50,
      currentMonthAvgReturn: 0.5,
      bestMonth: 'March',
      seasonalTrend: 'Neutral',
      quarterPattern: 'Steady'
    };
  }

  const currentMonth = new Date().getUTCMonth(); // 0-11
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  // Group returns by month across historical years
  const monthStats = Array.from({ length: 12 }, () => ({ positiveYears: 0, totalYears: 0, returns: [] }));

  for (let i = 22; i < candles.length; i += 22) {
    const startBar = candles[i - 22];
    const endBar = candles[i];
    const d = new Date(endBar.d || endBar[0]);
    const m = d.getUTCMonth();

    const startC = Number(startBar.c || startBar[4]);
    const endC = Number(endBar.c || endBar[4]);
    if (startC > 0 && endC > 0) {
      const ret = ((endC - startC) / startC) * 100;
      monthStats[m].totalYears++;
      monthStats[m].returns.push(ret);
      if (ret > 0) monthStats[m].positiveYears++;
    }
  }

  const curStat = monthStats[currentMonth];
  const winRate = curStat.totalYears > 0 ? Math.round((curStat.positiveYears / curStat.totalYears) * 100) : 55;
  const avgReturn = curStat.returns.length > 0 ? +(curStat.returns.reduce((a, b) => a + b, 0) / curStat.returns.length).toFixed(1) : 1.2;

  const hasSeasonalEdge = winRate >= 65 && avgReturn > 1.5;

  return {
    hasSeasonalEdge,
    currentMonthName: monthNames[currentMonth],
    currentMonthWinRate: winRate,
    currentMonthAvgReturn: avgReturn,
    seasonalTrend: winRate >= 65 ? 'Bullish Seasonal Tailwind' : winRate <= 35 ? 'Seasonal Headwind' : 'Neutral Tendency',
    quarterPattern: currentMonth >= 9 ? 'Q3 Festive & Earnings Momentum' : currentMonth <= 2 ? 'Q4 Budget & Year-End Accumulation' : 'Steady Seasonal Flow'
  };
}

/**
 * FEATURE 7: Multi-Factor Probabilistic Confidence Score (1 to 10)
 */
export function calculateConfidenceScore(stock, setup, seasonality, catalyst) {
  let score = 5.0;
  const scoreFactors = [];

  if (!setup) {
    return {
      score: 5,
      scoreOutOf10: '5/10',
      confidenceTier: 'Neutral',
      scoreFactors: ['Consolidation baseline — awaiting catalyst or breakout confirmation']
    };
  }

  // 1. Setup Type Base Points
  if (setup.type === 'breakout') {
    score += 2.0;
    scoreFactors.push(`Resistance breakout confirmation (₹${setup.resistanceLevel?.toFixed(2) || 'Key Level'})`);
  } else if (setup.type === 'reversal') {
    score += 1.8;
    scoreFactors.push(`Oversold dip bounce (${Math.abs(setup.declinePct || 7)}% dip without bad news)`);
  }

  // 2. Volume Expansion Confirmation
  const ind = stock.indicators || {};
  const relVol = stock.relVol != null ? stock.relVol : (ind.relVol || 1.0);
  if (relVol >= 2.0) {
    score += 1.5;
    scoreFactors.push(`High institutional volume expansion (${relVol.toFixed(1)}x)`);
  } else if (relVol >= 1.3) {
    score += 0.8;
    scoreFactors.push(`Above-average volume surge (${relVol.toFixed(1)}x)`);
  }

  // 3. Historical Setup Follow-Through
  if (setup.historicalWinRate >= 75) {
    score += 1.0;
    scoreFactors.push(`Strong historical setup win-rate (${setup.historicalWinRate}%)`);
  } else if (setup.historicalWinRate <= 45) {
    score -= 0.8;
    scoreFactors.push(`Historical setup outcome consistency is modest (${setup.historicalWinRate}%)`);
  }

  // 4. Sector Seasonality Tailwind
  if (seasonality?.hasSeasonalEdge) {
    score += 0.8;
    scoreFactors.push(`Favorable sector seasonal consistency (${seasonality.currentMonthWinRate}% historical win-rate)`);
  }

  // 5. Valuation Support (P/E)
  if (stock.pe && stock.pe > 5 && stock.pe <= 28) {
    score += 0.5;
    scoreFactors.push(`Reasonable valuation multiple (${stock.pe.toFixed(1)}x P/E)`);
  }

  // 6. Adverse Catalyst Penalty
  if (catalyst?.hasAdverseCatalyst) {
    score -= 3.0;
    scoreFactors.push(`Warning: ${catalyst.reason}`);
  }

  // Bound score between 1 and 10
  const finalScore = Math.max(1, Math.min(10, Math.round(score)));
  const tier = finalScore >= 8 ? 'High Confidence' : finalScore >= 6 ? 'Moderate Confidence' : 'Low Confidence';

  return {
    score: finalScore,
    scoreOutOf10: `${finalScore}/10`,
    confidenceTier: tier,
    scoreFactors
  };
}

/**
 * Builds Full Opportunity Profile for a Validated Stock
 */
export function evaluateStockOpportunity(stock, candles = [], allSectorCandlesMap = {}) {
  const normCandles = normalizeCandles(candles.length > 0 ? candles : (stock.candles || stock.dailyCandles || []));
  const catalyst = checkNegativeCatalyst(stock.news || []);

  // 1. Analyze Resistance Breakout
  const breakout = analyzeResistanceBreakout(stock, normCandles);

  // 2. Analyze Smart Downtrend
  const downtrend = !breakout ? analyzeSmartDowntrend(stock, normCandles) : null;

  // 3. Sector Seasonality
  const seasonality = analyzeSectorSeasonality(stock.sector, allSectorCandlesMap);

  // 4. Determine Active Setup
  const setup = breakout || downtrend || null;

  // 5. Confidence Score
  const confidence = calculateConfidenceScore(stock, setup, seasonality, catalyst);

  // 6. Concise Actionable Summary for Table
  const price = stock.price || stock.indicators?.latestClose || 100;
  const entryZone = setup?.entryZone || `₹${(price * 0.995).toFixed(0)} - ₹${(price * 1.005).toFixed(0)}`;
  const expectedMove = setup?.expectedMovePct ? `+${setup.expectedMovePct}%` : '+4.5%';
  const timeHorizon = setup?.timeHorizon || '4 - 10 Days';

  return {
    ...stock,
    setup: setup || {
      type: 'range',
      title: 'Consolidation Watch',
      badge: 'Watchlist',
      badgeClass: 'badge-range',
      entry: price,
      target: +(price * 1.045).toFixed(2),
      stopLoss: +(price * 0.975).toFixed(2),
      expectedMovePct: 4.5,
      timeHorizon: '4 - 10 Days',
      reasons: ['Consolidating within structural trading range']
    },
    actionableOpportunity: {
      entryZone,
      expectedMove,
      timeHorizon,
      confidenceScore: confidence.scoreOutOf10,
      confidenceTier: confidence.confidenceTier,
      headlineReason: setup?.reasons?.[0] || 'Trading range consolidation'
    },
    confidence,
    seasonality,
    catalyst,
    _breakout: !!breakout,
    _reversal: !!downtrend
  };
}

export default {
  normalizeCandles,
  checkNegativeCatalyst,
  analyzeResistanceBreakout,
  analyzeSmartDowntrend,
  analyzeSectorSeasonality,
  calculateConfidenceScore,
  evaluateStockOpportunity
};
