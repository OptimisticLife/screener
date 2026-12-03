/**
 * fetch_data.js — Main data fetcher and indicator calculator
 *
 * Usage:
 *   node scripts/fetch_data.js            # Full fetch for all Nifty 500 stocks
 *   node scripts/fetch_data.js --dry-run  # Test with first 10 stocks only
 *   node scripts/fetch_data.js --resume   # Skip stocks already in output file
 *
 * Fetches weekly (2yr) and monthly (5yr) OHLC candles from Upstox,
 * computes ADX(14), RSI(14), SMA(20w), SMA(10m), and weak-trend scoring.
 * Saves results to data/screener_data.json.
 */

import 'dotenv/config';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const TOKEN_PATH = path.join(DATA_DIR, 'token.json');
const NIFTY500_PATH = path.join(DATA_DIR, 'nifty500.json');
const OUTPUT_PATH = path.join(DATA_DIR, 'screener_data.json');
const LAST_UPDATED_PATH = path.join(DATA_DIR, 'last_updated.json');

const isDryRun = process.argv.includes('--dry-run');
const isResume = process.argv.includes('--resume');

const HTTP_TIMEOUT_MS = 15_000;
const CANDLE_FETCH_DELAY_MS = 100;
const RATE_LIMIT_RETRY_MS = 3_000;
const FETCH_CONCURRENCY = 5;
const DRY_RUN_STOCK_LIMIT = 10;
const INDICATOR_PERIOD = 14;
const WEEKLY_SMA_PERIOD = 20;
const MONTHLY_SMA_PERIOD = 10;
const BOLLINGER_PERIOD = 20;
const VOLUME_AVG_WEEKS = 4;
const PROGRESS_BAR_WIDTH = 50;

const HTTP_STATUS_UNAUTHORIZED = 401;
const HTTP_STATUS_TOO_MANY_REQUESTS = 429;

const TREND_BIAS_DI_GAP = 5;
const DOWNTREND_RSI_MAX = 50;
const DOWNTREND_ADX_MIN = 20;
const DOWNTREND_CONDITION_COUNT = 4;

const YEARS_WEEKLY_HISTORY = 2;
const YEARS_MONTHLY_HISTORY = 5;

// Configurable weak-trend thresholds (exposed in the UI via output.thresholds)
const DEFAULTS = {
  weeklyAdxThreshold: 25,
  monthlyAdxThreshold: 25,
  rsiMin: 40,
  rsiMax: 60,
  smaDeviationPct: 5,
  weakScoreThreshold: 2,
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function loadToken() {
  if (!fs.existsSync(TOKEN_PATH)) {
    console.error('\n❌  No token found. Run: node scripts/auth.js\n');
    process.exit(1);
  }

  let tokenData;
  try {
    tokenData = JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf8'));
  } catch (err) {
    console.error('\n❌  Invalid token file. Run: node scripts/auth.js\n');
    console.error(`   ${err.message}\n`);
    process.exit(1);
  }

  const expiresAt = new Date(tokenData.expires_at);

  if (expiresAt < new Date()) {
    console.error(`\n❌  Token expired at ${expiresAt.toLocaleString()}`);
    console.error('   Run: node scripts/auth.js\n');
    process.exit(1);
  }

  console.log(`   ✅ Token valid until: ${expiresAt.toLocaleString()}`);
  return tokenData.access_token;
}

async function fetchCandles(instrumentKey, interval, fromDate, toDate, token) {
  const url = `https://api.upstox.com/v2/historical-candle/${encodeURIComponent(instrumentKey)}/${interval}/${toDate}/${fromDate}`;
  const response = await axios.get(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    timeout: HTTP_TIMEOUT_MS,
  });

  return response.data?.data?.candles ?? [];
}

function wilderSmooth(arr, period) {
  let sum = arr.slice(0, period).reduce((a, b) => a + b, 0);
  const result = [sum];
  for (let i = period; i < arr.length; i++) {
    sum = sum - sum / period + arr[i];
    result.push(sum);
  }
  return result;
}

function sma(values, period) {
  if (values.length < period) return null;
  const slice = values.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
}

function rsi(closes, period = INDICATOR_PERIOD) {
  if (closes.length < period + 1) return null;
  const changes = closes.slice(1).map((c, i) => c - closes[i]);
  const recent = changes.slice(-period);
  const gains = recent.map((c) => (c > 0 ? c : 0));
  const losses = recent.map((c) => (c < 0 ? -c : 0));
  const avgGain = gains.reduce((a, b) => a + b, 0) / period;
  const avgLoss = losses.reduce((a, b) => a + b, 0) / period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return parseFloat((100 - 100 / (1 + rs)).toFixed(2));
}

