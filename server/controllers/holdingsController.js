import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import db from '../db/index.js';
import { fetchOneYearCandles, fetchStockDetails } from '../services/yahooService.js';
import { fetchStockNews } from '../services/newsService.js';
import { getGlobalMarketContext } from '../services/globalMarketService.js';
import { evaluateStockOpportunity } from '../services/opportunityEngine.js';
import { analyzeStockDeep } from '../analysis/index.js';
import {
  buildCashDeploymentPlan,
  buildDailyPortfolioBrief,
  buildPortfolioHistorySeries,
  computePortfolioRisk,
  evaluateHoldingGuidance
} from '../analysis/portfolioAdvisor.js';
import cacheService from '../services/cacheService.js';

const DEFAULT_HOLDINGS = [
  { symbol: 'HEROMOTORS', name: 'Hero Motors Ltd.', qty: 360, avgBuyPrice: 162.20 },
  { symbol: 'SYRMA', name: 'Syrma SGS Technology Ltd.', qty: 20, avgBuyPrice: 1698.20 },
  { symbol: 'LALITHAA', name: 'Lalithaa Jewellery Mart Ltd.', qty: 100, avgBuyPrice: 376.75 },
  { symbol: 'NETWEB', name: 'Netweb Technologies India Ltd.', qty: 4, avgBuyPrice: 5018.00 },
  { symbol: 'LUPIN', name: 'Lupin Ltd.', qty: 12, avgBuyPrice: 2357.03 }
];

const DEFAULT_CASH_BALANCE = 65000;
const HOLDING_DATA_TTL_MS = 15 * 60 * 1000;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let _symbolResolverCache = null;

function normalizeCompanyName(s) {
  return String(s || '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .replace(/\b(LIMITED|LTD|INDIA|FIN|SERV|TECH|MART|L)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function getSymbolResolver() {
  if (_symbolResolverCache) return _symbolResolverCache;

  const byIsin = new Map();
  const byName = new Map();
  const symSet = new Set();
  const displayNames = new Map();

  try {
    const stocks = await db.getAllStocks();
    for (const s of stocks) {
      if (!s.symbol) continue;
      const sym = String(s.symbol).toUpperCase();
      symSet.add(sym);
      if (s.isin) byIsin.set(String(s.isin).toUpperCase(), sym);
      if (s.name) {
        byName.set(normalizeCompanyName(s.name), sym);
        displayNames.set(sym, s.name);
      }
    }
  } catch {}

  try {
    const tvPath = path.resolve(__dirname, '../data/tradingView.json');
    if (fs.existsSync(tvPath)) {
      const tv = JSON.parse(fs.readFileSync(tvPath, 'utf8'));
      for (const row of tv.data || tv || []) {
        if (!row.s || !row.s.startsWith('NSE:')) continue;
        const sym = row.s.replace(/^NSE:/, '').toUpperCase();
        symSet.add(sym);
        const fullName = row.d?.[12];
        if (fullName) {
          const norm = normalizeCompanyName(fullName);
          if (norm && !byName.has(norm)) byName.set(norm, sym);
          if (!displayNames.has(sym)) displayNames.set(sym, fullName);
        }
      }
    }
  } catch {}

  _symbolResolverCache = { byIsin, byName, symSet, displayNames };
  return _symbolResolverCache;
}

async function resolveHoldingSymbol({ symbol, isin, name }) {
  const resolver = await getSymbolResolver();
  const rawSym = String(symbol || '').trim().toUpperCase().replace(/\.NS$/, '');
  const cleanIsin = String(isin || '').trim().toUpperCase();
  const cleanName = String(name || '').trim();

  if (rawSym && resolver.symSet.has(rawSym)) {
    return { symbol: rawSym, name: resolver.displayNames.get(rawSym) || cleanName || rawSym };
  }
  if (cleanIsin && resolver.byIsin.has(cleanIsin)) {
    const sym = resolver.byIsin.get(cleanIsin);
    return { symbol: sym, name: resolver.displayNames.get(sym) || cleanName || sym };
  }
  const norm = normalizeCompanyName(cleanName || rawSym);
  if (norm && resolver.byName.has(norm)) {
    const sym = resolver.byName.get(norm);
    return { symbol: sym, name: resolver.displayNames.get(sym) || cleanName || sym };
  }
  if (norm) {
    for (const [k, sym] of resolver.byName.entries()) {
      if (k && (k.startsWith(norm) || norm.startsWith(k))) {
        return { symbol: sym, name: resolver.displayNames.get(sym) || cleanName || sym };
      }
    }
  }
  return {
    symbol: rawSym || norm.replace(/\s+/g, ''),
    name: cleanName || rawSym
  };
}

function withTimeout(promise, ms, fallback = null) {
  return Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve(fallback), ms))
  ]);
}

