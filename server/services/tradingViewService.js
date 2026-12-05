/**
 * tradingViewService.js — Real-Time TradingView Scanner Synchronizer
 * 
 * Fetches accurate live market data directly from TradingView Scanner API:
 * - Full Indian stock universe with Market Cap >= ₹1,000 Crore (1e10 INR)
 * - Current Market Price (CMP)
 * - Real-time Change %
 * - Live Volume & 10D Relative Volume (RVol)
 * - Market Capitalization
 * - Trailing P/E, EPS, EPS Growth, Dividend Yield
 * - 52-Week High / Low, 1M Performance, Sector, RSI, SMA20, EMA20
 */

import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import cacheService from './cacheService.js';
import db from '../db/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../');
const TV_DATA_PATH = path.join(rootDir, 'server', 'data', 'tradingView.json');

export async function fetchTradingViewLiveScan() {
  const payload = {
    filter: [
      { left: 'market_cap_basic', operation: 'egreater', right: 50000000000 },
      { left: 'type', operation: 'in_range', right: ['stock', 'dr', 'fund'] },
      { left: 'subtype', operation: 'in_range', right: ['common', 'foreign-issuer', 'preferred', '', 'etf', 'unit'] },
      { left: 'exchange', operation: 'in_range', right: ['NSE', 'BSE'] }
    ],
    options: { lang: 'en' },
    symbols: { query: { types: [] }, tickers: [] },
    columns: [
      'name',
      'close',
      'change',
      'volume',
      'relative_volume_10d_calc',
      'market_cap_basic',
      'price_earnings_ttm',
      'earnings_per_share_diluted_ttm',
      'earnings_per_share_diluted_yoy_growth_ttm',
      'dividend_yield_recent',
      'sector',
      'Recommend.All',
      'description',
      'price_52_week_high',
      'price_52_week_low',
      'Perf.1M',
      'Perf.W',
      'RSI',
      'SMA20',
      'EMA20'
    ],
    sort: { sortBy: 'market_cap_basic', sortOrder: 'desc' },
    range: [0, 4000]
  };

  try {
    const res = await axios.post('https://scanner.tradingview.com/india/scan', payload, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Content-Type': 'application/json'
      },
      timeout: 25000
    });

    if (res.data && Array.isArray(res.data.data) && res.data.data.length > 0) {
      // Deduplicate symbols prioritizing NSE over BSE before saving
      const bySym = new Map();
      for (const item of res.data.data) {
        const rawTicker = item?.s || '';
        const [exchange, rawSym] = rawTicker.includes(':') ? rawTicker.split(':') : ['NSE', rawTicker];
        const sym = (rawSym || '').trim().toUpperCase();
        if (!sym) continue;
        if (bySym.has(sym) && exchange === 'BSE' && (bySym.get(sym)?.s || '').startsWith('NSE:')) {
          continue;
        }
        bySym.set(sym, item);
      }
      const dedupedPayload = { ...res.data, data: Array.from(bySym.values()) };

      await db.saveMetadata('tradingview_scan', dedupedPayload);
      if (!db.isConnected()) {
        fs.writeFileSync(TV_DATA_PATH, JSON.stringify(dedupedPayload, null, 2));
      }
      cacheService.invalidate('tv:');
      cacheService.invalidate('stocks:');
      console.log(`✅ Synchronized ${dedupedPayload.data.length} unique listings from TradingView (>= ₹5,000 Cr).`);
      return { success: true, count: dedupedPayload.data.length };
    }
  } catch (err) {
    console.warn(`TradingView live scan warning: ${err.message}. Using existing cached dataset.`);
  }

  return { success: false, count: 0 };
}

/**
 * Parses TradingView scan (from MongoDB metadata, with local file fallback) into a fast Symbol -> Metrics map
 * Deduplicates symbols, prioritizing NSE over BSE
 */
