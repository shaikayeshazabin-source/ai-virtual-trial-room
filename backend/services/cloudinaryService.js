import { getCloudinaryClient, isCloudinaryConfigured } from '../config/cloudinary.js';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

export function assertCloudinaryConfigured() {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Cloudinary image storage is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.',
      { code: 'CLOUDINARY_NOT_CONFIGURED' }
    );
  }
}

export async function uploadBufferToCloudinary(buffer, { folder = 'uploads', publicId } = {}) {
  assertCloudinaryConfigured();
  const client = getCloudinaryClient();
  const targetFolder = `${env.cloudinaryFolder}/${folder}`;

  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream(
      {
        folder: targetFolder,
        ...(publicId ? { public_id: publicId } : {}),
        resource_type: 'image',
        overwrite: true,
      },
      (error, result) => {
        if (error) {
          return reject(
            new ApiError(502, `Cloudinary upload failed: ${error.message || 'Unknown error'}`, {
              code: 'CLOUDINARY_UPLOAD_FAILED',
            })
          );
        }
        return resolve({
          secureUrl: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
        });
      }
    );
    stream.end(buffer);
  });
}

export async function uploadRemoteUrlToCloudinary(imageUrl, { folder = 'tryon-results' } = {}) {
  assertCloudinaryConfigured();
  const client = getCloudinaryClient();
  const targetFolder = `${env.cloudinaryFolder}/${folder}`;

  try {
    const result = await client.uploader.upload(imageUrl, {
      folder: targetFolder,
      resource_type: 'image',
    });
    return {
      secureUrl: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
      bytes: result.bytes,
    };
  } catch (error) {
    throw new ApiError(
      502,
      `Failed to persist generated try-on image to Cloudinary: ${error.message || 'Unknown error'}`,
      { code: 'CLOUDINARY_MIRROR_FAILED' }
    );
  }
}

export async function deleteFromCloudinary(publicId) {
  if (!publicId || !isCloudinaryConfigured()) return;
  const client = getCloudinaryClient();
  try {
    await client.uploader.destroy(publicId, { resource_type: 'image' });
  } catch (err) {
    console.warn(`[Cloudinary] Failed to delete ${publicId}: ${err.message}`);
  }
}
