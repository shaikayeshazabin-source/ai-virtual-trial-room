import { Router } from 'express';
import { z } from 'zod';
import {
  createTryOn,
  deleteTryOnSession,
  getTryOnHistory,
  getTryOnStatus,
  saveTryOnSession,
} from '../controllers/tryonController.js';
import { protect } from '../middleware/authMiddleware.js';
import { createTryOnRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateBody, validateParams } from '../middleware/validateMiddleware.js';
import { objectIdSchema, tryOnCreateSchema } from '../utils/validators.js';

const router = Router();
const idParam = validateParams(z.object({ id: objectIdSchema }));

router.get('/status', getTryOnStatus);

router.use(protect);

router.post('/', createTryOnRateLimiter(), validateBody(tryOnCreateSchema), createTryOn);
router.get('/history', getTryOnHistory);
router.patch('/:id/save', idParam, saveTryOnSession);
router.delete('/:id', idParam, deleteTryOnSession);

export default router;
