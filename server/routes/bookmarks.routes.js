import { Router } from 'express';
import {
  createBookmark,
  deleteBookmark,
  getBookmark,
  listBookmarks,
  updateBookmark,
} from '../controllers/bookmarks.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();
router.use(requireAuth);

router.get('/', listBookmarks);
router.post('/', createBookmark);
router.get('/:id', getBookmark);
router.patch('/:id', updateBookmark);
router.delete('/:id', deleteBookmark);

export default router;