export async function getTradingViewMap() {
  const cached = cacheService.get('tv:map');
  if (cached) return cached;

  const map = new Map();
  try {
    let tvData = await db.getMetadata('tradingview_scan');
    if (!tvData && fs.existsSync(TV_DATA_PATH)) {
      tvData = JSON.parse(fs.readFileSync(TV_DATA_PATH, 'utf8'));
    }
    if (tvData && Array.isArray(tvData.data)) {
        for (const item of tvData.data) {
          const rawTicker = item?.s || '';
          const [exchange, rawSym] = rawTicker.includes(':') ? rawTicker.split(':') : ['NSE', rawTicker];
          const sym = (rawSym || '').trim().toUpperCase();
          const d = item?.d || [];

          if (!sym) continue;

          // If symbol already exists and current is BSE while previous was NSE, skip BSE duplicate
          if (map.has(sym) && exchange === 'BSE' && map.get(sym).exchange === 'NSE') {
            continue;
          }

          let price = null;
          let changePercent = null;
          let volume = null;
          let relVol = null;
          let marketCap = null;
          let pe = null;
          let eps = null;
          let epsGrowth = null;
          let divYield = null;
          let sector = null;
          let name = null;
          let w52H = null;
          let w52L = null;
          let mChg = null;
          let rsi = null;
          let sma20 = null;
          let ema20 = null;

          if (typeof d[1] === 'number' && typeof d[5] === 'number') {
            // [0: name, 1: close, 2: change, 3: volume, 4: relVol, 5: mcap, 6: pe, 7: eps, 8: epsGrowth, 9: divYield, 10: sector, 11: recommend, 12: desc, 13: w52h, 14: w52l, 15: perf1m, 16: perfW, 17: rsi, 18: sma20, 19: ema20]
            price = d[1];
            changePercent = typeof d[2] === 'number' ? parseFloat(d[2].toFixed(2)) : null;
            volume = typeof d[3] === 'number' ? Math.round(d[3]) : null;
            relVol = typeof d[4] === 'number' ? parseFloat(d[4].toFixed(2)) : 1.0;
            marketCap = typeof d[5] === 'number' ? d[5] : null;
            pe = typeof d[6] === 'number' && d[6] > 0 ? parseFloat(d[6].toFixed(2)) : null;
            eps = typeof d[7] === 'number' ? parseFloat(d[7].toFixed(2)) : null;
            epsGrowth = typeof d[8] === 'number' ? parseFloat(d[8].toFixed(2)) : null;
            divYield = typeof d[9] === 'number' ? parseFloat(d[9].toFixed(2)) : null;
            sector = typeof d[10] === 'string' ? d[10] : 'Other Sectors';
            name = typeof d[12] === 'string' && d[12].trim() ? d[12].trim() : (typeof d[0] === 'string' ? d[0] : sym);
            w52H = typeof d[13] === 'number' ? d[13] : null;
            w52L = typeof d[14] === 'number' ? d[14] : null;
            mChg = typeof d[15] === 'number' ? parseFloat(d[15].toFixed(2)) : null;
            rsi = typeof d[17] === 'number' ? parseFloat(d[17].toFixed(2)) : null;
            sma20 = typeof d[18] === 'number' ? d[18] : null;
            ema20 = typeof d[19] === 'number' ? d[19] : null;
          } else if (typeof d[1] === 'number') {
            price = d[1];
            changePercent = typeof d[9] === 'number' ? parseFloat(d[9].toFixed(2)) : null;
            volume = typeof d[10] === 'number' ? Math.round(d[10]) : null;
            relVol = typeof d[11] === 'number' ? parseFloat(d[11].toFixed(2)) : 1.0;
            marketCap = typeof d[12] === 'number' ? d[12] : null;
            pe = typeof d[14] === 'number' ? parseFloat(d[14].toFixed(2)) : null;
            eps = typeof d[15] === 'number' ? parseFloat(d[15].toFixed(2)) : null;
            epsGrowth = typeof d[16] === 'number' ? parseFloat(d[16].toFixed(2)) : null;
            divYield = typeof d[17] === 'number' ? parseFloat(d[17].toFixed(2)) : null;
            sector = typeof d[18] === 'string' ? d[18] : 'Other Sectors';
            name = typeof d[0] === 'string' ? d[0] : sym;
          }

          map.set(sym, {
            symbol: sym,
            exchange,
            name: name || sym,
            price,
            changePercent,
            volume,
            relVol,
            marketCap,
            pe,
            eps,
            epsGrowth,
            divYield,
            sector,
            w52H,
            w52L,
            mChg,
            rsi,
            sma20,
            ema20
          });
        }
      }
  } catch (e) {
    console.error('getTradingViewMap error:', e.message);
  }
  cacheService.set('tv:map', map, 10 * 60 * 1000);
  return map;
}

export default {
  fetchTradingViewLiveScan,
  getTradingViewMap
};
