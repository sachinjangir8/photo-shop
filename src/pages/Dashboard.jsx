import React from 'react';
import { 
  Scaling, 
  Minimize2, 
  RefreshCw, 
  Crop, 
  UserSquare2, 
  FileText, 
  SlidersHorizontal,
  FolderArchive,
  ArrowRight,
  Clock,
  Sparkles,
  ShieldCheck,
  Zap,
  Trash2
} from 'lucide-react';
import UploadArea from '../components/UploadArea';
import { formatBytes } from '../utils/fileSizeUtils';

const QUICK_ACTIONS = [
  {
    id: 'studio',
    title: 'All-in-One Studio',
    desc: 'Resize, compress to KB, crop, rotate, enhance colors, and convert in one go!',
    icon: Sparkles,
    badge: 'Recommended',
    color: 'from-indigo-600 to-purple-600',
    lightBg: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400'
  },
  {
    id: 'resize',
    title: 'Resize Image',
    desc: 'Change dimensions in pixels, cm, inches, or % with custom DPI.',
    icon: Scaling,
    color: 'from-blue-500 to-indigo-600',
    lightBg: 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'
  },
  {
    id: 'compress',
    title: 'Compress Image',
    desc: 'Reduce file size to exact KB/MB targets with live quality comparison.',
    icon: Minimize2,
    color: 'from-emerald-500 to-teal-600',
    lightBg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400'
  },
  {
    id: 'convert',
    title: 'Convert Image',
    desc: 'Switch between JPG, PNG, WEBP, BMP, and GIF with transparency control.',
    icon: RefreshCw,
    color: 'from-purple-500 to-pink-600',
    lightBg: 'bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400'
  },
  {
    id: 'crop',
    title: 'Crop & Rotate',
    desc: 'Crop to 1:1, 4:3, 16:9, or custom bounds with 90° flip & rotation.',
    icon: Crop,
    color: 'from-amber-500 to-orange-600',
    lightBg: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
  },
  {
    id: 'passport',
    title: 'Passport Photo Maker',
    desc: 'Government job portals, DSSSB (500x700), exam forms, blue/white backgrounds.',
    icon: UserSquare2,
    badge: 'Govt & Exams',
    color: 'from-rose-500 to-red-600',
    lightBg: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400'
  },
  {
    id: 'pdf',
    title: 'Image to PDF',
    desc: 'Create multi-page A4, Letter or Legal PDFs with custom margins.',
    icon: FileText,
    color: 'from-cyan-500 to-blue-600',
    lightBg: 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400'
  },
  {
    id: 'adjust',
    title: 'Color & Filters',
    desc: 'Tweak brightness, contrast, saturation, grayscale, blur and sharpen.',
    icon: SlidersHorizontal,
    color: 'from-violet-500 to-indigo-600',
    lightBg: 'bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400'
  },
  {
    id: 'batch',
    title: 'Batch Processing',
    desc: 'Process 10+ images at once and download everything in a clean ZIP.',
    icon: FolderArchive,
    color: 'from-fuchsia-500 to-purple-600',
    lightBg: 'bg-fuchsia-50 dark:bg-fuchsia-950/40 text-fuchsia-600 dark:text-fuchsia-400'
  }
];

export default function Dashboard({ 
  onSelectAction, 
  onFilesSelected, 
  history, 
  onClearHistory,
  imagesCount 
}) {
  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 text-white p-5 sm:p-8 md:p-10 shadow-xl shadow-indigo-950/10">
        <div className="relative z-10 max-w-2xl space-y-3 sm:space-y-4">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[11px] sm:text-xs font-medium text-indigo-100">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Fast, Free & Unlimited Local Processing
          </div>
          <h2 className="text-xl sm:text-3xl md:text-4xl font-extrabold tracking-tight leading-tight">
            Professional Image Suite for Forms, Exams & Web
          </h2>
          <p className="text-indigo-100 text-xs sm:text-sm md:text-base leading-relaxed">
            Resize, compress to exact KB limits, crop for government portals (DSSSB, SSC, UPSC), and convert image formats locally on your device without server uploads.
          </p>
        </div>

        {/* Decorative background glows */}
        <div className="absolute right-0 top-0 -mt-10 -mr-10 w-64 sm:w-96 h-64 sm:h-96 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-40 bottom-0 w-48 sm:w-64 h-48 sm:h-64 bg-indigo-500/20 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* Upload Zone */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Quick Upload</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Upload one or multiple photos to begin editing</p>
          </div>
          {imagesCount > 0 && (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
              {imagesCount} active {imagesCount === 1 ? 'image' : 'images'}
            </span>
          )}
        </div>
        <UploadArea onFilesSelected={onFilesSelected} />
      </div>

      {/* Quick Action Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Select a Tool</h3>
          <span className="text-xs text-slate-500">Pick any feature below</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <div
                key={action.id}
                onClick={() => onSelectAction(action.id)}
                className="group relative bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 dark:hover:border-indigo-500 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${action.lightBg}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    {action.badge && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900">
                        {action.badge}
                      </span>
                    )}
                  </div>
                  <h4 className="font-semibold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors text-sm">
                    {action.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                    {action.desc}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  <span>Open Tool</span>
                  <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Processing History */}
      {history && history.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-500" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Activity</h3>
            </div>
            <button
              onClick={onClearHistory}
              className="text-xs text-slate-400 hover:text-red-500 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear history
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {history.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{item.name}</span>
                  <span className="text-slate-400 ml-2">({item.tool})</span>
                  <span className="text-slate-400 block text-[11px]">{item.date}</span>
                </div>
                <div className="text-right">
                  {item.processedSize && (
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">
                      {formatBytes(item.processedSize)}
                    </span>
                  )}
                  {item.dimensions && (
                    <span className="text-slate-400 ml-2 text-[11px]">
                      {item.dimensions}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
