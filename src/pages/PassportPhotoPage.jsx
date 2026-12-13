import React, { useState, useEffect, useRef } from 'react';
import { 
  UserSquare2, 
  Palette, 
  ShieldCheck, 
  Save, 
  Trash2, 
  Sliders, 
  Check, 
  Sparkles,
  Info
} from 'lucide-react';
import ImagePreview from '../components/ImagePreview';
import ImageInfo from '../components/ImageInfo';
import DownloadPanel from '../components/DownloadPanel';
import UploadArea from '../components/UploadArea';
import { processImageCanvas, compressToTargetSize } from '../utils/imageProcessing';

const DEFAULT_PRESETS = [
  {
    id: 'dsssb',
    title: 'DSSSB Postcard Photograph',
    subtitle: 'Delhi Subordinate Services Selection Board',
    width: 500,
    height: 700,
    minKb: 0,
    maxKb: 300,
    bg: '#FFFFFF',
    notes: 'Min 480×672, Max 500×700. Output 500×700 px.'
  },
  {
    id: 'passport-in',
    title: 'Indian Passport / Visa',
    subtitle: 'Official 3.5cm × 4.5cm Standard',
    width: 413,
    height: 531,
    minKb: 20,
    maxKb: 100,
    bg: '#FFFFFF',
    notes: '3.5 × 4.5 cm at 300 DPI with light/white background.'
  },
  {
    id: 'ssc-cgl',
    title: 'SSC CGL / CHSL Photo',
    subtitle: 'Staff Selection Commission',
    width: 413,
    height: 531,
    minKb: 20,
    maxKb: 50,
    bg: '#FFFFFF',
    notes: '20 KB to 50 KB, 3.5cm × 4.5cm, clear white background.'
  },
  {
    id: 'upsc',
    title: 'UPSC Civil Services',
    subtitle: 'Union Public Service Commission',
    width: 350,
    height: 350,
    minKb: 20,
    maxKb: 100,
    bg: '#FFFFFF',
    notes: '350 × 350 px minimum, 20 KB to 300 KB.'
  },
  {
    id: 'signature',
    title: 'Govt Signature Upload',
    subtitle: 'SSC / DSSSB / IBPS Form',
    width: 280,
    height: 120,
    minKb: 10,
    maxKb: 20,
    bg: '#FFFFFF',
    notes: '10 KB to 20 KB limit, clean white background.'
  }
];