async function getHoldingMarketBundle(symbol, stockMetaMap, forceRefresh = false) {
  const cleanSym = String(symbol || '').trim().toUpperCase().replace(/\.NS$/, '');
  const cacheKey = `holding:bundle:v2:${cleanSym}`;
  if (!forceRefresh) {
    const cached = cacheService.get(cacheKey);
    if (cached) return cached;
  }

  let meta = stockMetaMap.get(cleanSym) || { symbol: cleanSym, name: cleanSym };
  let candles = await db.getCompactCandles(cleanSym);

  if (!candles || candles.length < 15 || forceRefresh) {
    try {
      const yahooRes = await withTimeout(fetchOneYearCandles(cleanSym), 5000, []);
      const fetchedCandles = Array.isArray(yahooRes) ? yahooRes : (yahooRes?.candles || []);
      if (fetchedCandles.length > 0) {
        candles = fetchedCandles;
        await db.saveCompactCandles(cleanSym, candles);
      }
    } catch (e) {}
  }

  if ((!meta.price || meta.price <= 0) && Array.isArray(candles) && candles.length > 0) {
    const lastBar = candles[candles.length - 1];
    const prevBar = candles.length >= 2 ? candles[candles.length - 2] : null;
    const lastC = Number(lastBar.c !== undefined ? lastBar.c : (lastBar[4] || 0));
    const prevC = prevBar ? Number(prevBar.c !== undefined ? prevBar.c : (prevBar[4] || 0)) : 0;
    meta.price = lastC;
    if (prevC > 0 && lastC > 0) {
      meta.changePercent = +(((lastC - prevC) / prevC) * 100).toFixed(2);
    }
  }

  const [newsRes, detailsRes] = await Promise.allSettled([
    withTimeout(fetchStockNews(cleanSym), 3500, { news: [] }),
    withTimeout(fetchStockDetails(cleanSym), 3500, null)
  ]);

  const newsItems = newsRes.status === 'fulfilled' ? (newsRes.value?.news || []) : [];
  const details = detailsRes.status === 'fulfilled' ? detailsRes.value : null;

  const bundle = { meta, candles: candles || [], newsItems, details };
  cacheService.set(cacheKey, bundle, HOLDING_DATA_TTL_MS);
  return bundle;
}

