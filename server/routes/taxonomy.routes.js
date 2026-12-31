import { Router } from 'express';
import { createCategory, createTag, deleteCategory, listCategories, listTags } from '../controllers/taxonomy.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();
router.use(requireAuth);

router.get('/categories', listCategories);
router.post('/categories', createCategory);
router.delete('/categories/:id', deleteCategory);

router.get('/tags', listTags);
router.post('/tags', createTag);

export default router;
