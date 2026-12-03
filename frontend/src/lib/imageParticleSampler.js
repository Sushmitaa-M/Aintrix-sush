/**
 * imageParticleSampler.js — Edge-aware, aspect-preserving image-to-particle
 * reconstruction sampler for AINTRIX Ecosystem's 8 supplied photographs.
 *
 * Samples pixel coordinates across the complete photograph using grayscale
 * luminance + local Sobel gradient magnitude so both foreground subjects and
 * intricate background interfaces/details reconstruct crisply in monochrome.
 */

function mulberry32(seed) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Compute world-space plane dimensions that keep every image's natural
 * aspect ratio intact within a balanced viewport envelope.
 */
export function computeImagePlaneSize(aspect) {
  const safeAspect = Number.isFinite(aspect) && aspect > 0.1 ? aspect : 1.0;
  let planeH = 2.68;
  let planeW = planeH * safeAspect;
  if (planeW > 3.55) {
    planeW = 3.55;
    planeH = planeW / safeAspect;
  }
  return { planeW, planeH, aspect: safeAspect };
}

/**
 * Fallback scattered particle field used as initial state before images load
 * and for the Stage 0 scattered prelude.
 */
export function createScatteredParticles(count, seed = 20261203) {
  const rand = mulberry32(seed);
  const pos = new Float32Array(count * 3);
  const bri = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const rad = 0.6 + Math.pow(rand(), 0.6) * 2.75;
    pos[i3] = Math.sin(phi) * Math.cos(theta) * rad * 1.3;
    pos[i3 + 1] = Math.cos(phi) * rad * 0.95;
    pos[i3 + 2] = Math.sin(phi) * Math.sin(theta) * rad * 0.8;
    bri[i] = 0.45 + rand() * 0.55;
  }
  return { pos, bri, planeW: 3.2, planeH: 2.4, aspect: 1.33, isBrightBg: false };
}

/**
 * Precompute per-particle 3D dispersion directions and particle sizes once.
 */
export function createParticleMetadata(count, seed = 9091) {
  const rand = mulberry32(seed);
  const scatter = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const seeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const mag = 0.65 + rand() * 1.25;
    scatter[i3] = Math.sin(phi) * Math.cos(theta) * mag * 1.25;
    scatter[i3 + 1] = Math.cos(phi) * mag * 0.95;
    scatter[i3 + 2] = Math.sin(phi) * Math.sin(theta) * mag * 0.9;
    sizes[i] = 0.75 + rand() * 1.35;
    seeds[i] = rand();
  }
  return { scatter, sizes, seeds };
}

/**
 * Load an image URL into an HTMLImageElement.
 */
export function loadHtmlImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
}

/**
 * Sample `count` particles from an already-loaded HTMLImageElement using
 * edge-aware importance sampling across the complete photograph.
 */
export function sampleImageToParticles(img, count, seed = 42) {
  const rand = mulberry32(seed);
  const natW = img.naturalWidth || img.width || 800;
  const natH = img.naturalHeight || img.height || 600;
  const aspect = natW / natH;
  const { planeW, planeH } = computeImagePlaneSize(aspect);

  const maxDim = 220;
  const w = aspect >= 1 ? maxDim : Math.max(48, Math.round(maxDim * aspect));
  const h = aspect >= 1 ? Math.max(48, Math.round(maxDim / aspect)) : maxDim;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h).data;

  const total = w * h;
  const lumArr = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const p4 = i * 4;
    lumArr[i] =
      (0.299 * pixels[p4] + 0.587 * pixels[p4 + 1] + 0.114 * pixels[p4 + 2]) / 255;
  }

  // Estimate corner background luminance (detect bright studio photos like Fashion)
  const cornerIdx = [
    0,
    w - 1,
    (h - 1) * w,
    h * w - 1,
    Math.floor(w * 0.05) + Math.floor(h * 0.05) * w,
    Math.floor(w * 0.95) + Math.floor(h * 0.05) * w,
  ];
  let bgLum = 0;
  for (const ci of cornerIdx) bgLum += lumArr[ci];
  bgLum /= cornerIdx.length;
  const isBrightBg = bgLum >= 0.45;

  // Build cumulative importance distribution with edge-aware detail preservation
  const cdf = new Float32Array(total);
  const edgeArr = new Float32Array(total);
  let sum = 0;

  for (let y = 0; y < h; y++) {
    const ny = (y / (h - 1)) * 2 - 1;
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const nx = (x / (w - 1)) * 2 - 1;

      const lL = lumArr[y * w + Math.max(0, x - 1)];
      const lR = lumArr[y * w + Math.min(w - 1, x + 1)];
      const lU = lumArr[Math.max(0, y - 1) * w + x];
      const lD = lumArr[Math.min(h - 1, y + 1) * w + x];
      const edge = Math.abs(lR - lL) + Math.abs(lD - lU);
      edgeArr[idx] = edge;

      // Soft elliptical boundary weighting so particles disperse smoothly at outer edges
      const r2 = nx * nx + ny * ny;
      const feather = Math.max(0.08, 1 - Math.max(0, r2 - 0.55) * 0.55);

      const lum = lumArr[idx];
      let wVal;
      if (isBrightBg) {
        const contrast = Math.abs(lum - bgLum);
        wVal = (0.14 + contrast * 1.4 + Math.min(edge * 2.5, 1.6)) * feather;
      } else {
        wVal = (0.12 + lum * 0.95 + Math.min(edge * 2.4, 1.5)) * feather;
      }
      sum += wVal;
      cdf[idx] = sum;
    }
  }

  const pos = new Float32Array(count * 3);
  const bri = new Float32Array(count);

  const mainCount = Math.floor(count * 0.94);
  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    if (i >= mainCount) {
      // Subtle ambient particles around outer perimeter for seamless black blending
      const ang = rand() * Math.PI * 2;
      const rx = (0.42 + rand() * 0.24) * planeW;
      const ry = (0.42 + rand() * 0.24) * planeH;
      pos[i3] = Math.cos(ang) * rx;
      pos[i3 + 1] = Math.sin(ang) * ry;
      pos[i3 + 2] = (rand() - 0.5) * 0.45;
      bri[i] = 0.28 + rand() * 0.38;
      continue;
    }

    // Binary search on CDF
    const target = rand() * sum;
    let lo = 0;
    let hi = total - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < target) lo = mid + 1;
      else hi = mid;
    }

    const px = lo % w;
    const py = Math.floor(lo / w);
    const jx = px + (rand() - 0.5);
    const jy = py + (rand() - 0.5);

    const lum = lumArr[lo];
    const edge = edgeArr[lo];

    pos[i3] = (jx / w - 0.5) * planeW;
    pos[i3 + 1] = (0.5 - jy / h) * planeH;
    pos[i3 + 2] = (lum - 0.5) * 0.24 + Math.min(edge, 1.0) * 0.14 + (rand() - 0.5) * 0.035;

    if (isBrightBg) {
      // Preserve rich monochrome silver/white detail on bright studio images against black
      const detail = Math.min(1, Math.abs(lum - bgLum) * 1.45 + edge * 1.2);
      bri[i] = 0.35 + detail * 0.65;
    } else {
      bri[i] = Math.min(1.0, 0.28 + lum * 0.72 + edge * 0.35);
    }
  }

  return { pos, bri, aspect, planeW, planeH, isBrightBg };
}
