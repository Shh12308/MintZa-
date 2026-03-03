// src/context/PreferencesContext.js
import { createContext, useState, useEffect } from "react";

// Create the context
export const PreferencesContext = createContext();

// Create a provider component
export const PreferencesProvider = ({ children }) => {
  // Default preferences
  const [preferences, setPreferences] = useState({
    theme: "light",     // default theme
    language: "en",     // default language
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
