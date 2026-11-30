import React, { useRef } from 'react';
import { 
  FileImage, 
  Trash2, 
  Replace, 
  Sparkles, 
  CheckCircle, 
  ArrowRight,
  Maximize2
} from 'lucide-react';
import { formatBytes } from '../utils/fileSizeUtils';
import { getExtFromMime } from '../utils/formatUtils';

export default function ImageInfo({ 
  activeImage, 
  processedResult, 
  onRemove, 
  onReplace 
}) {
  const replaceInputRef = useRef(null);

  if (!activeImage) return null;

  const originalExt = getExtFromMime(activeImage.type).toUpperCase();
  const processedExt = processedResult ? getExtFromMime(processedResult.mimeType).toUpperCase() : null;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
          <FileImage className="w-4 h-4 text-indigo-500" />
          Image Details
        </h4>
        <div className="flex items-center gap-1">
          <input
            type="file"
            ref={replaceInputRef}
            className="hidden"
            accept="image/*"
            onChange={(e) => {
              if (e.target.files?.[0]) onReplace(e.target.files[0]);
            }}
          />
          <button
            onClick={() => replaceInputRef.current?.click()}
            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Replace Image"
          >
            <Replace className="w-4 h-4" />
          </button>
          <button
            onClick={() => onRemove(activeImage.id)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
            title="Remove Image"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
          <span className="text-slate-500">File Name</span>
          <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[150px]" title={activeImage.name}>
            {activeImage.name}
          </span>
        </div>

        <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
          <span className="text-slate-500">Original Dimensions</span>
          <span className="font-medium text-slate-800 dark:text-slate-200">
            {activeImage.width} × {activeImage.height} px
          </span>
        </div>

        <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
          <span className="text-slate-500">Original Size</span>
          <span className="font-medium text-slate-800 dark:text-slate-200">
            {formatBytes(activeImage.size)} ({originalExt})
          </span>
        </div>

        {processedResult && (
          <>
            <div className="pt-2 text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Processed Output
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">New Dimensions</span>
              <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                {processedResult.width} × {processedResult.height} px
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">New Size</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {formatBytes(processedResult.size)} ({processedExt})
              </span>
            </div>
            {activeImage.size > processedResult.size && (
              <div className="flex justify-between py-1 bg-emerald-50 dark:bg-emerald-950/40 px-2 rounded-lg text-emerald-700 dark:text-emerald-300 font-semibold">
                <span>Reduction</span>
                <span>
                  -{Math.round(((activeImage.size - processedResult.size) / activeImage.size) * 100)}%
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
