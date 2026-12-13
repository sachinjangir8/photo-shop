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
