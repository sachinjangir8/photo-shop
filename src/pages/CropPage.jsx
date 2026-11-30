import React, { useState, useEffect, useRef } from 'react';
import ImagePreview from '../components/ImagePreview';
import ImageInfo from '../components/ImageInfo';
import DownloadPanel from '../components/DownloadPanel';
import Cropper from '../components/Cropper';
import UploadArea from '../components/UploadArea';
import { processImageCanvas } from '../utils/imageProcessing';

export default function CropPage({ 
  activeImage, 
  onFilesSelected, 
  onRemove, 
  onReplace,
  onAddToHistory 
}) {
  const [cropConfig, setCropConfig] = useState(null);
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
        const crop = cropConfig ? cropConfig.crop : null;
        const rotate = cropConfig ? cropConfig.rotate : 0;
        const flipH = cropConfig ? cropConfig.flipH : false;
        const flipV = cropConfig ? cropConfig.flipV : false;

        const res = await processImageCanvas({
          imageSrc: activeImage.previewUrl,
          crop,
          rotate,
          flipH,
          flipV,
          mimeType: activeImage.type || 'image/jpeg',
          quality: 0.92
        });

        if (lastProcessedUrlRef.current) {
          URL.revokeObjectURL(lastProcessedUrlRef.current);
        }
        lastProcessedUrlRef.current = res.previewUrl;

        setProcessedResult(res);
      } catch (err) {
        console.error('Crop processing error:', err);
      } finally {
        setIsProcessing(false);
      }
    }, 150);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [activeImage, cropConfig]);

  if (!activeImage) {
    return (
      <div className="max-w-2xl mx-auto space-y-4 py-8">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Crop & Rotate Image</h2>
          <p className="text-sm text-slate-500">Crop to standard aspect ratios, rotate 90°, flip, or specify exact pixel boundaries</p>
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
        <Cropper
          imageSrc={activeImage.previewUrl}
          naturalWidth={activeImage.width}
          naturalHeight={activeImage.height}
          onCropComplete={setCropConfig}
        />
        <DownloadPanel
          processedResult={processedResult}
          originalName={activeImage.name}
          toolName="Cropped"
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