async function buildPortfolioResponse(user, forceRefresh = false) {
  const mongoDb = db.getMongoDb();
  let holdings = Array.isArray(user.portfolioHoldings) ? user.portfolioHoldings : null;
  let cashBalance =
    user.portfolioCashBalance != null ? Number(user.portfolioCashBalance) : null;

  if (!holdings) {
    const isOwnerAccount =
      String(user.email || '').toLowerCase() === 'aadhikoptimistic@outlook.com';
    holdings = isOwnerAccount ? DEFAULT_HOLDINGS : [];
    cashBalance = cashBalance != null ? cashBalance : (isOwnerAccount ? DEFAULT_CASH_BALANCE : 0);
    if (mongoDb) {
      await mongoDb.collection('users').updateOne(
        { _id: user._id },
        {
          $set: {
            portfolioHoldings: holdings,
            portfolioCashBalance: cashBalance,
            updatedAt: new Date().toISOString()
          }
        }
      );
    }
  }
  if (cashBalance == null) cashBalance = 0;

  const [metaList, globalContext] = await Promise.all([
    db.getStockMetaList(),
    getGlobalMarketContext(forceRefresh)
  ]);

  const stockMetaMap = new Map(metaList.map((s) => [s.symbol, s]));
  const candlesBySymbol = {};

  const evaluated = await Promise.all(
    holdings.map(async (h) => {
      const { meta, candles, newsItems, details } = await getHoldingMarketBundle(
        h.symbol,
        stockMetaMap,
        forceRefresh
      );
      candlesBySymbol[h.symbol] = candles;
      const stockWithNews = { ...meta, news: newsItems };
      const opp = evaluateStockOpportunity(stockWithNews, candles, {});
      const analysisResult = analyzeStockDeep(opp, candles, {
        setupType: opp.setup?.type,
        seasonality: opp.seasonality
      });
      return evaluateHoldingGuidance(
        h,
        analysisResult,
        stockWithNews,
        newsItems,
        details,
        globalContext,
        cashBalance
      );
    })
  );

  const totalInvested = +evaluated.reduce((s, h) => s + h.investedValue, 0).toFixed(2);
  const totalCurrent = +evaluated.reduce((s, h) => s + h.currentValue, 0).toFixed(2);
  const totalPnlRs = +(totalCurrent - totalInvested).toFixed(2);
  const totalPnlPct = totalInvested > 0 ? +((totalPnlRs / totalInvested) * 100).toFixed(2) : 0;
  const dayPnlRs = +evaluated.reduce((s, h) => s + h.dayPnlRs, 0).toFixed(2);
  const prevValue = totalCurrent - dayPnlRs;
  const dayPnlPct = prevValue > 0 ? +((dayPnlRs / prevValue) * 100).toFixed(2) : 0;

  // Fresh high-conviction opportunities outside current holdings
  const heldSet = new Set(holdings.map((h) => h.symbol));
  const freshOpportunities = metaList
    .filter((s) => !heldSet.has(s.symbol) && Number(s.conviction || 0) >= 7.0)
    .sort((a, b) => Number(b.conviction || 0) - Number(a.conviction || 0));

  const cashPlan = buildCashDeploymentPlan(evaluated, cashBalance, freshOpportunities);
  const risk = computePortfolioRisk(evaluated, totalCurrent, cashBalance);
  const dailyBrief = buildDailyPortfolioBrief(evaluated, cashPlan);
  const historySeries = buildPortfolioHistorySeries(holdings, candlesBySymbol);

  // Persist daily brief snapshot (1 per date) for daily analysis history
  const todayStr = new Date().toISOString().split('T')[0];
  let reportHistory = Array.isArray(user.portfolioReports) ? user.portfolioReports : [];
  if (mongoDb && evaluated.length > 0) {
    const existingToday = reportHistory.find((r) => r.date === todayStr);
    const reportEntry = {
      date: todayStr,
      generatedAt: dailyBrief.generatedAt,
      totalCurrent,
      totalPnlPct,
      bestSymbol: dailyBrief.bestPerforming?.symbol || null,
      weakestSymbol: dailyBrief.weakestHolding?.symbol || null,
      bestAccumulation: dailyBrief.bestAccumulation?.symbol || null
    };
    if (!existingToday || forceRefresh) {
      reportHistory = [reportEntry, ...reportHistory.filter((r) => r.date !== todayStr)].slice(0, 14);
      await mongoDb.collection('users').updateOne(
        { _id: user._id },
        { $set: { portfolioReports: reportHistory } }
      );
    }
  }

  return {
    holdings: evaluated,
    summary: {
      count: evaluated.length,
      totalInvested,
      totalCurrent,
      totalPnlRs,
      totalPnlPct,
      dayPnlRs,
      dayPnlPct,
      cashBalance
    },
    globalContext,
    cashPlan,
    risk,
    dailyBrief,
    reportHistory,
    savedPlans: Array.isArray(user.portfolioSavedPlans) ? user.portfolioSavedPlans : [],
    historySeries,
    updatedAt: new Date().toISOString()
  };
}

export async function getPortfolio(req, res) {
  try {
    const payload = await buildPortfolioResponse(req.user, false);
    res.json(payload);
  } catch (err) {
    console.error('getPortfolio error:', err.message);
    res.status(500).json({ error: 'Could not load portfolio analysis.' });
  }
}

export async function refreshPortfolio(req, res) {
  try {
    const payload = await buildPortfolioResponse(req.user, true);
    res.json(payload);
  } catch (err) {
    console.error('refreshPortfolio error:', err.message);
    res.status(500).json({ error: 'Could not refresh portfolio holdings.' });
  }
}

export async function upsertHolding(req, res) {
  try {
    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const symbol = String(req.body?.symbol || '')
      .trim()
      .toUpperCase()
      .replace(/\.NS$/, '');
    const qty = Number(req.body?.qty);
    const avgBuyPrice = Number(req.body?.avgBuyPrice);
    const name = String(req.body?.name || symbol).trim();

    if (!symbol || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(avgBuyPrice) || avgBuyPrice <= 0) {
      return res.status(400).json({ error: 'Valid symbol, quantity (> 0), and average buy price (> 0) are required.' });
    }

    const current = Array.isArray(req.user.portfolioHoldings)
      ? [...req.user.portfolioHoldings]
      : [];
    const idx = current.findIndex((h) => h.symbol === symbol);
    const nextItem = { symbol, name, qty, avgBuyPrice: +avgBuyPrice.toFixed(2) };

    if (idx >= 0) current[idx] = nextItem;
    else current.push(nextItem);

    await mongoDb.collection('users').updateOne(
      { _id: req.user._id },
      { $set: { portfolioHoldings: current, updatedAt: new Date().toISOString() } }
    );
    req.user.portfolioHoldings = current;

    const payload = await buildPortfolioResponse(req.user, false);
    res.json(payload);
  } catch (err) {
    console.error('upsertHolding error:', err.message);
    res.status(500).json({ error: 'Could not save holding.' });
  }
}

