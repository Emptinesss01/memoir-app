import { Router } from 'express';
import {
  createCollection,
  deleteCollection,
  listCollections,
  updateCollection,
} from '../controllers/bookmarks.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();
router.use(requireAuth);

router.get('/', listCollections);
router.post('/', createCollection);
router.patch('/:id', updateCollection);
router.delete('/:id', deleteCollection);

export default router;
