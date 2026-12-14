export const DEFAULT_SIZE_CHART = {
  XS: { chest: [78, 84], waist: [60, 66], hips: [84, 90], shoulder: [36, 38], length: 64 },
  S: { chest: [84, 90], waist: [66, 72], hips: [90, 96], shoulder: [38, 40], length: 66 },
  M: { chest: [90, 97], waist: [72, 79], hips: [96, 103], shoulder: [40, 43], length: 68 },
  L: { chest: [97, 105], waist: [79, 87], hips: [103, 111], shoulder: [43, 46], length: 71 },
  XL: { chest: [105, 114], waist: [87, 96], hips: [111, 120], shoulder: [46, 50], length: 74 },
  XXL: { chest: [114, 124], waist: [96, 106], hips: [120, 130], shoulder: [50, 54], length: 77 },
};

const CANONICAL_SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

function distanceFromRange(val, bounds) {
  const [low, high] = bounds;
  if (val >= low && val <= high) return 0;
  return val < low ? low - val : val - high;
}

function signedDeltaFromRange(val, bounds) {
  const [low, high] = bounds;
  if (val < low) return Number((val - low).toFixed(1)); // negative -> smaller than min (extra ease)
  if (val > high) return Number((val - high).toFixed(1)); // positive -> larger than max (tight)
  return 0;
}

function evaluateDimension(dimension, userVal, bounds) {
  const [minVal, maxVal] = bounds;
  const mid = Number(((minVal + maxVal) / 2).toFixed(1));
  const deltaFromRange = signedDeltaFromRange(userVal, bounds);
  const offsetFromMid = Math.abs(userVal - mid);

  let status = 'Ideal Fit';
  let score = Math.min(99, Math.round(98 - offsetFromMid * 0.85));
  let detail = `Centered within ${minVal}–${maxVal} cm pattern band`;

  if (deltaFromRange < -1.5) {
    const ease = Math.abs(deltaFromRange);
    status = ease > 5 ? 'Loose / Oversized' : 'Relaxed Ease';
    score = Math.max(58, Math.round(94 - ease * 2.6));
    detail = `${ease} cm below chart minimum (${minVal} cm) — extra room`;
  } else if (deltaFromRange > 1.5) {
    status = deltaFromRange > 5 ? 'Too Tight' : 'Snug Fit';
    score = Math.max(52, Math.round(93 - deltaFromRange * 3.1));
    detail = `${deltaFromRange} cm above chart maximum (${maxVal} cm) — tighter fit`;
  }

  return {
    dimension,
    userValueCm: Number(userVal.toFixed(1)),
    chartMinCm: minVal,
    chartMaxCm: maxVal,
    midpointCm: mid,
    deltaFromRangeCm: deltaFromRange,
    deltaFromMidCm: Number((userVal - mid).toFixed(1)),
    status,
    score,
    detail,
  };
}