export async function importHoldings(req, res) {
  try {
    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const items = Array.isArray(req.body?.holdings) ? req.body.holdings : [];
    const resolved = await Promise.all(
      items.map(async (x) => {
        const qty = Number(x.qty);
        const avgBuyPrice = Number(x.avgBuyPrice);
        if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(avgBuyPrice) || avgBuyPrice <= 0) {
          return null;
        }
        const match = await resolveHoldingSymbol({
          symbol: x.symbol,
          isin: x.isin,
          name: x.name
        });
        if (!match.symbol) return null;
        return {
          symbol: match.symbol,
          name: match.name || match.symbol,
          qty,
          avgBuyPrice
        };
      })
    );

    const bySym = new Map();
    for (const row of resolved) {
      if (row) bySym.set(row.symbol, row);
    }
    const cleaned = Array.from(bySym.values());

    if (cleaned.length === 0) {
      return res.status(400).json({ error: 'No valid holdings rows found to import.' });
    }

    await mongoDb.collection('users').updateOne(
      { _id: req.user._id },
      { $set: { portfolioHoldings: cleaned, updatedAt: new Date().toISOString() } }
    );
    req.user.portfolioHoldings = cleaned;

    const payload = await buildPortfolioResponse(req.user, true);
    res.json(payload);
  } catch (err) {
    console.error('importHoldings error:', err.message);
    res.status(500).json({ error: 'Could not import holdings.' });
  }
}

export async function deleteHolding(req, res) {
  try {
    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const symbol = String(req.params.symbol || '').trim().toUpperCase();
    const current = Array.isArray(req.user.portfolioHoldings)
      ? req.user.portfolioHoldings
      : [];
    const next = current.filter((h) => h.symbol !== symbol);

    await mongoDb.collection('users').updateOne(
      { _id: req.user._id },
      { $set: { portfolioHoldings: next, updatedAt: new Date().toISOString() } }
    );
    req.user.portfolioHoldings = next;

    const payload = await buildPortfolioResponse(req.user, false);
    res.json(payload);
  } catch (err) {
    console.error('deleteHolding error:', err.message);
    res.status(500).json({ error: 'Could not remove holding.' });
  }
}

export async function updateCashBalance(req, res) {
  try {
    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const cashBalance = Number(req.body?.cashBalance);
    if (!Number.isFinite(cashBalance) || cashBalance < 0) {
      return res.status(400).json({ error: 'Valid cash balance (>= 0) is required.' });
    }

    await mongoDb.collection('users').updateOne(
      { _id: req.user._id },
      { $set: { portfolioCashBalance: +cashBalance.toFixed(2), updatedAt: new Date().toISOString() } }
    );
    req.user.portfolioCashBalance = +cashBalance.toFixed(2);

    const payload = await buildPortfolioResponse(req.user, false);
    res.json(payload);
  } catch (err) {
    console.error('updateCashBalance error:', err.message);
    res.status(500).json({ error: 'Could not update cash balance.' });
  }
}

export async function savePortfolioPlan(req, res) {
  try {
    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const { symbol, scenario, addQty, entryPrice, addCost, newAvgPrice } = req.body || {};
    if (!symbol || !addQty || !entryPrice) {
      return res.status(400).json({ error: 'symbol, addQty, and entryPrice are required.' });
    }

    const existing = Array.isArray(req.user.portfolioSavedPlans)
      ? req.user.portfolioSavedPlans
      : [];
    const nextPlan = {
      id: `${symbol}-${Date.now()}`,
      symbol: String(symbol).toUpperCase(),
      scenario: String(scenario || 'Custom'),
      addQty: Number(addQty),
      entryPrice: Number(entryPrice),
      addCost: Number(addCost || addQty * entryPrice),
      newAvgPrice: Number(newAvgPrice || entryPrice),
      createdAt: new Date().toISOString()
    };

    const nextPlans = [nextPlan, ...existing].slice(0, 20);
    await mongoDb.collection('users').updateOne(
      { _id: req.user._id },
      { $set: { portfolioSavedPlans: nextPlans } }
    );
    res.json({ savedPlans: nextPlans });
  } catch (err) {
    console.error('savePortfolioPlan error:', err.message);
    res.status(500).json({ error: 'Could not save plan.' });
  }
}
