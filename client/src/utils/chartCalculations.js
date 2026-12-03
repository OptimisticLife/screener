/**
 * chartCalculations.js — Calculates EMA, Bollinger Bands, VWAP, and SVG coordinate curves
 */

export function calculateEMA(data, period) {
  if (!data || data.length === 0) return [];
  const k = 2 / (period + 1);
  const ema = [];
  
  let prev = data[0].c;
  ema.push({ index: 0, value: prev, date: data[0].d });

  for (let i = 1; i < data.length; i++) {
    const val = data[i].c * k + prev * (1 - k);
    ema.push({ index: i, value: val, date: data[i].d });
    prev = val;
  }
  return ema;
}

export function calculateBollingerBands(data, period = 20, multiplier = 2) {
  if (!data || data.length === 0) return { upper: [], lower: [], middle: [] };
  const upper = [];
  const lower = [];
  const middle = [];

  for (let i = 0; i < data.length; i++) {
    const windowSize = Math.min(period, i + 1);
    const slice = data.slice(Math.max(0, i - windowSize + 1), i + 1);
    const mean = slice.reduce((acc, curr) => acc + curr.c, 0) / windowSize;
    const variance = slice.reduce((acc, curr) => acc + Math.pow(curr.c - mean, 2), 0) / windowSize;
    const stdDev = Math.sqrt(variance);

    middle.push({ index: i, value: mean, date: data[i].d });
    upper.push({ index: i, value: mean + multiplier * (stdDev || (mean * 0.02)), date: data[i].d });
    lower.push({ index: i, value: Math.max(0, mean - multiplier * (stdDev || (mean * 0.02))), date: data[i].d });
  }

  return { upper, lower, middle };
}

export function calculateVWAP(data) {
  if (!data || data.length === 0) return [];
  const vwap = [];
  let cumTPV = 0;
  let cumVol = 0;

  for (let i = 0; i < data.length; i++) {
    const c = data[i];
    const typicalPrice = (c.h + c.l + c.c) / 3;
    const volume = c.v || 1;
    cumTPV += typicalPrice * volume;
    cumVol += volume;
    vwap.push({ index: i, value: cumTPV / cumVol, date: c.d });
  }

  return vwap;
}