function adx(highs, lows, closes, period = INDICATOR_PERIOD) {
  const minLen = period * 2 + 1;
  if (highs.length < minLen) return null;

  const trueRange = [];
  const plusDM = [];
  const minusDM = [];

  for (let i = 1; i < highs.length; i++) {
    const highDiff = highs[i] - highs[i - 1];
    const lowDiff = lows[i - 1] - lows[i];
    const tr = Math.max(
      highs[i] - lows[i],
      Math.abs(highs[i] - closes[i - 1]),
      Math.abs(lows[i] - closes[i - 1])
    );
    trueRange.push(tr);
    plusDM.push(highDiff > lowDiff && highDiff > 0 ? highDiff : 0);
    minusDM.push(lowDiff > highDiff && lowDiff > 0 ? lowDiff : 0);
  }

  const smoothTR = wilderSmooth(trueRange, period);
  const smoothPlusDM = wilderSmooth(plusDM, period);
  const smoothMinusDM = wilderSmooth(minusDM, period);

  const diPlus = smoothPlusDM.map((v, i) => (smoothTR[i] === 0 ? 0 : (v / smoothTR[i]) * 100));
  const diMinus = smoothMinusDM.map((v, i) => (smoothTR[i] === 0 ? 0 : (v / smoothTR[i]) * 100));

  const dx = diPlus.map((p, i) => {
    const sum = p + diMinus[i];
    return sum === 0 ? 0 : (Math.abs(p - diMinus[i]) / sum) * 100;
  });

  const smoothDX = wilderSmooth(dx, period);
  const lastADX = smoothDX[smoothDX.length - 1];
  const lastDIPlus = diPlus[diPlus.length - 1];
  const lastDIMinus = diMinus[diMinus.length - 1];

  return {
    adx: parseFloat(lastADX.toFixed(2)),
    diPlus: parseFloat(lastDIPlus.toFixed(2)),
    diMinus: parseFloat(lastDIMinus.toFixed(2)),
  };
}

function bollingerWidth(closes, period = BOLLINGER_PERIOD) {
  if (closes.length < period) return null;
  const slice = closes.slice(-period);
  const mean = slice.reduce((a, b) => a + b, 0) / period;
  const std = Math.sqrt(slice.reduce((a, b) => a + (b - mean) ** 2, 0) / period);
  return mean > 0 ? parseFloat(((std * 2) / mean * 100).toFixed(2)) : null;
}

function parseCandles(rawCandles) {
  const sorted = [...rawCandles].reverse();
  return {
    timestamps: sorted.map((c) => c[0]),
    opens: sorted.map((c) => c[1]),
    highs: sorted.map((c) => c[2]),
    lows: sorted.map((c) => c[3]),
    closes: sorted.map((c) => c[4]),
    volumes: sorted.map((c) => c[5]),
  };
}

function computeIndicators(weeklyCandles, monthlyCandles) {
  const weekly = parseCandles(weeklyCandles);
  const monthly = parseCandles(monthlyCandles);

  const weeklyClose = weekly.closes;
  const monthlyClose = monthly.closes;

  const weeklyRSI = rsi(weeklyClose, INDICATOR_PERIOD);
  const weeklyADXResult = adx(weekly.highs, weekly.lows, weekly.closes, INDICATOR_PERIOD);
  const weeklyADX = weeklyADXResult?.adx ?? null;
  const weeklyDIPlus = weeklyADXResult?.diPlus ?? null;
  const weeklyDIMinus = weeklyADXResult?.diMinus ?? null;
  const weeklySMA20 = sma(weeklyClose, WEEKLY_SMA_PERIOD);
  const latestClose = weeklyClose[weeklyClose.length - 1] ?? null;
  const smaDeviation = weeklySMA20 && latestClose
    ? parseFloat((((latestClose - weeklySMA20) / weeklySMA20) * 100).toFixed(2))
    : null;
  const bbWidth = bollingerWidth(weeklyClose, BOLLINGER_PERIOD);

  const monthlyADXResult = adx(monthly.highs, monthly.lows, monthly.closes, INDICATOR_PERIOD);
  const monthlyADX = monthlyADXResult?.adx ?? null;
  const monthlySMA10 = sma(monthlyClose, MONTHLY_SMA_PERIOD);
  const monthlyRSI = rsi(monthlyClose, INDICATOR_PERIOD);

  const conditions = {
    diCross: weeklyDIMinus !== null && weeklyDIPlus !== null && weeklyDIMinus > weeklyDIPlus,
    belowSMA: smaDeviation !== null && smaDeviation < 0,
    rsiWeak: weeklyRSI !== null && weeklyRSI < DOWNTREND_RSI_MAX,
    adxValid: weeklyADX !== null && weeklyADX > DOWNTREND_ADX_MIN,
  };

  const weakScore = Object.values(conditions).filter(Boolean).length;
  const isWeakTrend = weakScore === DOWNTREND_CONDITION_COUNT;

  let trendBias = 'neutral';
  if (weeklyDIPlus !== null && weeklyDIMinus !== null) {
    if (weeklyDIPlus > weeklyDIMinus + TREND_BIAS_DI_GAP) trendBias = 'bullish';
    else if (weeklyDIMinus > weeklyDIPlus + TREND_BIAS_DI_GAP) trendBias = 'bearish';
  }

  return {
    latestClose,
    weeklySMA20: weeklySMA20 ? parseFloat(weeklySMA20.toFixed(2)) : null,
    monthlySMA10: monthlySMA10 ? parseFloat(monthlySMA10.toFixed(2)) : null,
    smaDeviation,
    weeklyADX,
    weeklyDIPlus,
    weeklyDIMinus,
    weeklyRSI,
    bbWidth,
    monthlyADX,
    monthlyRSI,
    latestVolume: weekly.volumes[weekly.volumes.length - 1] ?? null,
    avgVolume4w: weekly.volumes.length >= VOLUME_AVG_WEEKS
      ? parseFloat((weekly.volumes.slice(-VOLUME_AVG_WEEKS).reduce((a, b) => a + b, 0) / VOLUME_AVG_WEEKS).toFixed(0))
      : null,
    weakScore,
    isWeakTrend,
    trendBias,
    conditions,
    weeklyBars: weeklyCandles.length,
    monthlyBars: monthlyCandles.length,
  };
}

