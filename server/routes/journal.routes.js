import { Router } from 'express';
import {
  createEntry,
  deleteEntry,
  getCalendar,
  getEntry,
  getEntryByDate,
  getPrompt,
  listEntries,
  updateEntry,
} from '../controllers/journal.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();
router.use(requireAuth);

router.get('/prompt', getPrompt);
router.get('/calendar', getCalendar);
router.get('/entries', listEntries);
router.post('/entries', createEntry);
router.get('/entries/date/:date', getEntryByDate);
router.get('/entries/:id', getEntry);
router.patch('/entries/:id', updateEntry);
router.delete('/entries/:id', deleteEntry);

export default router;
