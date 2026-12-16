/**
 * db/index.js — Next-Level Data Layer
 * Supports MongoDB (Local or Atlas) with a seamless, resilient local fallback.
 * Stores 1–2 years of compact historical candles (date, high, low, close, volume)
 * and stock universe metadata.
 */

import "dotenv/config";
import dns from "dns";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { MongoClient } from "mongodb";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, "..", "data");

// Files for local persistence
const COMPACT_CANDLES_FILE = path.join(DATA_DIR, "compact_candles.json");
const STOCK_META_FILE = path.join(DATA_DIR, "stock_meta.json");

// Retention horizon: Exactly 1 Year (~250 trading days)
export const MAX_CANDLE_RETENTION = 250;

// Market Capitalization Threshold: minimum 5,000 Crore (5e10 INR)
export const MIN_MARKET_CAP_CR = 5000;
export const MIN_MARKET_CAP_INR = MIN_MARKET_CAP_CR * 1e7;

// MongoDB Config
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/screener";
const DB_NAME = process.env.MONGODB_DB_NAME || "screener";

let mongoClient = null;
let mongoDb = null;
let isMongoConnected = false;
let connectionAttempted = false;

// Helper: Ensure data directory exists
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

// ── Connect / Initialize ──────────────────────────────────────────────────────
export async function initDB() {
  if (connectionAttempted) return isMongoConnected;
  connectionAttempted = true;
  ensureDataDir();

  // Try connecting to MongoDB (with DNS SRV fallback to 8.8.8.8/1.1.1.1 if local ISP DNS drops SRV)
  try {
    const connectOpts = {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
    };

    try {
      mongoClient = new MongoClient(MONGODB_URI, connectOpts);
      await mongoClient.connect();
    } catch (firstErr) {
      if (
        MONGODB_URI.startsWith("mongodb+srv://") &&
        (firstErr.code === "ENOTFOUND" || String(firstErr.message).includes("querySrv"))
      ) {
        dns.setServers(["8.8.8.8", "1.1.1.1"]);
        mongoClient = new MongoClient(MONGODB_URI, connectOpts);
        await mongoClient.connect();
      } else {
        throw firstErr;
      }
    }
    mongoDb = mongoClient.db(DB_NAME);
    isMongoConnected = true;

    // Create indexes for high-speed queries
    await mongoDb
      .collection("compact_candles")
      .createIndex({ symbol: 1 }, { unique: true });
    await mongoDb
      .collection("stocks")
      .createIndex({ symbol: 1 }, { unique: true });
    await mongoDb
      .collection("users")
      .createIndex({ email: 1 }, { unique: true });
    await mongoDb
      .collection("email_verifications")
      .createIndex({ email: 1, purpose: 1 }, { unique: true });
    await mongoDb
      .collection("email_verifications")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await mongoDb
      .collection("stock_analytics")
      .createIndex({ symbol: 1 }, { unique: true });
    await mongoDb
      .collection("signal_history")
      .createIndex({ date: 1, symbol: 1 }, { unique: true });
    await mongoDb
      .collection("predictions")
      .createIndex({ symbol: 1, baseDate: 1 }, { unique: true });
    await mongoDb
      .collection("predictions")
      .createIndex({ targetDate: -1 });

    console.log(
      `🍃 Connected to MongoDB: ${DB_NAME} (${MONGODB_URI.includes("@") ? "Cloud Atlas" : "Local"})`,
    );
  } catch (err) {
    isMongoConnected = false;
    console.log(
      `📦 MongoDB unavailable (${err.message}). Using high-speed local storage in server/data/`,
    );

    // Initialize local JSON files if missing
    if (!fs.existsSync(COMPACT_CANDLES_FILE)) {
      fs.writeFileSync(COMPACT_CANDLES_FILE, JSON.stringify({}, null, 2));
    }
  }

  return isMongoConnected;
}

export function isConnected() {
  return Boolean(isMongoConnected && mongoDb);
}

export function getMongoDb() {
  return isMongoConnected && mongoDb ? mongoDb : null;
}

export async function getMetadata(key) {
  if (isMongoConnected && mongoDb) {
    try {
      const doc = await mongoDb.collection("metadata").findOne({ key });
      if (doc) return doc.value;
    } catch (e) {
      console.error("Mongo getMetadata error:", e.message);
    }
  }
  if (key === "last_updated") {
    try {
      const metaPath = path.join(DATA_DIR, "last_updated.json");
      if (fs.existsSync(metaPath)) {
        return JSON.parse(fs.readFileSync(metaPath, "utf8"));
      }
    } catch (e) {}
  }
  return null;
}