export default function PassportPhotoPage({ 
  activeImage, 
  onFilesSelected, 
  onRemove, 
  onReplace,
  onAddToHistory 
}) {
  const [presets, setPresets] = useState(() => {
    try {
      const saved = localStorage.getItem('image_studio_custom_presets');
      return saved ? [...DEFAULT_PRESETS, ...JSON.parse(saved)] : DEFAULT_PRESETS;
    } catch {
      return DEFAULT_PRESETS;
    }
  });

  const [selectedPresetId, setSelectedPresetId] = useState('dsssb');
  const [targetWidth, setTargetWidth] = useState(500);
  const [targetHeight, setTargetHeight] = useState(700);
  const [minKb, setMinKb] = useState(0);
  const [maxKb, setMaxKb] = useState(300);
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [replaceBackdrop, setReplaceBackdrop] = useState(false);
  const [backdropTolerance, setBackdropTolerance] = useState(28);
  const [customPresetName, setCustomPresetName] = useState('');
  const [showAddPreset, setShowAddPreset] = useState(false);

  const [processedResult, setProcessedResult] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const debounceTimer = useRef(null);
  const lastProcessedUrlRef = useRef(null);

  // Apply selected preset
  const handleSelectPreset = (p) => {
    setSelectedPresetId(p.id);
    setTargetWidth(p.width);
    setTargetHeight(p.height);
    setMinKb(p.minKb || 0);
    setMaxKb(p.maxKb);
    setBgColor(p.bg || '#FFFFFF');
  };

  // Save new custom preset
  const handleSaveCustomPreset = () => {
    if (!customPresetName.trim()) return;
    const newPreset = {
      id: `custom-${Date.now()}`,
      title: customPresetName.trim(),
      subtitle: 'Custom User Preset',
      width: targetWidth,
      height: targetHeight,
      minKb,
      maxKb,
      bg: bgColor,
      isCustom: true
    };
    const next = [...presets, newPreset];
    setPresets(next);
    setSelectedPresetId(newPreset.id);
    setCustomPresetName('');
    setShowAddPreset(false);
    try {
      const customOnly = next.filter((p) => p.isCustom);
      localStorage.setItem('image_studio_custom_presets', JSON.stringify(customOnly));
    } catch {}
  };

  // Delete custom preset
  const handleDeleteCustomPreset = (id, e) => {
    e.stopPropagation();
    const next = presets.filter((p) => p.id !== id);
    setPresets(next);
    setSelectedPresetId('dsssb');
    try {
      const customOnly = next.filter((p) => p.isCustom);
      localStorage.setItem('image_studio_custom_presets', JSON.stringify(customOnly));
    } catch {}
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
        const bgEffect = replaceBackdrop
          ? { mode: 'backdrop', backdropColor: bgColor, tolerance: backdropTolerance }
          : null;
        let res;
        if ((minKb && minKb > 0) || (maxKb && maxKb > 0)) {
          res = await compressToTargetSize({
            imageSrc: activeImage.previewUrl,
            minBytes: (minKb || 0) * 1024,
            maxBytes: (maxKb || 0) * 1024,
            quality: 0.95,
            mimeType: 'image/jpeg',
            backgroundColor: bgColor,
            transformOptions: {
              width: targetWidth,
              height: targetHeight,
              bgEffect
            }
          });
        } else {
          res = await processImageCanvas({
            imageSrc: activeImage.previewUrl,
            width: targetWidth,
            height: targetHeight,
            backgroundColor: bgColor,
            bgEffect,
            mimeType: 'image/jpeg',
            quality: 0.95
          });
        }

        if (lastProcessedUrlRef.current) {
          URL.revokeObjectURL(lastProcessedUrlRef.current);
        }
        lastProcessedUrlRef.current = res.previewUrl;

        setProcessedResult(res);
      } catch (err) {
        console.error('Passport generator error:', err);
      } finally {
        setIsProcessing(false);
      }
    }, 150);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [activeImage, targetWidth, targetHeight, minKb, maxKb, bgColor, replaceBackdrop, backdropTolerance]);

  if (!activeImage) {
    return (
      <div className="max-w-2xl mx-auto space-y-4 py-8">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Passport & Government Photo Maker</h2>
          <p className="text-sm text-slate-500">Instant presets for DSSSB, SSC, UPSC, visas, and custom application portals</p>
        </div>
        <UploadArea onFilesSelected={onFilesSelected} />
      </div>
    );
  }

  const activePreset = presets.find((p) => p.id === selectedPresetId);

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
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <UserSquare2 className="w-4 h-4 text-rose-500" />
              Government & Exam Presets
            </h4>
            <button
              onClick={() => setShowAddPreset(!showAddPreset)}
              className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold cursor-pointer hover:underline"
            >
              {showAddPreset ? 'Close' : '+ New Preset'}
            </button>
          </div>

          {showAddPreset && (
            <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl space-y-2 border border-slate-200 dark:border-slate-700 text-xs">
              <label className="block font-medium text-slate-700 dark:text-slate-300">
                Preset Name
              </label>
              <input
                type="text"
                placeholder="e.g. State Police Form"
                value={customPresetName}
                onChange={(e) => setCustomPresetName(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
              />
              <button
                onClick={handleSaveCustomPreset}
                className="w-full py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold transition-colors cursor-pointer"
              >
                Save Current Dimensions as Preset
              </button>
            </div>
          )}

          {/* Preset list */}
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {presets.map((p) => (
              <div
                key={p.id}
                onClick={() => handleSelectPreset(p)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                  selectedPresetId === p.id
                    ? 'border-rose-500 bg-rose-50/50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200 ring-2 ring-rose-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div>
                  <div className="font-semibold text-xs flex items-center gap-1.5">
                    {p.title}
                    {p.isCustom && (
                      <span className="text-[10px] bg-slate-200 dark:bg-slate-700 px-1.5 rounded text-slate-600 dark:text-slate-300">Custom</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {p.width} × {p.height} px • {p.minKb > 0 ? `${p.minKb}–${p.maxKb} KB` : `Max ${p.maxKb} KB`}
                  </div>
                </div>

                {p.isCustom && (
                  <button
                    onClick={(e) => handleDeleteCustomPreset(p.id, e)}
                    className="p-1 text-slate-400 hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {activePreset?.notes && (
            <div className="p-2.5 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-xl text-xs text-blue-800 dark:text-blue-300 flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{activePreset.notes}</span>
            </div>
          )}

          {/* Dimension Overrides */}
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1">Width (px)</label>
                <input
                  type="number"
                  value={targetWidth}
                  onChange={(e) => setTargetWidth(parseInt(e.target.value) || 100)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1">Height (px)</label>
                <input
                  type="number"
                  value={targetHeight}
                  onChange={(e) => setTargetHeight(parseInt(e.target.value) || 100)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1">Min Size (KB)</label>
                <input
                  type="number"
                  min="0"
                  value={minKb}
                  onChange={(e) => setMinKb(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 mb-1">Max Size (KB)</label>
                <input
                  type="number"
                  min="0"
                  value={maxKb}
                  onChange={(e) => setMaxKb(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Background Color selector */}
            <div className="space-y-2 pt-1 text-xs">
              <div className="flex items-center justify-between">
                <label className="text-slate-600 dark:text-slate-400 font-medium">Background Color</label>
                <button
                  onClick={() => setReplaceBackdrop(!replaceBackdrop)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                    replaceBackdrop
                      ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {replaceBackdrop ? 'Replacing Photo BG: ON' : 'Replace Photo BG'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { name: 'White', hex: '#FFFFFF' },
                  { name: 'Black', hex: '#000000' },
                  { name: 'Light Blue', hex: '#E0F2FE' },
                  { name: 'Blue', hex: '#2563EB' },
                ].map((b) => (
                  <button
                    key={b.hex}
                    onClick={() => setBgColor(b.hex)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${
                      bgColor === b.hex
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950 font-bold'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ backgroundColor: b.hex }} />
                    <span>{b.name}</span>
                  </button>
                ))}
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
                  title="Custom Color"
                />
              </div>
              {replaceBackdrop && (
                <div>
                  <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                    <span>Backdrop Tolerance</span>
                    <span className="font-semibold">{backdropTolerance}</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="80"
                    value={backdropTolerance}
                    onChange={(e) => setBackdropTolerance(parseInt(e.target.value))}
                    className="w-full accent-rose-600"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <DownloadPanel
          processedResult={processedResult}
          originalName={activeImage.name}
          toolName="Passport Photo"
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
