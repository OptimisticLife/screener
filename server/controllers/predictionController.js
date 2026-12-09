import db from '../db/index.js';
import {
  evaluatePredictionOutcome,
  generateNextDayPrediction
} from '../analysis/predictionEngine.js';

/**
 * Verifies any pending predictions and generates next-day predictions for given symbols.
 */
export async function runPredictionsForSymbols(symbols = []) {
  const cleanSyms = Array.from(
    new Set(
      symbols
        .map((s) => String(s || '').trim().toUpperCase().replace(/^NSE:/, ''))
        .filter(Boolean)
    )
  );
  if (cleanSyms.length === 0) return { verifiedCount: 0, createdCount: 0 };

  const [metaList, pendingList] = await Promise.all([
    db.getStockMetaList(),
    db.getPendingPredictions(cleanSyms)
  ]);
  const metaMap = new Map(metaList.map((s) => [s.symbol, s]));

  // 1. Verify pending predictions whenever a newer trading candle exists
  let verifiedCount = 0;
  for (const pred of pendingList) {
    const candles = await db.getCompactCandles(pred.symbol);
    const evalResult = evaluatePredictionOutcome(pred, candles);
    if (evalResult) {
      await db.markPredictionVerified(pred.symbol, pred.baseDate, evalResult);
      verifiedCount++;
    }
  }

  // 2. Generate next-day predictions from latest candles (upserts by symbol+baseDate)
  const newPredictions = [];
  for (const sym of cleanSyms) {
    const candles = await db.getCompactCandles(sym);
    const meta = metaMap.get(sym) || { symbol: sym, name: sym };
    const pred = generateNextDayPrediction(meta, candles);
    if (pred) newPredictions.push(pred);
  }

  const createdCount = await db.savePredictions(newPredictions);
  return { verifiedCount, createdCount };
}

/**
 * Runs after 3:45 PM IST post-market refresh across all users' watchlists.
 */
export async function runPostMarketWatchlistPredictions() {
  const mongoDb = db.getMongoDb();
  if (!mongoDb) return { verifiedCount: 0, createdCount: 0 };

  const users = await mongoDb
    .collection('users')
    .find({ watchlistIds: { $exists: true, $ne: [] } }, { projection: { watchlistIds: 1 } })
    .toArray();

  const allSyms = [];
  for (const u of users) {
    if (Array.isArray(u.watchlistIds)) allSyms.push(...u.watchlistIds);
  }
  return await runPredictionsForSymbols(allSyms);
}

function buildScoreboard(allPreds = []) {
  const verified = allPreds.filter((p) => p.status === 'VERIFIED' && p.verification);
  const pending = allPreds.filter((p) => p.status === 'PENDING');

  let directionHits = 0;
  let bandHits = 0;
  let totalPoints = 0;

  for (const p of verified) {
    if (p.verification.directionHit) directionHits++;
    if (p.verification.bandHit) bandHits++;
    totalPoints += Number(p.verification.pointsEarned || 0);
  }

  const maxPoints = verified.length * 2;
  const accuracyPct = maxPoints > 0 ? Math.round((totalPoints / maxPoints) * 100) : 0;

  // Latest prediction per symbol (for active Watchlist view)
  const latestBySymbol = new Map();
  for (const p of allPreds) {
    if (!latestBySymbol.has(p.symbol)) {
      latestBySymbol.set(p.symbol, p);
    }
  }

  return {
    latest: Array.from(latestBySymbol.values()),
    history: verified.slice(0, 30),
    stats: {
      total: allPreds.length,
      pendingCount: pending.length,
      verifiedCount: verified.length,
      directionHits,
      bandHits,
      totalPoints,
      maxPoints,
      accuracyPct
    }
  };
}

export async function getWatchlistPredictions(req, res) {
  try {
    const watchlistIds = Array.isArray(req.user?.watchlistIds) ? req.user.watchlistIds : [];
    const symbols = watchlistIds.map((id) => String(id).replace(/^NSE:/, '').toUpperCase());
    if (symbols.length === 0) {
      return res.json({
        latest: [],
        history: [],
        stats: {
          total: 0,
          pendingCount: 0,
          verifiedCount: 0,
          directionHits: 0,
          bandHits: 0,
          totalPoints: 0,
          maxPoints: 0,
          accuracyPct: 0
        }
      });
    }

    // Verify any pending predictions + generate missing ones seamlessly
    await runPredictionsForSymbols(symbols);
    const preds = await db.getPredictionsBySymbols(symbols, 120);
    return res.json(buildScoreboard(preds));
  } catch (err) {
    console.error('getWatchlistPredictions error:', err.message);
    res.status(500).json({ error: 'Could not load watchlist predictions.' });
  }
}

export async function runWatchlistPredictions(req, res) {
  try {
    const watchlistIds = Array.isArray(req.user?.watchlistIds) ? req.user.watchlistIds : [];
    const symbols = watchlistIds.map((id) => String(id).replace(/^NSE:/, '').toUpperCase());
    const result = await runPredictionsForSymbols(symbols);
    const preds = await db.getPredictionsBySymbols(symbols, 120);
    return res.json({
      ...buildScoreboard(preds),
      runSummary: result
    });
  } catch (err) {
    console.error('runWatchlistPredictions error:', err.message);
    res.status(500).json({ error: 'Could not run watchlist predictions.' });
  }
}

export async function getStockPrediction(req, res) {
  try {
    const sym = String(req.params.symbol || '').trim().toUpperCase().replace(/\.NS$/, '');
    if (!sym) return res.status(400).json({ error: 'Symbol is required.' });
    await runPredictionsForSymbols([sym]);
    const preds = await db.getPredictionsBySymbols([sym], 20);
    return res.json(buildScoreboard(preds));
  } catch (err) {
    console.error('getStockPrediction error:', err.message);
    res.status(500).json({ error: 'Could not load stock prediction.' });
  }
}
