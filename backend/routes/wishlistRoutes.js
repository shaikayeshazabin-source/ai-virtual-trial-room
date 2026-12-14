import { Router } from 'express';
import { z } from 'zod';
import {
  getWishlist,
  removeWishlistItem,
  toggleWishlistItem,
} from '../controllers/wishlistController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateBody, validateParams } from '../middleware/validateMiddleware.js';
import { objectIdSchema, wishlistToggleSchema } from '../utils/validators.js';

const router = Router();

router.use(protect);

router.get('/', getWishlist);
router.post('/toggle', validateBody(wishlistToggleSchema), toggleWishlistItem);
router.delete('/:productId', validateParams(z.object({ productId: objectIdSchema })), removeWishlistItem);

export default router;
