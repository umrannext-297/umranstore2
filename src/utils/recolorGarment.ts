// Selective studio garment recoloring utility using HTML5 Canvas.
// Preserves neutral studio walls, wooden hangers, shadows, and fabric texture
// while shifting the garment color to match the user's selected color swatch.

const recolorCache = new Map<string, string>();

interface Rgb {
  r: number;
  g: number;
  b: number;
}

interface Hsl {
  h: number; // 0..360
  s: number; // 0..1
  l: number; // 0..1
}

export function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHsl(r: number, g: number, b: number): Hsl {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;

  if (max === min) {
    return { h: 0, s: 0, l };
  }

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) {
    h = (gn - bn) / d + (gn < bn ? 6 : 0);
  } else if (max === gn) {
    h = (bn - rn) / d + 2;
  } else {
    h = (rn - gn) / d + 4;
  }
  return { h: h * 60, s, l };
}

function hslToRgb(h: number, s: number, l: number): Rgb {
  const hn = ((h % 360) + 360) % 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hueToChannel = (t: number) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };
  return {
    r: Math.round(hueToChannel(hn / 360 + 1 / 3) * 255),
    g: Math.round(hueToChannel(hn / 360) * 255),
    b: Math.round(hueToChannel(hn / 360 - 1 / 3) * 255),
  };
}

function hueDistance(h1: number, h2: number): number {
  const diff = Math.abs(h1 - h2) % 360;
  return diff > 180 ? 360 - diff : diff;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export async function recolorGarmentImage(params: {
  imageSrc: string;
  baseHex: string;
  targetHex: string;
  productId?: string;
}): Promise<string> {
  const { imageSrc, baseHex, targetHex, productId } = params;
  const normBase = baseHex.trim().toLowerCase();
  const normTarget = targetHex.trim().toLowerCase();

  if (!imageSrc || normBase === normTarget) {
    return imageSrc;
  }

  const cacheKey = `${imageSrc}|${normBase}|${normTarget}`;
  const cached = recolorCache.get(cacheKey);
  if (cached) return cached;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Image load failed'));
    el.src = imageSrc;
  });

  // Downscale cleanly to keep recoloring crisp and fast (<10ms)
  const maxWidth = 720;
  const scale = Math.min(1, maxWidth / (img.naturalWidth || img.width || maxWidth));
  const width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
  const height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return imageSrc;

  ctx.drawImage(img, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  const baseRgb = hexToRgb(normBase);
  const baseHsl = rgbToHsl(baseRgb.r, baseRgb.g, baseRgb.b);
  const targetRgb = hexToRgb(normTarget);
  const targetHsl = rgbToHsl(targetRgb.r, targetRgb.g, targetRgb.b);

  // Sample outer background brightness/color from top corners
  const cornerCoords = [
    [4, 4],
    [width - 5, 4],
    [4, Math.round(height * 0.25)],
    [width - 5, Math.round(height * 0.25)],
  ];
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  for (const [cx, cy] of cornerCoords) {
    const idx = (cy * width + cx) * 4;
    bgR += data[idx];
    bgG += data[idx + 1];
    bgB += data[idx + 2];
  }
  bgR /= cornerCoords.length;
  bgG /= cornerCoords.length;
  bgB /= cornerCoords.length;
  const bgHsl = rgbToHsl(bgR, bgG, bgB);

  const isDarkBase = baseHsl.l < 0.34;
  const isNeutralLightBase = baseHsl.s < 0.22 && baseHsl.l >= 0.72;

  // Estimate average luminance of matching garment pixels for natural shading preservation
  let lumSum = 0;
  let lumCount = 0;
  const weights = new Float32Array(width * height);

  for (let y = 0; y < height; y++) {
    const yNorm = y / height;
    for (let x = 0; x < width; x++) {
      const pIdx = y * width + x;
      const i = pIdx * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const hsl = rgbToHsl(r, g, b);

      const bgDist =
        Math.sqrt((r - bgR) ** 2 + (g - bgG) ** 2 + (b - bgB) ** 2) / 441.67;

      let weight = 0;

      if (isDarkBase) {
        // Dark garment (e.g. Espresso Skirt / Trousers) against bright studio wall
        // Exclude top thin rack/hanger region and bright walls/floor
        const darkScore = 1 - smoothstep(0.32, 0.52, hsl.l);
        const notBrightWall = 1 - smoothstep(0.50, 0.65, hsl.l);
        const centerRegion = x > width * 0.14 && x < width * 0.86 && yNorm > 0.11 ? 1 : 0.25;
        weight = darkScore * notBrightWall * centerRegion;
      } else if (isNeutralLightBase || productId === 'umr-08') {
        // Light canvas tote or neutral cream garment: target central garment body vs wall
        const xNorm = x / width;
        const inCenter =
          xNorm > 0.22 && xNorm < 0.78 && yNorm > 0.18 && yNorm < 0.88 ? 1 : 0;
        const notTooDark = smoothstep(0.35, 0.55, hsl.l);
        weight = inCenter * notTooDark * smoothstep(0.03, 0.12, bgDist);
      } else {
        // Chromatic garment (Butter Yellow, Dusty Blush, Sage Matcha, Matcha Olive)
        const hDist = hueDistance(hsl.h, baseHsl.h);
        const hueMatch = 1 - smoothstep(26, 62, hDist);
        const satBoost = smoothstep(0.08, 0.22, hsl.s);
        // Protect wooden hangers/vase (warm orange/brown around top center when garment isn't brown)
        const isTopHanger = yNorm < 0.20 && x > width * 0.40 && x < width * 0.60 && hsl.s < 0.42 && hsl.h < 40;
        const bgDiff = smoothstep(0.04, 0.14, Math.max(bgDist, Math.abs(hsl.s - bgHsl.s)));
        weight = isTopHanger ? 0 : hueMatch * satBoost * bgDiff;
      }

      if (weight > 0.05) {
        weights[pIdx] = weight;
        lumSum += hsl.l * weight;
        lumCount += weight;
      }
    }
  }

  const avgGarmentL = lumCount > 0 ? lumSum / lumCount : Math.max(0.2, baseHsl.l);

  for (let pIdx = 0; pIdx < width * height; pIdx++) {
    const w = weights[pIdx];
    if (w <= 0.02) continue;

    const i = pIdx * 4;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const srcHsl = rgbToHsl(r, g, b);

    // Relative shading ratio preserves folds, pleats, seams, and buttons
    const relShade = clamp01(srcHsl.l / Math.max(0.08, avgGarmentL));
    // Blend target lightness with shading ratio (dampened slightly for very light/dark targets)
    const contrastCurve = 0.25 + 0.75 * relShade;
    const nextL = clamp01(targetHsl.l * (targetHsl.l > 0.7 ? 0.55 + 0.45 * relShade : contrastCurve));
    const nextS = clamp01(
      targetHsl.s < 0.08
        ? targetHsl.s
        : targetHsl.s * 0.75 + srcHsl.s * 0.25
    );

    const tinted = hslToRgb(targetHsl.h, nextS, nextL);
    data[i] = Math.round(r * (1 - w) + tinted.r * w);
    data[i + 1] = Math.round(g * (1 - w) + tinted.g * w);
    data[i + 2] = Math.round(b * (1 - w) + tinted.b * w);
  }

  ctx.putImageData(imageData, 0, 0);
  const resultUrl = canvas.toDataURL('image/webp', 0.88);
  recolorCache.set(cacheKey, resultUrl);
  return resultUrl;
}
