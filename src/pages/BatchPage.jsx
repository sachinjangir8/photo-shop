import React, { useState } from 'react';
import JSZip from 'jszip';
import { 
  FolderArchive, 
  Download, 
  Trash2, 
  CheckCircle2, 
  Sliders, 
  Play, 
  Check, 
  Loader2,
  FileCheck
} from 'lucide-react';
import UploadArea from '../components/UploadArea';
import { processImageCanvas } from '../utils/imageProcessing';
import { formatBytes } from '../utils/fileSizeUtils';
import { replaceExtension, getExtFromMime } from '../utils/formatUtils';

export default function BatchPage({ 
  images, 
  onFilesSelected, 
  onRemoveImage, 
  onClearImages 
}) {
  const [operation, setOperation] = useState('resize'); // resize | compress | convert
  const [resizePercent, setResizePercent] = useState(50);
  const [quality, setQuality] = useState(80);
  const [targetMime, setTargetMime] = useState('image/jpeg');

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [processedResults, setProcessedResults] = useState([]); // array of { original, blob, previewUrl, size, name }
  const [isZipping, setIsZipping] = useState(false);

  const handleStartBatch = async () => {
    if (!images || images.length === 0) return;
    setIsProcessing(true);
    setProgress(0);
    setProcessedResults([]);

    const results = [];
    const total = images.length;

    for (let i = 0; i < total; i++) {
      const img = images[i];
      try {
        let res;
        const outMime = operation === 'convert' ? targetMime : (img.type || 'image/jpeg');
        const q = operation === 'compress' ? quality / 100 : 0.9;
        
        let targetW = img.width;
        let targetH = img.height;
        if (operation === 'resize') {
          targetW = Math.round((img.width * resizePercent) / 100);
          targetH = Math.round((img.height * resizePercent) / 100);
        }

        res = await processImageCanvas({
          imageSrc: img.previewUrl,
          width: targetW,
          height: targetH,
          quality: q,
          mimeType: outMime
        });

        const ext = getExtFromMime(outMime);
        const outName = replaceExtension(img.name, ext);

        results.push({
          id: img.id,
          originalName: img.name,
          outputName: outName,
          originalSize: img.size,
          size: res.size,
          blob: res.blob,
          previewUrl: res.previewUrl,
          width: res.width,
          height: res.height
        });
      } catch (err) {
        console.error(`Failed to process ${img.name}:`, err);
      }

      setProgress(Math.round(((i + 1) / total) * 100));
    }

    setProcessedResults(results);
    setIsProcessing(false);
  };

  const handleDownloadZip = async () => {
    if (processedResults.length === 0) return;
    setIsZipping(true);

    try {
      const zip = new JSZip();
      processedResults.forEach((item) => {
        zip.file(item.outputName, item.blob);
      });

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `image-studio-batch-${Date.now()}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      console.error('ZIP generation error:', err);
      alert('Failed to generate ZIP archive: ' + err.message);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FolderArchive className="w-6 h-6 text-fuchsia-500" />
            Batch Image Processor
          </h2>
          <p className="text-sm text-slate-500">Apply resize, compression, or format conversion to multiple files and download as ZIP</p>
        </div>

        {processedResults.length > 0 && (
          <button
            onClick={handleDownloadZip}
            disabled={isZipping}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-700 hover:to-purple-700 text-white font-semibold shadow-md transition-all cursor-pointer disabled:opacity-50"
          >
            {isZipping ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>Download All as ZIP</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Batch Settings */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-5">
          <h3 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-fuchsia-500" />
            Batch Operation
          </h3>

          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300">
            {[
              { id: 'resize', label: 'Resize' },
              { id: 'compress', label: 'Compress' },
              { id: 'convert', label: 'Convert' }
            ].map((op) => (
              <button
                key={op.id}
                onClick={() => setOperation(op.id)}
                className={`py-1.5 rounded-lg text-center transition-all cursor-pointer ${
                  operation === op.id
                    ? 'bg-white dark:bg-slate-700 text-fuchsia-600 dark:text-fuchsia-400 font-semibold shadow-xs'
                    : 'hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {op.label}
              </button>
            ))}
          </div>

          {/* Operation Specific Controls */}
          {operation === 'resize' && (
            <div className="space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Scale Percentage:</span>
                <span className="font-bold text-fuchsia-600 dark:text-fuchsia-400">{resizePercent}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="200"
                value={resizePercent}
                onChange={(e) => setResizePercent(parseInt(e.target.value))}
                className="w-full accent-fuchsia-600"
              />
              <div className="grid grid-cols-4 gap-1">
                {[25, 50, 75, 100].map((p) => (
                  <button
                    key={p}
                    onClick={() => setResizePercent(p)}
                    className="py-1 text-xs rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {p}%
                  </button>
                ))}
              </div>
            </div>
          )}

          {operation === 'compress' && (
            <div className="space-y-3">
              <div className="flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Compression Quality:</span>
                <span className="font-bold text-fuchsia-600 dark:text-fuchsia-400">{quality}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                value={quality}
                onChange={(e) => setQuality(parseInt(e.target.value))}
                className="w-full accent-fuchsia-600"
              />
            </div>
          )}

          {operation === 'convert' && (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Target Output Format
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { mime: 'image/jpeg', label: 'JPG' },
                  { mime: 'image/png', label: 'PNG' },
                  { mime: 'image/webp', label: 'WEBP' },
                ].map((f) => (
                  <button
                    key={f.mime}
                    onClick={() => setTargetMime(f.mime)}
                    className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                      targetMime === f.mime
                        ? 'border-fuchsia-500 bg-fuchsia-50 dark:bg-fuchsia-950/40 text-fuchsia-700 dark:text-fuchsia-300'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={handleStartBatch}
            disabled={isProcessing || images.length === 0}
            className="w-full flex items-center justify-center gap-2 py-3 bg-fuchsia-600 hover:bg-fuchsia-700 text-white font-semibold rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing ({progress}%)...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Process {images.length} Images</span>
              </>
            )}
          </button>
        </div>

        {/* Right Images & Batch Results */}
        <div className="lg:col-span-7 space-y-4">
          <UploadArea onFilesSelected={onFilesSelected} multiple={true} />

          {images.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Queue ({images.length} files)</span>
                <button
                  onClick={onClearImages}
                  className="text-red-500 hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              </div>

              <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                {images.map((img) => {
                  const result = processedResults.find((r) => r.id === img.id);
                  return (
                    <div
                      key={img.id}
                      className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={img.previewUrl}
                          alt="preview"
                          className="w-10 h-10 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                        />
                        <div>
                          <p className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[180px]">
                            {img.name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {formatBytes(img.size)} • {img.width}×{img.height}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        {result && (
                          <div className="text-right">
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">
                              {formatBytes(result.size)}
                            </span>
                            <span className="text-[10px] text-slate-400 block">
                              {result.width}×{result.height}
                            </span>
                          </div>
                        )}

                        <button
                          onClick={() => onRemoveImage(img.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
