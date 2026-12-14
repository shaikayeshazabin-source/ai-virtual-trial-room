import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import request from 'supertest';

process.env.NODE_ENV = 'test';

import env from '../config/env.js';
import { createTryOnRateLimiter, resetRateLimitsForTest } from '../middleware/rateLimitMiddleware.js';
import { validateAndUploadToCloudinary } from '../middleware/uploadMiddleware.js';
import app from '../server.js';
import { signJwtToken, verifyJwtToken } from '../services/authService.js';
import {
  analyzeSilhouetteFromImage,
  classifyBodyShape,
  normalizeMeasurements,
} from '../services/measurementService.js';
import { buildOutfitRecommendations } from '../services/outfitService.js';
import { DEFAULT_SIZE_CHART, recommendSizeForProduct } from '../services/sizeService.js';
import { executeRealAiTryOn } from '../services/tryonService.js';
import { generateAiTryOnWithProvider } from '../services/vtonProviderService.js';

test('Health check, try-on status, CORS header, and auth protection', async () => {
  const healthRes = await request(app)
    .get('/health')
    .set('Origin', 'http://localhost:5173');

  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.body.success, true);
  assert.equal(healthRes.headers['access-control-allow-origin'], 'http://localhost:5173');

  const statusRes = await request(app).get('/api/try-on/status');
  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.body.status.vtonConfigured, false);
  assert.equal(statusRes.body.status.cloudinaryConfigured, false);
  assert.equal(statusRes.body.status.ready, false);

  const unauthRes = await request(app).get('/api/users/profile');
  assert.equal(unauthRes.status, 401);

  const notFoundRes = await request(app).get('/api/does-not-exist');
  assert.equal(notFoundRes.status, 404);
});

test('Zod validation rejects invalid payloads with 400 status', async () => {
  const badRegister = await request(app)
    .post('/api/auth/register')
    .send({ name: 'A', email: 'not-an-email', password: '123' });

  assert.equal(badRegister.status, 400);
  assert.equal(badRegister.body.success, false);
  assert.ok(Array.isArray(badRegister.body.details));
});

