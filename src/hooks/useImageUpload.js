import { useState, useCallback } from 'react';
import { getMimeTypeFromExt } from '../utils/formatUtils';

export function useImageUpload() {
  const [images, setImages] = useState([]); // array of { id, file, name, size, type, width, height, previewUrl }
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [error, setError] = useState(null);

  const activeImage = images[activeImageIndex] || null;

  const addFiles = useCallback(async (fileList) => {
    setError(null);
    const newItems = [];

    for (const file of Array.from(fileList)) {
      if (!file.type.startsWith('image/') && !file.name.match(/\.(jpg|jpeg|png|webp|bmp|gif|svg)$/i)) {
        setError(`"${file.name}" is not a recognized image format.`);
        continue;
      }

      try {
        const previewUrl = URL.createObjectURL(file);
        const img = new Image();
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = () => reject(new Error('Failed to load image preview'));
          img.src = previewUrl;
        });

        newItems.push({
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          file,
          name: file.name,
          size: file.size,
          type: file.type || getMimeTypeFromExt(file.name),
          width: img.naturalWidth,
          height: img.naturalHeight,
          previewUrl
        });
      } catch (err) {
        setError(`Could not process "${file.name}": ${err.message}`);
      }
    }

    if (newItems.length > 0) {
      setImages((prev) => {
        const updated = [...prev, ...newItems];
        return updated;
      });
    }
  }, []);

  const removeImage = useCallback((id) => {
    setImages((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target && target.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      const updated = prev.filter((item) => item.id !== id);
      return updated;
    });
    setActiveImageIndex((prevIndex) => Math.max(0, prevIndex - 1));
  }, []);

  const clearImages = useCallback(() => {
    images.forEach((img) => {
      if (img.previewUrl) URL.revokeObjectURL(img.previewUrl);
    });
    setImages([]);
    setActiveImageIndex(0);
  }, [images]);

  const replaceActiveImage = useCallback(async (file) => {
    if (!file) return;
    setError(null);
    try {
      const previewUrl = URL.createObjectURL(file);
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = previewUrl;
      });

      setImages((prev) => {
        const cur = prev[activeImageIndex];
        if (cur?.previewUrl) URL.revokeObjectURL(cur.previewUrl);
        const next = [...prev];
        next[activeImageIndex] = {
          id: cur ? cur.id : Date.now().toString(),
          file,
          name: file.name,
          size: file.size,
          type: file.type || getMimeTypeFromExt(file.name),
          width: img.naturalWidth,
          height: img.naturalHeight,
          previewUrl
        };
        return next;
      });
    } catch (err) {
      setError(`Failed to replace image: ${err.message}`);
    }
  }, [activeImageIndex]);

  return {
    images,
    activeImage,
    activeImageIndex,
    setActiveImageIndex,
    addFiles,
    removeImage,
    clearImages,
    replaceActiveImage,
    error,
    setError
  };
}
