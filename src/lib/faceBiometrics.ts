export type FaceQualityStatus = 'good' | 'lowLight' | 'tooBright' | 'lowDetail';

export interface FaceExtractionResult {
  captureDataUrl: string;
  descriptor: number[];
  livenessScore: number;
  quality: FaceQualityStatus;
  brightness: number;
  contrast: number;
}

export interface LiveFrameQualityResult {
  quality: FaceQualityStatus;
  brightness: number;
  contrast: number;
  livenessScore: number;
  sample: Uint8ClampedArray;
}

const CAPTURE_WIDTH = 320;
const CAPTURE_HEIGHT = 240;
const ROI_SIZE = 64;

function getSourceDimensions(source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement): {
  width: number;
  height: number;
} {
  if (source instanceof HTMLVideoElement) {
    return {
      width: source.videoWidth || source.clientWidth || 640,
      height: source.videoHeight || source.clientHeight || 480,
    };
  }
  if (source instanceof HTMLImageElement) {
    return {
      width: source.naturalWidth || source.width || 640,
      height: source.naturalHeight || source.height || 480,
    };
  }
  return {
    width: source.width || 320,
    height: source.height || 240,
  };
}

function drawCenteredCrop(
  ctx: CanvasRenderingContext2D,
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  targetWidth: number,
  targetHeight: number,
  mirror: boolean
): void {
  const { width: srcW, height: srcH } = getSourceDimensions(source);
  if (srcW <= 0 || srcH <= 0) {
    throw new Error('Camera frame is not ready yet.');
  }

  const targetAspect = targetWidth / targetHeight;
  const srcAspect = srcW / srcH;

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;

  if (srcAspect > targetAspect) {
    sw = srcH * targetAspect;
    sx = (srcW - sw) / 2;
  } else if (srcAspect < targetAspect) {
    sh = srcW / targetAspect;
    sy = (srcH - sh) / 2;
  }

  ctx.save();
  if (mirror) {
    ctx.translate(targetWidth, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);
  ctx.restore();
}

function extractCenterRoiGray(canvas: HTMLCanvasElement): {
  gray: Float32Array;
  brightness: number;
  contrast: number;
  edgeEnergy: number;
  downsampled32: Uint8ClampedArray;
} {
  const roiCanvas = document.createElement('canvas');
  roiCanvas.width = ROI_SIZE;
  roiCanvas.height = ROI_SIZE;
  const roiCtx = roiCanvas.getContext('2d', { willReadFrequently: true });
  if (!roiCtx) {
    throw new Error('2D canvas context unavailable.');
  }

  // Focus on central face-framing oval (60% width x 76% height)
  const cropW = canvas.width * 0.6;
  const cropH = canvas.height * 0.76;
  const cropX = (canvas.width - cropW) / 2;
  const cropY = (canvas.height - cropH) / 2;

  roiCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, ROI_SIZE, ROI_SIZE);
  const imgData = roiCtx.getImageData(0, 0, ROI_SIZE, ROI_SIZE).data;

  const gray = new Float32Array(ROI_SIZE * ROI_SIZE);
  let sum = 0;
  for (let i = 0; i < ROI_SIZE * ROI_SIZE; i++) {
    const p = i * 4;
    const lum = 0.299 * imgData[p] + 0.587 * imgData[p + 1] + 0.114 * imgData[p + 2];
    gray[i] = lum;
    sum += lum;
  }

  const mean = sum / gray.length;
  let sqDiff = 0;
  for (let i = 0; i < gray.length; i++) {
    const d = gray[i] - mean;
    sqDiff += d * d;
  }
  const stdDev = Math.sqrt(sqDiff / gray.length);

  // Measure Sobel gradient magnitude across interior pixels
  let edgeSum = 0;
  let edgeCount = 0;
  for (let y = 1; y < ROI_SIZE - 1; y++) {
    for (let x = 1; x < ROI_SIZE - 1; x++) {
      const idx = y * ROI_SIZE + x;
      const gx =
        -gray[idx - ROI_SIZE - 1] +
        gray[idx - ROI_SIZE + 1] -
        2 * gray[idx - 1] +
        2 * gray[idx + 1] -
        gray[idx + ROI_SIZE - 1] +
        gray[idx + ROI_SIZE + 1];
      const gy =
        -gray[idx - ROI_SIZE - 1] -
        2 * gray[idx - ROI_SIZE] -
        gray[idx - ROI_SIZE + 1] +
        gray[idx + ROI_SIZE - 1] +
        2 * gray[idx + ROI_SIZE] +
        gray[idx + ROI_SIZE + 1];
      edgeSum += Math.hypot(gx, gy) / 4;
      edgeCount += 1;
    }
  }

  // 16x16 compact luminance sample for inter-frame motion liveness estimation
  const downsampled32 = new Uint8ClampedArray(256);
  for (let by = 0; by < 16; by++) {
    for (let bx = 0; bx < 16; bx++) {
      let blockSum = 0;
      for (let dy = 0; dy < 4; dy++) {
        for (let dx = 0; dx < 4; dx++) {
          blockSum += gray[(by * 4 + dy) * ROI_SIZE + (bx * 4 + dx)];
        }
      }
      downsampled32[by * 16 + bx] = Math.round(blockSum / 16);
    }
  }

  return {
    gray,
    brightness: mean,
    contrast: stdDev,
    edgeEnergy: edgeCount > 0 ? edgeSum / edgeCount : 0,
    downsampled32,
  };
}

