/**
 * Image format definitions and helper utilities
 */

export const SUPPORTED_FORMATS = [
  { id: 'image/jpeg', ext: 'jpg', name: 'JPG / JPEG', lossy: true, supportsAlpha: false },
  { id: 'image/png', ext: 'png', name: 'PNG', lossy: false, supportsAlpha: true },
  { id: 'image/webp', ext: 'webp', name: 'WEBP', lossy: true, supportsAlpha: true },
  { id: 'image/bmp', ext: 'bmp', name: 'BMP', lossy: false, supportsAlpha: false },
  { id: 'image/gif', ext: 'gif', name: 'GIF (Static)', lossy: false, supportsAlpha: true }
];

export function getMimeTypeFromExt(filename) {
  if (!filename) return 'image/jpeg';
  const ext = filename.split('.').pop().toLowerCase();
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'bmp':
      return 'image/bmp';
    case 'gif':
      return 'image/gif';
    default:
      return 'image/jpeg';
  }
}

export function getExtFromMime(mime) {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/bmp':
      return 'bmp';
    case 'image/gif':
      return 'gif';
    default:
      return 'jpg';
  }
}

export function replaceExtension(filename, newExt) {
  if (!filename) return `image.${newExt}`;
  const lastDot = filename.lastIndexOf('.');
  if (lastDot === -1) return `${filename}.${newExt}`;
  return `${filename.substring(0, lastDot)}.${newExt}`;
}

export function checkBrowserSupport(mimeType) {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const data = canvas.toDataURL(mimeType);
  return data.startsWith(`data:${mimeType}`);
}
