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
  const img = await loadImage(imageSrc);

  // 1. Source bounds to sample from
  const srcX = crop ? crop.x : 0;
  const srcY = crop ? crop.y : 0;
  const srcW = crop ? crop.width : img.naturalWidth;
  const srcH = crop ? crop.height : img.naturalHeight;

  // 2. Output target dimensions
  const outW = Math.round(width || srcW);
  const outH = Math.round(height || srcH);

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
 * Intelligent binary search compressor to match a target file size (KB)
 */
export async function compressToTargetSize({
  imageSrc,
  targetBytes,
  mimeType = 'image/jpeg',
  backgroundColor = '#ffffff',
  maxIterations = 7
}) {
  const img = await loadImage(imageSrc);
  const origW = img.naturalWidth;
  const origH = img.naturalHeight;

  // If format doesn't support lossy quality (PNG), we downscale slightly if necessary
  const supportsQuality = mimeType === 'image/jpeg' || mimeType === 'image/webp';

  if (!supportsQuality) {
    // Try without scale first
    let res = await processImageCanvas({
      imageSrc,
      width: origW,
      height: origH,
      mimeType,
      backgroundColor
    });
    if (res.size <= targetBytes) return res;

    // Binary search on dimension scale
    let minScale = 0.1;
    let maxScale = 0.95;
    let bestRes = res;

    for (let i = 0; i < maxIterations; i++) {
      const midScale = (minScale + maxScale) / 2;
      res = await processImageCanvas({
        imageSrc,
        width: Math.round(origW * midScale),
        height: Math.round(origH * midScale),
        mimeType,
        backgroundColor
      });
      if (res.size <= targetBytes) {
        bestRes = res;
        minScale = midScale; // Try larger
      } else {
        maxScale = midScale;
      }
    }
    return bestRes;
  }

  // For JPEG/WEBP: Binary search quality
  let minQ = 0.05;
  let maxQ = 0.98;
  let bestRes = null;

  for (let i = 0; i < maxIterations; i++) {
    const midQ = (minQ + maxQ) / 2;
    const res = await processImageCanvas({
      imageSrc,
      width: origW,
      height: origH,
      quality: midQ,
      mimeType,
      backgroundColor
    });

    if (res.size <= targetBytes) {
      bestRes = res;
      minQ = midQ; // Try higher quality
    } else {
      maxQ = midQ; // Try lower quality
      if (!bestRes || res.size < bestRes.size) {
        bestRes = res;
      }
    }
  }

  // If still over target bytes even at low quality, downscale dimensions
  if (bestRes && bestRes.size > targetBytes) {
    let scale = Math.sqrt(targetBytes / bestRes.size) * 0.9;
    scale = Math.max(0.2, Math.min(scale, 0.9));
    bestRes = await processImageCanvas({
      imageSrc,
      width: Math.round(origW * scale),
      height: Math.round(origH * scale),
      quality: 0.75,
      mimeType,
      backgroundColor
    });
  }

  return bestRes;
}
