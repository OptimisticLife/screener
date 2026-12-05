import db from '../db/index.js';

/**
 * Minimal user watchlist controller — stores ONLY stockId strings (never full stock objects).
 */

export function getWatchlist(req, res) {
  const user = req.user;
  res.json({
    stockIds: Array.isArray(user.watchlistIds) ? user.watchlistIds : [],
    lists: Array.isArray(user.watchlistLists) ? user.watchlistLists : [],
    plans: user.watchlistPlans && typeof user.watchlistPlans === 'object' ? user.watchlistPlans : {}
  });
}

export async function toggleWatchlistStock(req, res) {
  try {
    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const stockId = String(req.body?.stockId || '').trim().toUpperCase();
    if (!stockId) return res.status(400).json({ error: 'stockId is required.' });

    // Validate stockId exists in stocks collection
    const stockDoc = await mongoDb.collection('stocks').findOne(
      { $or: [{ stockId }, { symbol: stockId.replace(/^NSE:/, '') }] },
      { projection: { _id: 0, stockId: 1, symbol: 1 } }
    );
    if (!stockDoc) {
      return res.status(404).json({ error: 'Stock not found in universe.' });
    }
    const canonicalId = stockDoc.stockId || `NSE:${stockDoc.symbol}`;

    const currentIds = new Set(req.user.watchlistIds || []);
    const action = currentIds.has(canonicalId) ? 'removed' : 'added';
    if (action === 'removed') currentIds.delete(canonicalId);
    else currentIds.add(canonicalId);

    const nextIds = Array.from(currentIds);
    await mongoDb.collection('users').updateOne(
      { _id: req.user._id },
      { $set: { watchlistIds: nextIds, updatedAt: new Date().toISOString() } }
    );

    res.json({ action, stockId: canonicalId, stockIds: nextIds });
  } catch (err) {
    console.error('toggleWatchlistStock error:', err.message);
    res.status(500).json({ error: 'Could not update watchlist.' });
  }
}

export async function batchAddWatchlistStocks(req, res) {
  try {
    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const rawIds = Array.isArray(req.body?.stockIds) ? req.body.stockIds : [];
    const listId = req.body?.listId ? String(req.body.listId) : null;

    if (rawIds.length === 0) {
      return res.status(400).json({ error: 'stockIds array is required.' });
    }

    const normalized = rawIds.map((id) => String(id).trim().toUpperCase()).filter(Boolean);
    const validDocs = await mongoDb.collection('stocks')
      .find(
        { $or: [{ stockId: { $in: normalized } }, { symbol: { $in: normalized.map((x) => x.replace(/^NSE:/, '')) } }] },
        { projection: { _id: 0, stockId: 1, symbol: 1 } }
      )
      .toArray();

    const validIds = validDocs.map((d) => d.stockId || `NSE:${d.symbol}`);
    const nextIds = Array.from(new Set([...(req.user.watchlistIds || []), ...validIds]));

    let nextLists = Array.isArray(req.user.watchlistLists) ? req.user.watchlistLists : [];
    if (listId && listId !== 'all') {
      nextLists = nextLists.map((l) => {
        if (l.id !== listId) return l;
        const merged = new Set([...(l.stockIds || []), ...validIds]);
        return { ...l, stockIds: Array.from(merged) };
      });
    }

    await mongoDb.collection('users').updateOne(
      { _id: req.user._id },
      {
        $set: {
          watchlistIds: nextIds,
          watchlistLists: nextLists,
          updatedAt: new Date().toISOString()
        }
      }
    );

    res.json({ stockIds: nextIds, lists: nextLists, addedCount: validIds.length });
  } catch (err) {
    console.error('batchAddWatchlistStocks error:', err.message);
    res.status(500).json({ error: 'Could not add stocks to watchlist.' });
  }
}

export async function saveWatchlistLists(req, res) {
  try {
    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const rawLists = Array.isArray(req.body?.lists) ? req.body.lists : [];
    const sanitized = rawLists
      .filter((l) => l && l.id && l.id !== 'all')
      .map((l) => ({
        id: String(l.id).slice(0, 50),
        name: String(l.name || 'List').trim().slice(0, 40),
        defaultGroup: Boolean(l.defaultGroup),
        stockIds: Array.isArray(l.stockIds)
          ? Array.from(new Set(l.stockIds.map((x) => String(x).toUpperCase())))
          : []
      }));

    await mongoDb.collection('users').updateOne(
      { _id: req.user._id },
      { $set: { watchlistLists: sanitized, updatedAt: new Date().toISOString() } }
    );

    res.json({ lists: sanitized });
  } catch (err) {
    console.error('saveWatchlistLists error:', err.message);
    res.status(500).json({ error: 'Could not save watchlist categories.' });
  }
}

export async function saveWatchlistPlan(req, res) {
  try {
    const mongoDb = db.getMongoDb();
    if (!mongoDb) return res.status(503).json({ error: 'Database unavailable.' });

    const stockId = String(req.body?.stockId || '').trim().toUpperCase();
    const plan = req.body?.plan;
    if (!stockId || !plan || typeof plan !== 'object') {
      return res.status(400).json({ error: 'stockId and plan are required.' });
    }

    const safePlan = {
      entryPrice: plan.entryPrice ? Number(plan.entryPrice) : '',
      targetPrice: plan.targetPrice ? Number(plan.targetPrice) : '',
      stopLoss: plan.stopLoss ? Number(plan.stopLoss) : '',
      condition: plan.condition === 'above' ? 'above' : 'below',
      alertAbove: plan.alertAbove ? Number(plan.alertAbove) : '',
      alertBelow: plan.alertBelow ? Number(plan.alertBelow) : '',
      notes: String(plan.notes || '').slice(0, 2000),
      techAlerts: plan.techAlerts && typeof plan.techAlerts === 'object' ? plan.techAlerts : {},
      updatedAt: Date.now()
    };

    const nextPlans = {
      ...(req.user.watchlistPlans && typeof req.user.watchlistPlans === 'object' ? req.user.watchlistPlans : {}),
      [stockId]: safePlan
    };

    await mongoDb.collection('users').updateOne(
      { _id: req.user._id },
      { $set: { watchlistPlans: nextPlans, updatedAt: new Date().toISOString() } }
    );

    res.json({ plans: nextPlans });
  } catch (err) {
    console.error('saveWatchlistPlan error:', err.message);
    res.status(500).json({ error: 'Could not save research plan.' });
  }
}