export async function saveMetadata(key, value) {
  if (isMongoConnected && mongoDb) {
    try {
      await mongoDb
        .collection("metadata")
        .updateOne({ key }, { $set: { key, value, updatedAt: new Date().toISOString() } }, { upsert: true });
    } catch (e) {
      console.error("Mongo saveMetadata error:", e.message);
    }
  }
  if (key === "last_updated") {
    try {
      ensureDataDir();
      fs.writeFileSync(path.join(DATA_DIR, "last_updated.json"), JSON.stringify(value, null, 2));
    } catch (e) {}
  }
  return value;
}

// ── Status Report ─────────────────────────────────────────────────────────────
export async function getDBStatus() {
  let candlesCount = 0;
  let stocksCount = 0;

  if (isMongoConnected && mongoDb) {
    try {
      candlesCount = await mongoDb
        .collection("compact_candles")
        .countDocuments();
      stocksCount = await mongoDb.collection("stocks").countDocuments();
      return {
        type: "MongoDB",
        connected: true,
        database: DB_NAME,
        uri: MONGODB_URI.includes("@")
          ? "MongoDB Atlas (Cloud)"
          : "Local MongoDB (localhost:27017)",
        retentionHorizon: `${MAX_CANDLE_RETENTION} trading days (~1 Year) | Min MktCap: ₹1,000 Cr`,
        minMarketCapCr: MIN_MARKET_CAP_CR,
        counts: {
          candleSymbols: candlesCount,
          stocks: stocksCount,
        },
      };
    } catch (e) {}
  }

  // Fallback status
  try {
    if (fs.existsSync(COMPACT_CANDLES_FILE)) {
      const c = JSON.parse(fs.readFileSync(COMPACT_CANDLES_FILE, "utf8"));
      candlesCount = Object.keys(c).length;
    }
    if (fs.existsSync(STOCK_META_FILE)) {
      const s = JSON.parse(fs.readFileSync(STOCK_META_FILE, "utf8"));
      stocksCount = Array.isArray(s) ? s.length : 0;
    }
  } catch (e) {}

  return {
    type: "Local File Engine (MongoDB Ready)",
    connected: false,
    uri: "server/data/ directory",
    retentionHorizon: `${MAX_CANDLE_RETENTION} trading days (~1 Year) | Min MktCap: ₹1,000 Cr`,
    minMarketCapCr: MIN_MARKET_CAP_CR,
    counts: {
      candleSymbols: candlesCount,
      stocks: stocksCount,
    },
  };
}

// ── Compact Candles Management (Date, High, Low, Close, Volume) ───────────────

/**
 * Format raw candle array [timestamp, open, high, low, close, volume]
 * into a hyper-concise daily object: { d, h, l, c, v }
 */
export function compressCandles(rawCandles) {
  if (!Array.isArray(rawCandles)) return [];
  return rawCandles.map((c) => {
    let dateStr = c[0];
    if (typeof c[0] === "number") {
      dateStr = new Date(c[0]).toISOString().split("T")[0];
    } else if (typeof c[0] === "string" && c[0].includes("T")) {
      dateStr = c[0].split("T")[0];
    }
    return {
      d: dateStr,
      h: typeof c[2] === "number" ? parseFloat(c[2].toFixed(2)) : c[2],
      l: typeof c[3] === "number" ? parseFloat(c[3].toFixed(2)) : c[3],
      c: typeof c[4] === "number" ? parseFloat(c[4].toFixed(2)) : c[4],
      v: c[5] || 0,
    };
  });
}

export async function getAllCompactCandles() {
  if (isMongoConnected && mongoDb) {
    try {
      const docs = await mongoDb
        .collection("compact_candles")
        .find({}, { projection: { _id: 0, symbol: 1, candles: 1 } })
        .toArray();
      const map = {};
      for (const doc of docs) {
        if (doc && doc.symbol && Array.isArray(doc.candles)) {
          map[doc.symbol] = doc.candles;
        }
      }
      if (Object.keys(map).length > 0) return map;
    } catch (e) {
      console.error("Mongo getAllCompactCandles error:", e.message);
    }
  }

  try {
    if (fs.existsSync(COMPACT_CANDLES_FILE)) {
      return JSON.parse(fs.readFileSync(COMPACT_CANDLES_FILE, "utf8"));
    }
  } catch (e) {}
  return {};
}

