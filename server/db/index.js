/**
 * db/index.js — Next-Level Data Layer
 * Supports MongoDB (Local or Atlas) with a seamless, resilient local fallback.
 * Stores 1–2 years of compact historical candles (date, high, low, close, volume)
 * and permanent portfolio management.
 */

import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { MongoClient } from "mongodb";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, "..", "data");

// Files for local persistence
const PORTFOLIO_FILE = path.join(DATA_DIR, "portfolio.json");
const COMPACT_CANDLES_FILE = path.join(DATA_DIR, "compact_candles.json");
const STOCK_META_FILE = path.join(DATA_DIR, "stock_meta.json");

// Retention horizon: Exactly 1 Year (~250 trading days)
export const MAX_CANDLE_RETENTION = 250;

// Market Capitalization Threshold: minimum 1,000 Crore (1e10 INR)
export const MIN_MARKET_CAP_CR = 1000;
export const MIN_MARKET_CAP_INR = MIN_MARKET_CAP_CR * 1e7;

// MongoDB Config
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/screener";
const DB_NAME = process.env.MONGODB_DB_NAME || "screener";

let mongoClient = null;
let mongoDb = null;
let isMongoConnected = false;
let connectionAttempted = false;

// Seed data from user's initial Groww holdings
const defaultGrowwHoldings = [
  {
    id: "groww_reliance",
    symbol: "RELIANCE",
    name: "Reliance Industries Ltd.",
    buyPrice: 1269.5,
    shares: 20,
    target: 1345.65,
    stopLoss: 1237.75,
    buyDate: "2026-09-01",
    status: "ACTIVE",
  },
  {
    id: "groww_netweb",
    symbol: "NETWEB",
    name: "Netweb Technologies India Ltd.",
    buyPrice: 5018.0,
    shares: 4,
    target: 5319.0,
    stopLoss: 4892.55,
    buyDate: "2026-09-05",
    status: "ACTIVE",
  },
  {
    id: "groww_lupin",
    symbol: "LUPIN",
    name: "Lupin Ltd.",
    buyPrice: 2357.03,
    shares: 12,
    target: 2498.45,
    stopLoss: 2298.1,
    buyDate: "2026-08-25",
    status: "ACTIVE",
  },
  {
    id: "groww_cupid",
    symbol: "CUPID",
    name: "Cupid Ltd.",
    buyPrice: 284.28,
    shares: 172,
    target: 301.3,
    stopLoss: 277.15,
    buyDate: "2026-09-08",
    status: "ACTIVE",
  },
  {
    id: "groww_adaniports",
    symbol: "ADANIPORTS",
    name: "Adani Ports & Special",
    buyPrice: 1773.5,
    shares: 10,
    target: 1879.9,
    stopLoss: 1729.15,
    buyDate: "2026-09-02",
    status: "ACTIVE",
  },
];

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

  // Try connecting to MongoDB with a short 2-second timeout
  try {
    mongoClient = new MongoClient(MONGODB_URI, {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
    });
    await mongoClient.connect();
    mongoDb = mongoClient.db(DB_NAME);
    isMongoConnected = true;

    // Create indexes for high-speed queries
    await mongoDb
      .collection("compact_candles")
      .createIndex({ symbol: 1 }, { unique: true });
    await mongoDb
      .collection("portfolio")
      .createIndex({ id: 1 }, { unique: true });
    await mongoDb
      .collection("stocks")
      .createIndex({ symbol: 1 }, { unique: true });

    console.log(
      `🍃 Connected to MongoDB: ${DB_NAME} (${MONGODB_URI.includes("@") ? "Cloud Atlas" : "Local"})`,
    );

    // If MongoDB portfolio is empty, seed with user's Groww holdings
    const portCount = await mongoDb.collection("portfolio").countDocuments();
    if (portCount === 0) {
      await mongoDb.collection("portfolio").insertMany(defaultGrowwHoldings);
      console.log(`💼 Seeded MongoDB portfolio with user's 5 Groww holdings.`);
    }
  } catch (err) {
    isMongoConnected = false;
    console.log(
      `📦 MongoDB unavailable (${err.message}). Using high-speed local storage in data/`,
    );

    console.log(
      `📦 MongoDB unavailable (${err.message}). Using high-speed local storage in server/data/`,
    );

    // Initialize local JSON files if missing
    if (!fs.existsSync(PORTFOLIO_FILE)) {
      fs.writeFileSync(
        PORTFOLIO_FILE,
        JSON.stringify(defaultGrowwHoldings, null, 2),
      );
    }
    if (!fs.existsSync(COMPACT_CANDLES_FILE)) {
      fs.writeFileSync(COMPACT_CANDLES_FILE, JSON.stringify({}, null, 2));
    }
  }

  return isMongoConnected;
}

