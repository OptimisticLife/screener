import express from 'express';
import {
  getStockPrediction,
  getWatchlistPredictions,
  runWatchlistPredictions
} from '../controllers/predictionController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/predictions/watchlist', requireAuth, getWatchlistPredictions);
router.post('/predictions/watchlist/run', requireAuth, runWatchlistPredictions);
router.get('/predictions/stock/:symbol', getStockPrediction);

export default router;