function printProgress(current, total, symbol, status) {
  const pct = Math.round((current / total) * 100);
  const filled = Math.round(pct / 2);
  const bar = '█'.repeat(filled) + '░'.repeat(PROGRESS_BAR_WIDTH - filled);
  const msg = `   [${bar}] ${pct}% (${current}/${total}) ${symbol} ${status}`;
  process.stdout.write(`\r${msg.padEnd(120)}`);
}

function loadExistingBySymbol() {
  if (!isResume || !fs.existsSync(OUTPUT_PATH)) {
    return {};
  }

  try {
    const existing = JSON.parse(fs.readFileSync(OUTPUT_PATH, 'utf8'));
    const bySymbol = {};
    for (const s of existing.stocks ?? []) {
      if (s?.symbol) bySymbol[s.symbol] = s;
    }
    return bySymbol;
  } catch (err) {
    console.warn(`   ⚠️  Could not read existing output for resume: ${err.message}`);
    return {};
  }
}

function formatFetchError(err) {
  const status = err.response?.status;
  if (status === HTTP_STATUS_UNAUTHORIZED) return { status, message: 'token expired' };
  if (status === HTTP_STATUS_TOO_MANY_REQUESTS) return { status, message: 'rate limited' };
  return { status, message: err.message };
}

function saveOutput(results, successCount, errorCount, total, skippedCount = 0) {
  const output = {
    fetchedAt: new Date().toISOString(),
    totalStocks: total,
    successCount,
    errorCount,
    skippedCount,
    thresholds: DEFAULTS,
    stocks: results,
  };

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2));

  try {
    fs.writeFileSync(
      LAST_UPDATED_PATH,
      JSON.stringify(
        {
          lastUpdated: output.fetchedAt,
          totalStocks: total,
          successCount,
        },
        null,
        2
      )
    );
  } catch (err) {
    console.warn(`   ⚠️  Could not write last_updated.json: ${err.message}`);
  }

  const weakCount = results.filter((s) => s.indicators?.isWeakTrend).length;

  console.log(`   ✅  Done! Processed ${results.length} stocks`);
  console.log(`   📈  Success: ${successCount}  |  ❌ Errors: ${errorCount}  |  ⏩ Skipped: ${skippedCount}`);
  console.log(`   🎯  Weak trend stocks found: ${weakCount}`);
  console.log('\n   Output saved to: data/screener_data.json');
  console.log('   Open index.html in your browser to view results\n');
}

