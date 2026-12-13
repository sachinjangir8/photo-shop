/**
 * Core HTML5 Canvas image processing pipeline
 */

/**
 * Load an image from an object URL, Blob, or base64 into an HTMLImageElement
 */
export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // Only set crossOrigin for remote URLs; setting it on blob:/data: can cause failures in some browsers
    if (typeof src === 'string' && (src.startsWith('http://') || src.startsWith('https://'))) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      console.error('Image load failed for src:', src, err);
      reject(new Error('Failed to load image.'));
    };
    img.src = src;
  });
}

/**
 * Convert Canvas to Blob with specified mimeType and quality
 */
export function canvasToBlob(canvas, mimeType = 'image/jpeg', quality = 0.92) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas to Blob conversion failed.'));
      },
      mimeType,
      quality
    );
  });
}

/**
 * Download a Blob or Object URL as a file
 */
export function triggerDownload(urlOrBlob, filename = 'image.jpg') {
  const isBlob = urlOrBlob instanceof Blob;
  const url = isBlob ? URL.createObjectURL(urlOrBlob) : urlOrBlob;
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (isBlob) {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/**
 * Apply filters (brightness, contrast, saturation, grayscale, blur) to canvas context
 */
export function buildFilterString({
  brightness = 100,
  contrast = 100,
  saturate = 100,
  grayscale = 0,
  blur = 0
}) {
  const parts = [];
  if (brightness !== 100) parts.push(`brightness(${brightness}%)`);
  if (contrast !== 100) parts.push(`contrast(${contrast}%)`);
  if (saturate !== 100) parts.push(`saturate(${saturate}%)`);
  if (grayscale > 0) parts.push(`grayscale(${grayscale}%)`);
  if (blur > 0) parts.push(`blur(${blur}px)`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

/**
 * Apply Convolution Matrix (e.g., sharpen) to ImageData
 */
export function applySharpen(ctx, width, height) {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const copy = new Uint8ClampedArray(data);
  // 3x3 sharpen kernel
  //  0 -1  0
  // -1  5 -1
  //  0 -1  0
  const weights = [0, -1, 0, -1, 5, -1, 0, -1, 0];
  const side = 3;
  const half = 1;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let r = 0, g = 0, b = 0;
      for (let cy = 0; cy < side; cy++) {
        for (let cx = 0; cx < side; cx++) {
          const scy = y + cy - half;
          const scx = x + cx - half;
          const srcOff = (scy * width + scx) * 4;
          const wt = weights[cy * side + cx];
          r += copy[srcOff] * wt;
          g += copy[srcOff + 1] * wt;
          b += copy[srcOff + 2] * wt;
        }
      }
      const dstOff = (y * width + x) * 4;
      data[dstOff] = Math.min(255, Math.max(0, r));
      data[dstOff + 1] = Math.min(255, Math.max(0, g));
      data[dstOff + 2] = Math.min(255, Math.max(0, b));
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

/**
 * Parse hex color (#RGB or #RRGGBB) to { r, g, b }
 */
function hexToRgb(hex) {
  if (!hex || typeof hex !== 'string') return { r: 255, g: 255, b: 255 };
  let clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    clean = clean.split('').map((c) => c + c).join('');
  }
  const num = parseInt(clean, 16);
  if (isNaN(num)) return { r: 255, g: 255, b: 255 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

/**
 * Clean uneven paper shadows on signatures and set pure White or Black background
 */
export function applySignatureCleanup(ctx, width, height, {
  style = 'white-keep-ink', // 'white-keep-ink' | 'white-black-ink' | 'black-white-ink' | 'transparent'
  sensitivity = 52
} = {}) {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const totalPixels = width * height;

  // Compute grayscale luminance array
  const lumArr = new Float32Array(totalPixels);
  for (let i = 0; i < totalPixels; i++) {
    const off = i * 4;
    lumArr[i] = 0.299 * data[off] + 0.587 * data[off + 1] + 0.114 * data[off + 2];
  }

  // Estimate local paper brightness using a fast coarse block grid
  const cell = Math.max(16, Math.round(Math.max(width, height) / 24));
  const gx = Math.max(1, Math.ceil(width / cell));
  const gy = Math.max(1, Math.ceil(height / cell));
  const cellMax = new Float32Array(gx * gy);

  for (let y = 0; y < height; y++) {
    const cy = Math.min(gy - 1, Math.floor(y / cell));
    const rowOff = y * width;
    const gRow = cy * gx;
    for (let x = 0; x < width; x++) {
      const cx = Math.min(gx - 1, Math.floor(x / cell));
      const l = lumArr[rowOff + x];
      if (l > cellMax[gRow + cx]) {
        cellMax[gRow + cx] = l;
      }
    }
  }

  // Smooth cell grid with 3x3 neighbor max so thick ink patches inherit surrounding paper brightness
  const smoothGrid = new Float32Array(gx * gy);
  for (let cy = 0; cy < gy; cy++) {
    for (let cx = 0; cx < gx; cx++) {
      let best = cellMax[cy * gx + cx];
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ny = cy + dy;
          const nx = cx + dx;
          if (ny >= 0 && ny < gy && nx >= 0 && nx < gx) {
            const v = cellMax[ny * gx + nx];
            if (v > best) best = v;
          }
        }
      }
      smoothGrid[cy * gx + cx] = Math.max(60, best);
    }
  }

  // Sensitivity maps cutoff in [0.62 .. 0.90]
  const cutoff = 0.62 + (Math.min(100, Math.max(0, sensitivity)) / 100) * 0.28;
  const feather = 0.09;
  const lowCut = cutoff - feather;

  for (let y = 0; y < height; y++) {
    const fy = Math.min(gy - 1, Math.max(0, (y + 0.5) / cell - 0.5));
    const y0 = Math.floor(fy);
    const y1 = Math.min(gy - 1, y0 + 1);
    const wy = fy - y0;

    for (let x = 0; x < width; x++) {
      const fx = Math.min(gx - 1, Math.max(0, (x + 0.5) / cell - 0.5));
      const x0 = Math.floor(fx);
      const x1 = Math.min(gx - 1, x0 + 1);
      const wx = fx - x0;

      const p00 = smoothGrid[y0 * gx + x0];
      const p10 = smoothGrid[y0 * gx + x1];
      const p01 = smoothGrid[y1 * gx + x0];
      const p11 = smoothGrid[y1 * gx + x1];
      const localPaper = (p00 * (1 - wx) + p10 * wx) * (1 - wy) + (p01 * (1 - wx) + p11 * wx) * wy;

      const idx = y * width + x;
      const off = idx * 4;
      const rel = lumArr[idx] / localPaper;

      let bgMask = 0;
      if (rel >= cutoff) {
        bgMask = 1;
      } else if (rel > lowCut) {
        const t = (rel - lowCut) / feather;
        bgMask = t * t * (3 - 2 * t);
      }

      if (style === 'white-black-ink') {
        const v = Math.round(255 * bgMask);
        data[off] = v;
        data[off + 1] = v;
        data[off + 2] = v;
        data[off + 3] = 255;
      } else if (style === 'black-white-ink') {
        const v = Math.round(255 * (1 - bgMask));
        data[off] = v;
        data[off + 1] = v;
        data[off + 2] = v;
        data[off + 3] = 255;
      } else if (style === 'transparent') {
        data[off + 3] = Math.round(data[off + 3] * (1 - bgMask));
      } else {
        // 'white-keep-ink': keep ink color vivid, push paper smoothly to pure #FFFFFF
        const r = data[off];
        const g = data[off + 1];
        const b = data[off + 2];
        data[off] = Math.round(r + (255 - r) * bgMask);
        data[off + 1] = Math.round(g + (255 - g) * bgMask);
        data[off + 2] = Math.round(b + (255 - b) * bgMask);
        data[off + 3] = 255;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Flood-fill edge-connected photo/object backdrop replacement (White, Black, Custom, or Transparent)
 */
export function applyBackdropReplace(ctx, width, height, {
  targetColor = '#FFFFFF',
  tolerance = 28
} = {}) {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const totalPixels = width * height;

  // Sample upper-half border pixels to determine the dominant backdrop color (median)
  const samplesR = [];
  const samplesG = [];
  const samplesB = [];
  const pushSample = (x, y) => {
    const off = (y * width + x) * 4;
    if (data[off + 3] > 20) {
      samplesR.push(data[off]);
      samplesG.push(data[off + 1]);
      samplesB.push(data[off + 2]);
    }
  };

  const stepX = Math.max(1, Math.floor(width / 40));
  for (let x = 0; x < width; x += stepX) {
    pushSample(x, 0);
    if (height > 2) pushSample(x, 1);
  }
  const maxSideY = Math.max(1, Math.floor(height * 0.6));
  const stepY = Math.max(1, Math.floor(maxSideY / 30));
  for (let y = 0; y < maxSideY; y += stepY) {
    pushSample(0, y);
    if (width > 2) pushSample(width - 1, y);
  }

  let seedR = 255, seedG = 255, seedB = 255;
  if (samplesR.length > 0) {
    samplesR.sort((a, b) => a - b);
    samplesG.sort((a, b) => a - b);
    samplesB.sort((a, b) => a - b);
    const mid = Math.floor(samplesR.length / 2);
    seedR = samplesR[mid];
    seedG = samplesG[mid];
    seedB = samplesB[mid];
  }

  const colorDist = (r1, g1, b1, r2, g2, b2) => {
    const dr = r1 - r2;
    const dg = g1 - g2;
    const db = b1 - b2;
    return Math.sqrt(2 * dr * dr + 4 * dg * dg + 3 * db * db) / 3;
  };

  const maxSeedDist = Math.max(8, tolerance * 1.45);
  const maxStepDist = Math.max(14, tolerance * 0.95);

  const visited = new Uint8Array(totalPixels);
  const bgMask = new Float32Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  const trySeed = (x, y) => {
    const idx = y * width + x;
    if (visited[idx]) return;
    const off = idx * 4;
    if (data[off + 3] <= 20) {
      visited[idx] = 1;
      bgMask[idx] = 1;
      queue[tail++] = idx;
      return;
    }
    const d = colorDist(data[off], data[off + 1], data[off + 2], seedR, seedG, seedB);
    if (d <= maxSeedDist) {
      visited[idx] = 1;
      bgMask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  // Seed along all 4 borders
  for (let x = 0; x < width; x++) {
    trySeed(x, 0);
    trySeed(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    trySeed(0, y);
    trySeed(width - 1, y);
  }

  // 4-connected BFS flood fill
  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;
    const pOff = idx * 4;
    const pr = data[pOff];
    const pg = data[pOff + 1];
    const pb = data[pOff + 2];

    const checkNeighbor = (nx, ny) => {
      const nIdx = ny * width + nx;
      if (visited[nIdx]) return;
      const nOff = nIdx * 4;
      if (data[nOff + 3] <= 20) {
        visited[nIdx] = 1;
        bgMask[nIdx] = 1;
        queue[tail++] = nIdx;
        return;
      }
      const nr = data[nOff];
      const ng = data[nOff + 1];
      const nb = data[nOff + 2];
      const dSeed = colorDist(nr, ng, nb, seedR, seedG, seedB);
      const dStep = colorDist(nr, ng, nb, pr, pg, pb);
      if (dSeed <= maxSeedDist && dStep <= maxStepDist) {
        visited[nIdx] = 1;
        bgMask[nIdx] = dSeed <= tolerance * 0.9 ? 1 : Math.max(0.4, 1 - (dSeed - tolerance * 0.9) / Math.max(1, maxSeedDist - tolerance * 0.9));
        queue[tail++] = nIdx;
      }
    };

    if (x > 0) checkNeighbor(x - 1, y);
    if (x < width - 1) checkNeighbor(x + 1, y);
    if (y > 0) checkNeighbor(x, y - 1);
    if (y < height - 1) checkNeighbor(x, y + 1);
  }

  // Soft 3x3 edge feather pass for boundary anti-aliasing
  const softMask = new Float32Array(bgMask);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      if (bgMask[idx] === 0) {
        // Check if adjacent to background
        const sum =
          bgMask[idx - 1] + bgMask[idx + 1] +
          bgMask[idx - width] + bgMask[idx + width];
        if (sum > 0) {
          const off = idx * 4;
          const dSeed = colorDist(data[off], data[off + 1], data[off + 2], seedR, seedG, seedB);
          if (dSeed <= maxSeedDist * 1.25) {
            softMask[idx] = Math.min(0.65, sum * 0.16);
          }
        }
      }
    }
  }

  const isTransparent = targetColor === 'transparent';
  const targetRgb = isTransparent ? null : hexToRgb(targetColor);

  for (let i = 0; i < totalPixels; i++) {
    const m = softMask[i];
    if (m <= 0) continue;
    const off = i * 4;
    if (isTransparent) {
      data[off + 3] = Math.round(data[off + 3] * (1 - m));
    } else {
      data[off] = Math.round(data[off] + (targetRgb.r - data[off]) * m);
      data[off + 1] = Math.round(data[off + 1] + (targetRgb.g - data[off + 1]) * m);
      data[off + 2] = Math.round(data[off + 2] + (targetRgb.b - data[off + 2]) * m);
      data[off + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Build an HTMLCanvasElement with crop, resize, rotation, flip, background, filters, and sharpen applied
 */
export async function renderProcessedCanvas({
  imageSrc,
  width,
  height,
  crop = null, // { x, y, width, height }
  rotate = 0, // 0, 90, 180, 270
  flipH = false,
  flipV = false,
  backgroundColor = null, // e.g., '#ffffff' or 'transparent'
  bgEffect = null, // { mode: 'none' | 'signature' | 'backdrop', signatureStyle, sensitivity, backdropColor, tolerance }
  filters = { brightness: 100, contrast: 100, saturate: 100, grayscale: 0, blur: 0 },
  sharpen = false,
  mimeType = 'image/jpeg'
}) {
  const img = await loadImage(imageSrc);

  // 1. Source bounds to sample from
  const srcX = crop ? crop.x : 0;
  const srcY = crop ? crop.y : 0;
  const srcW = crop ? crop.width : img.naturalWidth;
  const srcH = crop ? crop.height : img.naturalHeight;

  // 2. Output target dimensions
  const outW = Math.max(1, Math.round(width || srcW));
  const outH = Math.max(1, Math.round(height || srcH));

  // If rotation is 90 or 270, the final bounding box flips width/height
  const isRotatedSideways = (rotate === 90 || rotate === 270);
  const canvasW = isRotatedSideways ? outH : outW;
  const canvasH = isRotatedSideways ? outW : outH;

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  // Handle background color (especially for transparent images converting to JPG)
  if (backgroundColor && backgroundColor !== 'transparent') {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, canvasW, canvasH);
  } else if (mimeType === 'image/jpeg' && !backgroundColor) {
    // Default white background for JPG if none specified
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvasW, canvasH);
  }

  // Handle CSS filters
  ctx.filter = buildFilterString(filters);

  // Transformations: translate to center, rotate, scale/flip
  ctx.save();
  ctx.translate(canvasW / 2, canvasH / 2);
  if (rotate !== 0) {
    ctx.rotate((rotate * Math.PI) / 180);
  }
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);

  // Draw image cropped & scaled onto canvas centered
  ctx.drawImage(
    img,
    srcX,
    srcY,
    srcW,
    srcH,
    -outW / 2,
    -outH / 2,
    outW,
    outH
  );
  ctx.restore();

  // Reset filter for subsequent operations
  ctx.filter = 'none';

  // Apply sharpen if requested
  if (sharpen) {
    applySharpen(ctx, canvasW, canvasH);
  }

  // Apply smart background cleanup / replacement if requested
  if (bgEffect && bgEffect.mode === 'signature') {
    applySignatureCleanup(ctx, canvasW, canvasH, {
      style: bgEffect.signatureStyle || 'white-keep-ink',
      sensitivity: bgEffect.sensitivity ?? 52
    });
  } else if (bgEffect && bgEffect.mode === 'backdrop') {
    applyBackdropReplace(ctx, canvasW, canvasH, {
      targetColor: bgEffect.backdropColor || backgroundColor || '#FFFFFF',
      tolerance: bgEffect.tolerance ?? 28
    });
  }

  return { canvas, width: canvasW, height: canvasH };
}

// Precomputed CRC32 table for valid PNG chunk checksums
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Increase an encoded image Blob's size cleanly to reach at least targetBytes
 * (and stay <= maxBytes if specified) using valid format-compliant metadata chunks.
 */
export async function padImageBlob(blob, mimeType, targetBytes, maxBytes = Infinity) {
  if (!blob || blob.size >= targetBytes) return blob;

  const deficit = targetBytes - blob.size;
  const maxAllowedAdd = Number.isFinite(maxBytes) ? Math.max(0, maxBytes - blob.size) : Infinity;
  if (maxAllowedAdd <= 0) return blob;

  const bytes = new Uint8Array(await blob.arrayBuffer());

  // 1. JPEG: Insert valid COM (0xFF 0xFE) comment segment(s) right after SOI (0xFF 0xD8)
  if (mimeType === 'image/jpeg' && bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    const addTotal = Math.min(deficit, maxAllowedAdd);
    if (addTotal < 4) return blob;

    const segments = [];
    let remaining = addTotal;
    while (remaining >= 4) {
      // Max COM segment total size = 65537 (2 marker + 2 length + 65533 payload)
      const segTotal = Math.min(remaining, 65537);
      // Avoid leaving a 1..3 byte remainder that can't form a COM segment
      const nextRem = remaining - segTotal;
      const adjustedTotal = (nextRem > 0 && nextRem < 4) ? segTotal - (4 - nextRem) : segTotal;
      const lenField = adjustedTotal - 2; // includes 2-byte length itself
      const payloadLen = lenField - 2;

      const seg = new Uint8Array(adjustedTotal);
      seg[0] = 0xff;
      seg[1] = 0xfe;
      seg[2] = (lenField >> 8) & 0xff;
      seg[3] = lenField & 0xff;
      seg.fill(0x20, 4); // ASCII space padding
      segments.push(seg);
      remaining -= adjustedTotal;
    }

    const addedBytes = segments.reduce((sum, s) => sum + s.length, 0);
    const out = new Uint8Array(bytes.length + addedBytes);
    out.set(bytes.subarray(0, 2), 0); // SOI
    let offset = 2;
    for (const seg of segments) {
      out.set(seg, offset);
      offset += seg.length;
    }
    out.set(bytes.subarray(2), offset);
    return new Blob([out], { type: mimeType });
  }

  // 2. PNG: Insert valid tEXt chunk right before trailing 12-byte IEND chunk
  if (mimeType === 'image/png' && bytes.length >= 20) {
    const addTotal = Math.min(deficit, maxAllowedAdd);
    if (addTotal < 20) return blob;

    // tEXt chunk = 4 (len) + 4 ('tEXt') + dataLen + 4 (crc)
    const dataLen = addTotal - 12;
    const chunk = new Uint8Array(addTotal);
    const view = new DataView(chunk.buffer);
    view.setUint32(0, dataLen, false);
    chunk[4] = 0x74; // 't'
    chunk[5] = 0x45; // 'E'
    chunk[6] = 0x58; // 'X'
    chunk[7] = 0x74; // 't'
    // Keyword "Comment\0" (8 bytes) + spaces
    const kw = [0x43, 0x6f, 0x6d, 0x6d, 0x65, 0x6e, 0x74, 0x00];
    chunk.set(kw, 8);
    chunk.fill(0x20, 16, 8 + dataLen);
    const crcVal = crc32(chunk.subarray(4, 8 + dataLen));
    view.setUint32(8 + dataLen, crcVal, false);

    const iendPos = bytes.length - 12;
    const out = new Uint8Array(bytes.length + addTotal);
    out.set(bytes.subarray(0, iendPos), 0);
    out.set(chunk, iendPos);
    out.set(bytes.subarray(iendPos), iendPos + addTotal);
    return new Blob([out], { type: mimeType });
  }

  // 3. WEBP: Append valid RIFF 'JUNK' chunk (even payload) and update RIFF header size
  if (mimeType === 'image/webp' && bytes.length >= 12 &&
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
    let addTotal = Math.min(deficit, maxAllowedAdd);
    if (addTotal % 2 !== 0) {
      addTotal = addTotal + 1 <= maxAllowedAdd ? addTotal + 1 : addTotal - 1;
    }
    if (addTotal < 8) return blob;

    const payloadLen = addTotal - 8;
    const chunk = new Uint8Array(addTotal);
    chunk[0] = 0x4a; // 'J'
    chunk[1] = 0x55; // 'U'
    chunk[2] = 0x4e; // 'N'
    chunk[3] = 0x4b; // 'K'
    const cView = new DataView(chunk.buffer);
    cView.setUint32(4, payloadLen, true);

    const out = new Uint8Array(bytes.length + addTotal);
    out.set(bytes, 0);
    out.set(chunk, bytes.length);
    const outView = new DataView(out.buffer);
    outView.setUint32(4, out.length - 8, true);
    return new Blob([out], { type: mimeType });
  }

  return blob;
}

/**
 * Master image processing pipeline
 */
export async function processImageCanvas({
  imageSrc,
  width,
  height,
  crop = null, // { x, y, width, height }
  rotate = 0, // 0, 90, 180, 270
  flipH = false,
  flipV = false,
  backgroundColor = null, // e.g., '#ffffff' or 'transparent'
  bgEffect = null,
  filters = { brightness: 100, contrast: 100, saturate: 100, grayscale: 0, blur: 0 },
  sharpen = false,
  mimeType = 'image/jpeg',
  quality = 0.92
}) {
  const { canvas, width: canvasW, height: canvasH } = await renderProcessedCanvas({
    imageSrc,
    width,
    height,
    crop,
    rotate,
    flipH,
    flipV,
    backgroundColor,
    bgEffect,
    filters,
    sharpen,
    mimeType
  });

  const blob = await canvasToBlob(canvas, mimeType, quality);
  const previewUrl = URL.createObjectURL(blob);

  return {
    blob,
    previewUrl,
    width: canvasW,
    height: canvasH,
    size: blob.size,
    mimeType
  };
}

/**
 * Intelligent compressor supporting both Minimum KB and Maximum KB target bounds.
 * Ensures output lands inside [minBytes, maxBytes] without double-encoding artifacts.
 */
export async function compressToTargetSize({
  imageSrc,
  minBytes = 0,
  maxBytes = 0,
  targetBytes = 0, // backward compatibility alias for maxBytes
  quality = 0.92,
  mimeType = 'image/jpeg',
  backgroundColor = '#ffffff',
  transformOptions = null, // optional { width, height, crop, rotate, flipH, flipV, filters, sharpen }
  maxIterations = 8
}) {
  const effectiveMax = maxBytes > 0 ? maxBytes : (targetBytes > 0 ? targetBytes : 0);
  const effectiveMin = minBytes > 0 ? minBytes : 0;

  // Render transformed canvas once
  const rendered = await renderProcessedCanvas({
    imageSrc,
    ...(transformOptions || {}),
    backgroundColor,
    mimeType
  });
  let currentCanvas = rendered.canvas;
  let finalW = rendered.width;
  let finalH = rendered.height;

  const supportsQuality = mimeType === 'image/jpeg' || mimeType === 'image/webp';
  let bestBlob = await canvasToBlob(currentCanvas, mimeType, supportsQuality ? quality : undefined);

  // Step 1: Enforce Maximum KB bound if exceeded
  if (effectiveMax > 0 && bestBlob.size > effectiveMax) {
    if (!supportsQuality) {
      let minScale = 0.1;
      let maxScale = 0.95;
      for (let i = 0; i < maxIterations; i++) {
        const midScale = (minScale + maxScale) / 2;
        const scaled = await renderProcessedCanvas({
          imageSrc,
          ...(transformOptions || {}),
          width: Math.max(1, Math.round(rendered.width * midScale)),
          height: Math.max(1, Math.round(rendered.height * midScale)),
          backgroundColor,
          mimeType
        });
        const b = await canvasToBlob(scaled.canvas, mimeType);
        if (b.size <= effectiveMax) {
          bestBlob = b;
          currentCanvas = scaled.canvas;
          finalW = scaled.width;
          finalH = scaled.height;
          minScale = midScale;
        } else {
          maxScale = midScale;
          if (b.size < bestBlob.size) {
            bestBlob = b;
            currentCanvas = scaled.canvas;
            finalW = scaled.width;
            finalH = scaled.height;
          }
        }
      }
    } else {
      let minQ = 0.05;
      let maxQ = 1.0;
      let underMaxBest = null;
      let smallestBlob = bestBlob;

      for (let i = 0; i < maxIterations; i++) {
        const midQ = (minQ + maxQ) / 2;
        const b = await canvasToBlob(currentCanvas, mimeType, midQ);
        if (b.size < smallestBlob.size) smallestBlob = b;
        if (b.size <= effectiveMax) {
          underMaxBest = b;
          minQ = midQ; // try higher quality while staying <= effectiveMax
        } else {
          maxQ = midQ;
        }
      }

      bestBlob = underMaxBest || smallestBlob;

      // If still over effectiveMax even at lowest quality, downscale dimensions
      if (bestBlob.size > effectiveMax) {
        let scale = Math.sqrt(effectiveMax / bestBlob.size) * 0.9;
        scale = Math.max(0.15, Math.min(scale, 0.9));
        const scaled = await renderProcessedCanvas({
          imageSrc,
          ...(transformOptions || {}),
          width: Math.max(1, Math.round(rendered.width * scale)),
          height: Math.max(1, Math.round(rendered.height * scale)),
          backgroundColor,
          mimeType
        });
        bestBlob = await canvasToBlob(scaled.canvas, mimeType, 0.75);
        currentCanvas = scaled.canvas;
        finalW = scaled.width;
        finalH = scaled.height;
      }
    }
  }

  // Step 2: Enforce Minimum KB bound if file is too small
  if (effectiveMin > 0 && bestBlob.size < effectiveMin) {
    // First try increasing quality up to 1.0 (if lossy) without exceeding effectiveMax
    if (supportsQuality) {
      const maxQualityBlob = await canvasToBlob(currentCanvas, mimeType, 1.0);
      if (effectiveMax === 0 || maxQualityBlob.size <= effectiveMax) {
        if (maxQualityBlob.size > bestBlob.size) {
          bestBlob = maxQualityBlob;
        }
      } else {
        // Binary search between current quality and 1.0 to fit [effectiveMin, effectiveMax]
        let lowQ = quality;
        let highQ = 1.0;
        for (let i = 0; i < 6; i++) {
          const midQ = (lowQ + highQ) / 2;
          const b = await canvasToBlob(currentCanvas, mimeType, midQ);
          if (b.size <= effectiveMax) {
            if (b.size > bestBlob.size) bestBlob = b;
            lowQ = midQ;
          } else {
            highQ = midQ;
          }
        }
      }
    }

    // If still below effectiveMin (common for small dimensions like 140x60 signatures),
    // pad using valid format-compliant metadata segment so dimensions & visual quality stay crisp
    if (bestBlob.size < effectiveMin && (effectiveMax === 0 || effectiveMax >= effectiveMin)) {
      let padTarget;
      if (effectiveMax > 0) {
        const range = effectiveMax - effectiveMin;
        const buffer = range >= 4096 ? 1536 : Math.floor(range * 0.4);
        padTarget = Math.min(effectiveMax, effectiveMin + buffer);
      } else {
        padTarget = effectiveMin + 1024;
      }
      bestBlob = await padImageBlob(
        bestBlob,
        mimeType,
        padTarget,
        effectiveMax > 0 ? effectiveMax : Infinity
      );
    }
  }

  const previewUrl = URL.createObjectURL(bestBlob);

  return {
    blob: bestBlob,
    previewUrl,
    width: finalW,
    height: finalH,
    size: bestBlob.size,
    mimeType
  };
}
