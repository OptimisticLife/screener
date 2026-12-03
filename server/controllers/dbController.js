import db from '../db/index.js';

export async function getDBStatus(req, res) {
  try {
    const status = await db.getDBStatus();
    res.json(status);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
