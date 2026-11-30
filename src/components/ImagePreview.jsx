import React, { useState } from 'react';
import { 
  ZoomIn, 
  ZoomOut, 
  RotateCw, 
  Maximize, 
  Split, 
  Eye, 
  Check, 
  ArrowLeftRight 
} from 'lucide-react';

export default function ImagePreview({ 
  originalUrl, 
  processedUrl, 
  alt = 'Preview',
  isProcessing = false 
}) {
  const [zoom, setZoom] = useState(1);
  const [showOriginal, setShowOriginal] = useState(false);
  const [splitView, setSplitView] = useState(false);

  const displayUrl = showOriginal ? originalUrl : (processedUrl || originalUrl);

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.25, 0.5));
  const handleResetZoom = () => setZoom(1);

  return (
    <div className="relative flex flex-col h-full bg-slate-100 dark:bg-slate-950/70 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-inner">
      {/* Top Preview Status Bar */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-white/60 dark:bg-slate-900/60 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-2">
          {processedUrl && (
            <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full text-[11px]">
              <Check className="w-3 h-3" /> Live Preview
            </span>
          )}
          {isProcessing && (
            <span className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-indigo-600 animate-ping" />
              Processing...
            </span>
          )}
        </div>

        {processedUrl && (
          <div className="flex items-center gap-1">
            <button
              onMouseDown={() => setShowOriginal(true)}
              onMouseUp={() => setShowOriginal(false)}
              onMouseLeave={() => setShowOriginal(false)}
              className="px-2.5 py-1 rounded-lg font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer select-none"
              title="Hold to see original"
            >
              {showOriginal ? 'Showing Original' : 'Hold for Original'}
            </button>
          </div>
        )}
      </div>

      {/* Main Canvas / Image Area */}
      <div className="flex-1 flex items-center justify-center p-6 overflow-auto min-h-[350px] relative">
        {/* Transparent checkerboard background */}
        <div 
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(#94a3b8 1px, transparent 1px)`,
            backgroundSize: '16px 16px'
          }}
        />

        <div 
          className="transition-transform duration-150 ease-out flex items-center justify-center max-w-full max-h-full"
          style={{ transform: `scale(${zoom})` }}
        >
          {displayUrl ? (
            <img
              src={displayUrl}
              alt={alt}
              onError={(e) => {
                console.error('Preview <img> failed to render src:', displayUrl, e);
                // Fallback to originalUrl if processedUrl failed
                if (processedUrl && displayUrl !== originalUrl && originalUrl) {
                  e.currentTarget.src = originalUrl;
                }
              }}
              className="max-h-[500px] w-auto max-w-full rounded-lg shadow-lg object-contain border border-slate-300/40 dark:border-slate-700/60"
            />
          ) : (
            <div className="text-slate-400 text-sm">No preview available</div>
          )}
        </div>
      </div>

      {/* Bottom Floating Control Bar */}
      <div className="px-4 py-2.5 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
        <div className="flex items-center gap-2">
          <span>Zoom: {Math.round(zoom * 100)}%</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handleZoomOut}
            disabled={zoom <= 0.5}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleResetZoom}
            className="px-2 py-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 font-medium transition-colors cursor-pointer"
            title="Reset Zoom"
          >
            100%
          </button>
          <button
            onClick={handleZoomIn}
            disabled={zoom >= 3}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