function evaluateQuality(brightness: number, contrast: number, edgeEnergy: number): FaceQualityStatus {
  if (brightness < 38) return 'lowLight';
  if (brightness > 232) return 'tooBright';
  if (contrast < 10 || edgeEnergy < 3.5) return 'lowDetail';
  return 'good';
}

function buildFaceDescriptor(gray: Float32Array, mean: number, stdDev: number): number[] {
  const normStd = Math.max(stdDev, 8);
  const rawVector: number[] = [];

  // 1. 8x8 Z-normalized facial patch luminance structure (64 dims)
  const cell8 = ROI_SIZE / 8; // 8px
  for (let gy = 0; gy < 8; gy++) {
    for (let gx = 0; gx < 8; gx++) {
      let sum = 0;
      for (let y = 0; y < cell8; y++) {
        for (let x = 0; x < cell8; x++) {
          sum += gray[(gy * cell8 + y) * ROI_SIZE + (gx * cell8 + x)];
        }
      }
      const z = (sum / (cell8 * cell8) - mean) / normStd;
      rawVector.push(Math.max(-6, Math.min(6, z)));
    }
  }

  // 2. 4x4 grid of 4-orientation Sobel edge energy histograms (64 dims)
  const cell16 = ROI_SIZE / 4; // 16px
  for (let by = 0; by < 4; by++) {
    for (let bx = 0; bx < 4; bx++) {
      const bins = [0, 0, 0, 0];
      const yStart = Math.max(1, by * cell16);
      const yEnd = Math.min(ROI_SIZE - 1, (by + 1) * cell16);
      const xStart = Math.max(1, bx * cell16);
      const xEnd = Math.min(ROI_SIZE - 1, (bx + 1) * cell16);
      for (let y = yStart; y < yEnd; y++) {
        for (let x = xStart; x < xEnd; x++) {
          const idx = y * ROI_SIZE + x;
          const dx =
            -gray[idx - ROI_SIZE - 1] +
            gray[idx - ROI_SIZE + 1] -
            2 * gray[idx - 1] +
            2 * gray[idx + 1] -
            gray[idx + ROI_SIZE - 1] +
            gray[idx + ROI_SIZE + 1];
          const dy =
            -gray[idx - ROI_SIZE - 1] -
            2 * gray[idx - ROI_SIZE] -
            gray[idx - ROI_SIZE + 1] +
            gray[idx + ROI_SIZE - 1] +
            2 * gray[idx + ROI_SIZE] +
            gray[idx + ROI_SIZE + 1];
          const mag = Math.hypot(dx, dy) / (normStd * 4);
          let angle = Math.atan2(dy, dx);
          if (angle < 0) angle += Math.PI;
          const bin = Math.min(3, Math.floor((angle / Math.PI) * 4));
          bins[bin] += mag;
        }
      }
      const binNorm = Math.hypot(bins[0], bins[1], bins[2], bins[3]) || 1;
      for (let k = 0; k < 4; k++) {
        rawVector.push((bins[k] / binNorm) * 1.4);
      }
    }
  }

  // 3. 16 bilateral symmetry & horizontal facial-band features (16 dims)
  const bandHeight = ROI_SIZE / 8; // 8 bands
  for (let b = 0; b < 8; b++) {
    let leftSum = 0;
    let rightSum = 0;
    let symDiff = 0;
    const half = ROI_SIZE / 2;
    const pixelsPerHalf = bandHeight * half;
    for (let dy = 0; dy < bandHeight; dy++) {
      const y = b * bandHeight + dy;
      for (let x = 0; x < half; x++) {
        const lv = (gray[y * ROI_SIZE + x] - mean) / normStd;
        const rv = (gray[y * ROI_SIZE + (ROI_SIZE - 1 - x)] - mean) / normStd;
        leftSum += lv;
        rightSum += rv;
        symDiff += Math.abs(lv - rv);
      }
    }
    rawVector.push(Math.max(-4, Math.min(4, (leftSum + rightSum) / (2 * pixelsPerHalf))));
    rawVector.push(Math.max(-4, Math.min(4, 1.5 - symDiff / pixelsPerHalf)));
  }

  // Normalize to unit vector with 6 decimal precision
  let normSq = 0;
  for (const v of rawVector) normSq += v * v;
  const norm = Math.sqrt(normSq) || 1;
  return rawVector.map((v) => Number((v / norm).toFixed(6)));
}

