import React, { useState, useEffect } from 'react';
import { RefreshCw, Palette, AlertTriangle, CheckCircle } from 'lucide-react';
import { SUPPORTED_FORMATS, checkBrowserSupport } from '../utils/formatUtils';

export default function FormatConverterControls({ 
  currentMimeType, 
  onConverterChange 
}) {
  const [targetMime, setTargetMime] = useState('image/jpeg');
  const [quality, setQuality] = useState(90);
  const [bgColor, setBgColor] = useState('#ffffff');
  const [unsupportedWarning, setUnsupportedWarning] = useState(null);

  // Check browser support for formats
  useEffect(() => {
    const isSupported = checkBrowserSupport(targetMime);
    if (!isSupported) {
      setUnsupportedWarning(`Your browser has limited support for direct ${targetMime} export.`);
    } else {
      setUnsupportedWarning(null);
    }

    onConverterChange({
      targetMime,
      quality: quality / 100,
      backgroundColor: targetMime === 'image/jpeg' ? bgColor : null
    });
  }, [targetMime, quality, bgColor, onConverterChange]);

  const targetFormatObj = SUPPORTED_FORMATS.find((f) => f.id === targetMime) || SUPPORTED_FORMATS[0];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-5">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <RefreshCw className="w-4 h-4 text-purple-500" />
          Select Target Format
        </h4>
      </div>

      {unsupportedWarning && (
        <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-xs rounded-xl flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{unsupportedWarning}</span>
        </div>
      )}

      {/* Format Selection Cards */}
      <div className="grid grid-cols-2 gap-2">
        {SUPPORTED_FORMATS.map((fmt) => (
          <button
            key={fmt.id}
            onClick={() => setTargetMime(fmt.id)}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
              targetMime === fmt.id
                ? 'border-purple-500 bg-purple-50/50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 ring-2 ring-purple-500/20'
                : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs">{fmt.ext.toUpperCase()}</span>
              {targetMime === fmt.id && <CheckCircle className="w-3.5 h-3.5 text-purple-600" />}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {fmt.supportsAlpha ? 'Supports Transparency' : 'No Transparency'}
            </p>
          </button>
        ))}
      </div>

      {/* Format-specific controls */}
      {targetMime === 'image/jpeg' && (
        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-3 border border-slate-200 dark:border-slate-700 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-purple-500" />
              Background Color (for transparent areas):
            </span>
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              className="w-7 h-7 rounded border border-slate-300 cursor-pointer"
            />
          </div>
          <div className="flex items-center gap-2">
            {['#FFFFFF', '#000000', '#F3F4F6', '#1E293B'].map((color) => (
              <button
                key={color}
                onClick={() => setBgColor(color)}
                className="w-6 h-6 rounded-full border border-slate-300 shadow-xs cursor-pointer flex items-center justify-center text-[10px]"
                style={{ backgroundColor: color }}
              />
            ))}
            <span className="text-[11px] text-slate-400 ml-1 font-mono">{bgColor}</span>
          </div>
        </div>
      )}

      {targetFormatObj.lossy && (
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-400">Export Quality:</span>
            <span className="font-bold text-purple-600 dark:text-purple-400">{quality}%</span>
          </div>
          <input
            type="range"
            min="20"
            max="100"
            value={quality}
            onChange={(e) => setQuality(parseInt(e.target.value))}
            className="w-full accent-purple-600"
          />
        </div>
      )}
    </div>
  );
}
