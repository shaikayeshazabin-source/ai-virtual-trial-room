import { Router } from 'express';
import { z } from 'zod';
import {
  createProduct,
  deleteProduct,
  getProductById,
  listProducts,
  updateProduct,
} from '../controllers/productController.js';
import { adminOnly, protect } from '../middleware/authMiddleware.js';
import { validateBody, validateParams } from '../middleware/validateMiddleware.js';
import { objectIdSchema, productCreateSchema, productUpdateSchema } from '../utils/validators.js';

const router = Router();
const idParam = validateParams(z.object({ id: objectIdSchema }));

router.get('/', listProducts);
router.get('/:id', idParam, getProductById);

router.post('/', protect, adminOnly, validateBody(productCreateSchema), createProduct);
router.put('/:id', protect, adminOnly, idParam, validateBody(productUpdateSchema), updateProduct);
router.delete('/:id', protect, adminOnly, idParam, deleteProduct);

export default router;
