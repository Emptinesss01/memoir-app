import { Router } from 'express';
import { createRelation, deleteRelation, listRelations } from '../controllers/relations.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();
router.use(requireAuth);

router.get('/:type/:id', listRelations);
router.post('/', createRelation);
router.delete('/', deleteRelation);

export default router;
