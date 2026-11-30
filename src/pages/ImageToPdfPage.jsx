import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import { 
  FileText, 
  Download, 
  Trash2, 
  Plus, 
  MoveUp, 
  MoveDown, 
  Settings,
  Sparkles,
  Layers
} from 'lucide-react';
import UploadArea from '../components/UploadArea';
import { loadImage } from '../utils/imageProcessing';

const PAGE_SIZES = [
  { id: 'a4', label: 'A4 (210 × 297 mm)', width: 210, height: 297 },
  { id: 'a3', label: 'A3 (297 × 420 mm)', width: 297, height: 420 },
  { id: 'letter', label: 'Letter (8.5 × 11 in)', width: 215.9, height: 279.4 },
  { id: 'legal', label: 'Legal (8.5 × 14 in)', width: 215.9, height: 355.6 },
];

export default function ImageToPdfPage({ 
  images, 
  onFilesSelected, 
  onRemoveImage 
}) {
  const [pageSize, setPageSize] = useState('a4');
  const [orientation, setOrientation] = useState('p'); // 'p' portrait, 'l' landscape
  const [marginMm, setMarginMm] = useState(10);
  const [fitMode, setFitMode] = useState('contain'); // contain | fill
  const [pdfName, setPdfName] = useState('images-document.pdf');
  const [isGenerating, setIsGenerating] = useState(false);

  const selectedSizeObj = PAGE_SIZES.find((s) => s.id === pageSize) || PAGE_SIZES[0];

  const handleGeneratePdf = async () => {
    if (!images || images.length === 0) return;
    setIsGenerating(true);

    try {
      const doc = new jsPDF({
        orientation,
        unit: 'mm',
        format: pageSize
      });

      const pageWidth = orientation === 'p' ? selectedSizeObj.width : selectedSizeObj.height;
      const pageHeight = orientation === 'p' ? selectedSizeObj.height : selectedSizeObj.width;

      const availWidth = pageWidth - marginMm * 2;
      const availHeight = pageHeight - marginMm * 2;

      for (let i = 0; i < images.length; i++) {
        if (i > 0) doc.addPage(pageSize, orientation);

        const imgData = images[i];
        const htmlImg = await loadImage(imgData.previewUrl);

        let renderW = availWidth;
        let renderH = availHeight;
        let x = marginMm;
        let y = marginMm;

        if (fitMode === 'contain') {
          const imgAspect = htmlImg.naturalWidth / htmlImg.naturalHeight;
          const pageAspect = availWidth / availHeight;

          if (imgAspect > pageAspect) {
            renderW = availWidth;
            renderH = availWidth / imgAspect;
            y = marginMm + (availHeight - renderH) / 2;
          } else {
            renderH = availHeight;
            renderW = availHeight * imgAspect;
            x = marginMm + (availWidth - renderW) / 2;
          }
        }

        doc.addImage(
          htmlImg,
          'JPEG',
          x,
          y,
          renderW,
          renderH,
          undefined,
          'FAST'
        );
      }

      const finalName = pdfName.endsWith('.pdf') ? pdfName : `${pdfName}.pdf`;
      doc.save(finalName);
    } catch (err) {
      console.error('PDF Generation failed:', err);
      alert('Failed to generate PDF: ' + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="w-6 h-6 text-cyan-500" />
            Image to PDF Converter
          </h2>
          <p className="text-sm text-slate-500">Combine photos or documents into a single professional PDF</p>
        </div>

        {images.length > 0 && (
          <button
            onClick={handleGeneratePdf}
            disabled={isGenerating}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-semibold shadow-md transition-all cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>{isGenerating ? 'Generating PDF...' : `Download PDF (${images.length} Pages)`}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Settings Panel */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-5">
          <h3 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
            <Settings className="w-4 h-4 text-cyan-500" />
            PDF Settings
          </h3>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Document File Name
            </label>
            <input
              type="text"
              value={pdfName}
              onChange={(e) => setPdfName(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          {/* Page Size */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Page Size
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {PAGE_SIZES.map((sz) => (
                <button
                  key={sz.id}
                  onClick={() => setPageSize(sz.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium text-left border transition-all cursor-pointer ${
                    pageSize === sz.id
                      ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 font-semibold'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {sz.label}
                </button>
              ))}
            </div>
          </div>

          {/* Orientation */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Page Orientation
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => setOrientation('p')}
                className={`py-2 rounded-xl font-medium border text-center cursor-pointer ${
                  orientation === 'p'
                    ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 font-bold'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                Portrait
              </button>
              <button
                onClick={() => setOrientation('l')}
                className={`py-2 rounded-xl font-medium border text-center cursor-pointer ${
                  orientation === 'l'
                    ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 font-bold'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                Landscape
              </button>
            </div>
          </div>

          {/* Margins */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Page Margins:</span>
              <span className="font-semibold">{marginMm} mm</span>
            </div>
            <input
              type="range"
              min="0"
              max="40"
              value={marginMm}
              onChange={(e) => setMarginMm(parseInt(e.target.value))}
              className="w-full accent-cyan-600"
            />
          </div>

          {/* Fit Mode */}
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Image Scaling
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => setFitMode('contain')}
                className={`py-2 rounded-xl font-medium border text-center cursor-pointer ${
                  fitMode === 'contain'
                    ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 font-bold'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                Preserve Aspect Ratio
              </button>
              <button
                onClick={() => setFitMode('fill')}
                className={`py-2 rounded-xl font-medium border text-center cursor-pointer ${
                  fitMode === 'fill'
                    ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 font-bold'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                Stretch to Fit Page
              </button>
            </div>
          </div>
        </div>

        {/* Right Images & Ordering List */}
        <div className="lg:col-span-7 space-y-4">
          <UploadArea onFilesSelected={onFilesSelected} multiple={true} />

          {images.length > 0 && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>PDF Pages ({images.length} images)</span>
                <span>Rendered in order</span>
              </div>

              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {images.map((img, idx) => (
                  <div
                    key={img.id}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-5 h-5 rounded-full bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 font-bold text-xs flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <img
                        src={img.previewUrl}
                        alt="thumbnail"
                        className="w-10 h-10 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
                      />
                      <div>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                          {img.name}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {img.width} × {img.height} px
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => onRemoveImage(img.id)}
                      className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg cursor-pointer transition-colors"
                      title="Remove image"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