async function processStockTask(task, context) {
  const { stock, index } = task;
  const {
    token,
    fromWeekly,
    fromMonthly,
    toDate,
    existingBySymbol,
    results,
    stocks,
    queue,
  } = context;

  if (isResume && existingBySymbol[stock.symbol]) {
    results[index] = existingBySymbol[stock.symbol];
    context.skippedCount += 1;
    return;
  }

  printProgress(index + 1, stocks.length, stock.symbol, 'fetching...');

  try {
    const weeklyCandles = await fetchCandles(stock.instrument_key, 'week', fromWeekly, toDate, token);
    await sleep(CANDLE_FETCH_DELAY_MS);

    const monthlyCandles = await fetchCandles(stock.instrument_key, 'month', fromMonthly, toDate, token);
    await sleep(CANDLE_FETCH_DELAY_MS);

    if (weeklyCandles.length === 0 && monthlyCandles.length === 0) {
      printProgress(index + 1, stocks.length, stock.symbol, '⚠ no data');
      results[index] = { ...stock, error: 'no_data', indicators: null };
      context.errorCount += 1;
      return;
    }

    const indicators = computeIndicators(weeklyCandles, monthlyCandles);

    results[index] = {
      symbol: stock.symbol,
      name: stock.name,
      instrument_key: stock.instrument_key,
      isin: stock.isin ?? '',
      indicators,
      weeklyCandles,
      monthlyCandles,
    };

    context.successCount += 1;
    printProgress(
      index + 1,
      stocks.length,
      stock.symbol,
      `✓ ADX=${indicators.weeklyADX} RSI=${indicators.weeklyRSI}`
    );
  } catch (err) {
    const { status, message } = formatFetchError(err);

    if (status === HTTP_STATUS_UNAUTHORIZED) {
      process.stdout.write('\n');
      console.error('\n❌  Token expired mid-run. Saving progress...');
      const currentResults = results.filter((r) => r !== undefined);
      saveOutput(currentResults, context.successCount, context.errorCount, stocks.length, context.skippedCount);
      process.exit(1);
    }

    if (status === HTTP_STATUS_TOO_MANY_REQUESTS) {
      queue.unshift(task);
      process.stdout.write('\n');
      console.warn('   ⚠️  Rate limited — waiting 3 seconds before retry...');
      await sleep(RATE_LIMIT_RETRY_MS);
      return;
    }

    printProgress(index + 1, stocks.length, stock.symbol, `✗ ${message}`);
    results[index] = { ...stock, error: message, indicators: null };
    context.errorCount += 1;
  }
}

async function worker(context) {
  while (context.queue.length > 0) {
    const task = context.queue.shift();
    if (!task) continue;
    await processStockTask(task, context);
  }
}

async function main() {
  console.log('\n📊  Nifty 500 Weak Trend Screener — Data Fetcher\n');

  if (isDryRun) {
    console.log(`   🧪  DRY RUN MODE — processing first ${DRY_RUN_STOCK_LIMIT} stocks only\n`);
  }
  if (isResume) console.log('   ⏩  RESUME MODE — skipping already-fetched stocks\n');

  const token = loadToken();
  console.log('');

  if (!fs.existsSync(NIFTY500_PATH)) {
    console.error(`❌  ${NIFTY500_PATH} not found.`);
    console.error('   Run: node scripts/build_instruments.js\n');
    process.exit(1);
  }

  let stocks;
  try {
    stocks = JSON.parse(fs.readFileSync(NIFTY500_PATH, 'utf8'));
  } catch (err) {
    console.error(`❌  Failed to read ${NIFTY500_PATH}: ${err.message}\n`);
    process.exit(1);
  }

  if (isDryRun) {
    stocks = stocks.slice(0, DRY_RUN_STOCK_LIMIT);
  }

  console.log(`   📋  Loaded ${stocks.length} stocks\n`);

  const existingBySymbol = loadExistingBySymbol();
  const existingCount = Object.keys(existingBySymbol).length;
  if (existingCount > 0) {
    console.log(`   ⏩  Found ${existingCount} existing entries\n`);
  }

  const today = new Date();
  const toDate = today.toISOString().split('T')[0];

  const fromWeeklyDate = new Date(today);
  fromWeeklyDate.setFullYear(fromWeeklyDate.getFullYear() - YEARS_WEEKLY_HISTORY);
  const fromWeekly = fromWeeklyDate.toISOString().split('T')[0];

  const fromMonthlyDate = new Date(today);
  fromMonthlyDate.setFullYear(fromMonthlyDate.getFullYear() - YEARS_MONTHLY_HISTORY);
  const fromMonthly = fromMonthlyDate.toISOString().split('T')[0];

  console.log(`   ⏱️   Fetching data with concurrency of ${FETCH_CONCURRENCY}...\n`);

  const context = {
    token,
    fromWeekly,
    fromMonthly,
    toDate,
    existingBySymbol,
    stocks,
    results: new Array(stocks.length),
    queue: stocks.map((stock, index) => ({ stock, index })),
    successCount: 0,
    errorCount: 0,
    skippedCount: 0,
  };

  const workers = Array.from({ length: FETCH_CONCURRENCY }, () => worker(context));
  await Promise.all(workers);

  process.stdout.write('\n\n');
  saveOutput(context.results, context.successCount, context.errorCount, stocks.length, context.skippedCount);
}

main().catch((err) => {
  console.error('\n❌  Fatal error:', err.message);
  process.exit(1);
});
