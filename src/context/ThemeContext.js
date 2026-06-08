import { createContext, useState, useEffect, useContext } from "react";

export const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState("dark");

  const applyTheme = (themeId) => {
    const root = document.documentElement;

    if (themeId === "system") {
      root.removeAttribute("data-theme");
      return;
    }

    root.setAttribute("data-theme", themeId);
  };

  // Initialize theme on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem("mintza-theme") || "dark";
    setTheme(savedTheme);
    applyTheme(savedTheme);
  }, []);

  // Update theme and local storage when state changes
  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem("mintza-theme", theme);
  }, [theme]);

  const changeTheme = (newTheme) => {
    setTheme(newTheme);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        changeTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }

  return context;
};
