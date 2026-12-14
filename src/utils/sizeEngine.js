// Intelligent Clothing Size Recommendation Engine

const CANONICAL_SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export const BASE_SIZE_CHART = {
  XS: { chest: [78, 84], waist: [60, 66], hips: [84, 90], shoulder: [36, 38], length: 64 },
  S: { chest: [84, 90], waist: [66, 72], hips: [90, 96], shoulder: [38, 40], length: 66 },
  M: { chest: [90, 97], waist: [72, 79], hips: [96, 103], shoulder: [40, 43], length: 68 },
  L: { chest: [97, 105], waist: [79, 87], hips: [103, 111], shoulder: [43, 46], length: 71 },
  XL: { chest: [105, 114], waist: [87, 96], hips: [111, 120], shoulder: [46, 50], length: 74 },
  XXL: { chest: [114, 124], waist: [96, 106], hips: [120, 130], shoulder: [50, 54], length: 77 },
};

function distanceFromRange(val, [min, max]) {
  if (val >= min && val <= max) return 0;
  return val < min ? min - val : val - max;
}

function signedDeltaFromRange(val, [min, max]) {
  if (val < min) return Number((val - min).toFixed(1));
  if (val > max) return Number((val - max).toFixed(1));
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
    zone: dimension,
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

function getSupportedSizes(garment, rawChart) {
  const chartKeys = Object.keys(rawChart || {});
  const productSizes = garment?.sizes?.length ? garment.sizes : [];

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

export function calculateSizeRecommendation(measurements, garment = null) {
  const height = Number(measurements?.height ?? measurements?.heightCm ?? 170);
  const weight = Number(measurements?.weight ?? measurements?.weightKg ?? 62);
  const chest = Number(measurements?.chest ?? measurements?.chestCm ?? 88);
  const waist = Number(measurements?.waist ?? measurements?.waistCm ?? 69);
  const hips = Number(measurements?.hips ?? measurements?.hipsCm ?? 94);
  const shoulder = Number(measurements?.shoulder ?? measurements?.shoulderCm ?? 40);
  const fitPref = measurements?.fitPreference || 'Regular';

  const rawChart =
    garment?.sizeChart && Object.keys(garment.sizeChart).length
      ? garment.sizeChart
      : BASE_SIZE_CHART;
  const supportedSizes = getSupportedSizes(garment, rawChart);
  const bmi = weight / (height / 100) ** 2;

  const allSizeScores = supportedSizes.map((sz) => {
    const band = rawChart[sz] || BASE_SIZE_CHART[sz] || BASE_SIZE_CHART.M;
    const chestBand = band.chest || BASE_SIZE_CHART.M.chest;
    const waistBand = band.waist || BASE_SIZE_CHART.M.waist;
    const hipsBand = band.hips || BASE_SIZE_CHART.M.hips;
    const shoulderBand = band.shoulder || BASE_SIZE_CHART[sz]?.shoulder || [39, 42];

    const chestD = distanceFromRange(chest, chestBand);
    const waistD = distanceFromRange(waist, waistBand);
    const hipsD = distanceFromRange(hips, hipsBand);
    const shoulderD = distanceFromRange(shoulder, shoulderBand);

    const chestMid = (chestBand[0] + chestBand[1]) / 2;
    const waistMid = (waistBand[0] + waistBand[1]) / 2;
    const frameAdj =
      bmi >= 26 && chest > chestMid ? -0.35 : bmi <= 18.5 && chest < chestMid ? -0.25 : 0;

    let fitBias = 0;
    if (fitPref === 'Slim' && waist < waistMid) fitBias = -0.3;
    if (fitPref === 'Relaxed' && waist > waistMid) fitBias = -0.3;

    let penalty;
    if (garment?.category === 'Trousers') {
      penalty = chestD * 0.55 + waistD * 1.45 + hipsD * 1.45 + shoulderD * 0.4;
    } else if (garment?.category === 'Dresses') {
      penalty = chestD * 1.2 + waistD * 1.3 + hipsD * 1.35 + shoulderD * 0.7;
    } else {
      penalty = chestD * 1.4 + waistD * 1.15 + hipsD * 0.85 + shoulderD * 1.15;
    }

    const totalPenalty = Math.max(0, penalty + frameAdj + fitBias);
    const confidence = Math.max(45, Math.min(99, Math.round(98 - totalPenalty * 1.8)));

    return {
      size: sz,
      penalty: Number(totalPenalty.toFixed(2)),
      confidence,
    };
  });

  allSizeScores.sort((a, b) => a.penalty - b.penalty);
  let best = allSizeScores[0];

  const idx = supportedSizes.indexOf(best.size);
  if (fitPref === 'Relaxed' && garment?.fitType === 'Slim' && idx > -1 && idx < supportedSizes.length - 1) {
    best = allSizeScores.find((s) => s.size === supportedSizes[idx + 1]) || best;
  } else if (fitPref === 'Slim' && garment?.fitType === 'Relaxed' && idx > 0) {
    best = allSizeScores.find((s) => s.size === supportedSizes[idx - 1]) || best;
  }

  const chosenBand = rawChart[best.size] || BASE_SIZE_CHART[best.size] || BASE_SIZE_CHART.M;
  const measurementComparison = [
    evaluateDimension('Chest', chest, chosenBand.chest || BASE_SIZE_CHART.M.chest),
    evaluateDimension('Waist', waist, chosenBand.waist || BASE_SIZE_CHART.M.waist),
    evaluateDimension('Hips', hips, chosenBand.hips || BASE_SIZE_CHART.M.hips),
    evaluateDimension(
      'Shoulder',
      shoulder,
      chosenBand.shoulder || BASE_SIZE_CHART[best.size]?.shoulder || [39, 42]
    ),
  ];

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
      `Height (${height} cm) may affect sleeve or hemline proportions beyond width measurements.`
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
      `All primary measurements fit inside the ${best.size} pattern tolerance with clear margin from adjacent sizes.`
    );
  }

  const heightNote =
    height > 177
      ? `At ${height} cm and ${weight} kg (BMI ${bmi.toFixed(1)}), expect a slightly shorter sleeve/hem drape.`
      : height < 161
      ? `At ${height} cm and ${weight} kg (BMI ${bmi.toFixed(1)}), expect a slightly longer hemline.`
      : `At ${height} cm and ${weight} kg (BMI ${bmi.toFixed(1)}), vertical proportions align with the studio sample block.`;

  const fitExplanation = [
    `Size ${best.size} is recommended from this garment's supported range (${supportedSizes.join(', ')}).`,
    garment?.fitType === 'Slim'
      ? `Cut in a tailored slim block; ${best.size} preserves shoulder structure${
          runnerUp ? ` (consider ${runnerUp.size} for layering)` : ''
        }.`
      : garment?.fitType === 'Relaxed'
      ? `Designed with intentional ease for a ${fitPref.toLowerCase()} silhouette.`
      : `Calibrated for your ${fitPref.toLowerCase()} fit preference.`,
    heightNote,
  ].join(' ');

  return {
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
    fitAdvice: fitExplanation,
    measurementComparison,
    zones: measurementComparison,
    allSizeScores,
    frameContext: {
      heightCm: height,
      weightKg: weight,
      bmi: Number(bmi.toFixed(1)),
      fitPreference: fitPref,
    },
  };
}

export function cmToIn(cm) {
  return +(Number(cm) / 2.54).toFixed(1);
}

export function inToCm(inches) {
  return Math.round(Number(inches) * 2.54);
}

export function kgToLbs(kg) {
  return Math.round(Number(kg) * 2.20462);
}

export function lbsToKg(lbs) {
  return Math.round(Number(lbs) / 2.20462);
}
