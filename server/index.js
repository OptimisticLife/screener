import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import db from './db/index.js';
import schedulerService from './services/schedulerService.js';
import stocksRoutes from './routes/stocksRoutes.js';
import portfolioRoutes from './routes/portfolioRoutes.js';
import refreshRoutes from './routes/refreshRoutes.js';
import dbRoutes from './routes/dbRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const app = express();
const PORT = process.env.PORT || 5173;

app.use(express.json());

// Initialize DB connection
db.initDB().catch((e) => console.log('DB init notice:', e.message));

// Register API Routes
app.use('/api', stocksRoutes);
app.use('/api', portfolioRoutes);
app.use('/api', refreshRoutes);
app.use('/api', dbRoutes);

// Static assets & SPA fallback
const distDir = path.join(rootDir, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api')) return res.status(404).json({ error: 'Not found' });
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  const clientDir = path.join(rootDir, 'client');
  app.use(express.static(clientDir));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api')) return res.status(404).json({ error: 'Not found' });
    res.sendFile(path.join(clientDir, 'index.html'));
  });
}

export default app;

if (process.env.NODE_ENV !== 'test') {
  const server = app.listen(PORT, () => {
    console.log(`🚀 Screener server running at http://localhost:${PORT}`);
    schedulerService.startHourlyPipelineSchedule();
    console.log(`⏰ Scheduled automated 1-hour recurring analysis pipeline & daily 9:00 AM IST refresh.`);
  });

  const shutdown = (signal) => {
    console.log(`\n🛑 Received ${signal}, shutting down scheduler and server...`);
    schedulerService.stopSchedules();
    schedulerService.cancelRefresh();
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}
