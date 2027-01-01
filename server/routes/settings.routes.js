import { Router } from 'express';
import {
  deleteAccount,
  exportData,
  getSettings,
  updatePassword,
  updateProfile,
  updateSettings,
} from '../controllers/settings.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();
router.use(requireAuth);

router.get('/settings', getSettings);
router.patch('/settings', updateSettings);
router.patch('/profile', updateProfile);
router.patch('/password', updatePassword);
router.get('/export', exportData);
router.delete('/account', deleteAccount);

export default router;
