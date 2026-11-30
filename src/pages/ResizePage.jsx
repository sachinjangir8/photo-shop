import React, { useState, useEffect, useRef } from 'react';
import ImagePreview from '../components/ImagePreview';
import ImageInfo from '../components/ImageInfo';
import DownloadPanel from '../components/DownloadPanel';
import ResizeControls from '../components/ResizeControls';
import UploadArea from '../components/UploadArea';
import { processImageCanvas } from '../utils/imageProcessing';

export default function ResizePage({ 
  activeImage, 
  onFilesSelected, 
  onRemove, 
  onReplace,
  onAddToHistory 
}) {
  const [resizeOptions, setResizeOptions] = useState(null);
  const [processedResult, setProcessedResult] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const debounceTimer = useRef(null);
  const lastProcessedUrlRef = useRef(null);

  // When active image changes or resize options change, reprocess canvas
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
        const targetW = resizeOptions ? resizeOptions.width : activeImage.width;
        const targetH = resizeOptions ? resizeOptions.height : activeImage.height;

        const res = await processImageCanvas({
          imageSrc: activeImage.previewUrl,
          width: targetW,
          height: targetH,
          mimeType: activeImage.type || 'image/jpeg',
          quality: 0.92
        });

        if (lastProcessedUrlRef.current) {
          URL.revokeObjectURL(lastProcessedUrlRef.current);
        }
        lastProcessedUrlRef.current = res.previewUrl;

        setProcessedResult(res);
      } catch (err) {
        console.error('Resize error:', err);
      } finally {
        setIsProcessing(false);
      }
    }, 150);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [activeImage, resizeOptions]);

  if (!activeImage) {
    return (
      <div className="max-w-2xl mx-auto space-y-4 py-8">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Resize Image</h2>
          <p className="text-sm text-slate-500">Upload an image to resize by pixels, cm, inches, or percentage</p>
        </div>
        <UploadArea onFilesSelected={onFilesSelected} />
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 h-full items-start">
      {/* Center panel: Image Preview (appears on top on mobile) */}
      <div className="w-full lg:col-span-5 h-[340px] sm:h-[450px] lg:h-[560px] order-1 lg:order-2">
        <ImagePreview
          originalUrl={activeImage.previewUrl}
          processedUrl={processedResult?.previewUrl}
          isProcessing={isProcessing}
        />
      </div>

      {/* Left panel: Settings */}
      <div className="w-full lg:col-span-4 space-y-4 order-2 lg:order-1">
        <ResizeControls
          originalWidth={activeImage.width}
          originalHeight={activeImage.height}
          onResizeChange={setResizeOptions}
        />
        <DownloadPanel
          processedResult={processedResult}
          originalName={activeImage.name}
          toolName="Resized"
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
