import React, { useState, useEffect } from 'react';
import { 
  Sliders, 
  Target, 
  HelpCircle, 
  Sparkles,
  Info,
  Check
} from 'lucide-react';

const QUALITY_PRESETS = [
  { label: 'Best Quality (95%)', quality: 95 },
  { label: 'High Quality (80%)', quality: 80 },
  { label: 'Medium Quality (65%)', quality: 65 },
  { label: 'Small File Size (40%)', quality: 40 },
];

export default function CompressionControls({ 
  originalSize, 
  mimeType, 
  onSettingsChange 
}) {
  const [mode, setMode] = useState('quality'); // quality | target
  const [quality, setQuality] = useState(80);
  const [minTargetValue, setMinTargetValue] = useState(0);
  const [targetValue, setTargetValue] = useState(100);
  const [targetUnit, setTargetUnit] = useState('KB'); // KB | MB

  const supportsLossy = mimeType === 'image/jpeg' || mimeType === 'image/webp';

  useEffect(() => {
    const multiplier = targetUnit === 'MB' ? 1024 * 1024 : 1024;
    onSettingsChange({
      mode,
      quality: quality / 100,
      minBytes: mode === 'target' && minTargetValue > 0 ? minTargetValue * multiplier : 0,
      targetBytes: mode === 'target' && targetValue > 0 ? targetValue * multiplier : 0
    });
  }, [mode, quality, minTargetValue, targetValue, targetUnit]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-5">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <Sliders className="w-4 h-4 text-emerald-500" />
          Compression Mode
        </h4>
      </div>

      {!supportsLossy && (
        <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-xl text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            <strong>Note:</strong> Browser-native PNG does not support lossy compression directly. Compressing PNG scales dimensions if target size is set, or you can convert to JPG/WEBP for up to 90% size reduction.
          </span>
        </div>
      )}

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300">
        <button
          onClick={() => setMode('quality')}
          className={`py-1.5 rounded-lg text-center transition-all cursor-pointer ${
            mode === 'quality'
              ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 font-semibold shadow-xs'
              : 'hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Quality Slider
        </button>
        <button
          onClick={() => setMode('target')}
          className={`py-1.5 rounded-lg text-center transition-all cursor-pointer ${
            mode === 'target'
              ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 font-semibold shadow-xs'
              : 'hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Target File Size
        </button>
      </div>

      {mode === 'quality' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-400">Quality:</span>
            <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">{quality}%</span>
          </div>

          <input
            type="range"
            min="5"
            max="100"
            value={quality}
            onChange={(e) => setQuality(parseInt(e.target.value))}
            className="w-full accent-emerald-600"
          />

          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Presets
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {QUALITY_PRESETS.map((p) => (
                <button
                  key={p.label}
                  onClick={() => setQuality(p.quality)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium text-left border transition-all cursor-pointer ${
                    quality === p.quality
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Target Size Range
              </label>
              <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700 text-xs">
                <button
                  onClick={() => setTargetUnit('KB')}
                  className={`px-2.5 py-0.5 rounded-lg font-semibold cursor-pointer ${
                    targetUnit === 'KB' ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  KB
                </button>
                <button
                  onClick={() => setTargetUnit('MB')}
                  className={`px-2.5 py-0.5 rounded-lg font-semibold cursor-pointer ${
                    targetUnit === 'MB' ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  MB
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="block text-[11px] text-slate-500 mb-1">Min ({targetUnit})</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0 (None)"
                  value={minTargetValue}
                  onChange={(e) => setMinTargetValue(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-full text-sm font-semibold px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <span className="block text-[11px] text-slate-500 mb-1">Max ({targetUnit})</span>
                <input
                  type="number"
                  min="0"
                  value={targetValue}
                  onChange={(e) => setTargetValue(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-full text-sm font-semibold px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Exam & Portal Presets
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { label: '10–20 KB (Sign)', min: 10, val: 20, unit: 'KB' },
                { label: '20–50 KB (Photo)', min: 20, val: 50, unit: 'KB' },
                { label: '20–100 KB (SSC)', min: 20, val: 100, unit: 'KB' },
                { label: '50–200 KB (ID)', min: 50, val: 200, unit: 'KB' },
                { label: '≤ 500 KB (Web)', min: 0, val: 500, unit: 'KB' },
                { label: '≤ 1 MB (Std)', min: 0, val: 1, unit: 'MB' },
              ].map((item) => (
                <button
                  key={item.label}
                  onClick={() => {
                    setMinTargetValue(item.min);
                    setTargetValue(item.val);
                    setTargetUnit(item.unit);
                  }}
                  className="px-2 py-1.5 rounded-lg text-xs font-medium text-center border border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 text-slate-700 dark:text-slate-300 hover:text-emerald-600 transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
