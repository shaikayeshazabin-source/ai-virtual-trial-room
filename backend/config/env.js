import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ROOT = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(BACKEND_ROOT, '.env') });

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ai_virtual_trial_room',
  jwtSecret: process.env.JWT_SECRET || 'dev-ai-virtual-trial-room-jwt-secret-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  uploadDir: path.resolve(BACKEND_ROOT, process.env.UPLOAD_DIR || 'uploads'),
  maxImageSizeMb: Number(process.env.MAX_IMAGE_SIZE_MB) || 8,

  // Cloudinary
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  cloudinaryFolder: process.env.CLOUDINARY_FOLDER || 'ai-virtual-trial-room',

  // Dedicated Virtual Try-On API
  vtonProvider: (process.env.VTON_PROVIDER || 'fashn').toLowerCase(),
  vtonApiKey: process.env.VTON_API_KEY || '',
  vtonApiUrl: process.env.VTON_API_URL || '',
  vtonModelVersion:
    process.env.VTON_MODEL_VERSION ||
    'c871bb9b046607b680449ecbae55fd8c6d945e0a1948644bf2361b3d021d3ff4',
  vtonPollIntervalMs: Number(process.env.VTON_POLL_INTERVAL_MS) || 2500,
  vtonTimeoutMs: Number(process.env.VTON_TIMEOUT_MS) || 90000,
  vtonRateLimitPerHour: Number(process.env.VTON_RATE_LIMIT_PER_HOUR) || 15,

  // Optional Pose AI
  poseAiApiUrl: process.env.POSE_AI_API_URL || '',
  poseAiApiKey: process.env.POSE_AI_API_KEY || '',

  backendRoot: BACKEND_ROOT,
};

export default env;