export async function getCompactCandles(symbol) {
  const sym = symbol.toUpperCase().replace(/\.NS$/, "");

  if (isMongoConnected && mongoDb) {
    try {
      const doc = await mongoDb
        .collection("compact_candles")
        .findOne({ symbol: sym });
      if (doc && doc.candles) return doc.candles;
    } catch (e) {
      console.error(`Mongo getCompactCandles (${sym}) error:`, e.message);
    }
  }

  // Local fallback
  try {
    if (fs.existsSync(COMPACT_CANDLES_FILE)) {
      const all = JSON.parse(fs.readFileSync(COMPACT_CANDLES_FILE, "utf8"));
      return all[sym] || [];
    }
  } catch (e) {}

  return [];
}

export async function saveCompactCandles(symbol, candles) {
  const sym = symbol.toUpperCase().replace(/\.NS$/, "");
  // Apply 2-year retention pruning (max 500 trading days)
  const compact = (
    candles[0] && candles[0].d ? candles : compressCandles(candles)
  ).slice(-MAX_CANDLE_RETENTION);

  if (isMongoConnected && mongoDb) {
    try {
      await mongoDb.collection("compact_candles").updateOne(
        { symbol: sym },
        {
          $set: {
            symbol: sym,
            candles: compact,
            updatedAt: new Date().toISOString(),
            count: compact.length,
          },
        },
        { upsert: true },
      );
    } catch (e) {
      console.error(`Mongo saveCompactCandles (${sym}) error:`, e.message);
    }
  }

  // Save to local fallback cache
  try {
    let all = {};
    if (fs.existsSync(COMPACT_CANDLES_FILE)) {
      try {
        all = JSON.parse(fs.readFileSync(COMPACT_CANDLES_FILE, "utf8"));
      } catch (e) {}
    }
    all[sym] = compact;
    fs.writeFileSync(COMPACT_CANDLES_FILE, JSON.stringify(all));
  } catch (e) {}

  return compact;
}

// Prune compact candles for any symbols that do not meet criteria
export async function pruneDisqualifiedCandles(allowedSymbols) {
  if (!Array.isArray(allowedSymbols) || allowedSymbols.length < 50) return;
  const allowedSet = new Set(
    allowedSymbols.map((s) => s.toUpperCase().replace(/\.NS$/, "")),
  );

  if (isMongoConnected && mongoDb) {
    try {
      await mongoDb.collection("compact_candles").deleteMany({
        symbol: { $nin: Array.from(allowedSet) },
      });
    } catch (e) {
      console.error("Mongo pruneDisqualifiedCandles error:", e.message);
    }
  }

  try {
    if (fs.existsSync(COMPACT_CANDLES_FILE)) {
      const all = JSON.parse(fs.readFileSync(COMPACT_CANDLES_FILE, "utf8"));
      const pruned = {};
      for (const [sym, candles] of Object.entries(all)) {
        if (allowedSet.has(sym)) {
          pruned[sym] = candles;
        }
      }
      fs.writeFileSync(COMPACT_CANDLES_FILE, JSON.stringify(pruned));
    }
  } catch (e) {}
}

// ── Stock Metadata & Screener Summary ─────────────────────────────────────────

export async function getStockMetaList() {
  if (isMongoConnected && mongoDb) {
    try {
      const stocks = await mongoDb.collection("stocks").find({}).toArray();
      if (stocks.length > 0) {
        return stocks.map(({ _id, ...rest }) => rest);
      }
    } catch (e) {}
  }

  // Fallback to stock_meta.json or screener_data.json
  try {
    if (fs.existsSync(STOCK_META_FILE)) {
      return JSON.parse(fs.readFileSync(STOCK_META_FILE, "utf8"));
    }
    const screenerPath = path.join(DATA_DIR, "screener_data.json");
    if (fs.existsSync(screenerPath)) {
      const raw = JSON.parse(fs.readFileSync(screenerPath, "utf8"));
      return raw.stocks || [];
    }
  } catch (e) {}

  return [];
}

