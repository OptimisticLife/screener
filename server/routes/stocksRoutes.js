import { Router } from 'express';
import {
  getStocks,
  getStockCandles,
  getStockHistory,
  getStockDetails,
  getStockAnalytics,
  getStockNews,
  getLegacyData,
  getIndexOverview,
  getMarketNews
} from '../controllers/stocksController.js';

const router = Router();

router.get('/stocks', getStocks);
router.get('/stocks/:symbol/candles', getStockCandles);
router.get('/stocks/:symbol/history', getStockHistory);
router.get('/stocks/:symbol/details', getStockDetails);
router.get('/stocks/:symbol/analytics', getStockAnalytics);
router.get('/stocks/:symbol/news', getStockNews);
router.get('/indices/:indexId', getIndexOverview);
router.get('/market-news', getMarketNews);
router.get('/data', getLegacyData);

export default router;
