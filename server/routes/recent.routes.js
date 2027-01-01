import { Router } from 'express';
import { listRecent } from '../services/activity.service.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();
router.use(requireAuth);
router.get('/', listRecent);

export default router;