export async function saveStockMetaList(stocks) {
  if (!Array.isArray(stocks)) return [];

  // Filter out any stocks with marketCap < 5,000 Cr (5e10 INR) and deduplicate by symbol
  const dedupedMap = new Map();
  for (const s of stocks) {
    if (!s || !s.symbol) continue;
    const sym = String(s.symbol).trim().toUpperCase();
    const mcapInr = s.marketCap || s.indicators?.marketCap || (s.mcap ? s.mcap * 1e7 : 0);
    if (mcapInr < MIN_MARKET_CAP_INR) continue;
    if (!dedupedMap.has(sym)) {
      dedupedMap.set(sym, { ...s, symbol: sym });
    }
  }
  const filtered = Array.from(dedupedMap.values());

  // Keep structured schema with validated opportunity insights
  const minimalList = filtered.map((s) => {
    const ind = s.indicators || {};
    return {
      stockId: s.stockId || `NSE:${s.symbol}`,
      symbol: s.symbol,
      name: s.name || s.symbol,
      sector: s.sector || "Others",
      marketCap: s.marketCap || ind.marketCap || null,
      mcap: s.mcap || (s.marketCap ? Math.round(s.marketCap / 1e7) : null),
      price: s.price || ind.latestClose || null,
      changePercent:
        s.changePercent != null
          ? s.changePercent
          : ind.dailyChangePercent != null
            ? ind.dailyChangePercent
            : 0,
      monthlyChangePercent:
        s.monthlyChangePercent != null
          ? s.monthlyChangePercent
          : ind.monthlyChangePercent != null
            ? ind.monthlyChangePercent
            : 0,
      volume: s.volume || ind.volume || ind.latestVolume || 0,
      relVol: s.relVol != null ? s.relVol : ind.relVol || 1.0,
      pe: s.pe != null ? s.pe : ind.pe || null,
      setup: s.setup || null,
      actionableOpportunity: s.actionableOpportunity || null,
      confidence: s.confidence || null,
      seasonality: s.seasonality || null,
      catalyst: s.catalyst || null,
      conviction: s.conviction ?? null,
      convictionTier: s.convictionTier || null,
      gatePassed: Boolean(s.gatePassed),
      paceType: s.paceType || null,
      paceLabel: s.paceLabel || null,
      paceGuidance: s.paceGuidance || null,
      entryAnalysis: s.entryAnalysis || null,
      tradePlan: s.tradePlan || null,
      buyFactors: Array.isArray(s.buyFactors) ? s.buyFactors : [],
      riskFlags: Array.isArray(s.riskFlags) ? s.riskFlags : [],
      indicators: {
        latestClose: ind.latestClose || s.price || null,
        dailyChangePercent:
          ind.dailyChangePercent != null
            ? ind.dailyChangePercent
            : s.changePercent,
        monthlyChangePercent:
          ind.monthlyChangePercent != null
            ? ind.monthlyChangePercent
            : s.monthlyChangePercent,
        relVol: ind.relVol || s.relVol || 1.0,
        weeklySMA20: ind.weeklySMA20 || null,
        weeklyRSI: ind.weeklyRSI || null,
        smaDeviation: ind.smaDeviation || null,
        marketCap: ind.marketCap || s.marketCap || null,
        volume: ind.volume || s.volume || null,
        pe: ind.pe || s.pe || null,
      },
    };
  });

  if (minimalList.length < 50) {
    console.warn(`⚠️ Skipping destructive stock save: only ${minimalList.length} qualified stocks (< 50).`);
    return minimalList;
  }

  if (isMongoConnected && mongoDb) {
    try {
      const col = mongoDb.collection("stocks");
      await col.deleteMany({});
      await col.insertMany(minimalList);
    } catch (e) {
      console.error("Mongo saveStockMetaList error:", e.message);
    }
  }

  try {
    ensureDataDir();
    fs.writeFileSync(STOCK_META_FILE, JSON.stringify(minimalList, null, 2));
  } catch (e) {}

  // Automatically prune compact candle storage to match only the qualified >= 1,000 Cr stocks
  try {
    await pruneDisqualifiedCandles(minimalList.map((s) => s.symbol));
  } catch (e) {}

  return minimalList;
}

const ANALYTICS_FILE = path.join(DATA_DIR, "stock_analytics.json");

export async function saveStockAnalyticsList(analyticsList = []) {
  const valid = analyticsList.filter((a) => a && a.symbol);
  if (valid.length === 0) return 0;

  if (isMongoConnected && mongoDb) {
    try {
      const col = mongoDb.collection("stock_analytics");
      const ops = valid.map((doc) => ({
        updateOne: {
          filter: { symbol: doc.symbol },
          update: { $set: doc },
          upsert: true,
        },
      }));
      await col.bulkWrite(ops, { ordered: false });
      return valid.length;
    } catch (e) {
      console.error("Mongo saveStockAnalyticsList error:", e.message);
    }
  }

  try {
    ensureDataDir();
    const map = {};
    valid.forEach((doc) => {
      map[doc.symbol] = doc;
    });
    fs.writeFileSync(ANALYTICS_FILE, JSON.stringify(map, null, 2));
  } catch (e) {}
  return valid.length;
}

