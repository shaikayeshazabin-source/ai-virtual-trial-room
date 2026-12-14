import { Router } from 'express';
import { z } from 'zod';
import {
  cancelOrder,
  createOrder,
  getMyOrders,
  getOrderById,
} from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateBody, validateParams } from '../middleware/validateMiddleware.js';
import { objectIdSchema, orderCreateSchema } from '../utils/validators.js';

const router = Router();
const idParam = validateParams(z.object({ id: objectIdSchema }));

router.use(protect);

router.post('/', validateBody(orderCreateSchema), createOrder);
router.get('/my-orders', getMyOrders);
router.get('/:id', idParam, getOrderById);
router.patch('/:id/cancel', idParam, cancelOrder);

export default router;
