import { Router } from 'express';
import {
  getPortfolio,
  saveOrUpdateTrade,
  deleteTrade
} from '../controllers/portfolioController.js';

const router = Router();

router.get('/portfolio', getPortfolio);
router.post('/portfolio', saveOrUpdateTrade);
router.delete('/portfolio/:id', deleteTrade);

export default router;
