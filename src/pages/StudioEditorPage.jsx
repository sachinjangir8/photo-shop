import React, { useState, useEffect, useRef } from 'react';
import { 
  Scaling, 
  Minimize2, 
  RefreshCw, 
  Crop as CropIcon, 
  SlidersHorizontal, 
  RotateCw, 
  FlipHorizontal, 
  FlipVertical, 
  Palette, 
  UserSquare2, 
  RotateCcw, 
  Lock, 
  Unlock, 
  Sun, 
  Contrast, 
  Droplet, 
  EyeOff, 
  Sparkles, 
  Download, 
  CheckCircle2, 
  Info,
  Layers,
  Wand2
} from 'lucide-react';
import ImagePreview from '../components/ImagePreview';
import ImageInfo from '../components/ImageInfo';
import UploadArea from '../components/UploadArea';
import { processImageCanvas, compressToTargetSize, triggerDownload } from '../utils/imageProcessing';
import { 
  cmToPixels, 
  pixelsToCm, 
  inchesToPixels, 
  pixelsToInches, 
  percentageToPixels, 
  DPI_DEFAULT,
  getAspectRatioLabel 
} from '../utils/dimensionUtils';
import { SUPPORTED_FORMATS, getExtFromMime, replaceExtension } from '../utils/formatUtils';
import { formatBytes } from '../utils/fileSizeUtils';

const CROP_RATIO_PRESETS = [
  { label: 'Free', value: 'free' },
  { label: '1:1 Square', value: '1:1', ratio: 1 },
  { label: '4:3 Standard', value: '4:3', ratio: 4 / 3 },
  { label: '16:9 Wide', value: '16:9', ratio: 16 / 9 },
  { label: '3:4 Portrait', value: '3:4', ratio: 3 / 4 },
  { label: 'Passport (3.5:4.5)', value: '3.5:4.5', ratio: 3.5 / 4.5 },
];

const GOVT_PRESETS = [
  { label: 'DSSSB Postcard (500×700)', w: 500, h: 700, minKb: 0, maxKb: 300, bg: '#FFFFFF' },
  { label: 'Passport Photo (413×531)', w: 413, h: 531, minKb: 20, maxKb: 100, bg: '#FFFFFF' },
  { label: 'SSC CGL/CHSL (413×531)', w: 413, h: 531, minKb: 20, maxKb: 50, bg: '#FFFFFF' },
  { label: 'UPSC Civil Services (350×350)', w: 350, h: 350, minKb: 20, maxKb: 100, bg: '#FFFFFF' },
  { label: 'IBPS / RRB Signature (140×60)', w: 140, h: 60, minKb: 10, maxKb: 20, bg: '#FFFFFF' },
  { label: 'Govt Signature (280×120)', w: 280, h: 120, minKb: 10, maxKb: 20, bg: '#FFFFFF' },
];

