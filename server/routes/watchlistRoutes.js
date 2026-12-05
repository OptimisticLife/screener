import express from 'express';
import {
  batchAddWatchlistStocks,
  getWatchlist,
  saveWatchlistLists,
  saveWatchlistPlan,
  toggleWatchlistStock
} from '../controllers/watchlistController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use('/watchlist', requireAuth);
router.get('/watchlist', getWatchlist);
router.post('/watchlist/toggle', toggleWatchlistStock);
router.post('/watchlist/batch', batchAddWatchlistStocks);
router.put('/watchlist/lists', saveWatchlistLists);
router.put('/watchlist/plan', saveWatchlistPlan);

export default router;
