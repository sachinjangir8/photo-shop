import React, { useState, useEffect } from 'react';
import { 
  Lock, 
  Unlock, 
  RotateCcw, 
  Sliders, 
  ArrowRight,
  Maximize2
} from 'lucide-react';
import { 
  cmToPixels, 
  pixelsToCm, 
  inchesToPixels, 
  pixelsToInches, 
  percentageToPixels,
  DPI_DEFAULT,
  getAspectRatioLabel
} from '../utils/dimensionUtils';

const PRESET_RESOLUTIONS = [
  { label: 'Full HD (1920 × 1080)', w: 1920, h: 1080 },
  { label: 'HD Ready (1280 × 720)', w: 1280, h: 720 },
  { label: 'Square (1080 × 1080)', w: 1080, h: 1080 },
  { label: 'Avatar (500 × 500)', w: 500, h: 500 },
  { label: 'Govt Photo (500 × 700)', w: 500, h: 700 },
  { label: 'Signature (300 × 120)', w: 300, h: 120 },
  { label: 'Thumbnail (400 × 300)', w: 400, h: 300 },
];

export default function ResizeControls({ 
  originalWidth, 
  originalHeight, 
  onResizeChange 
}) {
  const [unit, setUnit] = useState('pixels'); // pixels | cm | inches | percentage
  const [widthPx, setWidthPx] = useState(originalWidth || 800);
  const [heightPx, setHeightPx] = useState(originalHeight || 600);
  const [lockAspect, setLockAspect] = useState(true);
  const [dpi, setDpi] = useState(DPI_DEFAULT);
  const [percentage, setPercentage] = useState(100);

  // Derived inputs for cm & inches
  const [cmWidth, setCmWidth] = useState(() => pixelsToCm(originalWidth, DPI_DEFAULT));
  const [cmHeight, setCmHeight] = useState(() => pixelsToCm(originalHeight, DPI_DEFAULT));
  const [inWidth, setInWidth] = useState(() => pixelsToInches(originalWidth, DPI_DEFAULT));
  const [inHeight, setInHeight] = useState(() => pixelsToInches(originalHeight, DPI_DEFAULT));

  // Sync with original dimensions when new image loads
  useEffect(() => {
    if (originalWidth && originalHeight) {
      setWidthPx(originalWidth);
      setHeightPx(originalHeight);
      setCmWidth(pixelsToCm(originalWidth, dpi));
      setCmHeight(pixelsToCm(originalHeight, dpi));
      setInWidth(pixelsToInches(originalWidth, dpi));
      setInHeight(pixelsToInches(originalHeight, dpi));
      setPercentage(100);
    }
  }, [originalWidth, originalHeight]);

  // Notify parent of dimension change
  useEffect(() => {
    if (widthPx > 0 && heightPx > 0) {
      onResizeChange({ width: Math.round(widthPx), height: Math.round(heightPx), dpi });
    }
  }, [widthPx, heightPx, dpi]);

  const aspect = originalWidth / (originalHeight || 1);

  // Handle Pixels change
  const handleWidthPxChange = (val) => {
    const num = Math.max(1, parseInt(val) || 0);
    setWidthPx(num);
    if (lockAspect && aspect > 0) {
      const newH = Math.round(num / aspect);
      setHeightPx(newH);
      setCmHeight(pixelsToCm(newH, dpi));
      setInHeight(pixelsToInches(newH, dpi));
    }
    setCmWidth(pixelsToCm(num, dpi));
    setInWidth(pixelsToInches(num, dpi));
  };

  const handleHeightPxChange = (val) => {
    const num = Math.max(1, parseInt(val) || 0);
    setHeightPx(num);
    if (lockAspect && aspect > 0) {
      const newW = Math.round(num * aspect);
      setWidthPx(newW);
      setCmWidth(pixelsToCm(newW, dpi));
      setInWidth(pixelsToInches(newW, dpi));
    }
    setCmHeight(pixelsToCm(num, dpi));
    setInHeight(pixelsToInches(num, dpi));
  };

  // Handle CM change
  const handleCmWidthChange = (val) => {
    const num = parseFloat(val) || 0;
    setCmWidth(num);
    const px = cmToPixels(num, dpi);
    setWidthPx(px);
    if (lockAspect && aspect > 0) {
      const newH = Math.round(px / aspect);
      setHeightPx(newH);
      setCmHeight(pixelsToCm(newH, dpi));
      setInHeight(pixelsToInches(newH, dpi));
    }
    setInWidth(pixelsToInches(px, dpi));
  };

  const handleCmHeightChange = (val) => {
    const num = parseFloat(val) || 0;
    setCmHeight(num);
    const px = cmToPixels(num, dpi);
    setHeightPx(px);
    if (lockAspect && aspect > 0) {
      const newW = Math.round(px * aspect);
      setWidthPx(newW);
      setCmWidth(pixelsToCm(newW, dpi));
      setInWidth(pixelsToInches(newW, dpi));
    }
    setInHeight(pixelsToInches(px, dpi));
  };

  // Handle Inches change
  const handleInWidthChange = (val) => {
    const num = parseFloat(val) || 0;
    setInWidth(num);
    const px = inchesToPixels(num, dpi);
    setWidthPx(px);
    if (lockAspect && aspect > 0) {
      const newH = Math.round(px / aspect);
      setHeightPx(newH);
      setInHeight(pixelsToInches(newH, dpi));
      setCmHeight(pixelsToCm(newH, dpi));
    }
    setCmWidth(pixelsToCm(px, dpi));
  };

  const handleInHeightChange = (val) => {
    const num = parseFloat(val) || 0;
    setInHeight(num);
    const px = inchesToPixels(num, dpi);
    setHeightPx(px);
    if (lockAspect && aspect > 0) {
      const newW = Math.round(px * aspect);
      setWidthPx(newW);
      setInWidth(pixelsToInches(newW, dpi));
      setCmWidth(pixelsToCm(newW, dpi));
    }
    setCmHeight(pixelsToCm(px, dpi));
  };

  // Handle Percentage change
  const handlePercentageChange = (pct) => {
    setPercentage(pct);
    const newW = percentageToPixels(originalWidth, pct);
    const newH = percentageToPixels(originalHeight, pct);
    setWidthPx(newW);
    setHeightPx(newH);
    setCmWidth(pixelsToCm(newW, dpi));
    setCmHeight(pixelsToCm(newH, dpi));
    setInWidth(pixelsToInches(newW, dpi));
    setInHeight(pixelsToInches(newH, dpi));
  };

  // Handle DPI change
  const handleDpiChange = (newDpi) => {
    const d = parseInt(newDpi) || 72;
    setDpi(d);
    if (unit === 'cm') {
      setWidthPx(cmToPixels(cmWidth, d));
      setHeightPx(cmToPixels(cmHeight, d));
    } else if (unit === 'inches') {
      setWidthPx(inchesToPixels(inWidth, d));
      setHeightPx(inchesToPixels(inHeight, d));
    }
  };

  // Reset
  const handleReset = () => {
    setWidthPx(originalWidth);
    setHeightPx(originalHeight);
    setCmWidth(pixelsToCm(originalWidth, dpi));
    setCmHeight(pixelsToCm(originalHeight, dpi));
    setInWidth(pixelsToInches(originalWidth, dpi));
    setInHeight(pixelsToInches(originalHeight, dpi));
    setPercentage(100);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-5">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <Sliders className="w-4 h-4 text-indigo-500" />
          Resize Options
        </h4>
        <button
          onClick={handleReset}
          className="text-xs text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 cursor-pointer"
          title="Reset to Original Dimensions"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      {/* Unit Selector */}
      <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300">
        {[
          { id: 'pixels', label: 'Pixels' },
          { id: 'cm', label: 'Centimeters' },
          { id: 'inches', label: 'Inches' },
          { id: 'percentage', label: 'Percentage' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setUnit(tab.id)}
            className={`py-1.5 rounded-lg text-center transition-all cursor-pointer ${
              unit === tab.id
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 font-semibold shadow-xs'
                : 'hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* DPI input when in cm or inches */}
      {(unit === 'cm' || unit === 'inches') && (
        <div className="p-3 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-amber-800 dark:text-amber-300">DPI / Resolution:</span>
            <div className="flex items-center gap-1">
              {[72, 150, 300, 600].map((d) => (
                <button
                  key={d}
                  onClick={() => handleDpiChange(d)}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                    dpi === d
                      ? 'bg-amber-600 text-white'
                      : 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="1"
              max="1200"
              value={dpi}
              onChange={(e) => handleDpiChange(e.target.value)}
              className="w-20 px-2 py-1 bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 rounded text-slate-800 dark:text-slate-200 text-xs"
            />
            <span className="text-[11px] text-amber-700 dark:text-amber-400">
              Formula: Pixels = {unit === 'cm' ? 'cm × DPI / 2.54' : 'inches × DPI'}
            </span>
          </div>
        </div>
      )}

      {/* Dimension Inputs: Pixels */}
      {unit === 'pixels' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Width (px)
              </label>
              <input
                type="number"
                min="1"
                value={widthPx}
                onChange={(e) => handleWidthPxChange(e.target.value)}
                className="w-full text-sm font-semibold px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Height (px)
              </label>
              <input
                type="number"
                min="1"
                value={heightPx}
                onChange={(e) => handleHeightPxChange(e.target.value)}
                className="w-full text-sm font-semibold px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* Dimension Inputs: Centimeters */}
      {unit === 'cm' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Width (cm)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                value={cmWidth}
                onChange={(e) => handleCmWidthChange(e.target.value)}
                className="w-full text-sm font-semibold px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Height (cm)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                value={cmHeight}
                onChange={(e) => handleCmHeightChange(e.target.value)}
                className="w-full text-sm font-semibold px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
          <div className="text-[11px] text-slate-500 text-center">
            Calculated: {widthPx} × {heightPx} pixels
          </div>
        </div>
      )}

      {/* Dimension Inputs: Inches */}
      {unit === 'inches' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Width (inches)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                value={inWidth}
                onChange={(e) => handleInWidthChange(e.target.value)}
                className="w-full text-sm font-semibold px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Height (inches)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.1"
                value={inHeight}
                onChange={(e) => handleInHeightChange(e.target.value)}
                className="w-full text-sm font-semibold px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
          <div className="text-[11px] text-slate-500 text-center">
            Calculated: {widthPx} × {heightPx} pixels
          </div>
        </div>
      )}

      {/* Dimension Inputs: Percentage */}
      {unit === 'percentage' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
            <span>Scale Percentage:</span>
            <span className="font-bold text-indigo-600 dark:text-indigo-400">{percentage}%</span>
          </div>
          <input
            type="range"
            min="10"
            max="300"
            value={percentage}
            onChange={(e) => handlePercentageChange(parseInt(e.target.value))}
            className="w-full accent-indigo-600"
          />
          <div className="grid grid-cols-6 gap-1 pt-1">
            {[25, 50, 75, 100, 150, 200].map((pct) => (
              <button
                key={pct}
                onClick={() => handlePercentageChange(pct)}
                className={`py-1 text-xs rounded-lg font-semibold transition-colors cursor-pointer ${
                  percentage === pct
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>
          <div className="text-[11px] text-slate-500 text-center pt-1">
            Scaled Dimensions: {widthPx} × {heightPx} pixels
          </div>
        </div>
      )}

      {/* Aspect Ratio Lock Toggle */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
        <button
          onClick={() => setLockAspect(!lockAspect)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium transition-colors cursor-pointer ${
            lockAspect
              ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
          }`}
        >
          {lockAspect ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          <span>{lockAspect ? 'Aspect Ratio Locked' : 'Aspect Ratio Unlocked'}</span>
        </button>

        <span className="text-slate-400 font-mono text-[11px]">
          Ratio: {getAspectRatioLabel(widthPx, heightPx)}
        </span>
      </div>

      {/* Preset Dimension Selector */}
      <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
          Preset Dimensions
        </label>
        <div className="grid grid-cols-1 gap-1 max-h-36 overflow-y-auto pr-1">
          {PRESET_RESOLUTIONS.map((res) => (
            <button
              key={res.label}
              onClick={() => {
                setWidthPx(res.w);
                setHeightPx(res.h);
                setCmWidth(pixelsToCm(res.w, dpi));
                setCmHeight(pixelsToCm(res.h, dpi));
                setInWidth(pixelsToInches(res.w, dpi));
                setInHeight(pixelsToInches(res.h, dpi));
              }}
              className="text-left px-2.5 py-1.5 rounded-lg text-xs hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-between transition-colors cursor-pointer"
            >
              <span>{res.label}</span>
              <span className="text-[10px] text-slate-400 font-mono">{res.w}×{res.h}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
