import { Router } from 'express';
import { getDBStatus } from '../controllers/dbController.js';

const router = Router();

router.get('/db/status', getDBStatus);

export default router;
