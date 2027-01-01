import { Router } from 'express';
import { getStats } from '../controllers/stats.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();
router.use(requireAuth);
router.get('/', getStats);

export default router;
