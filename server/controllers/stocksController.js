import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import db from '../db/index.js';
import { fetchOneYearCandles, fetchHistoricalCandles, fetchIndexSeries, fetchStockDetails } from '../services/yahooService.js';
import { fetchStockNews } from '../services/newsService.js';
import { validateStockUniverse } from '../services/dataValidator.js';
import { evaluateStockOpportunity } from '../services/opportunityEngine.js';
import { analyzeStockDeep } from '../analysis/index.js';
import { getTradingViewMap } from '../services/tradingViewService.js';
import cacheService from '../services/cacheService.js';

const STOCKS_CACHE_TTL_MS = 5 * 60 * 1000;
const CANDLES_CACHE_TTL_MS = 15 * 60 * 1000;
const HISTORY_CACHE_TTL_MS = 15 * 60 * 1000;
const NEWS_CACHE_TTL_MS = 10 * 60 * 1000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../');

export async function getStocks(req, res) {
  try {
    const dataFiles = [
      path.join(rootDir, 'server', 'data', 'screener_data.json'),
      path.join(rootDir, 'server', 'data', 'compact_candles.json'),
      path.join(rootDir, 'server', 'data', 'tradingView.json'),
      path.join(rootDir, 'server', 'data', 'stock_meta.json')
    ];
    const dataSignature = cacheService.getFilesSignature(dataFiles);

    const { value: payload, hit } = await cacheService.getOrCompute(
      'stocks:universe',
      { ttlMs: STOCKS_CACHE_TTL_MS, version: dataSignature },
      async () => {
        const rawStocks = await db.getStockMetaList();
        const compactMap = await db.getAllCompactCandles();
        const tvMap = await getTradingViewMap();
        const screenerDataMap = new Map();

        // Only read local screener_data.json baseline when MongoDB is disconnected
        if (!db.isConnected()) {
          try {
            const scrPath = path.join(rootDir, 'server', 'data', 'screener_data.json');
            if (fs.existsSync(scrPath)) {
              const scrData = JSON.parse(fs.readFileSync(scrPath, 'utf8'));
              if (scrData && Array.isArray(scrData.stocks)) {
                for (const item of scrData.stocks) {
                  if (item && item.symbol) {
                    screenerDataMap.set(item.symbol, item);
                  }
                }
              }
            }
          } catch (e) {}
        }

    // Build comprehensive unified stock universe: DB items + screenerDataMap + all >= ₹1,000 Cr stocks from TradingView
    const symbolMap = new Map();

    // 1. Add all DB stocks
    for (const s of rawStocks) {
      if (s && s.symbol) symbolMap.set(s.symbol, { ...s });
    }

    // 2. Merge screenerDataMap
    for (const [sym, s] of screenerDataMap.entries()) {
      if (!symbolMap.has(sym)) {
        symbolMap.set(sym, { ...s });
      } else {
        symbolMap.set(sym, { ...symbolMap.get(sym), ...s });
      }
    }

    // 3. Enrich existing NIFTY 500 stocks with live TradingView metrics (do not add non-NIFTY-500 stocks)
    for (const [sym, tv] of tvMap.entries()) {
      if (symbolMap.has(sym)) {
        const existing = symbolMap.get(sym);
        symbolMap.set(sym, {
          ...existing,
          price: tv.price ?? existing.price,
          marketCap: tv.marketCap ?? existing.marketCap,
          mcap: tv.marketCap ? Math.round(tv.marketCap / 1e7) : existing.mcap,
          volume: tv.volume ?? existing.volume,
          relVol: tv.relVol ?? existing.relVol,
          changePercent: tv.changePercent ?? existing.changePercent,
          monthlyChangePercent: tv.mChg != null ? tv.mChg : existing.monthlyChangePercent,
          pe: tv.pe ?? existing.pe
        });
      }
    }

    const minMcapCr = db.MIN_MARKET_CAP_CR || 5000;
    const sourceList = Array.from(symbolMap.values()).filter((s) => {
      const mcapCr = s.mcap || (s.marketCap ? s.marketCap / 1e7 : 0);
      return mcapCr >= minMcapCr;
    });

    const baseList = sourceList.map((s) => {
      const scr = screenerDataMap.get(s.symbol) || {};
      const scrInd = scr.indicators || {};
      const ind = s.indicators || {};
      const tv = tvMap.get(s.symbol) || {};
      const cList = compactMap[s.symbol] || s.candles || s.dailyCandles || scr.dailyCandles || scr.weeklyCandles || [];

      let mChg = tv.mChg != null ? tv.mChg : (ind.monthlyChangePercent != null ? ind.monthlyChangePercent : scrInd.monthlyChangePercent);
      let w52H = tv.w52H || ind.week52High || scrInd.week52High;
      let w52L = tv.w52L || ind.week52Low || scrInd.week52Low;

      let lastC = 0, lastV = 0, lastH = 0, lastL = 0, prevC = 0, avgVol20 = 0;
      if (Array.isArray(cList) && cList.length > 0) {
        const lastBar = cList[cList.length - 1];
        lastC = Number(lastBar.c !== undefined ? lastBar.c : (lastBar[4] || 0));
        lastV = Number(lastBar.v !== undefined ? lastBar.v : (lastBar[5] || 0));
        lastH = Number(lastBar.h !== undefined ? lastBar.h : (lastBar[2] || 0));
        lastL = Number(lastBar.l !== undefined ? lastBar.l : (lastBar[3] || 0));

        if (cList.length >= 2) {
          const prevBar = cList[cList.length - 2];
          prevC = Number(prevBar.c !== undefined ? prevBar.c : (prevBar[4] || 0));
        }

        const slice20 = cList.slice(Math.max(0, cList.length - 20));
        const totalVol20 = slice20.reduce((sum, x) => sum + Number(x.v !== undefined ? x.v : (x[5] || 0)), 0);
        avgVol20 = slice20.length > 0 ? totalVol20 / slice20.length : 0;

        if (mChg == null) {
          const monthIdx = Math.max(0, cList.length - 22);
          const monthBar = cList[monthIdx];
          const monthC = Number(monthBar.c !== undefined ? monthBar.c : (monthBar[4] || 0));
          if (monthC > 0 && lastC > 0) {
            mChg = +(((lastC - monthC) / monthC) * 100).toFixed(2);
          }
        }
        if (w52H == null) {
          w52H = Math.max(...cList.map((c) => Number(c.h !== undefined ? c.h : (c[2] || 0))));
        }
        if (w52L == null) {
          w52L = Math.min(...cList.map((c) => Number(c.l !== undefined ? c.l : (c[3] || 0))));
        }
      }

      const priceFinal = tv.price || (lastC > 0 ? lastC : null) || ind.latestClose || scrInd.latestClose || s.price || 0;
      const volumeFinal = tv.volume || (lastV > 0 ? lastV : null) || ind.volume || ind.latestVolume || scrInd.latestVolume || scrInd.volume || 0;
      const calculatedRelVol = (lastV > 0 && avgVol20 > 0) ? +(lastV / avgVol20).toFixed(2) : null;
      const relVolFinal = tv.relVol != null ? tv.relVol : (calculatedRelVol != null ? calculatedRelVol : (ind.relVol || scrInd.relVol || 1.0));
      const calculatedDayChg = (prevC > 0 && lastC > 0) ? +(((lastC - prevC) / prevC) * 100).toFixed(2) : null;
      const changePercentFinal = tv.changePercent != null ? tv.changePercent : (calculatedDayChg != null ? calculatedDayChg : (ind.dailyChangePercent != null ? ind.dailyChangePercent : (scrInd.dailyChangePercent || 0)));
      const mcapFinal = tv.marketCap || ind.marketCap || s.marketCap || scrInd.marketCap || (s.symbol === 'CHALET' ? 1.9065e11 : 0);
      const peFinal = tv.pe != null ? tv.pe : (ind.pe || s.pe || scrInd.pe || null);
      const sectorFinal = tv.sector || s.sector || scr.sector || 'Other Sectors';

      return {
        ...s,
        stockId: s.stockId || `NSE:${s.symbol}`,
        symbol: s.symbol,
        name: s.name || tv.name || scr.name || s.symbol,
        price: priceFinal,
        changePercent: changePercentFinal,
        monthlyChangePercent: mChg != null ? mChg : 0,
        marketCap: mcapFinal,
        mcap: Math.round(mcapFinal / 1e7),
        volume: volumeFinal,
        relVol: relVolFinal,
        pe: peFinal,
        sector: sectorFinal,
        news: s.news || scr.news || [],
        indicators: {
          ...scrInd,
          ...ind,
          latestClose: priceFinal,
          dailyChangePercent: changePercentFinal,
          monthlyChangePercent: mChg != null ? mChg : 0,
          week52High: w52H || priceFinal,
          week52Low: w52L || priceFinal,
          marketCap: mcapFinal,
          volume: volumeFinal,
          relVol: relVolFinal,
          pe: peFinal,
          rsi: tv.rsi || ind.weeklyRSI || scrInd.weeklyRSI || null,
          sma20: tv.sma20 || ind.sma20 || null,
          ema20: tv.ema20 || ind.ema20 || null
        },
        candles: cList
      };
    });

    // Quality Gate: Strict >= ₹1,000 Cr & Data Validation
    const { validStocks } = validateStockUniverse(baseList);

    // Run Opportunity Engine & Deep Conviction/Pace Engine
    const enriched = validStocks.map((s) => {
      const candles = compactMap[s.symbol] || s.candles || [];
      const opp = evaluateStockOpportunity(s, candles, compactMap);
      const { summary } = analyzeStockDeep(opp, candles, {
        setupType: opp.setup?.type,
        seasonality: opp.seasonality
      });
      return { ...opp, ...summary };
    });

        return {
          stocks: enriched,
          count: enriched.length,
          timestamp: new Date().toISOString()
        };
      }
    );

    res.set('X-Cache', hit ? 'HIT' : 'MISS');
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getStockCandles(req, res) {
  try {
    const symbol = req.params.symbol.toUpperCase().replace(/\.NS$/, '');
    const { value: payload, hit } = await cacheService.getOrCompute(
      `candles:${symbol}`,
      { ttlMs: CANDLES_CACHE_TTL_MS },
      async () => {
        let candles = await db.getCompactCandles(symbol);
        if (!candles || candles.length < 150) {
          candles = await fetchOneYearCandles(symbol);
        }
        return { symbol, candles, count: candles.length };
      }
    );
    res.set('X-Cache', hit ? 'HIT' : 'MISS');
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function getStockHistory(req, res) {
  const symbol = req.params.symbol.toUpperCase().replace(/\.NS$/, '');
  const range = (req.query.range || '2y').toLowerCase();
  try {
    const { value: result, hit } = await cacheService.getOrCompute(
      `history:${symbol}:${range}`,
      { ttlMs: HISTORY_CACHE_TTL_MS },
      () => fetchHistoricalCandles(symbol, range)
    );
    res.set('X-Cache', hit ? 'HIT' : 'MISS');
    res.json(result);
  } catch (err) {
    try {
      const candles = await db.getCompactCandles(symbol);
      res.set('X-Cache', 'BYPASS');
      res.json({
        symbol,
        range,
        count: candles ? candles.length : 0,
        candles: candles || [],
        temporary: false,
        error: err.message
      });
    } catch (e) {
      res.status(500).json({ error: err.message });
    }
  }
}

export async function getStockDetails(req, res) {
  const symbol = req.params.symbol.toUpperCase().replace(/\.NS$/, '');
  try {
    const { value, hit } = await cacheService.getOrCompute(
      `details:${symbol}`,
      { ttlMs: 30 * 60 * 1000 },
      () => fetchStockDetails(symbol)
    );
    res.set('X-Cache', hit ? 'HIT' : 'MISS');
    res.json(value);
  } catch (err) {
    res.set('X-Cache', 'BYPASS');
    res.json({
      symbol,
      valuation: {},
      financialHealth: {},
      tradingInfo: {},
      financials: { quarterly: [], annual: [] },
      shareholding: {},
      events: {},
      error: err.message
    });
  }
}

export async function getStockNews(req, res) {
  const symbol = req.params.symbol.toUpperCase().replace(/\.NS$/, '');
  try {
    const { value: result, hit } = await cacheService.getOrCompute(
      `news:${symbol}`,
      { ttlMs: NEWS_CACHE_TTL_MS },
      () => fetchStockNews(symbol)
    );
    res.set('X-Cache', hit ? 'HIT' : 'MISS');
    res.json(result);
  } catch (err) {
    res.set('X-Cache', 'BYPASS');
    res.json({
      symbol: req.params.symbol,
      count: 0,
      news: [],
      error: err.message
    });
  }
}

export async function getLegacyData(req, res) {
  if (db.isConnected()) {
    const stocks = await db.getStockMetaList();
    return res.json({ count: stocks.length, stocks });
  }
  const dataPath = path.join(rootDir, 'server', 'data', 'screener_data.json');
  if (!fs.existsSync(dataPath)) {
    return res.status(404).json({ error: 'Stock data not found.' });
  }
  res.sendFile(dataPath);
}

export async function getIndexOverview(req, res) {
  const indexId = String(req.params.indexId || 'NIFTY_500').toUpperCase();
  const period = String(req.query.period || '1D').toUpperCase();
  const ttlMs = period === '1D' || period === '5D' ? 5 * 60 * 1000 : 15 * 60 * 1000;

  try {
    const { value, hit } = await cacheService.getOrCompute(
      `index:${indexId}:${period}`,
      { ttlMs },
      () => fetchIndexSeries(indexId, period)
    );
    res.set('X-Cache', hit ? 'HIT' : 'MISS');
    res.json(value);
  } catch (err) {
    res.set('X-Cache', 'BYPASS');
    res.json({
      indexId,
      name: indexId.replace('_', ' '),
      period,
      currentValue: null,
      change: null,
      changePercent: null,
      points: [],
      available: false,
      error: err.message
    });
  }
}

export async function getMarketNews(req, res) {
  try {
    const { value, hit } = await cacheService.getOrCompute(
      'market:news',
      { ttlMs: 15 * 60 * 1000 },
      async () => {
        const cachedStocks = cacheService.get('stocks:universe');
        const stockList = cachedStocks?.stocks || (await db.getStockMetaList());
        const movers = [...(stockList || [])]
          .filter((s) => s && s.symbol && typeof s.changePercent === 'number')
          .sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent))
          .slice(0, 6);

        const settled = await Promise.allSettled(
          movers.map(async (s) => {
            const newsRes = await fetchStockNews(s.symbol);
            const top = newsRes?.news?.[0];
            if (!top) return null;
            return {
              symbol: s.symbol,
              name: s.name || s.symbol,
              price: s.price || s.indicators?.latestClose || null,
              changePercent: s.changePercent,
              headline: top.title,
              link: top.link,
              source: top.source,
              pubDate: top.pubDate,
              timeAgo: top.timeAgo,
              category: top.category
            };
          })
        );

        const items = settled
          .filter((r) => r.status === 'fulfilled' && r.value)
          .map((r) => r.value)
          .sort((a, b) => Math.abs(b.changePercent || 0) - Math.abs(a.changePercent || 0));

        return { items, count: items.length, timestamp: new Date().toISOString() };
      }
    );
    res.set('X-Cache', hit ? 'HIT' : 'MISS');
    res.json(value);
  } catch (err) {
    res.status(500).json({ items: [], count: 0, error: err.message });
  }
}

export async function getStockAnalytics(req, res) {
  try {
    const cleanSymbol = String(req.params.symbol || '').trim().toUpperCase();
    if (!cleanSymbol) {
      return res.status(400).json({ error: 'Symbol is required' });
    }

    const stored = await db.getStockAnalytics(cleanSymbol);
    if (stored) {
      return res.json(stored);
    }

    // Fallback: compute on-the-fly from stored compact candles + stock meta
    const [candles, metaList] = await Promise.all([
      db.getCompactCandles(cleanSymbol),
      db.getStockMetaList()
    ]);
    const stock = metaList.find((s) => s.symbol === cleanSymbol) || { symbol: cleanSymbol };
    const opp = evaluateStockOpportunity(stock, candles || [], {});
    const { analytics } = analyzeStockDeep(opp, candles || [], {
      setupType: opp.setup?.type,
      seasonality: opp.seasonality
    });

    if (!analytics) {
      return res.status(404).json({ error: 'Insufficient candle data for analytics' });
    }
    return res.json(analytics);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
