import React from 'react';
import { 
  LayoutDashboard, 
  Wand2,
  Scaling, 
  Minimize2, 
  RefreshCw, 
  Crop, 
  UserSquare2, 
  FileText, 
  SlidersHorizontal,
  FolderArchive,
  History
} from 'lucide-react';

export const NAVIGATION_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'studio', label: 'All-in-One Studio', icon: Wand2, badge: 'Popular' },
  { id: 'resize', label: 'Resize Image', icon: Scaling },
  { id: 'compress', label: 'Compress Image', icon: Minimize2 },
  { id: 'convert', label: 'Convert Format', icon: RefreshCw },
  { id: 'crop', label: 'Crop & Rotate', icon: Crop },
  { id: 'adjust', label: 'Color & Filters', icon: SlidersHorizontal },
  { id: 'passport', label: 'Passport Photo', icon: UserSquare2, badge: 'Govt' },
  { id: 'pdf', label: 'Image to PDF', icon: FileText },
  { id: 'batch', label: 'Batch Processing', icon: FolderArchive, badge: 'New' },
];

export default function Sidebar({ activeTab, setActiveTab, hasImage }) {
  return (
    <aside className="w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between shrink-0 transition-colors">
      <div className="space-y-6">
        <div>
          <span className="text-[11px] font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500 px-3">
            Navigation
          </span>
          <nav className="mt-2 space-y-1">
            {NAVIGATION_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      isActive 
                        ? 'bg-indigo-700 text-indigo-100' 
                        : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="mt-8 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-400 dark:text-slate-500 flex flex-col gap-1 px-3">
        <p className="font-medium text-slate-600 dark:text-slate-400">Offline-first Engine</p>
        <p>No files are ever uploaded or transmitted over network.</p>
      </div>
    </aside>
  );
}
