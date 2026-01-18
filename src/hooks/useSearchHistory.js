import { useLocalStorage } from './useLocalStorage';

/**
 * A custom hook to manage search history.
 * @returns {{searchHistory: Array, addToHistory: Function, clearHistory: Function}} - Search history state and functions.
 */
export function useSearchHistory() {
  const [searchHistory, setSearchHistory] = useLocalStorage('searchHistory', []);

  const addToHistory = (term) => {
    if (!term.trim()) return;
    setSearchHistory(prev => {
      const filtered = prev.filter(t => t.toLowerCase() !== term.toLowerCase());
      return [term, ...filtered].slice(0, 10); // Keep last 10 searches
    });
  };

  const clearHistory = () => {
    setSearchHistory([]);
  };

  return { searchHistory, addToHistory, clearHistory };
}