// ── Status Report ─────────────────────────────────────────────────────────────
export async function getDBStatus() {
  let portfolioCount = 0;
  let candlesCount = 0;
  let stocksCount = 0;

  if (isMongoConnected && mongoDb) {
    try {
      portfolioCount = await mongoDb.collection("portfolio").countDocuments();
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
          portfolio: portfolioCount,
          candleSymbols: candlesCount,
          stocks: stocksCount,
        },
      };
    } catch (e) {}
  }

  // Fallback status
  try {
    if (fs.existsSync(PORTFOLIO_FILE)) {
      const p = JSON.parse(fs.readFileSync(PORTFOLIO_FILE, "utf8"));
      portfolioCount = Array.isArray(p) ? p.length : 0;
    }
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
    uri: "data/ directory",
    uri: "server/data/ directory",
    retentionHorizon: `${MAX_CANDLE_RETENTION} trading days (~1 Year) | Min MktCap: ₹1,000 Cr`,
    minMarketCapCr: MIN_MARKET_CAP_CR,
    counts: {
      portfolio: portfolioCount,
      candleSymbols: candlesCount,
      stocks: stocksCount,
    },
  };
}

// ── Portfolio Management ──────────────────────────────────────────────────────

export async function getPortfolio() {
  if (isMongoConnected && mongoDb) {
    try {
      const items = await mongoDb.collection("portfolio").find({}).toArray();
      return items.map(({ _id, ...rest }) => rest);
    } catch (e) {
      console.error("Mongo getPortfolio error:", e.message);
    }
  }

  // Local fallback
  try {
    if (fs.existsSync(PORTFOLIO_FILE)) {
      return JSON.parse(fs.readFileSync(PORTFOLIO_FILE, "utf8"));
    }
  } catch (e) {}
  return defaultGrowwHoldings;
}

export async function savePortfolio(trades) {
  if (!Array.isArray(trades)) throw new Error("Trades must be an array");

  if (isMongoConnected && mongoDb) {
    try {
      const col = mongoDb.collection("portfolio");
      await col.deleteMany({});
      if (trades.length > 0) {
        await col.insertMany(trades);
      }
    } catch (e) {
      console.error("Mongo savePortfolio error:", e.message);
    }
  }

  // Always keep local file updated as backup
  try {
    ensureDataDir();
    fs.writeFileSync(PORTFOLIO_FILE, JSON.stringify(trades, null, 2));
  } catch (e) {}

  return trades;
}

export async function addOrUpdateTrade(trade) {
  if (!trade || !trade.symbol)
    throw new Error("Valid trade object with symbol is required");
  const id = trade.id || `trade_${trade.symbol.toLowerCase()}_${Date.now()}`;
  const record = { ...trade, id, updatedAt: new Date().toISOString() };

  if (isMongoConnected && mongoDb) {
    try {
      await mongoDb
        .collection("portfolio")
        .updateOne({ id: record.id }, { $set: record }, { upsert: true });
    } catch (e) {
      console.error("Mongo addOrUpdateTrade error:", e.message);
    }
  }

  // Sync to local fallback
  try {
    const list = await getPortfolio();
    const idx = list.findIndex((t) => t.id === record.id);
    if (idx >= 0) {
      list[idx] = record;
    } else {
      list.push(record);
    }
    fs.writeFileSync(PORTFOLIO_FILE, JSON.stringify(list, null, 2));
  } catch (e) {}

  return record;
}

export async function deleteTrade(id) {
  if (!id) throw new Error("Trade ID is required");

  if (isMongoConnected && mongoDb) {
    try {
      await mongoDb.collection("portfolio").deleteOne({ id });
    } catch (e) {
      console.error("Mongo deleteTrade error:", e.message);
    }
  }

  try {
    const list = await getPortfolio();
    const filtered = list.filter((t) => t.id !== id);
    fs.writeFileSync(PORTFOLIO_FILE, JSON.stringify(filtered, null, 2));
  } catch (e) {}

  return { success: true, id };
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
  if (!Array.isArray(allowedSymbols)) return;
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

  // Filter out any stocks with marketCap < 1,000 Cr (1e10 INR)
  const filtered = stocks.filter((s) => {
    const mcap = s.marketCap || s.indicators?.marketCap || 0;
    return mcap >= MIN_MARKET_CAP_INR;
  });

  // Keep structured schema with validated opportunity insights
  const minimalList = filtered.map((s) => {
    const ind = s.indicators || {};
    return {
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

  if (isMongoConnected && mongoDb) {
    try {
      const col = mongoDb.collection("stocks");
      await col.deleteMany({});
      if (minimalList.length > 0) {
        await col.insertMany(minimalList);
      }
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

export default {
  initDB,
  getDBStatus,
  getPortfolio,
  savePortfolio,
  addOrUpdateTrade,
  deleteTrade,
  getCompactCandles,
  saveCompactCandles,
  compressCandles,
  getStockMetaList,
  saveStockMetaList,
};
