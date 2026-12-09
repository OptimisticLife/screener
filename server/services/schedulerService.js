import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import pipelineService, { PIPELINE_STAGES } from './pipelineService.js';
import cacheService from './cacheService.js';
import { fetchTradingViewLiveScan } from './tradingViewService.js';
import { runPostMarketWatchlistPredictions } from '../controllers/predictionController.js';
import db from '../db/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../');

class SchedulerService {
  constructor() {
    this.currentRefresh = {
      running: false,
      stage: PIPELINE_STAGES.IDLE,
      stageNumber: 0,
      totalStages: 8,
      startTime: null,
      completedTime: null,
      progress: 0,
      currentStock: '',
      totalStocks: 0,
      completedCount: 0,
      errorCount: 0,
      logs: [],
      error: null,
      mode: 'full'
    };
    this.refreshProcess = null;
    this.hourlyInterval = null;
    this.dailyCheckInterval = null;
    this.cancelledRequested = false;
  }

  getISTParts(date = new Date()) {
    const options = {
      timeZone: 'Asia/Kolkata',
      hour12: false,
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    };
    const parts = new Intl.DateTimeFormat('en-GB', options).formatToParts(date);
    const get = (type) => parts.find((p) => p.type === type)?.value || '';
    const hour = Number(get('hour')) % 24;
    const minute = Number(get('minute'));
    return {
      weekday: get('weekday'),
      year: get('year'),
      month: get('month'),
      day: get('day'),
      hour,
      minute,
      dateStr: `${get('year')}-${get('month')}-${get('day')}`
    };
  }

  /**
   * Returns true during NSE trading days (Mon–Fri) between 09:00 and 15:45 IST.
   */
  isMarketWindowIST(date = new Date()) {
    const { weekday, hour, minute } = this.getISTParts(date);
    if (weekday === 'Sat' || weekday === 'Sun') return false;
    const totalMinutes = hour * 60 + minute;
    return totalMinutes >= 9 * 60 && totalMinutes <= 15 * 60 + 45;
  }

  getStatus() {
    return {
      ...this.currentRefresh,
      pipelineStatus: pipelineService.getStatus()
    };
  }

  startRefresh(mode = 'full') {
    if (this.currentRefresh.running) {
      return false;
    }

    this.cancelledRequested = false;
    this.currentRefresh = {
      running: true,
      stage: PIPELINE_STAGES.FETCHING_DATA,
      stageNumber: 1,
      totalStages: 8,
      startTime: new Date().toISOString(),
      completedTime: null,
      progress: 0,
      currentStock: 'Syncing TradingView live scan...',
      totalStocks: 0,
      completedCount: 0,
      errorCount: 0,
      logs: ['[SERVER] Starting automated data & analysis pipeline...'],
      error: null,
      mode
    };

    this._runRefreshSequence(mode);
    return true;
  }

  _appendLog(line) {
    this.currentRefresh.logs.push(line);
    if (this.currentRefresh.logs.length > 100) {
      this.currentRefresh.logs.shift();
    }
  }

  _processStdoutLine(line) {
    const trimmed = line.trim();
    if (!trimmed) return;

    this._appendLog(trimmed);

    if (trimmed.includes('VALIDATING DATA')) {
      this.currentRefresh.stage = PIPELINE_STAGES.VALIDATING_DATA;
      this.currentRefresh.stageNumber = 2;
    } else if (trimmed.includes('TECHNICAL ANALYSIS')) {
      this.currentRefresh.stage = PIPELINE_STAGES.TECHNICAL_ANALYSIS;
      this.currentRefresh.stageNumber = 4;
    } else if (trimmed.includes('SECTOR SEASONALITY')) {
      this.currentRefresh.stage = PIPELINE_STAGES.SECTOR_SEASONALITY;
      this.currentRefresh.stageNumber = 6;
    } else if (trimmed.includes('CALCULATING SCORES')) {
      this.currentRefresh.stage = PIPELINE_STAGES.CALCULATING_SCORES;
      this.currentRefresh.stageNumber = 8;
    }

    const match = trimmed.match(/Progress:\s*\[\s*(\d+)\/(\d+)\]\s*\(([\d.]+)%\)\s*\|\s*([A-Z0-9.\-]+)\s*\|\s*(OK|ERR)/i);
    if (match) {
      this.currentRefresh.completedCount = parseInt(match[1], 10);
      this.currentRefresh.totalStocks = parseInt(match[2], 10);
      this.currentRefresh.progress = parseFloat(match[3]);
      this.currentRefresh.currentStock = match[4];

      if (match[5].toUpperCase() === 'ERR') {
        this.currentRefresh.errorCount++;
      }
    }
  }

