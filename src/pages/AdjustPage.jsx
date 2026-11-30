import React, { useState, useEffect, useRef } from 'react';
import { 
  Sun, 
  Contrast, 
  Droplet, 
  RotateCcw, 
  EyeOff, 
  Sparkles,
  SlidersHorizontal,
  Flame
} from 'lucide-react';
import ImagePreview from '../components/ImagePreview';
import ImageInfo from '../components/ImageInfo';
import DownloadPanel from '../components/DownloadPanel';
import UploadArea from '../components/UploadArea';
import { processImageCanvas } from '../utils/imageProcessing';

export default function AdjustPage({ 
  activeImage, 
  onFilesSelected, 
  onRemove, 
  onReplace,
  onAddToHistory 
}) {
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [blur, setBlur] = useState(0);
  const [sharpen, setSharpen] = useState(false);

  const [processedResult, setProcessedResult] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const debounceTimer = useRef(null);
  const lastProcessedUrlRef = useRef(null);

  const handleResetFilters = () => {
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setGrayscale(0);
    setBlur(0);
    setSharpen(false);
  };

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
        const res = await processImageCanvas({
          imageSrc: activeImage.previewUrl,
          width: activeImage.width,
          height: activeImage.height,
          filters: {
            brightness,
            contrast,
            saturate,
            grayscale,
            blur
          },
          sharpen,
          mimeType: activeImage.type || 'image/jpeg',
          quality: 0.92
        });

        if (lastProcessedUrlRef.current) {
          URL.revokeObjectURL(lastProcessedUrlRef.current);
        }
        lastProcessedUrlRef.current = res.previewUrl;

        setProcessedResult(res);
      } catch (err) {
        console.error('Adjust error:', err);
      } finally {
        setIsProcessing(false);
      }
    }, 150);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [activeImage, brightness, contrast, saturate, grayscale, blur, sharpen]);

  if (!activeImage) {
    return (
      <div className="max-w-2xl mx-auto space-y-4 py-8">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Color & Filters</h2>
          <p className="text-sm text-slate-500">Fine tune brightness, contrast, saturation, grayscale, blur and sharpening</p>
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

      {/* Left panel: Sliders */}
      <div className="w-full lg:col-span-4 space-y-4 order-2 lg:order-1">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-violet-500" />
              Image Adjustments
            </h4>
            <button
              onClick={handleResetFilters}
              className="text-xs text-slate-500 hover:text-violet-600 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>

          {/* Brightness */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                Brightness
              </span>
              <span className="font-semibold">{brightness}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="200"
              value={brightness}
              onChange={(e) => setBrightness(parseInt(e.target.value))}
              className="w-full accent-violet-600"
            />
          </div>

          {/* Contrast */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Contrast className="w-3.5 h-3.5 text-blue-500" />
                Contrast
              </span>
              <span className="font-semibold">{contrast}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="200"
              value={contrast}
              onChange={(e) => setContrast(parseInt(e.target.value))}
              className="w-full accent-violet-600"
            />
          </div>

          {/* Saturation */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <Droplet className="w-3.5 h-3.5 text-rose-500" />
                Saturation
              </span>
              <span className="font-semibold">{saturate}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="200"
              value={saturate}
              onChange={(e) => setSaturate(parseInt(e.target.value))}
              className="w-full accent-violet-600"
            />
          </div>

          {/* Grayscale */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                Grayscale (B&W)
              </span>
              <span className="font-semibold">{grayscale}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={grayscale}
              onChange={(e) => setGrayscale(parseInt(e.target.value))}
              className="w-full accent-violet-600"
            />
          </div>

          {/* Blur */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Blur</span>
              <span className="font-semibold">{blur}px</span>
            </div>
            <input
              type="range"
              min="0"
              max="20"
              value={blur}
              onChange={(e) => setBlur(parseInt(e.target.value))}
              className="w-full accent-violet-600"
            />
          </div>

          {/* Sharpen Toggle */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Sharpen Convolution
            </span>
            <button
              onClick={() => setSharpen(!sharpen)}
              className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                sharpen
                  ? 'bg-violet-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              {sharpen ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        </div>

        <DownloadPanel
          processedResult={processedResult}
          originalName={activeImage.name}
          toolName="Enhanced"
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
