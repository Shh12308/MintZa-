import { useEffect } from 'react';
import { useLocalStorage } from './useLocalStorage';

/**
 * A custom hook to manage the application's theme (light/dark mode).
 * @returns {{isDarkMode: boolean, toggleTheme: Function}} - An object containing the current theme state and a toggle function.
 */
export function useTheme() {
  const [isDarkMode, setIsDarkMode] = useLocalStorage('darkMode', false);

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode(!isDarkMode);

  return { isDarkMode, toggleTheme };
}
