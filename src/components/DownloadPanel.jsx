import React, { useState } from 'react';
import { Download, RefreshCw, CheckCircle2, ChevronDown } from 'lucide-react';
import { triggerDownload } from '../utils/imageProcessing';
import { SUPPORTED_FORMATS, replaceExtension, getExtFromMime } from '../utils/formatUtils';

export default function DownloadPanel({ 
  processedResult, 
  originalName, 
  onReset,
  toolName = 'Edit'
}) {
  const [format, setFormat] = useState('image/jpeg');
  const [customName, setCustomName] = useState(() => {
    return originalName ? replaceExtension(originalName, 'jpg') : 'processed-image.jpg';
  });

  if (!processedResult) return null;

  const handleDownload = () => {
    const ext = getExtFromMime(processedResult.mimeType || format);
    const finalFilename = customName.endsWith(`.${ext}`) ? customName : replaceExtension(customName, ext);
    triggerDownload(processedResult.blob || processedResult.previewUrl, finalFilename);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          Export & Download
        </h4>
        {onReset && (
          <button
            onClick={onReset}
            className="text-xs text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
            Output File Name
          </label>
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <button
          onClick={handleDownload}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold rounded-xl shadow-md shadow-indigo-500/25 transition-all cursor-pointer hover:shadow-lg active:scale-[0.98]"
        >
          <Download className="w-4 h-4" />
          Download Image
        </button>
      </div>
    </div>
  );
}
