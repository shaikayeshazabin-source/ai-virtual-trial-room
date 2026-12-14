import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';

import { isCloudinaryConfigured } from './config/cloudinary.js';
import { connectDB } from './config/db.js';
import env from './config/env.js';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';
import apiRoutes from './routes/index.js';
import { isVtonProviderConfigured } from './services/vtonProviderService.js';
import { ensureSeedData } from './utils/seedData.js';

const app = express();

// Global security & parsing middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    exposedHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset', 'Retry-After'],
  })
);
if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (_req, res) => {
  const readyStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  res.status(200).json({
    success: true,
    service: 'AI Virtual Trial Room Node.js API',
    environment: env.nodeEnv,
    database: readyStateMap[mongoose.connection.readyState] || 'unknown',
    cloudinaryConfigured: isCloudinaryConfigured(),
    vtonProvider: env.vtonProvider,
    vtonConfigured: isVtonProviderConfigured(),
    neuralPoseConfigured: Boolean(env.poseAiApiUrl && env.poseAiApiKey),
  });
});

// API Routes
app.use('/api', apiRoutes);

// 404 and Global Error Handlers
app.use(notFound);
app.use(errorHandler);

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMainModule) {
  connectDB()
    .then(async () => {
      await ensureSeedData();
      app.listen(env.port, () => {
        console.log(`[Server] Running in ${env.nodeEnv} mode on http://localhost:${env.port}`);
      });
    })
    .catch((err) => {
      console.error('[Startup] Failed to connect to MongoDB:', err.message);
      process.exit(1);
    });
}

export default app;