export async function getStockAnalytics(symbol) {
  const clean = String(symbol || "").trim().toUpperCase();
  if (!clean) return null;

  if (isMongoConnected && mongoDb) {
    try {
      const doc = await mongoDb.collection("stock_analytics").findOne({ symbol: clean });
      if (doc) return doc;
    } catch (e) {
      console.error("Mongo getStockAnalytics error:", e.message);
    }
  }

  try {
    if (fs.existsSync(ANALYTICS_FILE)) {
      const map = JSON.parse(fs.readFileSync(ANALYTICS_FILE, "utf8"));
      if (map[clean]) return map[clean];
    }
  } catch (e) {}
  return null;
}

export async function logHighConvictionSignals(analyticsList = []) {
  if (!isMongoConnected || !mongoDb) return 0;
  const today = new Date().toISOString().split("T")[0];
  const highSignals = analyticsList.filter((a) => a && a.symbol && Number(a.conviction) >= 7.0);
  if (highSignals.length === 0) return 0;

  try {
    const col = mongoDb.collection("signal_history");
    const ops = highSignals.map((a) => ({
      updateOne: {
        filter: { date: today, symbol: a.symbol },
        update: {
          $setOnInsert: {
            date: today,
            symbol: a.symbol,
            stockId: a.stockId || `NSE:${a.symbol}`,
            setupType: a.setupType,
            conviction: a.conviction,
            paceType: a.paceProfile?.paceType || null,
            entryPrice: a.tradePlan?.entryPrice || null,
            targetPrice: a.tradePlan?.targetPrice || null,
            stopLoss: a.tradePlan?.stopLoss || null,
            medianDaysToTarget: a.tradePlan?.medianDaysToTarget || null,
            calibratedWinRate: a.tradePlan?.calibratedWinRate || null,
            createdAt: new Date().toISOString(),
          },
        },
        upsert: true,
      },
    }));
    await col.bulkWrite(ops, { ordered: false });
    return highSignals.length;
  } catch (e) {
    console.error("Mongo logHighConvictionSignals error:", e.message);
    return 0;
  }
}

export async function savePredictions(predictions = []) {
  if (!isMongoConnected || !mongoDb) return 0;
  const valid = predictions.filter((p) => p && p.symbol && p.baseDate);
  if (valid.length === 0) return 0;

  try {
    const col = mongoDb.collection("predictions");
    const ops = valid.map((p) => ({
      updateOne: {
        filter: { symbol: p.symbol, baseDate: p.baseDate },
        update: { $setOnInsert: p },
        upsert: true,
      },
    }));
    await col.bulkWrite(ops, { ordered: false });
    return valid.length;
  } catch (e) {
    console.error("Mongo savePredictions error:", e.message);
    return 0;
  }
}

export async function getPredictionsBySymbols(symbols = [], limit = 60) {
  if (!isMongoConnected || !mongoDb) return [];
  const clean = symbols.map((s) => String(s || "").trim().toUpperCase().replace(/^NSE:/, "")).filter(Boolean);
  if (clean.length === 0) return [];
  try {
    return await mongoDb
      .collection("predictions")
      .find({ symbol: { $in: clean } })
      .sort({ baseDate: -1, createdAt: -1 })
      .limit(limit)
      .toArray();
  } catch (e) {
    console.error("Mongo getPredictionsBySymbols error:", e.message);
    return [];
  }
}

export async function getPendingPredictions(symbols = null) {
  if (!isMongoConnected || !mongoDb) return [];
  try {
    const query = { status: "PENDING" };
    if (Array.isArray(symbols) && symbols.length > 0) {
      query.symbol = { $in: symbols.map((s) => String(s || "").trim().toUpperCase().replace(/^NSE:/, "")) };
    }
    return await mongoDb.collection("predictions").find(query).toArray();
  } catch (e) {
    console.error("Mongo getPendingPredictions error:", e.message);
    return [];
  }
}

export async function markPredictionVerified(symbol, baseDate, updateObj) {
  if (!isMongoConnected || !mongoDb || !updateObj) return false;
  try {
    await mongoDb.collection("predictions").updateOne(
      { symbol, baseDate },
      { $set: updateObj }
    );
    return true;
  } catch (e) {
    console.error("Mongo markPredictionVerified error:", e.message);
    return false;
  }
}

export default {
  MIN_MARKET_CAP_CR,
  MIN_MARKET_CAP_INR,
  initDB,
  isConnected,
  getMongoDb,
  getDBStatus,
  getMetadata,
  saveMetadata,
  getAllCompactCandles,
  getCompactCandles,
  saveCompactCandles,
  compressCandles,
  getStockMetaList,
  saveStockMetaList,
  saveStockAnalyticsList,
  getStockAnalytics,
  logHighConvictionSignals,
  savePredictions,
  getPredictionsBySymbols,
  getPendingPredictions,
  markPredictionVerified,
};