test('JWT signing, measurement normalization, size AI & outfit AI services', () => {
  const token = signJwtToken({ _id: '65f1a2b3c4d5e6f7a8b9c0d1', role: 'admin' });
  const decoded = verifyJwtToken(token);
  assert.equal(decoded.role, 'admin');

  assert.equal(classifyBodyShape(88, 69, 94, 40), 'Hourglass');

  const norm = normalizeMeasurements({
    unit: 'imperial',
    height: 67,
    weight: 137,
    chest: 35,
    waist: 27,
    hips: 37,
    shoulder: 16,
    inseam: 31,
    fitPreference: 'Regular',
  });
  assert.ok(norm.heightCm > 169 && norm.heightCm < 171);

  const products = [
    {
      _id: '65f1a2b3c4d5e6f7a8b9c001',
      name: 'Structured Wool Blazer',
      brand: 'NOIR & VIOLET',
      category: 'Tailoring',
      garmentType: 'blazer',
      price: 289,
      fitType: 'Slim',
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: [{ name: 'Obsidian Black', hex: '#111114' }],
      sizeChart: DEFAULT_SIZE_CHART,
      occasionTags: ['studio'],
      seasonTags: ['autumn'],
      styleTags: ['Monochrome'],
      imageUrl: 'https://res.cloudinary.com/demo/image/upload/blazer.jpg',
    },
    {
      _id: '65f1a2b3c4d5e6f7a8b9c002',
      name: 'Pleated Wide Trousers',
      brand: 'NOIR & VIOLET',
      category: 'Trousers',
      garmentType: 'trousers',
      price: 195,
      fitType: 'Relaxed',
      sizes: ['S', 'M', 'L', 'XL', 'XXL'],
      colors: [{ name: 'Alabaster', hex: '#F4F4F5' }],
      sizeChart: DEFAULT_SIZE_CHART,
      occasionTags: ['studio'],
      seasonTags: ['autumn'],
      styleTags: ['Monochrome'],
      imageUrl: 'https://res.cloudinary.com/demo/image/upload/trousers.jpg',
    },
  ];

  const sizeRec = recommendSizeForProduct(products[0], norm);
  assert.equal(sizeRec.recommendedSize, 'S');
  assert.equal(sizeRec.measurementComparison.length, 4);
  assert.ok(['Low', 'Moderate', 'High'].includes(sizeRec.uncertainty.level));
  assert.ok(sizeRec.supportedSizes.includes('XXL'));

  // Recommends XXL when supported by size chart and measurements fit XXL
  const xxlRec = recommendSizeForProduct(products[0], {
    heightCm: 185,
    weightKg: 105,
    chestCm: 118,
    waistCm: 100,
    hipsCm: 124,
    shoulderCm: 51,
    fitPreference: 'Regular',
  });
  assert.equal(xxlRec.recommendedSize, 'XXL');

  // Never recommends XXL if product's actual size chart only supports XS-L
  const limitedProduct = { ...products[0], sizes: ['XS', 'S', 'M', 'L'] };
  const limitedRec = recommendSizeForProduct(limitedProduct, {
    heightCm: 185,
    weightKg: 105,
    chestCm: 118,
    waistCm: 100,
    hipsCm: 124,
    shoulderCm: 51,
    fitPreference: 'Regular',
  });
  assert.equal(limitedRec.recommendedSize, 'L');
  assert.equal(limitedRec.uncertainty.level, 'High');

  const outfits = buildOutfitRecommendations({
    products,
    measurement: norm,
    user: { stylePreferences: ['Monochrome'] },
    occasion: 'studio',
    limit: 2,
  });
  assert.equal(outfits.length, 1);
  assert.equal(outfits[0].totalPrice, 484);
});

