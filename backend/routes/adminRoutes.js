import { Router } from 'express';
import { z } from 'zod';
import {
  getDashboardAnalytics,
  listAllOrders,
  listAllUsers,
  updateOrderStatus,
  updateUserByAdmin,
} from '../controllers/adminController.js';
import { adminOnly, protect } from '../middleware/authMiddleware.js';
import { validateBody, validateParams } from '../middleware/validateMiddleware.js';
import {
  adminUserUpdateSchema,
  objectIdSchema,
  orderStatusUpdateSchema,
} from '../utils/validators.js';

const router = Router();
const idParam = validateParams(z.object({ id: objectIdSchema }));

router.use(protect, adminOnly);

router.get('/analytics', getDashboardAnalytics);
router.get('/users', listAllUsers);
router.patch('/users/:id', idParam, validateBody(adminUserUpdateSchema), updateUserByAdmin);
router.get('/orders', listAllOrders);
router.patch('/orders/:id/status', idParam, validateBody(orderStatusUpdateSchema), updateOrderStatus);

export default router;
