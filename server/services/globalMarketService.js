/**
 * globalMarketService.js — Real-Time Global & Indian Macro Benchmark Monitor
 * Fetches live/delayed quotes from Yahoo Finance (15m cached, zero fabricated numbers).
 */

import axios from 'axios';
import cacheService from '../services/cacheService.js';

const MACRO_TICKERS = [
  { id: 'NIFTY50', symbol: '^NSEI', label: 'Nifty 50', group: 'India' },
  { id: 'BANKNIFTY', symbol: '^NSEBANK', label: 'Bank Nifty', group: 'India' },
  { id: 'SP500', symbol: '^GSPC', label: 'S&P 500', group: 'US' },
  { id: 'NASDAQ', symbol: '^IXIC', label: 'NASDAQ', group: 'US' },
  { id: 'CRUDE', symbol: 'BZ=F', label: 'Brent Crude', group: 'Commodities' },
  { id: 'GOLD', symbol: 'GC=F', label: 'Gold', group: 'Commodities' },
  { id: 'USDINR', symbol: 'INR=X', label: 'USD / INR', group: 'FX' },
  { id: 'US10Y', symbol: '^TNX', label: 'US 10Y Yield', group: 'Rates' }
];

const CACHE_TTL_MS = 15 * 60 * 1000;

async function fetchSingleQuote(item) {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(item.symbol)}?range=5d&interval=1d`;
    const res = await axios.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      timeout: 5000
    });
    const result = res.data?.chart?.result?.[0];
    const meta = result?.meta || {};
    const closes = (result?.indicators?.quote?.[0]?.close || []).filter((v) => v != null);
    const price = Number(meta.regularMarketPrice ?? closes[closes.length - 1] ?? 0);
    const prevClose = Number(
      meta.chartPreviousClose ??
      meta.previousClose ??
      (closes.length >= 2 ? closes[closes.length - 2] : price)
    );
    const changePct = prevClose > 0 ? +(((price - prevClose) / prevClose) * 100).toFixed(2) : 0;
    return {
      ...item,
      price: +price.toFixed(2),
      changePct,
      available: price > 0,
      source: 'Yahoo Finance'
    };
  } catch (e) {
    return {
      ...item,
      price: null,
      changePct: null,
      available: false,
      source: 'Unavailable'
    };
  }
}

export async function getGlobalMarketContext(forceRefresh = false) {
  const cacheKey = 'global:macro:context';
  if (!forceRefresh) {
    const cached = cacheService.get(cacheKey);
    if (cached) return cached;
  }

  const items = await Promise.all(MACRO_TICKERS.map(fetchSingleQuote));
  const payload = {
    fetchedAt: new Date().toISOString(),
    items,
    byId: Object.fromEntries(items.map((x) => [x.id, x]))
  };
  cacheService.set(cacheKey, payload, CACHE_TTL_MS);
  return payload;
}

export default {
  getGlobalMarketContext
};
