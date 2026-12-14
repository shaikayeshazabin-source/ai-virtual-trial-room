import { v2 as cloudinary } from 'cloudinary';
import env from './env.js';

export function isCloudinaryConfigured() {
  return Boolean(
    env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret
  );
}

export function getCloudinaryClient() {
  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: env.cloudinaryCloudName,
      api_key: env.cloudinaryApiKey,
      api_secret: env.cloudinaryApiSecret,
      secure: true,
    });
  }
  return cloudinary;
}

export default cloudinary;
