import { Router } from 'express';
import {
  triggerRefresh,
  cancelRefresh,
  getRefreshStatus,
  getLastUpdated
} from '../controllers/refreshController.js';

const router = Router();

router.post('/refresh', triggerRefresh);
router.post('/refresh/cancel', cancelRefresh);
router.get('/refresh/status', getRefreshStatus);
router.get('/last-updated', getLastUpdated);

export default router;