  async _runRefreshSequence(mode) {
    try {
      const tvResult = await fetchTradingViewLiveScan();
      if (tvResult.success) {
        this._appendLog(`[SERVER] TradingView live scan synced (${tvResult.count} listings).`);
      } else {
        this._appendLog('[SERVER] TradingView live scan skipped/fallback; continuing with Yahoo fetch.');
      }
    } catch (err) {
      this._appendLog(`[SERVER] TradingView scan warning: ${err.message}`);
    }

    if (this.cancelledRequested) {
      return;
    }

    const scriptPath = path.join(rootDir, 'server', 'scripts', 'fetch_yahoo.js');
    const args = [scriptPath];
    if (mode === 'dry-run') args.push('--dry-run');
    if (mode === 'resume') args.push('--resume');
    if (mode === 'incremental') args.push('--incremental');

    this.currentRefresh.currentStock = 'Starting market data fetch...';
    this.refreshProcess = spawn('node', args, {
      cwd: rootDir,
      env: { ...process.env, FORCE_COLOR: '0' }
    });

    let stdoutBuffer = '';
    let stderrBuffer = '';

    this.refreshProcess.stdout.on('data', (chunk) => {
      stdoutBuffer += chunk.toString();
      const lines = stdoutBuffer.split('\n');
      stdoutBuffer = lines.pop() || '';
      lines.forEach((line) => this._processStdoutLine(line));
    });

    this.refreshProcess.stderr.on('data', (chunk) => {
      stderrBuffer += chunk.toString();
      const lines = stderrBuffer.split('\n');
      stderrBuffer = lines.pop() || '';
      lines.forEach((line) => {
        const msg = line.trim();
        if (msg) this._appendLog(`[ERR] ${msg}`);
      });
    });

    this.refreshProcess.on('close', (code) => {
      if (stdoutBuffer.trim()) this._processStdoutLine(stdoutBuffer);
      if (stderrBuffer.trim()) this._appendLog(`[ERR] ${stderrBuffer.trim()}`);

      this.currentRefresh.running = false;
      this.currentRefresh.completedTime = new Date().toISOString();
      if (this.cancelledRequested) {
        this.currentRefresh.stage = PIPELINE_STAGES.IDLE;
      } else if (code === 0) {
        this.currentRefresh.progress = 100;
        this.currentRefresh.stage = PIPELINE_STAGES.COMPLETE;
        this.currentRefresh.stageNumber = 8;
        this.currentRefresh.currentStock = 'Analysis Complete';
        this._appendLog('[SERVER] Hourly data fetch and analysis pipeline completed successfully.');
        cacheService.invalidate('stocks:');
        cacheService.invalidate('candles:');
        cacheService.invalidate('history:');
        cacheService.invalidate('tv:');
        db.saveMetadata('last_updated', {
          lastUpdated: this.currentRefresh.completedTime,
          totalStocks: this.currentRefresh.totalStocks || 500,
          completedCount: this.currentRefresh.completedCount,
          stage: 'Analysis Complete'
        }).catch(() => {});
        runPostMarketWatchlistPredictions()
          .then((r) => {
            if (r?.createdCount || r?.verifiedCount) {
              console.log(`🔮 [POST-MARKET PREDICTIONS] Verified: ${r.verifiedCount}, Generated: ${r.createdCount}`);
            }
          })
          .catch(() => {});
      } else {
        this.currentRefresh.stage = PIPELINE_STAGES.ERROR;
        this.currentRefresh.error = `Process exited with code ${code}`;
        this._appendLog(`[SERVER] Data refresh failed with code ${code}`);
      }
      this.refreshProcess = null;
    });
  }