function getSupportedSizes(product, rawChart) {
  const chartKeys = Object.keys(rawChart || {});
  const productSizes = product.sizes?.length ? product.sizes : [];

  // Recommend only sizes present in the actual product size chart (and product.sizes when both exist)
  let supported = [];
  if (chartKeys.length && productSizes.length) {
    supported = productSizes.filter((sz) => chartKeys.includes(sz));
  } else if (chartKeys.length) {
    supported = chartKeys;
  } else {
    supported = productSizes;
  }

  if (!supported.length) {
    supported = ['S', 'M', 'L', 'XL'];
  }

  return [...supported].sort((a, b) => {
    const ia = CANONICAL_SIZE_ORDER.indexOf(a);
    const ib = CANONICAL_SIZE_ORDER.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
}

export function recommendSizeForProduct(product, measurement = null, overrides = {}) {
  const height = Number(overrides.heightCm ?? measurement?.heightCm ?? 170);
  const weight = Number(overrides.weightKg ?? measurement?.weightKg ?? 62);
  const chest = Number(overrides.chestCm ?? measurement?.chestCm ?? 88);
  const waist = Number(overrides.waistCm ?? measurement?.waistCm ?? 69);
  const hips = Number(overrides.hipsCm ?? measurement?.hipsCm ?? 94);
  const shoulder = Number(overrides.shoulderCm ?? measurement?.shoulderCm ?? 40);
  const fitPref = overrides.fitPreference ?? measurement?.fitPreference ?? 'Regular';

  const rawChart =
    product.sizeChart instanceof Map
      ? Object.fromEntries(product.sizeChart.entries())
      : product.sizeChart && Object.keys(product.sizeChart).length
      ? product.sizeChart
      : DEFAULT_SIZE_CHART;

  const supportedSizes = getSupportedSizes(product, rawChart);
  const bmi = weight / (height / 100) ** 2;

  const allSizeScores = supportedSizes.map((sz) => {
    const band = rawChart[sz] || DEFAULT_SIZE_CHART[sz] || DEFAULT_SIZE_CHART.M;
    const chestBand = band.chest || DEFAULT_SIZE_CHART.M.chest;
    const waistBand = band.waist || DEFAULT_SIZE_CHART.M.waist;
    const hipsBand = band.hips || DEFAULT_SIZE_CHART.M.hips;
    const shoulderBand = band.shoulder || DEFAULT_SIZE_CHART[sz]?.shoulder || [39, 42];

    const chestD = distanceFromRange(chest, chestBand);
    const waistD = distanceFromRange(waist, waistBand);
    const hipsD = distanceFromRange(hips, hipsBand);
    const shoulderD = distanceFromRange(shoulder, shoulderBand);

    // Weight-height frame factor gently breaks upper-boundary ties when BMI > 26 or < 18.5
    const chestMid = (chestBand[0] + chestBand[1]) / 2;
    const waistMid = (waistBand[0] + waistBand[1]) / 2;
    const frameAdjustment =
      bmi >= 26 && chest > chestMid
        ? -0.35
        : bmi <= 18.5 && chest < chestMid
        ? -0.25
        : 0;

    // Slight fit-preference bias toward tighter or roomier band midpoint
    let fitBias = 0;
    if (fitPref === 'Slim' && waist < waistMid) fitBias = -0.3;
    if (fitPref === 'Relaxed' && waist > waistMid) fitBias = -0.3;

    let penalty;
    if (product.category === 'Trousers') {
      penalty = chestD * 0.55 + waistD * 1.45 + hipsD * 1.45 + shoulderD * 0.4;
    } else if (product.category === 'Dresses') {
      penalty = chestD * 1.2 + waistD * 1.3 + hipsD * 1.35 + shoulderD * 0.7;
    } else {
      penalty = chestD * 1.4 + waistD * 1.15 + hipsD * 0.85 + shoulderD * 1.15;
    }

    const totalPenalty = Math.max(0, penalty + frameAdjustment + fitBias);
    const confidence = Math.max(45, Math.min(99, Math.round(98 - totalPenalty * 1.8)));

    return {
      size: sz,
      penalty: Number(totalPenalty.toFixed(2)),
      confidence,
    };
  });

  allSizeScores.sort((a, b) => a.penalty - b.penalty);
  let best = allSizeScores[0];

  // Respect explicit fit preference when garment block opposes user preference
  const idx = supportedSizes.indexOf(best.size);
  if (fitPref === 'Relaxed' && product.fitType === 'Slim' && idx > -1 && idx < supportedSizes.length - 1) {
    const nextSize = supportedSizes[idx + 1];
    best = allSizeScores.find((s) => s.size === nextSize) || best;
  } else if (fitPref === 'Slim' && product.fitType === 'Relaxed' && idx > 0) {
    const prevSize = supportedSizes[idx - 1];
    best = allSizeScores.find((s) => s.size === prevSize) || best;
  }

  const chosenBand = rawChart[best.size] || DEFAULT_SIZE_CHART[best.size] || DEFAULT_SIZE_CHART.M;
  const measurementComparison = [
    evaluateDimension('Chest', chest, chosenBand.chest || DEFAULT_SIZE_CHART.M.chest),
    evaluateDimension('Waist', waist, chosenBand.waist || DEFAULT_SIZE_CHART.M.waist),
    evaluateDimension('Hips', hips, chosenBand.hips || DEFAULT_SIZE_CHART.M.hips),
    evaluateDimension(
      'Shoulder',
      shoulder,
      chosenBand.shoulder || DEFAULT_SIZE_CHART[best.size]?.shoulder || [39, 42]
    ),
  ];

  // Calculate uncertainty factors transparently
  const runnerUp = allSizeScores.find((s) => s.size !== best.size) || null;
  const scoreGap = runnerUp ? Math.max(0, best.confidence - runnerUp.confidence) : 25;

  const uncertaintyReasons = [];
  if (runnerUp && scoreGap <= 7) {
    uncertaintyReasons.push(
      `Between sizes: ${best.size} (${best.confidence}%) and ${runnerUp.size} (${runnerUp.confidence}%) are closely matched.`
    );
  }
  const tightZones = measurementComparison.filter((z) => z.deltaFromRangeCm > 2);
  const looseZones = measurementComparison.filter((z) => z.deltaFromRangeCm < -2);
  if (tightZones.length > 0 && looseZones.length > 0) {
    uncertaintyReasons.push(
      `Mixed proportions: ${tightZones.map((z) => z.dimension).join(', ')} lean toward a size up while ${looseZones.map((z) => z.dimension).join(', ')} have extra ease.`
    );
  }
  const outOfChartZones = measurementComparison.filter((z) => Math.abs(z.deltaFromRangeCm) > 4);
  if (outOfChartZones.length > 0) {
    uncertaintyReasons.push(
      `${outOfChartZones.map((z) => z.dimension).join(', ')} fall outside the product's standard size chart range by more than 4 cm.`
    );
  }
  if (height >= 182 || height <= 156) {
    uncertaintyReasons.push(
      `Height (${height} cm) may affect sleeve or hemline proportions beyond chest/waist width.`
    );
  }

  const uncertaintyLevel =
    best.confidence < 75 || outOfChartZones.length > 0
      ? 'High'
      : (runnerUp && scoreGap <= 7) || (tightZones.length > 0 && looseZones.length > 0)
      ? 'Moderate'
      : 'Low';

  if (uncertaintyReasons.length === 0) {
    uncertaintyReasons.push(
      `All primary body measurements align inside the ${best.size} pattern tolerance with clear separation from adjacent sizes.`
    );
  }

  const heightNote =
    height > 177
      ? `At ${height} cm and ${weight} kg (BMI ${bmi.toFixed(1)}), expect a slightly shorter sleeve/hem drape.`
      : height < 161
      ? `At ${height} cm and ${weight} kg (BMI ${bmi.toFixed(1)}), expect a slightly longer hemline.`
      : `At ${height} cm and ${weight} kg (BMI ${bmi.toFixed(1)}), vertical proportions match the studio sample block.`;

  const fitExplanation = [
    `Size ${best.size} is recommended from this garment's supported range (${supportedSizes.join(', ')}).`,
    product.fitType === 'Slim'
      ? `Cut in a ${product.fitType.toLowerCase()} block; ${best.size} preserves shoulder structure${
          runnerUp ? ` (consider ${runnerUp.size} for layering)` : ''
        }.`
      : product.fitType === 'Relaxed'
      ? `Designed with intentional architectural ease for a ${fitPref.toLowerCase()} silhouette.`
      : `Calibrated for your ${fitPref.toLowerCase()} fit preference.`,
    heightNote,
  ].join(' ');

  return {
    productId: product._id || product.id,
    productName: product.name,
    supportedSizes,
    recommendedSize: best.size,
    alternativeSize: runnerUp?.size || null,
    confidence: best.confidence,
    uncertainty: {
      level: uncertaintyLevel,
      scoreGap,
      reasons: uncertaintyReasons,
    },
    fitExplanation,
    // Keep backward-compatible fields too
    fitAdvice: fitExplanation,
    measurementComparison,
    zones: measurementComparison.map((m) => ({
      zone: m.dimension,
      status: m.status,
      score: m.score,
      deltaCm: m.deltaFromRangeCm,
      detail: m.detail,
    })),
    allSizeScores,
    frameContext: {
      heightCm: height,
      weightKg: weight,
      bmi: Number(bmi.toFixed(1)),
      fitPreference: fitPref,
    },
  };
}
