import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import schedulerService from '../services/schedulerService.js';
import db from '../db/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../');

export async function triggerRefresh(req, res) {
  const currentRefresh = schedulerService.getStatus();
  if (currentRefresh.running) {
    return res.status(409).json({
      error: 'Refresh already in progress',
      status: currentRefresh
    });
  }

  const mode = req.body?.mode || 'live';
  if (mode === 'full' || mode === 'eod' || mode === 'incremental') {
    schedulerService.startRefresh('incremental');
    return res.json({
      message: 'Daily stock data & candle refresh started',
      status: schedulerService.getStatus()
    });
  }

  // Lightweight live-only trigger pulls today's latest TradingView scan (1 request)
  await schedulerService.runLiveScanOnly();
  return res.json({
    message: 'Live daily data synced',
    status: schedulerService.getStatus()
  });
}

export function cancelRefresh(req, res) {
  const success = schedulerService.cancelRefresh();
  if (!success) {
    return res.status(400).json({ error: 'No refresh task running' });
  }
  res.json({ message: 'Refresh process cancelled' });
}

export function getRefreshStatus(req, res) {
  res.json(schedulerService.getStatus());
}

export async function getLastUpdated(req, res) {
  try {
    const dbMeta = await db.getMetadata('last_updated');
    if (dbMeta && dbMeta.lastUpdated) {
      return res.json(dbMeta);
    }
    const metaPath = path.join(rootDir, 'server', 'data', 'last_updated.json');
    if (fs.existsSync(metaPath)) {
      const content = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
      return res.json(content);
    }
    const dataPath = path.join(rootDir, 'server', 'data', 'screener_data.json');
    if (fs.existsSync(dataPath)) {
      try {
        const fd = fs.openSync(dataPath, 'r');
        const buf = Buffer.alloc(400);
        fs.readSync(fd, buf, 0, 400, 0);
        fs.closeSync(fd);
        const match = buf.toString('utf8').match(/"fetchedAt":\s*"([^"]+)"/);
        if (match) {
          return res.json({ lastUpdated: match[1] });
        }
      } catch (e) {}
      const stat = fs.statSync(dataPath);
      return res.json({ lastUpdated: stat.mtime.toISOString() });
    }
    res.json({ lastUpdated: new Date().toISOString() });
  } catch (e) {
    res.json({ lastUpdated: new Date().toISOString() });
  }
}
