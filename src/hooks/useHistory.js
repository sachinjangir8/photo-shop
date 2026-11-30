import { useState, useEffect } from 'react';

const RECENT_KEY = 'image_studio_recent_history';
const MAX_HISTORY = 12;

export function useHistory() {
  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem(RECENT_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(history));
    } catch (e) {
      console.warn('Could not save history to localStorage', e);
    }
  }, [history]);

  const addHistoryItem = (item) => {
    // item: { id, name, tool, date, originalSize, processedSize, dimensions }
    setHistory((prev) => [
      {
        id: Date.now().toString(),
        date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ', ' + new Date().toLocaleDateString(),
        ...item
      },
      ...prev.slice(0, MAX_HISTORY - 1)
    ]);
  };

  const clearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {}
  };

  return { history, addHistoryItem, clearHistory };
}
