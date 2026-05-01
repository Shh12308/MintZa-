import { createContext, useState, useEffect, useContext } from "react";

// 👉 import your themes here
import { themes } from "../themes"; // adjust path

export const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState("dark");

  const applyTheme = (themeId) => {
    const root = document.documentElement;

    const selectedTheme = themes.find(t => t.id === themeId);
    if (!selectedTheme) return;

    root.style.setProperty("--bg", selectedTheme.preview.bg);
    root.style.setProperty("--accent", selectedTheme.preview.accent);
    root.style.setProperty("--text", selectedTheme.preview.text);
  };

  // Load saved theme
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "dark";
    setTheme(savedTheme);
  }, []);

  // Apply theme whenever it changes
  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  const changeTheme = (newTheme) => {
    setTheme(newTheme);
  };

  return (
    <ThemeContext.Provider value={{ theme, changeTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// Hook
export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
