import { recommendSizeForProduct } from './sizeService.js';

function hexToRgb(hex) {
  const clean = (hex || '#111114').replace('#', '');
  if (clean.length !== 6) return [17, 17, 20];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function isNeutral([r, g, b]) {
  return Math.max(r, g, b) - Math.min(r, g, b) <= 22;
}

function scoreColorHarmony(colorsA = [], colorsB = [], preferredColor = '') {
  const listA = colorsA.length ? colorsA : [{ name: 'Obsidian Black', hex: '#111114' }];
  const listB = colorsB.length ? colorsB : [{ name: 'Chalk White', hex: '#F4F4F5' }];

  let best = { score: 75, harmony: 'Studio Tonal Pairing', colorA: listA[0].name, colorB: listB[0].name };

  for (const ca of listA) {
    for (const cb of listB) {
      const rgbA = hexToRgb(ca.hex);
      const rgbB = hexToRgb(cb.hex);
      const dist = Math.hypot(rgbA[0] - rgbB[0], rgbA[1] - rgbB[1], rgbA[2] - rgbB[2]);

      let score = 78;
      let harmony = 'Studio Tonal Pairing';
      if (isNeutral(rgbA) && isNeutral(rgbB) && dist > 110) {
        score = 96;
        harmony = 'Editorial Monochrome Contrast';
      } else if (isNeutral(rgbA) || isNeutral(rgbB)) {
        score = 92;
        harmony = 'Lavender & Atelier Neutral';
      } else if (dist < 55) {
        score = 88;
        harmony = 'Monochromatic Layering';
      }

      if (preferredColor) {
        const p = preferredColor.toLowerCase();
        if (ca.name.toLowerCase().includes(p) || cb.name.toLowerCase().includes(p)) {
          score = Math.min(99, score + 6);
        }
      }

      if (score > best.score) {
        best = { score, harmony, colorA: ca.name, colorB: cb.name };
      }
    }
  }
  return best;
}

export function buildOutfitRecommendations({ products, measurement, user, occasion = 'studio', season = 'all', preferredColor = '', maxBudget = null, anchorProductId = null, limit = 3 }) {
  const sizeCache = new Map();
  for (const p of products) {
    sizeCache.set(String(p._id), recommendSizeForProduct(p, measurement));
  }

  const tagBonus = (item) => {
    let bonus = 0;
    if ((item.occasionTags || []).some((t) => t.toLowerCase() === occasion.toLowerCase())) bonus += 8;
    if (season !== 'all' && (item.seasonTags || []).some((t) => t.toLowerCase() === season.toLowerCase())) {
      bonus += 6;
    }
    if (user?.stylePreferences?.length) {
      const prefs = new Set(user.stylePreferences.map((s) => s.toLowerCase()));
      if ((item.styleTags || []).some((t) => prefs.has(t.toLowerCase()))) bonus += 7;
    }
    return bonus;
  };

  const tops = products.filter((p) => ['Tops', 'Tailoring'].includes(p.category));
  const bottoms = products.filter((p) => p.category === 'Trousers');
  const outerwear = products.filter((p) => ['Outerwear', 'Tailoring'].includes(p.category));
  const dresses = products.filter((p) => p.category === 'Dresses');

  const bundles = [];

  const pushBundle = (a, b, title) => {
    if (String(a._id) === String(b._id)) return;
    if (anchorProductId && String(a._id) !== anchorProductId && String(b._id) !== anchorProductId) return;

    const total = Number((a.price + b.price).toFixed(2));
    if (maxBudget && total > maxBudget) return;

    const harmony = scoreColorHarmony(a.colors, b.colors, preferredColor);
    const sizeA = sizeCache.get(String(a._id));
    const sizeB = sizeCache.get(String(b._id));
    const fitAvg = Math.round((sizeA.confidence + sizeB.confidence) / 2);
    const compatibilityScore = Math.min(99, Math.round(harmony.score * 0.45 + fitAvg * 0.4 + tagBonus(a) + tagBonus(b)));

    bundles.push({
      title,
      occasion,
      compatibilityScore,
      colorHarmony: harmony.harmony,
      totalPrice: total,
      reasons: [
        `${harmony.harmony} (${harmony.score}% palette match)`,
        `Average AI size match confidence: ${fitAvg}%`,
      ],
      pieces: [
        {
          id: a._id,
          name: a.name,
          brand: a.brand,
          category: a.category,
          price: a.price,
          recommendedSize: sizeA.recommendedSize,
          selectedColor: harmony.colorA,
          imageUrl: a.imageUrl,
        },
        {
          id: b._id,
          name: b.name,
          brand: b.brand,
          category: b.category,
          price: b.price,
          recommendedSize: sizeB.recommendedSize,
          selectedColor: harmony.colorB,
          imageUrl: b.imageUrl,
        },
      ],
    });
  };

  for (const d of dresses) {
    for (const coat of outerwear) {
      pushBundle(d, coat, `${d.brand} Dress & Outerwear Ensemble`);
    }
  }
  for (const top of tops) {
    for (const bot of bottoms) {
      pushBundle(top, bot, `${top.brand} Tailored Separates Look`);
    }
  }

  bundles.sort((x, y) => y.compatibilityScore - x.compatibilityScore);
  return bundles.slice(0, limit);
}
