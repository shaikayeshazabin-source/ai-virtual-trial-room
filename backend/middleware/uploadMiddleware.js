import crypto from 'crypto';
import multer from 'multer';
import path from 'path';
import sharp from 'sharp';
import env from '../config/env.js';
import { uploadBufferToCloudinary } from '../services/cloudinaryService.js';
import ApiError from '../utils/ApiError.js';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_FORMATS = new Set(['jpeg', 'png', 'webp']);

export const uploadSingleImage = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxImageSizeMb * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has((file.mimetype || '').toLowerCase())) {
      return cb(new ApiError(400, 'Unsupported MIME type. Allowed: JPEG, PNG, WEBP.'));
    }
    cb(null, true);
  },
}).single('file');

export async function validateImageBuffer(file, imageKind = 'user_photo') {
  if (!file || !file.buffer || file.buffer.length === 0) {
    throw new ApiError(400, 'An image file is required.');
  }
  if (!['user_photo', 'garment', 'avatar'].includes(imageKind)) {
    throw new ApiError(400, "imageKind must be 'user_photo', 'garment', or 'avatar'.");
  }

  let metadata;
  try {
    metadata = await sharp(file.buffer).metadata();
  } catch {
    throw new ApiError(400, 'Uploaded file is corrupted or not a valid image.');
  }

  if (!ALLOWED_FORMATS.has(metadata.format || '')) {
    throw new ApiError(400, `Unsupported image format '${metadata.format}'.`);
  }

  if ((metadata.width || 0) < 200 || (metadata.height || 0) < 200) {
    throw new ApiError(
      422,
      `Image dimensions (${metadata.width}x${metadata.height}) are too small. Minimum is 200x200px.`
    );
  }

  const ext = metadata.format === 'jpeg' ? 'jpg' : metadata.format;
  const pipeline = sharp(file.buffer).rotate();
  const cleanBuffer =
    ext === 'jpg'
      ? await pipeline.jpeg({ quality: 92 }).toBuffer()
      : ext === 'webp'
      ? await pipeline.webp({ quality: 92 }).toBuffer()
      : await pipeline.png().toBuffer();

  const sha256 = crypto.createHash('sha256').update(cleanBuffer).digest('hex');

  return {
    cleanBuffer,
    ext,
    metadata,
    sha256,
    originalFilename: path.basename(file.originalname || `upload.${ext}`),
  };
}

export async function validateAndUploadToCloudinary(
  file,
  imageKind = 'user_photo',
  uploaderFn = uploadBufferToCloudinary
) {
  const { cleanBuffer, ext, metadata, sha256, originalFilename } = await validateImageBuffer(
    file,
    imageKind
  );

  const cloudResult = await uploaderFn(cleanBuffer, {
    folder: imageKind,
  });

  return {
    imageKind,
    originalFilename,
    storedFilename: `${cloudResult.publicId}.${ext}`,
    cloudinaryPublicId: cloudResult.publicId,
    publicUrl: cloudResult.secureUrl,
    mimeType: file.mimetype,
    fileSizeBytes: cloudResult.bytes || cleanBuffer.length,
    width: cloudResult.width || metadata.width,
    height: cloudResult.height || metadata.height,
    sha256,
  };
}
