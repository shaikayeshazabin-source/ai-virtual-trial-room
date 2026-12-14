import { Router } from 'express';
import { z } from 'zod';
import {
  changePassword,
  deleteMyImage,
  getProfile,
  listMyImages,
  updateProfile,
  uploadImage,
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadSingleImage } from '../middleware/uploadMiddleware.js';
import { validateBody, validateParams } from '../middleware/validateMiddleware.js';
import { changePasswordSchema, objectIdSchema, profileUpdateSchema } from '../utils/validators.js';

const router = Router();

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', validateBody(profileUpdateSchema), updateProfile);
router.post('/change-password', validateBody(changePasswordSchema), changePassword);

router.post('/images', uploadSingleImage, uploadImage);
router.get('/images', listMyImages);
router.delete('/images/:id', validateParams(z.object({ id: objectIdSchema })), deleteMyImage);

export default router;
