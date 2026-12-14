import Measurement from '../models/Measurement.js';
import UploadedImage from '../models/UploadedImage.js';
import {
  analyzeSilhouetteFromImage,
  normalizeMeasurements,
} from '../services/measurementService.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getMyMeasurements = asyncHandler(async (req, res) => {
  const measurement = await Measurement.findOne({ user: req.user._id });
  if (!measurement) {
    throw new ApiError(404, 'No body measurements saved yet.');
  }
  res.status(200).json({
    success: true,
    measurement,
  });
});

export const upsertMyMeasurements = asyncHandler(async (req, res) => {
  const normalized = normalizeMeasurements(req.body);
  const measurement = await Measurement.findOneAndUpdate(
    { user: req.user._id },
    { ...normalized, user: req.user._id, source: 'manual' },
    { new: true, upsert: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    measurement,
  });
});

export const scanPhotoMeasurements = asyncHandler(async (req, res) => {
  const { imageId, heightCm, weightKg, fitPreference, mode, saveToProfile } = req.body;

  const image = await UploadedImage.findOne({ _id: imageId, user: req.user._id });
  if (!image) {
    throw new ApiError(404, 'Uploaded photo not found for this user.');
  }

  // Fetch Cloudinary-hosted image bytes for pixel silhouette analysis
  const response = await fetch(image.publicUrl);
  if (!response.ok) {
    throw new ApiError(502, 'Could not retrieve uploaded photo from Cloudinary for analysis.');
  }
  const imgBuffer = Buffer.from(await response.arrayBuffer());

  const analysis = await analyzeSilhouetteFromImage({
    filePath: imgBuffer,
    heightCm,
    weightKg,
    fitPreference,
    mode,
  });

  if (saveToProfile) {
    const saved = await Measurement.findOneAndUpdate(
      { user: req.user._id },
      { ...analysis.estimatedMeasurements, user: req.user._id },
      { new: true, upsert: true, runValidators: true }
    );
    analysis.estimatedMeasurements = saved;
  }

  res.status(200).json({
    success: true,
    ...analysis,
  });
});
