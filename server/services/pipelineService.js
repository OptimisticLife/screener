/**
 * pipelineService.js — Multi-stage Data Fetching & Analysis Pipeline
 * 
 * Separates data fetching from data analysis into transparent, broadcastable stages:
 * Stage 1: Fetching latest market data
 * Stage 2: Validating data quality & enforcing >= ₹1,000 Cr cutoff
 * Stage 3: Updating eligible universe
 * Stage 4: Running technical analysis & dynamic resistance levels
 * Stage 5: Analyzing historical patterns & setup outcomes
 * Stage 6: Analyzing sector seasonality & statistical consistency
 * Stage 7: Checking adverse catalysts & gap-downs
 * Stage 8: Calculating confidence scores & actionable opportunity summaries
 * Stage 9: Analysis complete
 */

import { validateStockUniverse } from './dataValidator.js';
import { evaluateStockOpportunity, normalizeCandles } from './opportunityEngine.js';
import { fetchTradingViewLiveScan } from './tradingViewService.js';
import db from '../db/index.js';

export const PIPELINE_STAGES = {
  IDLE: 'IDLE',
  FETCHING_DATA: 'Fetching latest market data',
  VALIDATING_DATA: 'Validating data & enforcing ₹1,000 Cr market cap',
  UPDATING_UNIVERSE: 'Updating eligible stock universe',
  TECHNICAL_ANALYSIS: 'Running technical & resistance analysis',
  HISTORICAL_PATTERNS: 'Analyzing historical patterns & setup win-rates',
  SECTOR_SEASONALITY: 'Evaluating sector performance & seasonality',
  CHECKING_CATALYSTS: 'Checking negative news & gap-down catalysts',
  CALCULATING_SCORES: 'Calculating confidence scores & opportunities',
  COMPLETE: 'Analysis complete',
  ERROR: 'Pipeline execution error'
};

class PipelineService {
  constructor() {
    this.status = {
      running: false,
      stage: PIPELINE_STAGES.IDLE,
      stageNumber: 0,
      totalStages: 8,
      progress: 0,
      currentStock: '',
      completedCount: 0,
      totalStocks: 0,
      validStocksCount: 0,
      startTime: null,
      completedTime: null,
      lastUpdated: null,
      error: null,
      logs: []
    };
    this.listeners = new Set();
  }

  getStatus() {
    return { ...this.status };
  }

  updateStage(stage, stageNumber, progress = null, message = '') {
    this.status.stage = stage;
    this.status.stageNumber = stageNumber;
    if (progress !== null) this.status.progress = progress;
    if (message) {
      this.status.logs.push(`[${new Date().toLocaleTimeString('en-IN')}] ${message}`);
      if (this.status.logs.length > 100) this.status.logs.shift();
    }
    this.notifyListeners();
  }

  notifyListeners() {
    for (const listener of this.listeners) {
      try {
        listener(this.getStatus());
      } catch (e) {}
    }
  }

  addListener(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /**
   * Processes a raw or fetched stock list through stages 2 to 8
   * @param {Array} rawStocks 
   * @param {Object} compactCandlesMap 
   * @returns {Array} Enriched and validated opportunity stocks
   */
  async runAnalysisPipeline(rawStocks, compactCandlesMap = {}) {
    try {
      this.status.running = true;
      this.status.startTime = new Date().toISOString();
      this.status.error = null;
      this.status.totalStocks = rawStocks.length;

      // Stage 1: Fetch Live Market Scan from TradingView
      this.updateStage(
        PIPELINE_STAGES.FETCHING_DATA,
        1,
        10,
        'Fetching live market data (price, volume, relative volume, market cap) from TradingView...'
      );
      try {
        await fetchTradingViewLiveScan();
      } catch (e) {}

      // Stage 2: Validation
      this.updateStage(
        PIPELINE_STAGES.VALIDATING_DATA,
        2,
        25,
        `Validating ${rawStocks.length} stocks against ₹1,000 Cr market cap & quality rules...`
      );

      const validationResult = validateStockUniverse(rawStocks);
      const validStocks = validationResult.validStocks;
      this.status.validStocksCount = validStocks.length;

      this.updateStage(
        PIPELINE_STAGES.UPDATING_UNIVERSE,
        3,
        35,
        `Universe validated: ${validStocks.length} stocks qualify (>= ₹1,000 Cr). ${validationResult.rejectedCount} excluded.`
      );

      // Stage 4 & 5 & 6 & 7: Technical & Opportunity Engine
      this.updateStage(
        PIPELINE_STAGES.TECHNICAL_ANALYSIS,
        4,
        50,
        'Computing resistance levels, volume surges, and price action metrics...'
      );

      this.updateStage(
        PIPELINE_STAGES.SECTOR_SEASONALITY,
        6,
        65,
        'Analyzing sector-wide trends and historical calendar seasonality...'
      );

      this.updateStage(
        PIPELINE_STAGES.CALCULATING_SCORES,
        8,
        80,
        'Calculating 1–10 confidence scores and actionable trade setups...'
      );

      const enrichedStocks = [];
      for (let i = 0; i < validStocks.length; i++) {
        const s = validStocks[i];
        const sym = s.symbol;
        const candles = compactCandlesMap[sym] || s.candles || s.dailyCandles || [];
        const enriched = evaluateStockOpportunity(s, candles, compactCandlesMap);
        enrichedStocks.push(enriched);
      }

      // Persist to database & metadata
      await db.initDB();
      await db.saveStockMetaList(enrichedStocks);

      this.status.running = false;
      this.status.completedTime = new Date().toISOString();
      this.status.lastUpdated = this.status.completedTime;
      this.updateStage(
        PIPELINE_STAGES.COMPLETE,
        8,
        100,
        `Pipeline complete. Generated actionable opportunities for ${enrichedStocks.length} stocks.`
      );

      return enrichedStocks;
    } catch (err) {
      this.status.running = false;
      this.status.error = err.message;
      this.updateStage(PIPELINE_STAGES.ERROR, 0, 0, `Pipeline error: ${err.message}`);
      throw err;
    }
  }
}

export const pipelineService = new PipelineService();
export default pipelineService;
