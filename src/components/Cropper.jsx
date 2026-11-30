import React, { useState, useEffect, useRef } from 'react';
import { 
  Crop, 
  RotateCw, 
  FlipHorizontal, 
  FlipVertical, 
  Maximize, 
  Check, 
  RotateCcw,
  Sparkles,
  Move
} from 'lucide-react';

const ASPECT_RATIO_PRESETS = [
  { label: 'Free Crop', value: 'free' },
  { label: 'Square (1:1)', value: '1:1', ratio: 1 },
  { label: '4:3 Standard', value: '4:3', ratio: 4 / 3 },
  { label: '16:9 Widescreen', value: '16:9', ratio: 16 / 9 },
  { label: '3:4 Portrait', value: '3:4', ratio: 3 / 4 },
  { label: 'Passport (3.5:4.5)', value: '3.5:4.5', ratio: 3.5 / 4.5 },
];

export default function Cropper({ 
  imageSrc, 
  naturalWidth, 
  naturalHeight, 
  onCropComplete 
}) {
  const [selectedRatio, setSelectedRatio] = useState('free');
  const [rotate, setRotate] = useState(0); // 0, 90, 180, 270
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  // Exact crop bounds in natural image pixel coordinates:
  const [cropBox, setCropBox] = useState({
    x: 0,
    y: 0,
    width: naturalWidth || 800,
    height: naturalHeight || 600
  });

  const [exactW, setExactW] = useState(naturalWidth || 800);
  const [exactH, setExactH] = useState(naturalHeight || 600);

  // Reset when natural dimensions change
  useEffect(() => {
    if (naturalWidth && naturalHeight) {
      setCropBox({
        x: 0,
        y: 0,
        width: naturalWidth,
        height: naturalHeight
      });
      setExactW(naturalWidth);
      setExactH(naturalHeight);
      setRotate(0);
      setFlipH(false);
      setFlipV(false);
      setSelectedRatio('free');
    }
  }, [naturalWidth, naturalHeight]);

  // Handle Preset Ratio selection
  const handleRatioSelect = (preset) => {
    setSelectedRatio(preset.value);
    if (preset.value === 'free') {
      return;
    }

    const targetRatio = preset.ratio;
    let newW = naturalWidth;
    let newH = Math.round(newW / targetRatio);

    if (newH > naturalHeight) {
      newH = naturalHeight;
      newW = Math.round(newH * targetRatio);
    }

    const newX = Math.round((naturalWidth - newW) / 2);
    const newY = Math.round((naturalHeight - newH) / 2);

    const updated = { x: newX, y: newY, width: newW, height: newH };
    setCropBox(updated);
    setExactW(newW);
    setExactH(newH);
  };

  // Exact input changes
  const handleExactWChange = (val) => {
    const num = Math.min(naturalWidth, Math.max(10, parseInt(val) || 0));
    setExactW(num);
    setCropBox((prev) => ({
      ...prev,
      width: num,
      x: Math.min(prev.x, naturalWidth - num)
    }));
  };

  const handleExactHChange = (val) => {
    const num = Math.min(naturalHeight, Math.max(10, parseInt(val) || 0));
    setExactH(num);
    setCropBox((prev) => ({
      ...prev,
      height: num,
      y: Math.min(prev.y, naturalHeight - num)
    }));
  };

  const handleResetCrop = () => {
    setCropBox({
      x: 0,
      y: 0,
      width: naturalWidth,
      height: naturalHeight
    });
    setExactW(naturalWidth);
    setExactH(naturalHeight);
    setRotate(0);
    setFlipH(false);
    setFlipV(false);
    setSelectedRatio('free');
  };

  const handleRotate = () => {
    setRotate((prev) => (prev + 90) % 360);
  };

  // Apply to output
  useEffect(() => {
    onCropComplete({
      crop: cropBox,
      rotate,
      flipH,
      flipV
    });
  }, [cropBox, rotate, flipH, flipV]);

  // Interactive visual box percentages
  const leftPercent = (cropBox.x / naturalWidth) * 100;
  const topPercent = (cropBox.y / naturalHeight) * 100;
  const widthPercent = (cropBox.width / naturalWidth) * 100;
  const heightPercent = (cropBox.height / naturalHeight) * 100;

  return (
    <div className="space-y-4">
      {/* Aspect Ratio Presets */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <Crop className="w-4 h-4 text-amber-500" />
            Aspect Ratio & Presets
          </h4>
          <button
            onClick={handleResetCrop}
            className="text-xs text-slate-500 hover:text-amber-600 flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {ASPECT_RATIO_PRESETS.map((p) => (
            <button
              key={p.value}
              onClick={() => handleRatioSelect(p)}
              className={`px-2.5 py-2 rounded-xl text-xs font-medium text-center border transition-all cursor-pointer ${
                selectedRatio === p.value
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-semibold'
                  : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Rotation & Flip Controls */}
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Rotate & Flip
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={handleRotate}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Rotate 90°</span>
            </button>
            <button
              onClick={() => setFlipH(!flipH)}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                flipH
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <FlipHorizontal className="w-3.5 h-3.5" />
              <span>Flip H</span>
            </button>
            <button
              onClick={() => setFlipV(!flipV)}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                flipV
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <FlipVertical className="w-3.5 h-3.5" />
              <span>Flip V</span>
            </button>
          </div>
        </div>

        {/* Exact Crop Size Inputs */}
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Exact Crop Width & Height (px)
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-[11px] text-slate-500">Width</span>
              <input
                type="number"
                min="10"
                max={naturalWidth}
                value={exactW}
                onChange={(e) => handleExactWChange(e.target.value)}
                className="w-full text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <span className="text-[11px] text-slate-500">Height</span>
              <input
                type="number"
                min="10"
                max={naturalHeight}
                value={exactH}
                onChange={(e) => handleExactHChange(e.target.value)}
                className="w-full text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
