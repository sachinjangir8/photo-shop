import React, { useState, useEffect, useRef } from 'react';
import ImagePreview from '../components/ImagePreview';
import ImageInfo from '../components/ImageInfo';
import DownloadPanel from '../components/DownloadPanel';
import CompressionControls from '../components/CompressionControls';
import UploadArea from '../components/UploadArea';
import { processImageCanvas, compressToTargetSize } from '../utils/imageProcessing';

export default function CompressPage({ 
  activeImage, 
  onFilesSelected, 
  onRemove, 
  onReplace,
  onAddToHistory 
}) {
  const [compressSettings, setCompressSettings] = useState(null);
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
        let res;
        const mimeType = activeImage.type || 'image/jpeg';

        if (compressSettings?.mode === 'target' && (compressSettings?.targetBytes || compressSettings?.minBytes)) {
          res = await compressToTargetSize({
            imageSrc: activeImage.previewUrl,
            minBytes: compressSettings.minBytes || 0,
            maxBytes: compressSettings.targetBytes || 0,
            mimeType
          });
        } else {
          const quality = compressSettings?.quality ?? 0.8;
          res = await processImageCanvas({
            imageSrc: activeImage.previewUrl,
            width: activeImage.width,
            height: activeImage.height,
            quality,
            mimeType
          });
        }

        if (lastProcessedUrlRef.current) {
          URL.revokeObjectURL(lastProcessedUrlRef.current);
        }
        lastProcessedUrlRef.current = res.previewUrl;

        setProcessedResult(res);
      } catch (err) {
        console.error('Compression error:', err);
      } finally {
        setIsProcessing(false);
      }
    }, 200);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [activeImage, compressSettings]);

  if (!activeImage) {
    return (
      <div className="max-w-2xl mx-auto space-y-4 py-8">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Compress Image</h2>
          <p className="text-sm text-slate-500">Reduce file size using quality sliders or exact KB targets</p>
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
        <CompressionControls
          originalSize={activeImage.size}
          mimeType={activeImage.type}
          onSettingsChange={setCompressSettings}
        />
        <DownloadPanel
          processedResult={processedResult}
          originalName={activeImage.name}
          toolName="Compressed"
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