  cancelRefresh() {
    if (!this.currentRefresh.running) {
      return false;
    }

    this.cancelledRequested = true;
    if (this.refreshProcess) {
      this.refreshProcess.kill('SIGTERM');
      this.refreshProcess = null;
    }
    this.currentRefresh.running = false;
    this.currentRefresh.error = 'Cancelled by user';
    this._appendLog('[SERVER] Refresh process cancelled by user');
    return true;
  }

  stopSchedules() {
    if (this.hourlyInterval) {
      clearInterval(this.hourlyInterval);
      this.hourlyInterval = null;
    }
    if (this.dailyCheckInterval) {
      clearInterval(this.dailyCheckInterval);
      this.dailyCheckInterval = null;
    }
  }

  /**
   * Lightweight 1-request TradingView live scan during market hours (no 500-stock Yahoo refetch)
   */
  async runLiveScanOnly() {
    if (this.currentRefresh.running) return false;
    this.currentRefresh.running = true;
    this.currentRefresh.error = null;
    this.currentRefresh.mode = 'live';
    this.currentRefresh.stage = PIPELINE_STAGES.FETCHING_DATA;
    this.currentRefresh.progress = 50;
    this.currentRefresh.currentStock = 'Syncing TradingView live scan...';

    try {
      const res = await fetchTradingViewLiveScan();
      this.currentRefresh.running = false;
      this.currentRefresh.completedTime = new Date().toISOString();

      if (res?.success) {
        this.currentRefresh.progress = 100;
        this.currentRefresh.stage = PIPELINE_STAGES.COMPLETE;
        this.currentRefresh.currentStock = 'Live Scan Complete';
        this.currentRefresh.totalStocks = res.count || 0;
        this.currentRefresh.completedCount = res.count || 0;
        await db.saveMetadata('last_updated', {
          lastUpdated: this.currentRefresh.completedTime,
          totalStocks: res.count || 500,
          completedCount: res.count || 500,
          stage: 'Live Scan Complete'
        });
        return true;
      }

      this.currentRefresh.progress = 0;
      this.currentRefresh.stage = PIPELINE_STAGES.ERROR;
      this.currentRefresh.error = 'TradingView live scan failed or returned no data';
      this.currentRefresh.currentStock = '';
      return false;
    } catch (err) {
      this.currentRefresh.running = false;
      this.currentRefresh.stage = PIPELINE_STAGES.ERROR;
      this.currentRefresh.error = err.message;
      return false;
    }
  }

  /**
   * Schedules ONLY the once-daily 3:45 PM IST (15:45) weekday post-market refresh.
   * No hourly scheduler is active; manual refreshes pull today's live data only.
   */
  startHourlyPipelineSchedule() {
    this.stopSchedules();

    const checkIntervalMs = 60 * 1000;
    let lastTriggeredDateStr = '';

    this.dailyCheckInterval = setInterval(() => {
      const { weekday, hour, minute, dateStr } = this.getISTParts();
      if (weekday === 'Sat' || weekday === 'Sun') return;

      if (hour === 15 && minute === 45 && lastTriggeredDateStr !== dateStr) {
        lastTriggeredDateStr = dateStr;
        console.log(`⏰ [CRON 3:45 PM IST] Finalizing daily candles & setups for ${dateStr}...`);
        this.startRefresh('incremental');
      }
    }, checkIntervalMs);
  }
}

export const schedulerService = new SchedulerService();
export default schedulerService;
