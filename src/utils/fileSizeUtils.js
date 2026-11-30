/**
 * Utility functions for file size formatting and calculations
 */

export function formatBytes(bytes, decimals = 2) {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

export function parseSizeToBytes(value, unit = 'KB') {
  const num = parseFloat(value);
  if (isNaN(num) || num <= 0) return 0;
  if (unit === 'MB') return num * 1024 * 1024;
  if (unit === 'KB') return num * 1024;
  return num;
}

export function calculateReductionPercentage(originalSize, newSize) {
  if (!originalSize || originalSize === 0 || !newSize) return 0;
  const diff = originalSize - newSize;
  const percent = (diff / originalSize) * 100;
  return Math.max(0, parseFloat(percent.toFixed(1)));
}
