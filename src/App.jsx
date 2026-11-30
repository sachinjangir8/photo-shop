import React, { useState } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import StudioEditorPage from './pages/StudioEditorPage';
import ResizePage from './pages/ResizePage';
import CompressPage from './pages/CompressPage';
import ConvertPage from './pages/ConvertPage';
import CropPage from './pages/CropPage';
import AdjustPage from './pages/AdjustPage';
import PassportPhotoPage from './pages/PassportPhotoPage';
import ImageToPdfPage from './pages/ImageToPdfPage';
import BatchPage from './pages/BatchPage';

import { useImageUpload } from './hooks/useImageUpload';
import { useHistory } from './hooks/useHistory';

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  const {
    images,
    activeImage,
    activeImageIndex,
    setActiveImageIndex,
    addFiles,
    removeImage,
    clearImages,
    replaceActiveImage,
    error
  } = useImageUpload();

  const { history, addHistoryItem, clearHistory } = useHistory();

  const handleSelectAction = (toolId) => {
    setActiveTab(toolId);
  };

  const handleFilesSelected = (files) => {
    addFiles(files);
    // If on dashboard, navigate to all-in-one studio
    if (activeTab === 'dashboard') {
      setActiveTab('studio');
    }
  };

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors">
        {/* Top Navbar */}
        <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />

        <div className="flex-1 flex overflow-hidden">
          {/* Left Navigation Sidebar */}
          <Sidebar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            hasImage={Boolean(activeImage)}
          />

          {/* Main Workspace View */}
          <main className="flex-1 overflow-y-auto p-4 md:p-8">
            {activeTab === 'dashboard' && (
              <Dashboard
                onSelectAction={handleSelectAction}
                onFilesSelected={handleFilesSelected}
                history={history}
                onClearHistory={clearHistory}
                imagesCount={images.length}
              />
            )}

            {activeTab === 'studio' && (
              <StudioEditorPage
                activeImage={activeImage}
                onFilesSelected={handleFilesSelected}
                onRemove={removeImage}
                onReplace={replaceActiveImage}
                onAddToHistory={addHistoryItem}
              />
            )}

            {activeTab === 'resize' && (
              <ResizePage
                activeImage={activeImage}
                onFilesSelected={handleFilesSelected}
                onRemove={removeImage}
                onReplace={replaceActiveImage}
                onAddToHistory={addHistoryItem}
              />
            )}

            {activeTab === 'compress' && (
              <CompressPage
                activeImage={activeImage}
                onFilesSelected={handleFilesSelected}
                onRemove={removeImage}
                onReplace={replaceActiveImage}
                onAddToHistory={addHistoryItem}
              />
            )}

            {activeTab === 'convert' && (
              <ConvertPage
                activeImage={activeImage}
                onFilesSelected={handleFilesSelected}
                onRemove={removeImage}
                onReplace={replaceActiveImage}
                onAddToHistory={addHistoryItem}
              />
            )}

            {activeTab === 'crop' && (
              <CropPage
                activeImage={activeImage}
                onFilesSelected={handleFilesSelected}
                onRemove={removeImage}
                onReplace={replaceActiveImage}
                onAddToHistory={addHistoryItem}
              />
            )}

            {activeTab === 'adjust' && (
              <AdjustPage
                activeImage={activeImage}
                onFilesSelected={handleFilesSelected}
                onRemove={removeImage}
                onReplace={replaceActiveImage}
                onAddToHistory={addHistoryItem}
              />
            )}

            {activeTab === 'passport' && (
              <PassportPhotoPage
                activeImage={activeImage}
                onFilesSelected={handleFilesSelected}
                onRemove={removeImage}
                onReplace={replaceActiveImage}
                onAddToHistory={addHistoryItem}
              />
            )}

            {activeTab === 'pdf' && (
              <ImageToPdfPage
                images={images}
                onFilesSelected={handleFilesSelected}
                onRemoveImage={removeImage}
              />
            )}

            {activeTab === 'batch' && (
              <BatchPage
                images={images}
                onFilesSelected={handleFilesSelected}
                onRemoveImage={removeImage}
                onClearImages={clearImages}
              />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
