import UploadedImage from '../models/UploadedImage.js';
import User from '../models/User.js';
import { validateAndUploadToCloudinary } from '../middleware/uploadMiddleware.js';
import { deleteFromCloudinary } from '../services/cloudinaryService.js';
import ApiError from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toSafeJSON(),
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'location', 'avatarUrl', 'stylePreferences'];
  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      req.user[field] = req.body[field];
    }
  }
  await req.user.save();
  res.status(200).json({
    success: true,
    user: req.user.toSafeJSON(),
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userWithPass = await User.findById(req.user._id).select('+password');
  if (!userWithPass || !(await userWithPass.comparePassword(currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  userWithPass.password = newPassword;
  await userWithPass.save();
  res.status(200).json({
    success: true,
    message: 'Password updated successfully.',
  });
});

export const uploadImage = asyncHandler(async (req, res) => {
  const imageKind = req.body.imageKind || 'user_photo';
  const storedMeta = await validateAndUploadToCloudinary(req.file, imageKind);

  const doc = await UploadedImage.create({
    user: req.user._id,
    ...storedMeta,
  });

  if (imageKind === 'avatar') {
    req.user.avatarUrl = doc.publicUrl;
    await req.user.save();
  }

  res.status(201).json({
    success: true,
    image: doc,
  });
});

export const listMyImages = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.imageKind) {
    filter.imageKind = req.query.imageKind;
  }
  const images = await UploadedImage.find(filter).sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    total: images.length,
    images,
  });
});

export const deleteMyImage = asyncHandler(async (req, res) => {
  const image = await UploadedImage.findById(req.params.id);
  if (!image) {
    throw new ApiError(404, 'Image not found.');
  }
  if (String(image.user) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to delete this image.');
  }

  await deleteFromCloudinary(image.cloudinaryPublicId);
  await image.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Image deleted from Cloudinary.',
  });
});
