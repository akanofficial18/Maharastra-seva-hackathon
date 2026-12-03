/**
 * Pure TypeScript ISO/IEC 18004 QR Code encoder (Byte mode, ECC Level L, Versions 2–4).
 * Generates scannable offline SVG QR codes for non-PII sample identifiers without external CDNs.
 */

interface QrVersionSpec {
  version: number;
  size: number;
  dataCodewords: number;
  ecCodewords: number;
  alignmentCenter: number;
}

const QR_SPECS: QrVersionSpec[] = [
  { version: 2, size: 25, dataCodewords: 34, ecCodewords: 10, alignmentCenter: 18 },
  { version: 3, size: 29, dataCodewords: 55, ecCodewords: 15, alignmentCenter: 22 },
  { version: 4, size: 33, dataCodewords: 80, ecCodewords: 20, alignmentCenter: 26 },
];

// Format bits for Error Correction Level L (01) + Mask 0 (000) -> 0x77C4 (MSB first)
const FORMAT_BITS_L_MASK0 = 0x77c4;

// Precompute GF(256) exp/log tables with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEcc(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    for (let j = 0; j < ecCount - 1; j++) {
      rem[j] = rem[j + 1] ^ gfMul(gen[j + 1], factor);
    }
    rem[ecCount - 1] = gfMul(gen[ecCount], factor);
  }
  return rem;
}

export interface QrMatrixResult {
  version: number;
  size: number;
  modules: boolean[][];
}

export function generateQrMatrix(text: string): QrMatrixResult {
  const bytes = new TextEncoder().encode(text);
  const spec = QR_SPECS.find((s) => bytes.length + 2 <= s.dataCodewords);
  if (!spec) {
    throw new Error(`QR payload exceeds 78-byte limit (${bytes.length} bytes).`);
  }

  // Build bit buffer: Mode 0100 (Byte), 8-bit length, payload bytes, terminator, pad bytes
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);

  const totalDataBits = spec.dataCodewords * 8;
  const termLen = Math.min(4, totalDataBits - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const dataBytes = new Uint8Array(spec.dataCodewords);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let b = 0; b < 8; b++) v = (v << 1) | bits[i + b];
    dataBytes[byteIdx++] = v;
  }
  const padCycle = [0xec, 0x11];
  let padIdx = 0;
  while (byteIdx < spec.dataCodewords) {
    dataBytes[byteIdx++] = padCycle[padIdx++ % 2];
  }

  const eccBytes = rsComputeEcc(dataBytes, spec.ecCodewords);
  const allCodewords = new Uint8Array(spec.dataCodewords + spec.ecCodewords);
  allCodewords.set(dataBytes, 0);
  allCodewords.set(eccBytes, spec.dataCodewords);

  const size = spec.size;
  const modules: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const isFunc: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const setFunc = (r: number, c: number, dark: boolean) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    modules[r][c] = dark;
    isFunc[r][c] = true;
  };

  // Finder patterns + separators
  const placeFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || c < 0 || r >= size || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r, c, inOuter && (onBorder || inCore));
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Alignment pattern
  const ac = spec.alignmentCenter;
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const dist = Math.max(Math.abs(dr), Math.abs(dc));
      setFunc(ac + dr, ac + dc, dist !== 1);
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Dark module & reserve format areas
  setFunc(size - 8, 8, true);
  for (let i = 0; i < 9; i++) {
    if (!isFunc[8][i]) setFunc(8, i, false);
    if (!isFunc[i][8]) setFunc(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false);
    setFunc(size - 1 - i, 8, false);
  }

  // Place data + ECC bits in standard upward/downward 2-column zigzag with Mask 0
  let bitIndex = 0;
  const totalBits = allCodewords.length * 8;
  let upward = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col = 5;
    for (let step = 0; step < size; step++) {
      const row = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (isFunc[row][c]) continue;
        let dark = false;
        if (bitIndex < totalBits) {
          const cw = allCodewords[bitIndex >>> 3];
          dark = ((cw >>> (7 - (bitIndex & 7))) & 1) === 1;
          bitIndex++;
        }
        // Apply Mask 0: (row + c) % 2 === 0
        modules[row][c] = (row + c) % 2 === 0 ? !dark : dark;
      }
    }
    upward = !upward;
  }

  // Write format info bits (Level L, Mask 0)
  const formatBit = (i: number) => ((FORMAT_BITS_L_MASK0 >>> i) & 1) === 1;
  // Around top-left finder
  for (let i = 0; i <= 5; i++) modules[8][i] = formatBit(14 - i);
  modules[8][7] = formatBit(8);
  modules[8][8] = formatBit(7);
  modules[7][8] = formatBit(6);
  for (let i = 0; i <= 5; i++) modules[5 - i][8] = formatBit(5 - i);
  // Split across top-right & bottom-left finders
  for (let i = 0; i < 8; i++) modules[8][size - 1 - i] = formatBit(i);
  for (let i = 0; i < 7; i++) modules[size - 1 - i][8] = formatBit(14 - i);

  return { version: spec.version, size, modules };
}

export function generateQrSvgMarkup(text: string, quietZone = 4): string {
  const { size, modules } = generateQrMatrix(text);
  const full = size + quietZone * 2;
  const rects: string[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r][c]) {
        rects.push(`M${c + quietZone},${r + quietZone}h1v1h-1z`);
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${full}" shape-rendering="crispEdges"><rect width="${full}" height="${full}" fill="#ffffff"/><path d="${rects.join('')}" fill="#111827"/></svg>`;
}
