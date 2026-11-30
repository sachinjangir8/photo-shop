/**
 * Dimension and unit conversion utilities
 * 
 * Formula:
 * For cm: Pixels = Physical size × DPI / 2.54
 * For inches: Pixels = Physical size × DPI
 */

export const DPI_DEFAULT = 300;

export function cmToPixels(cm, dpi = DPI_DEFAULT) {
  const val = parseFloat(cm);
  if (isNaN(val) || val <= 0) return 0;
  return Math.round((val * dpi) / 2.54);
}

export function pixelsToCm(pixels, dpi = DPI_DEFAULT) {
  const val = parseFloat(pixels);
  if (isNaN(val) || val <= 0) return 0;
  return parseFloat(((val * 2.54) / dpi).toFixed(2));
}

export function inchesToPixels(inches, dpi = DPI_DEFAULT) {
  const val = parseFloat(inches);
  if (isNaN(val) || val <= 0) return 0;
  return Math.round(val * dpi);
}

export function pixelsToInches(pixels, dpi = DPI_DEFAULT) {
  const val = parseFloat(pixels);
  if (isNaN(val) || val <= 0) return 0;
  return parseFloat((val / dpi).toFixed(2));
}

export function percentageToPixels(originalPx, percentage) {
  const orig = parseFloat(originalPx);
  const pct = parseFloat(percentage);
  if (isNaN(orig) || isNaN(pct) || orig <= 0 || pct <= 0) return orig;
  return Math.round((orig * pct) / 100);
}

export function calculateAspectRatio(width, height) {
  if (!width || !height || height === 0) return 1;
  return width / height;
}

export function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

export function getAspectRatioLabel(width, height) {
  if (!width || !height) return '';
  const divisor = gcd(Math.round(width), Math.round(height));
  const wRatio = Math.round(width) / divisor;
  const hRatio = Math.round(height) / divisor;
  if (wRatio > 50 || hRatio > 50) {
    return (width / height).toFixed(2) + ':1';
  }
  return `${wRatio}:${hRatio}`;
}
