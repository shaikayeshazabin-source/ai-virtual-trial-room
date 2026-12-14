import sharp from 'sharp';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

export function classifyBodyShape(chestCm, waistCm, hipsCm, shoulderCm) {
  const chestHipDiff = chestCm - hipsCm;
  const waistToChest = waistCm / Math.max(chestCm, 1);
  const waistToHip = waistCm / Math.max(hipsCm, 1);

  if (Math.abs(chestHipDiff) <= 6.5 && waistToChest <= 0.79 && waistToHip <= 0.76) {
    return 'Hourglass';
  }
  if (hipsCm - chestCm > 6.5 && waistToHip <= 0.8) {
    return 'Pear';
  }
  if (chestCm - hipsCm > 6.5 || shoulderCm / Math.max(hipsCm, 1) >= 0.45) {
    return 'Inverted Triangle';
  }
  if (waistToChest <= 0.83 && shoulderCm >= 41) {
    return 'Athletic';
  }
  return 'Rectangle';
}

export function normalizeMeasurements(input) {
  const lenFactor = input.unit === 'imperial' ? 2.54 : 1;
  const weightFactor = input.unit === 'imperial' ? 0.453592 : 1;

  const heightCm = Number((input.height * lenFactor).toFixed(1));
  const weightKg = Number((input.weight * weightFactor).toFixed(1));
  const chestCm = Number((input.chest * lenFactor).toFixed(1));
  const waistCm = Number((input.waist * lenFactor).toFixed(1));
  const hipsCm = Number((input.hips * lenFactor).toFixed(1));
  const shoulderCm = Number((input.shoulder * lenFactor).toFixed(1));
  const inseamCm = Number((input.inseam * lenFactor).toFixed(1));

  if (heightCm < 130 || heightCm > 225) {
    throw new ApiError(422, 'Normalized height must be between 130 cm and 225 cm.');
  }

  const bmi = Number((weightKg / (heightCm / 100) ** 2).toFixed(1));
  const waistHipRatio = Number((waistCm / Math.max(hipsCm, 1)).toFixed(2));
  const bodyShape = classifyBodyShape(chestCm, waistCm, hipsCm, shoulderCm);

  return {
    unit: input.unit,
    heightCm,
    weightKg,
    chestCm,
    waistCm,
    hipsCm,
    shoulderCm,
    inseamCm,
    fitPreference: input.fitPreference || 'Regular',
    bodyShape,
    bmi,
    waistHipRatio,
  };
}

export async function analyzeSilhouetteFromImage({ filePath, heightCm, weightKg, fitPreference, mode }) {
  if (mode === 'neural_pose') {
    if (!env.poseAiApiUrl || !env.poseAiApiKey) {
      throw new ApiError(
        503,
        'External neural pose provider is not configured. Set POSE_AI_API_URL and POSE_AI_API_KEY in .env or use mode="silhouette_heuristic".'
      );
    }
    throw new ApiError(501, 'External neural pose webhook integration requires provider-specific mapping.');
  }

  const W = 240;
  const H = 320;
  const { data } = await sharp(filePath)
    .resize(W, H, { fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Sample outer 8px border RGB median as background reference
  const borderR = [];
  const borderG = [];
  const borderB = [];
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      if (y < 8 || y >= H - 8 || x < 8 || x >= W - 8) {
        const idx = (y * W + x) * 3;
        borderR.push(data[idx]);
        borderG.push(data[idx + 1]);
        borderB.push(data[idx + 2]);
      }
    }
  }
  const median = (arr) => {
    const s = [...arr].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)] || 0;
  };
  const bgR = median(borderR);
  const bgG = median(borderG);
  const bgB = median(borderB);

  const distances = new Float32Array(W * H);
  for (let i = 0; i < W * H; i += 1) {
    const dr = data[i * 3] - bgR;
    const dg = data[i * 3 + 1] - bgG;
    const db = data[i * 3 + 2] - bgB;
    distances[i] = Math.sqrt(dr * dr + dg * dg + db * db);
  }

  const sortedDist = Float32Array.from(distances).sort();
  const p42 = sortedDist[Math.floor(sortedDist.length * 0.42)] || 0;
  const threshold = Math.max(22, p42);

  const rowCounts = new Uint16Array(H);
  let fgPixels = 0;
  for (let y = 0; y < H; y += 1) {
    let rowFg = 0;
    for (let x = 0; x < W; x += 1) {
      if (distances[y * W + x] > threshold) {
        rowFg += 1;
        fgPixels += 1;
      }
    }
    rowCounts[y] = rowFg;
  }

  const coverage = fgPixels / (W * H);
  if (coverage < 0.06 || coverage > 0.9) {
    throw new ApiError(
      422,
      `Insufficient foreground/background separation (coverage=${coverage.toFixed(2)}). Use a cleaner background or enter measurements manually.`
    );
  }

  const activeRows = [];
  for (let y = 0; y < H; y += 1) {
    if (rowCounts[y] > 12) activeRows.push(y);
  }
  if (activeRows.length < 60) {
    throw new ApiError(422, 'Could not detect full vertical subject span in the uploaded photo.');
  }

  const topY = activeRows[0];
  const bottomY = activeRows[activeRows.length - 1];
  const spanPx = Math.max(bottomY - topY, 1);
  const cmPerPx = heightCm / spanPx;

  const bandWidthCm = (relStart, relEnd) => {
    const r0 = Math.max(0, Math.min(H - 1, topY + Math.floor(spanPx * relStart)));
    const r1 = Math.max(r0 + 1, Math.min(H, topY + Math.floor(spanPx * relEnd)));
    const slice = Array.from(rowCounts.slice(r0, r1)).sort((a, b) => a - b);
    const medPx = slice[Math.floor(slice.length / 2)] || 0;
    return medPx * cmPerPx;
  };

  const clamp = (val, min, max) => Number(Math.min(max, Math.max(min, val)).toFixed(1));

  const shoulderCm = clamp(bandWidthCm(0.18, 0.23) * 0.95, 34, 56);
  const chestCm = clamp(bandWidthCm(0.24, 0.31) * 2.55, 74, 128);
  const waistCm = clamp(bandWidthCm(0.38, 0.44) * 2.42, 58, 115);
  const hipsCm = clamp(bandWidthCm(0.49, 0.56) * 2.65, 80, 132);
  const inseamCm = Number((heightCm * 0.455).toFixed(1));

  const normalized = normalizeMeasurements({
    unit: 'metric',
    height: heightCm,
    weight: weightKg,
    chest: chestCm,
    waist: waistCm,
    hips: hipsCm,
    shoulder: shoulderCm,
    inseam: inseamCm,
    fitPreference,
  });

  const confidence = Number(Math.min(0.86, Math.max(0.52, 0.84 - Math.abs(coverage - 0.38) * 0.45)).toFixed(2));

  return {
    method: 'silhouette_heuristic',
    confidence,
    foregroundCoverage: Number(coverage.toFixed(3)),
    estimatedMeasurements: { ...normalized, source: 'silhouette_heuristic' },
    notes: [
      'Computed from 2D foreground silhouette breadth ratios scaled to your supplied height.',
      'For millimeter tailoring precision, verify chest, waist, and hips manually.',
    ],
  };
}
