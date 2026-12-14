import { isCloudinaryConfigured } from '../config/cloudinary.js';
import env from '../config/env.js';
import Measurement from '../models/Measurement.js';
import Product from '../models/Product.js';
import TryOnSession from '../models/TryOnSession.js';
import UploadedImage from '../models/UploadedImage.js';
import { deleteFromCloudinary } from '../services/cloudinaryService.js';
import { recommendSizeForProduct } from '../services/sizeService.js';
import { executeRealAiTryOn } from '../services/tryonService.js';
import { isVtonProviderConfigured } from '../services/vtonProviderService.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getTryOnStatus = asyncHandler(async (_req, res) => {
  res.status(200).json({
    success: true,
    status: {
      vtonProvider: env.vtonProvider,
      vtonConfigured: isVtonProviderConfigured(),
      cloudinaryConfigured: isCloudinaryConfigured(),
      rateLimitPerHour: env.vtonRateLimitPerHour,
      ready: isVtonProviderConfigured() && isCloudinaryConfigured(),
    },
  });
});

export const createTryOn = asyncHandler(async (req, res) => {
  const { userImageId, productId, selectedSize, selectedColor, saveSession } = req.body;

  const userImage = await UploadedImage.findOne({ _id: userImageId, user: req.user._id });
  if (!userImage) {
    throw new ApiError(404, 'Uploaded full-body photo not found.');
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Selected clothing product not found.');
  }
  if (!product.sizes.includes(selectedSize)) {
    throw new ApiError(422, `Size '${selectedSize}' is unavailable for '${product.name}'.`);
  }

  const colorObj =
    product.colors.find((c) => c.name.toLowerCase() === (selectedColor || '').toLowerCase()) ||
    product.colors[0] || { name: 'Obsidian Black', hex: '#111114' };

  const measurement = await Measurement.findOne({ user: req.user._id });
  const sizeRec = recommendSizeForProduct(product, measurement);

  const aiResult = await executeRealAiTryOn({
    userImageUrl: userImage.publicUrl,
    garmentImageUrl: product.imageUrl,
    product,
  });

  const session = await TryOnSession.create({
    user: req.user._id,
    userImage: userImage._id,
    product: product._id,
    userPhotoUrl: userImage.publicUrl,
    garmentImageUrl: product.imageUrl,
    selectedSize,
    selectedColor: colorObj.name,
    colorHex: colorObj.hex,
    recommendedSize: sizeRec.recommendedSize,
    fitConfidence: sizeRec.confidence,
    provider: aiResult.provider,
    providerJobId: aiResult.providerJobId,
    resultImageUrl: aiResult.resultImageUrl,
    resultPublicId: aiResult.resultPublicId,
    processingMs: aiResult.processingMs,
    isSaved: Boolean(saveSession),
  });

  await session.populate('product', 'name brand category price imageUrl garmentType');

  res.status(201).json({
    success: true,
    session,
  });
});

export const saveTryOnSession = asyncHandler(async (req, res) => {
  const session = await TryOnSession.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isSaved: true },
    { new: true }
  ).populate('product', 'name brand category price imageUrl garmentType');

  if (!session) {
    throw new ApiError(404, 'Try-on session not found.');
  }

  res.status(200).json({
    success: true,
    session,
  });
});

export const getTryOnHistory = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.savedOnly === 'true') {
    filter.isSaved = true;
  }

  const sessions = await TryOnSession.find(filter)
    .populate('product', 'name brand category price imageUrl garmentType')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    total: sessions.length,
    sessions,
  });
});

export const deleteTryOnSession = asyncHandler(async (req, res) => {
  const session = await TryOnSession.findOne({ _id: req.params.id, user: req.user._id });
  if (!session) {
    throw new ApiError(404, 'Try-on session not found.');
  }

  await deleteFromCloudinary(session.resultPublicId);
  await session.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Try-on session removed from history and Cloudinary.',
  });
});
