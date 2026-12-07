/**
 * factorLibrary.js — Core Technical & Quantitative Buy-Factor Calculators
 * Computes Trend/MA structure, ATR, RSI, Up/Down Volume Ratio, RS, and Volatility Contraction.
 */

export function normalizeCandles(candles) {
  if (!Array.isArray(candles) || candles.length === 0) return [];
  return candles
    .map((c) => {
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
    })
    .filter((c) => c.c > 0 && !Number.isNaN(c.c));
}

export function sma(values, period) {
  if (!values || values.length < period || period <= 0) return null;
  const slice = values.slice(values.length - period);
  return slice.reduce((sum, v) => sum + v, 0) / period;
}

export function ema(values, period) {
  if (!values || values.length < period || period <= 0) return null;
  const k = 2 / (period + 1);
  let prev = values.slice(0, period).reduce((s, v) => s + v, 0) / period;
  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
  }
  return prev;
}

export function calcRSI(closes, period = 14) {
  if (!closes || closes.length <= period) return 50;
  let gains = 0;
  let losses = 0;
  for (let i = closes.length - period; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return +(100 - 100 / (1 + rs)).toFixed(2);
}

export function calcATR(candles, period = 14) {
  if (!candles || candles.length <= period) return 0;
  let trSum = 0;
  const start = candles.length - period;
  for (let i = start; i < candles.length; i++) {
    const cur = candles[i];
    const prevClose = candles[i - 1]?.c || cur.o || cur.c;
    const tr = Math.max(
      cur.h - cur.l,
      Math.abs(cur.h - prevClose),
      Math.abs(cur.l - prevClose)
    );
    trSum += tr;
  }
  return trSum / period;
}

export function calcChoppinessIndex(candles, period = 14) {
  if (!candles || candles.length <= period) return 50;
  const slice = candles.slice(candles.length - period);
  let trSum = 0;
  let maxH = -Infinity;
  let minL = Infinity;
  for (let i = 0; i < slice.length; i++) {
    const cur = slice[i];
    const prevC = i > 0 ? slice[i - 1].c : (candles[candles.length - period - 1]?.c || cur.o);
    const tr = Math.max(cur.h - cur.l, Math.abs(cur.h - prevC), Math.abs(cur.l - prevC));
    trSum += tr;
    if (cur.h > maxH) maxH = cur.h;
    if (cur.l < minL) minL = cur.l;
  }
  const range = maxH - minL;
  if (range <= 0 || trSum <= 0) return 50;
  const chop = (100 * Math.log10(trSum / range)) / Math.log10(period);
  return +Math.max(0, Math.min(100, chop)).toFixed(1);
}

/**
 * Computes institutional Up-Day vs Down-Day Volume Ratio over lookback sessions.
 */
export function calcVolumeFootprint(candles, lookback = 20) {
  if (!candles || candles.length < lookback + 1) {
    return { relVol: 1, upDownVolRatio: 1, avgVol20: 0 };
  }
  const slice = candles.slice(candles.length - lookback);
  let upVol = 0;
  let downVol = 0;
  let totalVol = 0;
  for (let i = 0; i < slice.length; i++) {
    const cur = slice[i];
    const prev = candles[candles.length - lookback - 1 + i];
    const prevC = prev ? prev.c : cur.o;
    totalVol += cur.v;
    if (cur.c >= prevC) upVol += cur.v;
    else downVol += cur.v;
  }
  const avgVol20 = totalVol / slice.length;
  const lastVol = candles[candles.length - 1].v;
  const relVol = avgVol20 > 0 ? +(lastVol / avgVol20).toFixed(2) : 1;
  const upDownVolRatio = downVol > 0 ? +(upVol / downVol).toFixed(2) : upVol > 0 ? 2.0 : 1.0;
  return { relVol, upDownVolRatio, avgVol20 };
}

/**
 * Computes Trend Structure, Relative Strength, ATR Compression, and Support/Resistance.
 */
export function computeTechnicalSnapshot(stock, candles) {
  const norm = normalizeCandles(candles);
  if (norm.length < 25) {
    return null;
  }

  const closes = norm.map((x) => x.c);
  const last = norm[norm.length - 1];
  const prev = norm[norm.length - 2];

  const sma20 = sma(closes, 20);
  const sma50 = sma(closes, 50);
  const sma200 = sma(closes, Math.min(200, closes.length));
  const ema20 = ema(closes, 20);
  const ema50 = ema(closes, 50);
  const ema200 = ema(closes, Math.min(200, closes.length));
  const rsi14 = calcRSI(closes, 14);
  const prevRsi = calcRSI(closes.slice(0, -1), 14);

  // MACD (12, 26, 9)
  let macdLine = null;
  let macdSignal = null;
  let macdHist = null;
  if (closes.length >= 26) {
    const ema12Series = [];
    const ema26Series = [];
    let e12 = closes.slice(0, 12).reduce((a, b) => a + b, 0) / 12;
    let e26 = closes.slice(0, 26).reduce((a, b) => a + b, 0) / 26;
    const k12 = 2 / 13;
    const k26 = 2 / 27;
    for (let i = 0; i < closes.length; i++) {
      if (i >= 12) e12 = closes[i] * k12 + e12 * (1 - k12);
      if (i >= 26) e26 = closes[i] * k26 + e26 * (1 - k26);
      ema12Series.push(e12);
      ema26Series.push(e26);
    }
    const macdSeries = closes.map((_, i) => ema12Series[i] - ema26Series[i]).slice(25);
    macdLine = +macdSeries[macdSeries.length - 1].toFixed(2);
    macdSignal = macdSeries.length >= 9 ? +ema(macdSeries, 9).toFixed(2) : macdLine;
    macdHist = +(macdLine - macdSignal).toFixed(2);
  }

  // Bollinger Bands (20, 2)
  let bbUpper = null;
  let bbLower = null;
  let bbWidthPct = null;
  if (closes.length >= 20 && sma20) {
    const slice20 = closes.slice(-20);
    const variance = slice20.reduce((s, v) => s + (v - sma20) ** 2, 0) / 20;
    const sd = Math.sqrt(variance);
    bbUpper = +(sma20 + 2 * sd).toFixed(2);
    bbLower = +(sma20 - 2 * sd).toFixed(2);
    bbWidthPct = sma20 > 0 ? +(((bbUpper - bbLower) / sma20) * 100).toFixed(2) : null;
  }

  // Market Regime State Classification
  let technicalState = 'Sideways';
  if (rsi14 >= 70) technicalState = 'Overbought';
  else if (rsi14 <= 32) technicalState = 'Oversold';
  else if (sma50 && last.c > sma50 && (!sma20 || last.c >= sma20) && (macdHist == null || macdHist >= 0)) {
    technicalState = 'Bullish';
  } else if (sma20 && last.c > sma20 && rsi14 > prevRsi && sma50 && last.c < sma50) {
    technicalState = 'Recovering';
  } else if (sma50 && last.c < sma50 && (macdHist == null || macdHist < 0)) {
    technicalState = 'Bearish';
  }

  const atr14 = calcATR(norm, 14);
  const atr10 = calcATR(norm, 10);
  const atr30 = calcATR(norm, Math.min(30, norm.length - 1));
  const atrPct = last.c > 0 ? +((atr14 / last.c) * 100).toFixed(2) : 2.0;
  const volatilityCompression = atr30 > 0 ? +(atr10 / atr30).toFixed(2) : 1.0;

  const { relVol, upDownVolRatio, avgVol20 } = calcVolumeFootprint(norm, 20);
  const effectiveRelVol = stock?.relVol != null ? Math.max(relVol, Number(stock.relVol)) : relVol;

  const recent20 = norm.slice(-21, -1);
  const res20 = recent20.length ? Math.max(...recent20.map((x) => x.h)) : last.h;
  const sup20 = recent20.length ? Math.min(...recent20.map((x) => x.l)) : last.l;

  const lookback20Idx = Math.max(0, norm.length - 21);
  const lookback60Idx = Math.max(0, norm.length - 61);
  const ret20d = +(((last.c - norm[lookback20Idx].c) / norm[lookback20Idx].c) * 100).toFixed(2);
  const ret60d = +(((last.c - norm[lookback60Idx].c) / norm[lookback60Idx].c) * 100).toFixed(2);
  const dayChgPct = prev?.c > 0 ? +(((last.c - prev.c) / prev.c) * 100).toFixed(2) : 0;

  const high52w = Math.max(...norm.map((x) => x.h));
  const distFrom52wHighPct = high52w > 0 ? +(((high52w - last.c) / high52w) * 100).toFixed(2) : 0;

  // 5-day decline check
  const bar5Ago = norm[Math.max(0, norm.length - 6)];
  const ret5d = bar5Ago?.c > 0 ? +(((last.c - bar5Ago.c) / bar5Ago.c) * 100).toFixed(2) : 0;

  return {
    candles: norm,
    price: stock?.price > 0 ? Number(stock.price) : last.c,
    last,
    prev,
    sma20,
    sma50,
    sma200,
    ema20,
    ema50,
    ema200,
    macdLine,
    macdSignal,
    macdHist,
    bbUpper,
    bbLower,
    bbWidthPct,
    technicalState,
    rsi14,
    prevRsi,
    atr14,
    atrPct,
    volatilityCompression,
    relVol: effectiveRelVol,
    upDownVolRatio,
    avgVol20,
    res20,
    sup20,
    ret5d,
    ret20d,
    ret60d,
    dayChgPct,
    high52w,
    distFrom52wHighPct
  };
}

export default {
  normalizeCandles,
  sma,
  ema,
  calcRSI,
  calcATR,
  calcChoppinessIndex,
  calcVolumeFootprint,
  computeTechnicalSnapshot
};
