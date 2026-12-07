import express from 'express';
import {
  deleteHolding,
  getPortfolio,
  importHoldings,
  refreshPortfolio,
  savePortfolioPlan,
  updateCashBalance,
  upsertHolding
} from '../controllers/holdingsController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use('/portfolio', requireAuth);
router.get('/portfolio', getPortfolio);
router.post('/portfolio/refresh', refreshPortfolio);
router.post('/portfolio/holdings', upsertHolding);
router.post('/portfolio/import', importHoldings);
router.delete('/portfolio/holdings/:symbol', deleteHolding);
router.put('/portfolio/cash', updateCashBalance);
router.post('/portfolio/plans', savePortfolioPlan);

export default router;