export default function StudioEditorPage({ 
  activeImage, 
  onFilesSelected, 
  onRemove, 
  onReplace,
  onAddToHistory 
}) {
  // Navigation inside the unified editor sidebar
  const [activeSection, setActiveSection] = useState('resize'); // resize | crop | adjust | compress | convert | govt

  // 1. Resize state
  const [unit, setUnit] = useState('pixels'); // pixels | cm | inches | percentage
  const [targetWidth, setTargetWidth] = useState(activeImage?.width || 800);
  const [targetHeight, setTargetHeight] = useState(activeImage?.height || 600);
  const [lockAspect, setLockAspect] = useState(true);
  const [dpi, setDpi] = useState(DPI_DEFAULT);
  const [percentage, setPercentage] = useState(100);

  // 2. Crop & Transform state
  const [cropPreset, setCropPreset] = useState('free');
  const [cropBox, setCropBox] = useState(null);
  const [rotate, setRotate] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  // 3. Color & Adjustments state
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [blur, setBlur] = useState(0);
  const [sharpen, setSharpen] = useState(false);

  // 4. Format & Background state
  const [targetMime, setTargetMime] = useState('image/jpeg');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [bgMode, setBgMode] = useState('none'); // 'none' | 'signature' | 'backdrop'
  const [signatureStyle, setSignatureStyle] = useState('white-keep-ink'); // 'white-keep-ink' | 'white-black-ink' | 'black-white-ink' | 'transparent'
  const [sigSensitivity, setSigSensitivity] = useState(52);
  const [backdropTolerance, setBackdropTolerance] = useState(28);
  const [exportQuality, setExportQuality] = useState(90);

  // 5. Compression limit state
  const [useMaxKb, setUseMaxKb] = useState(false);
  const [minKbLimit, setMinKbLimit] = useState(0);
  const [maxKbLimit, setMaxKbLimit] = useState(100);

  // 6. Govt & Custom Presets state
  const [govtPresets, setGovtPresets] = useState(() => {
    try {
      const saved = localStorage.getItem('image_studio_custom_presets');
      return saved ? [...GOVT_PRESETS, ...JSON.parse(saved)] : GOVT_PRESETS;
    } catch {
      return GOVT_PRESETS;
    }
  });
  const [showAddPreset, setShowAddPreset] = useState(false);
  const [customPresetName, setCustomPresetName] = useState('');
  const [customPresetW, setCustomPresetW] = useState(500);
  const [customPresetH, setCustomPresetH] = useState(700);
  const [customPresetMinKb, setCustomPresetMinKb] = useState(0);
  const [customPresetKb, setCustomPresetKb] = useState(100);
  const [customPresetBg, setCustomPresetBg] = useState('#FFFFFF');

  // Output export name
  const [customFilename, setCustomFilename] = useState(() => {
    return activeImage?.name ? replaceExtension(activeImage.name, 'jpg') : 'edited-image.jpg';
  });

  // Processing state
  const [processedResult, setProcessedResult] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const debounceTimer = useRef(null);
  const lastProcessedUrlRef = useRef(null);

  // Sync state when active image changes
  useEffect(() => {
    if (activeImage) {
      setTargetWidth(activeImage.width);
      setTargetHeight(activeImage.height);
      setPercentage(100);
      setCropBox({ x: 0, y: 0, width: activeImage.width, height: activeImage.height });
      setRotate(0);
      setFlipH(false);
      setFlipV(false);
      setBrightness(100);
      setContrast(100);
      setSaturate(100);
      setGrayscale(0);
      setBlur(0);
      setSharpen(false);
      const ext = getExtFromMime(targetMime);
      setCustomFilename(replaceExtension(activeImage.name, ext));
    }
  }, [activeImage]);

  // Unified pipeline execution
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
        const crop = cropBox && (cropBox.width !== activeImage.width || cropBox.height !== activeImage.height || cropBox.x !== 0 || cropBox.y !== 0) ? cropBox : null;
        const backgroundColor = targetMime === 'image/jpeg' ? bgColor : null;
        const filters = {
          brightness,
          contrast,
          saturate,
          grayscale,
          blur
        };

        const hasKbConstraint = useMaxKb && (minKbLimit > 0 || maxKbLimit > 0);
        const validMinKb = Math.max(0, Number(minKbLimit) || 0);
        const validMaxKb = Math.max(0, Number(maxKbLimit) || 0);
        const effectiveSigStyle = (bgMode === 'signature' && signatureStyle === 'transparent' && targetMime === 'image/jpeg')
          ? 'white-keep-ink'
          : signatureStyle;
        const effectiveBackdropColor = (bgMode === 'backdrop' && bgColor === 'transparent' && targetMime === 'image/jpeg')
          ? '#FFFFFF'
          : bgColor;
        const bgEffect = bgMode !== 'none'
          ? {
              mode: bgMode,
              signatureStyle: effectiveSigStyle,
              sensitivity: sigSensitivity,
              backdropColor: effectiveBackdropColor,
              tolerance: backdropTolerance
            }
          : null;

        let res;
        if (hasKbConstraint) {
          res = await compressToTargetSize({
            imageSrc: activeImage.previewUrl,
            minBytes: validMinKb * 1024,
            maxBytes: validMaxKb * 1024,
            quality: exportQuality / 100,
            mimeType: targetMime,
            backgroundColor,
            transformOptions: {
              width: targetWidth,
              height: targetHeight,
              crop,
              rotate,
              flipH,
              flipV,
              filters,
              sharpen,
              bgEffect
            }
          });
        } else {
          res = await processImageCanvas({
            imageSrc: activeImage.previewUrl,
            width: targetWidth,
            height: targetHeight,
            crop,
            rotate,
            flipH,
            flipV,
            filters,
            sharpen,
            backgroundColor,
            bgEffect,
            mimeType: targetMime,
            quality: exportQuality / 100
          });
        }

        if (lastProcessedUrlRef.current) {
          URL.revokeObjectURL(lastProcessedUrlRef.current);
        }
        lastProcessedUrlRef.current = res.previewUrl;

        setProcessedResult(res);
      } catch (err) {
        console.error('Unified processing error:', err);
      } finally {
        setIsProcessing(false);
      }
    }, 150);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [
    activeImage,
    targetWidth,
    targetHeight,
    cropBox,
    rotate,
    flipH,
    flipV,
    brightness,
    contrast,
    saturate,
    grayscale,
    blur,
    sharpen,
    targetMime,
    bgColor,
    bgMode,
    signatureStyle,
    sigSensitivity,
    backdropTolerance,
    exportQuality,
    useMaxKb,
    minKbLimit,
    maxKbLimit
  ]);

  if (!activeImage) {
    return (
      <div className="max-w-2xl mx-auto space-y-4 py-8">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">All-in-One Image Studio</h2>
          <p className="text-sm text-slate-500">Upload a picture to resize, compress, crop, adjust colors, and convert in one workflow</p>
        </div>
        <UploadArea onFilesSelected={onFilesSelected} />
      </div>
    );
  }

  // Handle Resize changes
  const aspect = activeImage.width / (activeImage.height || 1);

  const handleWidthChange = (val) => {
    const num = Math.max(1, parseInt(val) || 0);
    setTargetWidth(num);
    if (lockAspect && aspect > 0) {
      setTargetHeight(Math.round(num / aspect));
    }
  };

  const handleHeightChange = (val) => {
    const num = Math.max(1, parseInt(val) || 0);
    setTargetHeight(num);
    if (lockAspect && aspect > 0) {
      setTargetWidth(Math.round(num * aspect));
    }
  };

  const handleCropRatioSelect = (preset) => {
    setCropPreset(preset.value);
    if (preset.value === 'free') {
      setCropBox({ x: 0, y: 0, width: activeImage.width, height: activeImage.height });
      return;
    }
    const targetRatio = preset.ratio;
    let newW = activeImage.width;
    let newH = Math.round(newW / targetRatio);
    if (newH > activeImage.height) {
      newH = activeImage.height;
      newW = Math.round(newH * targetRatio);
    }
    const newX = Math.round((activeImage.width - newW) / 2);
    const newY = Math.round((activeImage.height - newH) / 2);
    setCropBox({ x: newX, y: newY, width: newW, height: newH });
  };

  const handleApplyGovtPreset = (p) => {
    setTargetWidth(p.w);
    setTargetHeight(p.h);
    setUseMaxKb(true);
    setMinKbLimit(p.minKb || 0);
    setMaxKbLimit(p.maxKb);
    setBgColor(p.bg || '#FFFFFF');
    setTargetMime('image/jpeg');
  };

  const handleSaveCustomPreset = () => {
    if (!customPresetName.trim()) return;
    const newPreset = {
      id: `custom-${Date.now()}`,
      label: customPresetName.trim(),
      w: customPresetW,
      h: customPresetH,
      minKb: customPresetMinKb,
      maxKb: customPresetKb,
      bg: customPresetBg,
      isCustom: true
    };
    const next = [...govtPresets, newPreset];
    setGovtPresets(next);
    handleApplyGovtPreset(newPreset);
    setCustomPresetName('');
    setShowAddPreset(false);
    try {
      const customOnly = next.filter((p) => p.isCustom);
      localStorage.setItem('image_studio_custom_presets', JSON.stringify(customOnly));
    } catch {}
  };

  const handleDeleteCustomPreset = (label, e) => {
    e.stopPropagation();
    const next = govtPresets.filter((p) => p.label !== label);
    setGovtPresets(next);
    try {
      const customOnly = next.filter((p) => p.isCustom);
      localStorage.setItem('image_studio_custom_presets', JSON.stringify(customOnly));
    } catch {}
  };

  const handleDownload = () => {
    if (!processedResult) return;
    const ext = getExtFromMime(processedResult.mimeType || targetMime);
    const finalName = customFilename.endsWith(`.${ext}`) ? customFilename : replaceExtension(customFilename, ext);
    triggerDownload(processedResult.blob || processedResult.previewUrl, finalName);
    onAddToHistory({
      name: activeImage.name,
      tool: 'Studio All-in-One',
      originalSize: activeImage.size,
      processedSize: processedResult.size,
      dimensions: `${processedResult.width} × ${processedResult.height} px`
    });
  };

  const handleResetAll = () => {
    setTargetWidth(activeImage.width);
    setTargetHeight(activeImage.height);
    setPercentage(100);
    setCropBox({ x: 0, y: 0, width: activeImage.width, height: activeImage.height });
    setCropPreset('free');
    setRotate(0);
    setFlipH(false);
    setFlipV(false);
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setGrayscale(0);
    setBlur(0);
    setSharpen(false);
    setTargetMime('image/jpeg');
    setBgColor('#FFFFFF');
    setBgMode('none');
    setSignatureStyle('white-keep-ink');
    setSigSensitivity(52);
    setBackdropTolerance(28);
    setExportQuality(90);
    setUseMaxKb(false);
    setMinKbLimit(0);
    setMaxKbLimit(100);
  };

  const TOOL_TABS = [
    { id: 'resize', label: 'Dimensions', icon: Scaling },
    { id: 'crop', label: 'Crop & Rotate', icon: CropIcon },
    { id: 'adjust', label: 'Color & Filter', icon: SlidersHorizontal },
    { id: 'compress', label: 'Compress (KB)', icon: Minimize2 },
    { id: 'convert', label: 'BG & Format', icon: RefreshCw },
    { id: 'govt', label: 'Govt Presets', icon: UserSquare2 },
  ];

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 h-full items-start">
      {/* Center panel: Image Preview (on mobile, preview appears right at the top for intuitive editing) */}
      <div className="w-full lg:col-span-5 h-[340px] sm:h-[450px] lg:h-[580px] order-1 lg:order-2">
        <ImagePreview
          originalUrl={activeImage.previewUrl}
          processedUrl={processedResult?.previewUrl}
          isProcessing={isProcessing}
        />
      </div>

      {/* Left panel: Multi-Tool Settings */}
      <div className="w-full lg:col-span-4 space-y-4 order-2 lg:order-1">
        {/* Multi-tool Tab Bar */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-2xl text-xs font-semibold">
          {TOOL_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id)}
                className={`py-2 px-1 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Tool Settings Container */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <span className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-indigo-500" />
              {TOOL_TABS.find((t) => t.id === activeSection)?.label} Settings
            </span>
            <button
              onClick={handleResetAll}
              className="text-xs text-slate-400 hover:text-indigo-600 flex items-center gap-1 cursor-pointer"
              title="Reset all settings to default"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset All
            </button>
          </div>

          {/* SECTION 1: RESIZE / DIMENSIONS */}
          {activeSection === 'resize' && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Width (px)</label>
                  <input
                    type="number"
                    min="1"
                    value={targetWidth}
                    onChange={(e) => handleWidthChange(e.target.value)}
                    className="w-full font-bold px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 dark:text-slate-400 mb-1 font-medium">Height (px)</label>
                  <input
                    type="number"
                    min="1"
                    value={targetHeight}
                    onChange={(e) => handleHeightChange(e.target.value)}
                    className="w-full font-bold px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  onClick={() => setLockAspect(!lockAspect)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium transition-colors cursor-pointer ${
                    lockAspect
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {lockAspect ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  <span>{lockAspect ? 'Aspect Locked' : 'Aspect Unlocked'}</span>
                </button>
                <span className="text-slate-400 font-mono text-[11px]">
                  Ratio: {getAspectRatioLabel(targetWidth, targetHeight)}
                </span>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-slate-500">Quick Scale:</span>
                <div className="grid grid-cols-4 gap-1">
                  {[25, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      onClick={() => {
                        setTargetWidth(percentageToPixels(activeImage.width, pct));
                        setTargetHeight(percentageToPixels(activeImage.height, pct));
                      }}
                      className="py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer hover:bg-slate-200"
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: CROP & ROTATE */}
          {activeSection === 'crop' && (
            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-2 font-medium">Crop Ratio Presets</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {CROP_RATIO_PRESETS.map((p) => (
                    <button
                      key={p.value}
                      onClick={() => handleCropRatioSelect(p)}
                      className={`p-2 rounded-xl border text-center font-medium cursor-pointer transition-colors ${
                        cropPreset === p.value
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                          : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <label className="block text-slate-600 dark:text-slate-400 font-medium">Rotate & Flip</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setRotate((prev) => (prev + 90) % 360)}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>+{rotate}°</span>
                  </button>
                  <button
                    onClick={() => setFlipH(!flipH)}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border cursor-pointer ${
                      flipH ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600' : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <FlipHorizontal className="w-3.5 h-3.5" />
                    <span>Flip H</span>
                  </button>
                  <button
                    onClick={() => setFlipV(!flipV)}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-xl border cursor-pointer ${
                      flipV ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600' : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <FlipVertical className="w-3.5 h-3.5" />
                    <span>Flip V</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: COLOR & ADJUSTMENTS */}
          {activeSection === 'adjust' && (
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                    <Sun className="w-3.5 h-3.5 text-amber-500" /> Brightness
                  </span>
                  <span className="font-semibold">{brightness}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="200"
                  value={brightness}
                  onChange={(e) => setBrightness(parseInt(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                    <Contrast className="w-3.5 h-3.5 text-blue-500" /> Contrast
                  </span>
                  <span className="font-semibold">{contrast}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="200"
                  value={contrast}
                  onChange={(e) => setContrast(parseInt(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                    <Droplet className="w-3.5 h-3.5 text-rose-500" /> Saturation
                  </span>
                  <span className="font-semibold">{saturate}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="200"
                  value={saturate}
                  onChange={(e) => setSaturate(parseInt(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                    <EyeOff className="w-3.5 h-3.5 text-slate-500" /> Grayscale
                  </span>
                  <span className="font-semibold">{grayscale}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={grayscale}
                  onChange={(e) => setGrayscale(parseInt(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Sharpen Details
                </span>
                <button
                  onClick={() => setSharpen(!sharpen)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                    sharpen ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600'
                  }`}
                >
                  {sharpen ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          )}

          {/* SECTION 4: COMPRESS (KB LIMIT) */}
          {activeSection === 'compress' && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">Force Target KB Size</p>
                  <p className="text-[11px] text-slate-500">Keep file size within exact Min &amp; Max KB bounds</p>
                </div>
                <button
                  onClick={() => setUseMaxKb(!useMaxKb)}
                  className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                    useMaxKb ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                      useMaxKb ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {useMaxKb && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1">Min Size (KB)</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="0 (No min)"
                        value={minKbLimit}
                        onChange={(e) => setMinKbLimit(Math.max(0, parseInt(e.target.value) || 0))}
                        className="w-full font-bold px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 dark:text-slate-400 mb-1">Max Size (KB)</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="e.g. 20"
                        value={maxKbLimit}
                        onChange={(e) => setMaxKbLimit(Math.max(0, parseInt(e.target.value) || 0))}
                        className="w-full font-bold px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {minKbLimit > 0 && maxKbLimit > 0 && minKbLimit > maxKbLimit && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                      Min KB cannot be greater than Max KB.
                    </p>
                  )}

                  <div className="space-y-1">
                    <span className="text-[11px] text-slate-500">Quick Portal Ranges</span>
                    <div className="grid grid-cols-3 gap-1">
                      {[
                        { label: '10–20 KB', min: 10, max: 20 },
                        { label: '20–50 KB', min: 20, max: 50 },
                        { label: '20–100 KB', min: 20, max: 100 },
                        { label: '50–200 KB', min: 50, max: 200 },
                        { label: '≤ 300 KB', min: 0, max: 300 },
                        { label: '≤ 500 KB', min: 0, max: 500 },
                      ].map((rng) => (
                        <button
                          key={rng.label}
                          onClick={() => {
                            setMinKbLimit(rng.min);
                            setMaxKbLimit(rng.max);
                          }}
                          className={`py-1.5 rounded border text-center font-medium cursor-pointer transition-colors ${
                            minKbLimit === rng.min && maxKbLimit === rng.max
                              ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 font-semibold'
                              : 'border-slate-200 dark:border-slate-700 hover:border-indigo-500'
                          }`}
                        >
                          {rng.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-600 dark:text-slate-400">Quality Level:</span>
                  <span className="font-bold">{exportQuality}%</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={exportQuality}
                  onChange={(e) => setExportQuality(parseInt(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>
          )}

          {/* SECTION 5: BACKGROUND STUDIO & FORMAT CONVERSION */}
          {activeSection === 'convert' && (
            <div className="space-y-4 text-xs">
              {/* Background Removal / Replacement Studio */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-indigo-500" />
                    Background Change (Photo / Sign)
                  </span>
                </div>

                {/* Mode selector */}
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl font-semibold">
                  {[
                    { id: 'none', label: 'Original' },
                    { id: 'signature', label: 'Signature' },
                    { id: 'backdrop', label: 'Photo BG' }
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setBgMode(m.id)}
                      className={`py-1.5 rounded-lg text-center cursor-pointer transition-all ${
                        bgMode === m.id
                          ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {/* Signature Paper Cleanup Options */}
                {bgMode === 'signature' && (
                  <div className="space-y-2.5">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Removes grey paper &amp; uneven shadows cleanly while keeping your signature sharp.
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { id: 'white-keep-ink', label: 'Pure White BG', sub: 'Keep Ink Color' },
                        { id: 'white-black-ink', label: 'White BG + Black', sub: 'Crisp Black Ink' },
                        { id: 'black-white-ink', label: 'Pure Black BG', sub: 'Crisp White Ink' },
                        { id: 'transparent', label: 'Transparent BG', sub: 'PNG / WEBP' },
                      ].map((opt) => {
                        const disabled = opt.id === 'transparent' && targetMime === 'image/jpeg';
                        return (
                          <button
                            key={opt.id}
                            disabled={disabled}
                            onClick={() => setSignatureStyle(opt.id)}
                            className={`p-2 rounded-xl border text-left cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                              signatureStyle === opt.id
                                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <span className="block">{opt.label}</span>
                            <span className="block text-[10px] text-slate-400 font-normal">{opt.sub}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-600 dark:text-slate-400">Paper Cleanup Sensitivity:</span>
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">{sigSensitivity}%</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="90"
                        value={sigSensitivity}
                        onChange={(e) => setSigSensitivity(parseInt(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                  </div>
                )}

                {/* Photo / Portrait Backdrop Replacement Options */}
                {bgMode === 'backdrop' && (
                  <div className="space-y-2.5">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Replaces connected photo backdrop cleanly from image edges.
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { label: 'White', hex: '#FFFFFF' },
                        { label: 'Black', hex: '#000000' },
                        { label: 'Sky Blue', hex: '#E0F2FE' },
                        { label: 'Blue', hex: '#2563EB' },
                      ].map((swatch) => (
                        <button
                          key={swatch.hex}
                          onClick={() => setBgColor(swatch.hex)}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border cursor-pointer transition-all ${
                            bgColor.toUpperCase() === swatch.hex
                              ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 font-bold text-indigo-700 dark:text-indigo-300'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-slate-300"
                            style={{ backgroundColor: swatch.hex }}
                          />
                          <span>{swatch.label}</span>
                        </button>
                      ))}
                      {targetMime !== 'image/jpeg' && (
                        <button
                          onClick={() => setBgColor('transparent')}
                          className={`px-2.5 py-1.5 rounded-lg border cursor-pointer transition-all ${
                            bgColor === 'transparent'
                              ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 font-bold text-indigo-700 dark:text-indigo-300'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                          }`}
                        >
                          Transparent
                        </button>
                      )}
                      <input
                        type="color"
                        value={bgColor === 'transparent' ? '#FFFFFF' : bgColor}
                        onChange={(e) => setBgColor(e.target.value)}
                        className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
                        title="Custom Background Color"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-600 dark:text-slate-400">Edge Tolerance:</span>
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">{backdropTolerance}</span>
                      </div>
                      <input
                        type="range"
                        min="5"
                        max="80"
                        value={backdropTolerance}
                        onChange={(e) => setBackdropTolerance(parseInt(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                  </div>
                )}
              </div>

              <label className="block text-slate-600 dark:text-slate-400 font-medium">Select Output Format</label>
              <div className="grid grid-cols-2 gap-2">
                {SUPPORTED_FORMATS.map((fmt) => (
                  <button
                    key={fmt.id}
                    onClick={() => setTargetMime(fmt.id)}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                      targetMime === fmt.id
                        ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-bold'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span>{fmt.ext.toUpperCase()}</span>
                    <span className="block text-[10px] text-slate-400 font-normal">
                      {fmt.supportsAlpha ? 'Preserves Alpha' : 'No Alpha'}
                    </span>
                  </button>
                ))}
              </div>

              {targetMime === 'image/jpeg' && bgMode === 'none' && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      <Palette className="w-3.5 h-3.5 text-indigo-500" /> Transparent Fill Color:
                    </span>
                    <input
                      type="color"
                      value={bgColor === 'transparent' ? '#FFFFFF' : bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="w-6 h-6 rounded border cursor-pointer"
                    />
                  </div>
                  <div className="flex gap-2 items-center">
                    {['#FFFFFF', '#000000', '#2563EB', '#E0F2FE'].map((c) => (
                      <button
                        key={c}
                        onClick={() => setBgColor(c)}
                        className="w-6 h-6 rounded-full border border-slate-300 cursor-pointer"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                    <span className="font-mono text-[11px] text-slate-400 ml-1">{bgColor}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SECTION 6: GOVT & EXAM PRESETS */}
          {activeSection === 'govt' && (
            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <label className="font-medium text-slate-700 dark:text-slate-300">Form Presets</label>
                <button
                  onClick={() => {
                    setCustomPresetW(targetWidth);
                    setCustomPresetH(targetHeight);
                    setCustomPresetMinKb(useMaxKb ? minKbLimit : 0);
                    setCustomPresetKb(useMaxKb ? maxKbLimit : 100);
                    setShowAddPreset(!showAddPreset);
                  }}
                  className="text-xs text-indigo-600 dark:text-indigo-400 font-bold hover:underline cursor-pointer"
                >
                  {showAddPreset ? 'Cancel' : '+ Create Custom Preset'}
                </button>
              </div>

              {/* Custom Preset Creation Form */}
              {showAddPreset && (
                <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-xl border border-indigo-200 dark:border-indigo-800 space-y-2.5">
                  <p className="font-bold text-slate-800 dark:text-slate-200">New Custom Preset</p>
                  <div>
                    <span className="text-[11px] text-slate-500">Preset Title / Exam Name</span>
                    <input
                      type="text"
                      placeholder="e.g. State Police Application"
                      value={customPresetName}
                      onChange={(e) => setCustomPresetName(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[11px] text-slate-500">Width (px)</span>
                      <input
                        type="number"
                        value={customPresetW}
                        onChange={(e) => setCustomPresetW(parseInt(e.target.value) || 100)}
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500">Height (px)</span>
                      <input
                        type="number"
                        value={customPresetH}
                        onChange={(e) => setCustomPresetH(parseInt(e.target.value) || 100)}
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <span className="text-[11px] text-slate-500">Min KB</span>
                      <input
                        type="number"
                        min="0"
                        value={customPresetMinKb}
                        onChange={(e) => setCustomPresetMinKb(Math.max(0, parseInt(e.target.value) || 0))}
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500">Max KB</span>
                      <input
                        type="number"
                        min="1"
                        value={customPresetKb}
                        onChange={(e) => setCustomPresetKb(parseInt(e.target.value) || 50)}
                        className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500">Background</span>
                      <input
                        type="color"
                        value={customPresetBg}
                        onChange={(e) => setCustomPresetBg(e.target.value)}
                        className="w-full h-7 rounded border cursor-pointer"
                      />
                    </div>
                  </div>
                  <button
                    onClick={handleSaveCustomPreset}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold transition-colors cursor-pointer"
                  >
                    Save & Apply Preset
                  </button>
                </div>
              )}

              {/* Presets List */}
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {govtPresets.map((p) => (
                  <div
                    key={p.label}
                    onClick={() => handleApplyGovtPreset(p)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-500 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20 text-left transition-colors cursor-pointer flex items-center justify-between"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                        {p.label}
                        {p.isCustom && (
                          <span className="text-[10px] bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-1 rounded">
                            Custom
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {p.w}×{p.h} px • {p.minKb > 0 ? `${p.minKb}–${p.maxKb} KB` : `Limit: ${p.maxKb} KB`} • {p.bg === '#FFFFFF' ? 'White BG' : p.bg}
                      </p>
                    </div>

                    {p.isCustom && (
                      <button
                        onClick={(e) => handleDeleteCustomPreset(p.label, e)}
                        className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                        title="Delete custom preset"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Export & Download Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
          <h4 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            Final Output
          </h4>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              File Name
            </label>
            <input
              type="text"
              value={customFilename}
              onChange={(e) => setCustomFilename(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <button
            onClick={handleDownload}
            disabled={!processedResult}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Download Modified Image
          </button>
        </div>
      </div>

      {/* Right panel: Details & Active Modifications */}
      <div className="w-full lg:col-span-3 space-y-4 order-3">
        <ImageInfo
          activeImage={activeImage}
          processedResult={processedResult}
          onRemove={onRemove}
          onReplace={onReplace}
        />

        {/* Summary of applied edits */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm text-xs space-y-2">
          <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-indigo-500" />
            Active Modifications
          </div>
          <div className="space-y-1 text-slate-600 dark:text-slate-400">
            <div className="flex justify-between">
              <span>Dimensions:</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">{targetWidth} × {targetHeight} px</span>
            </div>
            {rotate !== 0 && (
              <div className="flex justify-between">
                <span>Rotation:</span>
                <span className="font-semibold text-indigo-600">{rotate}°</span>
              </div>
            )}
            {(flipH || flipV) && (
              <div className="flex justify-between">
                <span>Flip:</span>
                <span className="font-semibold text-indigo-600">{[flipH && 'H', flipV && 'V'].filter(Boolean).join(', ')}</span>
              </div>
            )}
            {(brightness !== 100 || contrast !== 100 || saturate !== 100 || grayscale > 0) && (
              <div className="flex justify-between">
                <span>Color Filters:</span>
                <span className="font-semibold text-indigo-600">Active</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Format:</span>
              <span className="font-semibold text-purple-600 uppercase">{getExtFromMime(targetMime)}</span>
            </div>
            {bgMode !== 'none' && (
              <div className="flex justify-between text-indigo-600 font-semibold">
                <span>Background:</span>
                <span>
                  {bgMode === 'signature'
                    ? signatureStyle === 'black-white-ink'
                      ? 'Signature Black BG'
                      : signatureStyle === 'transparent'
                      ? 'Signature Transparent'
                      : 'Signature White BG'
                    : `Backdrop (${bgColor})`}
                </span>
              </div>
            )}
            {useMaxKb && (minKbLimit > 0 || maxKbLimit > 0) && (
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Target KB Range:</span>
                <span>
                  {minKbLimit > 0 && maxKbLimit > 0
                    ? `${minKbLimit} – ${maxKbLimit} KB`
                    : minKbLimit > 0
                    ? `≥ ${minKbLimit} KB`
                    : `≤ ${maxKbLimit} KB`}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