function computeMotionLiveness(
  currentSample: Uint8ClampedArray,
  previousSample: Uint8ClampedArray | null | undefined,
  contrast: number,
  edgeEnergy: number
): number {
  const detailScore = Math.min(1, contrast / 42) * 0.55 + Math.min(1, edgeEnergy / 28) * 0.35;
  if (!previousSample || previousSample.length !== currentSample.length) {
    return Number(Math.max(0.4, Math.min(0.96, detailScore + 0.1)).toFixed(3));
  }
  let diffSum = 0;
  for (let i = 0; i < currentSample.length; i++) {
    diffSum += Math.abs(currentSample[i] - previousSample[i]);
  }
  const avgDiff = diffSum / currentSample.length;
  // Natural subtle camera noise / micro-movement scores higher than a completely static buffer
  const motionBonus = avgDiff >= 0.4 && avgDiff <= 38 ? 0.22 : avgDiff > 0.05 ? 0.1 : 0.02;
  return Number(Math.max(0.35, Math.min(0.99, detailScore + motionBonus)).toFixed(3));
}

export function analyzeLiveFrameQuality(
  video: HTMLVideoElement,
  previousSample?: Uint8ClampedArray | null,
  mirror = true
): LiveFrameQualityResult | null {
  if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = CAPTURE_WIDTH;
  canvas.height = CAPTURE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  drawCenteredCrop(ctx, video, CAPTURE_WIDTH, CAPTURE_HEIGHT, mirror);
  const roi = extractCenterRoiGray(canvas);
  const quality = evaluateQuality(roi.brightness, roi.contrast, roi.edgeEnergy);
  const livenessScore = computeMotionLiveness(
    roi.downsampled32,
    previousSample,
    roi.contrast,
    roi.edgeEnergy
  );

  return {
    quality,
    brightness: roi.brightness,
    contrast: roi.contrast,
    livenessScore,
    sample: roi.downsampled32,
  };
}

export function extractFaceCaptureFromSource(
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  options: { mirror?: boolean; previousSample?: Uint8ClampedArray | null } = {}
): FaceExtractionResult {
  const mirror = options.mirror ?? source instanceof HTMLVideoElement;
  const canvas = document.createElement('canvas');
  canvas.width = CAPTURE_WIDTH;
  canvas.height = CAPTURE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize camera processing canvas.');
  }

  drawCenteredCrop(ctx, source, CAPTURE_WIDTH, CAPTURE_HEIGHT, mirror);
  const roi = extractCenterRoiGray(canvas);
  const quality = evaluateQuality(roi.brightness, roi.contrast, roi.edgeEnergy);
  if (roi.contrast < 6) {
    throw new Error(
      'Captured frame lacked sufficient visual detail. Please face the camera in brighter lighting.'
    );
  }

  const descriptor = buildFaceDescriptor(roi.gray, roi.brightness, roi.contrast);
  const livenessScore = computeMotionLiveness(
    roi.downsampled32,
    options.previousSample,
    roi.contrast,
    roi.edgeEnergy
  );

  const captureDataUrl = canvas.toDataURL('image/jpeg', 0.84);
  return {
    captureDataUrl,
    descriptor,
    livenessScore,
    quality,
    brightness: Number(roi.brightness.toFixed(1)),
    contrast: Number(roi.contrast.toFixed(1)),
  };
}
