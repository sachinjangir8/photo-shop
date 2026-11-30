import React, { useState, useEffect, useRef } from 'react';
import ImagePreview from '../components/ImagePreview';
import ImageInfo from '../components/ImageInfo';
import DownloadPanel from '../components/DownloadPanel';
import FormatConverterControls from '../components/FormatConverter';
import UploadArea from '../components/UploadArea';
import { processImageCanvas } from '../utils/imageProcessing';

export default function ConvertPage({ 
  activeImage, 
  onFilesSelected, 
  onRemove, 
  onReplace,
  onAddToHistory 
}) {
  const [convertOptions, setConvertOptions] = useState(null);
  const [processedResult, setProcessedResult] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const debounceTimer = useRef(null);
  const lastProcessedUrlRef = useRef(null);

  useEffect(() => {
    if (!activeImage) {
      if (lastProcessedUrlRef.current) {
        URL.revokeObjectURL(lastProcessedUrlRef.current);
        lastProcessedUrlRef.current = null;
      }
      setProcessedResult(null);
      return;
    }

    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    debounceTimer.current = setTimeout(async () => {
      setIsProcessing(true);
      try {
        const mimeType = convertOptions?.targetMime || 'image/jpeg';
        const quality = convertOptions?.quality || 0.9;
        const backgroundColor = convertOptions?.backgroundColor || null;

        const res = await processImageCanvas({
          imageSrc: activeImage.previewUrl,
          width: activeImage.width,
          height: activeImage.height,
          mimeType,
          quality,
          backgroundColor
        });

        // Revoke previous processed previewUrl to prevent memory leak
        if (lastProcessedUrlRef.current) {
          URL.revokeObjectURL(lastProcessedUrlRef.current);
        }
        lastProcessedUrlRef.current = res.previewUrl;

        setProcessedResult(res);
      } catch (err) {
        console.error('Convert error:', err);
      } finally {
        setIsProcessing(false);
      }
    }, 150);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [activeImage, convertOptions]);

  if (!activeImage) {
    return (
      <div className="max-w-2xl mx-auto space-y-4 py-8">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Convert Image Format</h2>
          <p className="text-sm text-slate-500">Convert between JPG, PNG, WEBP, BMP, and GIF with transparency options</p>
        </div>
        <UploadArea onFilesSelected={onFilesSelected} />
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 h-full items-start">
      {/* Center panel: Image Preview */}
      <div className="w-full lg:col-span-5 h-[340px] sm:h-[450px] lg:h-[560px] order-1 lg:order-2">
        <ImagePreview
          originalUrl={activeImage.previewUrl}
          processedUrl={processedResult?.previewUrl}
          isProcessing={isProcessing}
        />
      </div>

      {/* Left panel: Settings */}
      <div className="w-full lg:col-span-4 space-y-4 order-2 lg:order-1">
        <FormatConverterControls
          currentMimeType={activeImage.type}
          onConverterChange={setConvertOptions}
        />
        <DownloadPanel
          processedResult={processedResult}
          originalName={activeImage.name}
          toolName="Converted"
        />
      </div>

      {/* Right panel: Details */}
      <div className="w-full lg:col-span-3 space-y-4 order-3">
        <ImageInfo
          activeImage={activeImage}
          processedResult={processedResult}
          onRemove={onRemove}
          onReplace={onReplace}
        />
      </div>
    </div>
  );
}
