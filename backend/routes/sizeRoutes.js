import { Router } from 'express';
import { z } from 'zod';
import {
  recommendOutfits,
  recommendSize,
  recommendSizeByProductParam,
} from '../controllers/sizeController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';
import { validateBody, validateParams } from '../middleware/validateMiddleware.js';
import {
  objectIdSchema,
  outfitRecommendationSchema,
  sizeRecommendationSchema,
} from '../utils/validators.js';

const router = Router();

router.post('/', optionalAuth, validateBody(sizeRecommendationSchema), recommendSize);
router.post('/outfits', optionalAuth, validateBody(outfitRecommendationSchema), recommendOutfits);
router.get(
  '/:productId',
  optionalAuth,
  validateParams(z.object({ productId: objectIdSchema })),
  recommendSizeByProductParam
);

export default router;
