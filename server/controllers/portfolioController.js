import db from '../db/index.js';

export async function getPortfolio(req, res) {
  try {
    const portfolio = await db.getPortfolio();
    res.json(portfolio);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function saveOrUpdateTrade(req, res) {
  try {
    const trade = req.body;
    if (Array.isArray(trade)) {
      const saved = await db.savePortfolio(trade);
      return res.json(saved);
    }
    const saved = await db.addOrUpdateTrade(trade);
    res.json(saved);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function deleteTrade(req, res) {
  try {
    const result = await db.deleteTrade(req.params.id);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}
