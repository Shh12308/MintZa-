import { createContext, useState, useEffect, useContext } from "react";

// Create the context
export const PreferencesContext = createContext();

// Create a provider component
export const PreferencesProvider = ({ children }) => {
  // Default preferences
  const [preferences, setPreferences] = useState({
    theme: "light",
    language: "en",
  });

  // Load preferences from localStorage on mount
  useEffect(() => {
    const storedPrefs = localStorage.getItem("preferences");
    if (storedPrefs) {
      setPreferences(JSON.parse(storedPrefs));
    }
  }, []);

  // Save preferences to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem("preferences", JSON.stringify(preferences));
  }, [preferences]);

  // Function to update preferences
  const updatePreferences = (newPrefs) => {
    setPreferences((prev) => ({ ...prev, ...newPrefs }));
  };

  return (
    <PreferencesContext.Provider value={{ preferences, updatePreferences }}>
      {children}
    </PreferencesContext.Provider>
  );
};

// ✅ Export a custom hook for easy use in components
export const usePreferences = () => {
  const context = useContext(PreferencesContext);
  if (!context) {
    throw new Error("usePreferences must be used within a PreferencesProvider");
  }
  return context;
};