test('Cloudinary image upload validation, VTON API polling, rate limiting & strict 503 when unconfigured', async () => {
  const svgSubject = `<svg width="360" height="480" xmlns="http://www.w3.org/2000/svg">
    <rect width="360" height="480" fill="#f5f4f8" />
    <circle cx="180" cy="80" r="35" fill="#231f2e" />
    <rect x="115" y="120" width="130" height="170" fill="#231f2e" />
    <rect x="130" y="290" width="100" height="160" fill="#231f2e" />
  </svg>`;
  const pngBuffer = await sharp(Buffer.from(svgSubject)).png().toBuffer();

  // Validate image & simulate Cloudinary upload response
  const cloudMeta = await validateAndUploadToCloudinary(
    { buffer: pngBuffer, mimetype: 'image/png', originalname: 'fullbody.png' },
    'user_photo',
    async (buf, opts) => ({
      secureUrl: `https://res.cloudinary.com/demo/image/upload/${opts.folder}/fullbody.png`,
      publicId: `ai-virtual-trial-room/${opts.folder}/fullbody`,
      width: 360,
      height: 480,
      format: 'png',
      bytes: buf.length,
    })
  );
  assert.equal(cloudMeta.width, 360);
  assert.equal(cloudMeta.height, 480);
  assert.ok(cloudMeta.publicUrl.startsWith('https://res.cloudinary.com/'));

  // Reject tiny images (< 200px)
  const tinyPng = await sharp({
    create: { width: 80, height: 80, channels: 3, background: { r: 200, g: 200, b: 200 } },
  })
    .png()
    .toBuffer();
  await assert.rejects(
    () =>
      validateAndUploadToCloudinary(
        { buffer: tinyPng, mimetype: 'image/png', originalname: 'tiny.png' },
        'user_photo'
      ),
    (err) => err.statusCode === 422
  );

  // Unconfigured VTON key MUST fail with 503 (never return a mock result)
  const prevKey = env.vtonApiKey;
  env.vtonApiKey = '';
  await assert.rejects(
    () =>
      generateAiTryOnWithProvider({
        userImageUrl: cloudMeta.publicUrl,
        garmentImageUrl: 'https://res.cloudinary.com/demo/garment.jpg',
        product: { category: 'Tailoring' },
      }),
    (err) => err.statusCode === 503 && err.details?.code === 'VTON_API_NOT_CONFIGURED'
  );

  // Configured VTON key with mocked FASHN polling flow succeeds and mirrors to Cloudinary
  env.vtonApiKey = 'test-fashn-key';
  env.vtonProvider = 'fashn';
  env.vtonPollIntervalMs = 5;

  let pollCount = 0;
  const fakeFetch = async (url) => {
    if (url.endsWith('/run')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ id: 'job-fashn-123' }),
      };
    }
    pollCount += 1;
    return {
      ok: true,
      status: 200,
      json: async () =>
        pollCount === 1
          ? { status: 'processing' }
          : { status: 'completed', output: ['https://cdn.fashn.ai/outputs/result-123.png'] },
    };
  };

  const tryOnOut = await executeRealAiTryOn(
    {
      userImageUrl: cloudMeta.publicUrl,
      garmentImageUrl: 'https://res.cloudinary.com/demo/garment.jpg',
      product: { category: 'Tailoring', name: 'Blazer', brand: 'NOIR', fabric: 'Wool' },
    },
    {
      providerFn: (args) => generateAiTryOnWithProvider(args, fakeFetch),
      mirrorToCloudinaryFn: async (url) => ({
        secureUrl: 'https://res.cloudinary.com/demo/image/upload/tryon-results/result-123.png',
        publicId: 'ai-virtual-trial-room/tryon-results/result-123',
        url,
      }),
    }
  );
  assert.equal(tryOnOut.provider, 'fashn');
  assert.equal(tryOnOut.providerJobId, 'job-fashn-123');
  assert.equal(
    tryOnOut.resultImageUrl,
    'https://res.cloudinary.com/demo/image/upload/tryon-results/result-123.png'
  );

  // Upstream 429 rate-limit from provider surfaces cleanly
  await assert.rejects(
    () =>
      generateAiTryOnWithProvider(
        {
          userImageUrl: cloudMeta.publicUrl,
          garmentImageUrl: 'https://res.cloudinary.com/demo/garment.jpg',
          product: { category: 'Tailoring' },
        },
        async () => ({
          ok: false,
          status: 429,
          json: async () => ({ error: 'Rate limit exceeded' }),
        })
      ),
    (err) => err.statusCode === 429
  );
  env.vtonApiKey = prevKey;

  // Per-user rate limiter enforces max requests/hour with 429 + Retry-After header
  resetRateLimitsForTest();
  const limiter = createTryOnRateLimiter(2);
  const headersSet = {};
  const mockRes = { setHeader: (k, v) => (headersSet[k] = v) };
  const mockReq = { user: { _id: 'usr-rate-1' } };

  let nextErr = null;
  limiter(mockReq, mockRes, (e) => (nextErr = e));
  assert.equal(nextErr, undefined);
  limiter(mockReq, mockRes, (e) => (nextErr = e));
  assert.equal(nextErr, undefined);
  limiter(mockReq, mockRes, (e) => (nextErr = e));
  assert.equal(nextErr?.statusCode, 429);
  assert.ok(headersSet['Retry-After']);

  // Silhouette scan works on local temp file as well
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'vtr-scan-'));
  const tmpFile = path.join(tmpDir, 'subject.png');
  await fs.writeFile(tmpFile, pngBuffer);
  const scan = await analyzeSilhouetteFromImage({
    filePath: tmpFile,
    heightCm: 170,
    weightKg: 62,
    fitPreference: 'Regular',
    mode: 'silhouette_heuristic',
  });
  assert.equal(scan.method, 'silhouette_heuristic');
  await fs.rm(tmpDir, { recursive: true, force: true });
});
