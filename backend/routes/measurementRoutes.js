import { Router } from 'express';
import {
  getMyMeasurements,
  scanPhotoMeasurements,
  upsertMyMeasurements,
} from '../controllers/measurementController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { measurementUpsertSchema, photoScanSchema } from '../utils/validators.js';

const router = Router();

router.use(protect);

router.get('/', getMyMeasurements);
router.put('/', validateBody(measurementUpsertSchema), upsertMyMeasurements);
router.post('/scan-photo', validateBody(photoScanSchema), scanPhotoMeasurements);

export default router;
