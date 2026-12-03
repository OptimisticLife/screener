/**
 * scripts/migrate_to_db.js
 * Migrates existing data from monolithic screener_data.json into the new
 * high-performance compact database system (MongoDB / local storage).
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import db from '../db/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');
const SCREENER_PATH = path.join(DATA_DIR, 'screener_data.json');

function analyzeBreakout(s) {
  const daily = s.dailyCandles || [];
  if (daily.length < 15) return null;
  const current = daily[daily.length - 1];
  const curClose = current[4];
  const window = daily.slice(-25, -1);
  if (window.length < 10) return null;

  const resistanceHigh = Math.max(...window.map((c) => c[2]));
  const relVol = s.indicators?.relVol || 1;
  const chgDaily = s.indicators?.dailyChangePercent || 0;

  const isBreaking = curClose >= resistanceHigh * 0.995 && (relVol >= 1.15 || chgDaily > 1.5);
  if (!isBreaking) return null;

  const entry = Math.max(curClose, resistanceHigh);
  const target = entry * 1.06;
  const stopLoss = entry * 0.975;
  const rr = (target - entry) / (entry - stopLoss);

  return {
    type: 'breakout',
    name: 'Resistance Breakout',
    ceiling: resistanceHigh,
    relVol: relVol,
    entry: entry,
    target: target,
    targetPct: 6.0,
    stopLoss: stopLoss,
    stopPct: 2.5,
    rr: rr.toFixed(1),
    curClose: curClose,
    reason: `Breaking ₹${resistanceHigh.toFixed(2)} 20D ceiling with ${relVol.toFixed(1)}x vol surge`,
    plainText: `Stock is breaking above its 20-day ceiling (₹${resistanceHigh.toFixed(2)}) on expanding volume (${relVol.toFixed(1)}x). Target +6% (₹${target.toFixed(2)}) within 3–10 days with a tight 2.5% stop loss (₹${stopLoss.toFixed(2)}).`
  };
}

function analyzeDipReversal(s) {
  const daily = s.dailyCandles || [];
  if (daily.length < 15) return null;
  const current = daily[daily.length - 1];
  const curOpen = current[1];
  const curClose = current[4];

  const lookback = daily.slice(-14);
  const highest = Math.max(...lookback.map((c) => c[2]));
  const lowest = Math.min(...lookback.map((c) => c[3]));

  const pullbackPct = ((curClose - highest) / highest) * 100;
  const bounceFromLow = ((curClose - lowest) / (lowest || 1)) * 100;

  const ind = s.indicators || {};
  const weeklyRSI = ind.weeklyRSI != null ? ind.weeklyRSI : 50;
  const smaDev = ind.smaDeviation != null ? ind.smaDeviation : 0;

  if (
    pullbackPct <= -7.0 &&
    pullbackPct >= -25.0 &&
    curClose > curOpen &&
    bounceFromLow >= 1.2 &&
    weeklyRSI >= 40 &&
    smaDev >= -14
  ) {
    const entry = curClose;
    const target = entry * 1.065;
    const stopLoss = entry * 0.975;
    const rr = (target - entry) / (entry - stopLoss);

    return {
      type: 'reversal',
      name: '7%+ Dip Reversal',
      pullbackPct: pullbackPct,
      bounceFromLow: bounceFromLow,
      entry: entry,
      target: target,
      targetPct: 6.5,
      stopLoss: stopLoss,
      stopPct: 2.5,
      rr: rr.toFixed(1),
      curClose: curClose,
      reason: `${pullbackPct.toFixed(1)}% dip, green reversal (+${bounceFromLow.toFixed(1)}% bounce off trough)`,
      plainText: `Stock dropped ${Math.abs(pullbackPct).toFixed(1)}% from peak and is printing a green reversal candle bouncing off support (+${bounceFromLow.toFixed(1)}%). Target +6.5% rebound (₹${target.toFixed(2)}).`
    };
  }
  return null;
}

function baselineSetup(s) {
  const p = s.indicators?.latestClose || s.price || 100;
  return {
    type: 'watchlist',
    name: 'Watchlist Setup',
    entry: p,
    target: p * 1.06,
    targetPct: 6.0,
    stopLoss: p * 0.975,
    stopPct: 2.5,
    rr: '2.4',
    curClose: p,
    reason: 'Standard 6% swing target with 2.5% stop loss',
    plainText: `Standard swing profile for ${s.symbol}. Target +6% (₹${(p * 1.06).toFixed(2)}) with 2.5% risk limit (₹${(p * 0.975).toFixed(2)}).`
  };
}

async function migrate() {
  console.log('🔄 Initializing Database Layer...');
  await db.initDB();
  const status = await db.getDBStatus();
  console.log(`📌 Storage Engine: ${status.type} (${status.uri})`);
  console.log(`⏱️ Retention Horizon: ${status.retentionHorizon}\n`);

  if (!fs.existsSync(SCREENER_PATH)) {
    console.log('⚠️ screener_data.json not found. Run fetch script first.');
    return;
  }

  console.log('📖 Reading screener_data.json...');
  const rawData = JSON.parse(fs.readFileSync(SCREENER_PATH, 'utf8'));
  const rawStocks = rawData.stocks || [];
  console.log(`📊 Found ${rawStocks.length} total stocks in screener_data.json.`);

  // Filter: Keep only companies with Market Capitalization >= 1,000 Crore (1e10 INR)
  const MIN_MCAP_INR = 1000 * 1e7;
  const filteredStocks = rawStocks.filter((s) => {
    const mcap = s.indicators?.marketCap || s.marketCap || 0;
    return mcap >= MIN_MCAP_INR;
  });
  console.log(`💎 Filtered to ${filteredStocks.length} stocks with Market Cap >= ₹1,000 Cr (excluded ${rawStocks.length - filteredStocks.length} sub-1000Cr stocks).`);

  const stockMetaList = [];
  let candleCount = 0;
  let breakoutCount = 0;
  let reversalCount = 0;

  for (const s of filteredStocks) {
    // Determine historical candle series (prefer dailyCandles, fallback to weeklyCandles)
    const candlesToUse = (s.dailyCandles && s.dailyCandles.length >= 10)
      ? s.dailyCandles
      : (s.weeklyCandles || []);

    if (candlesToUse.length > 0) {
      // Saves compact candle array pruned to 1 Year (max 250 trading days)
      await db.saveCompactCandles(s.symbol, candlesToUse);
      candleCount++;
    }

    const bSetup = analyzeBreakout(s);
    const rSetup = analyzeDipReversal(s);
    const setup = bSetup || rSetup || baselineSetup(s);

    if (setup.type === 'breakout') breakoutCount++;
    if (setup.type === 'reversal') reversalCount++;

    const ind = s.indicators || {};
    // Restricted, ultra-minimal schema for the lightweight table
    stockMetaList.push({
      symbol: s.symbol,
      name: s.name,
      sector: s.sector || 'Others',
      marketCap: ind.marketCap || s.marketCap || null,
      setup,
      indicators: {
        latestClose: ind.latestClose || s.price || null,
        dailyChangePercent: ind.dailyChangePercent != null ? ind.dailyChangePercent : null,
        relVol: ind.relVol || 1,
        weeklySMA20: ind.weeklySMA20 || null,
        weeklyRSI: ind.weeklyRSI || null,
        smaDeviation: ind.smaDeviation || null,
        marketCap: ind.marketCap || s.marketCap || null,
      }
    });
  }

  console.log(`💾 Saving minimal lightweight stock table (${stockMetaList.length} stocks)...`);
  console.log(`   🎯 Detected setups: ${breakoutCount} Breakouts | ${reversalCount} Dip Reversals`);
  await db.saveStockMetaList(stockMetaList);

  console.log(`💼 Ensuring user's portfolio holdings are seeded...`);
  const portfolio = await db.getPortfolio();

  const finalStatus = await db.getDBStatus();
  console.log('\n✅ Migration Completed Successfully!');
  console.log(`   • Stocks Indexed: ${finalStatus.counts.stocks}`);
  console.log(`   • Symbols with Compact Candles: ${finalStatus.counts.candleSymbols}`);
  console.log(`   • Portfolio Holdings Tracked: ${finalStatus.counts.portfolio}`);
  console.log(`   • Database Type: ${finalStatus.type}`);
  process.exit(0);
}

migrate().catch((err) => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
