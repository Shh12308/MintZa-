// src/context/WatchHistoryContext.js
import { createContext, useState, useEffect } from "react";

// Create the context
export const WatchHistoryContext = createContext();

// Create a provider component
export const WatchHistoryProvider = ({ children }) => {
  const [watchHistory, setWatchHistory] = useState([]);

  // Load history from localStorage on mount
  useEffect(() => {
    const storedHistory = localStorage.getItem("watchHistory");
    if (storedHistory) {
      setWatchHistory(JSON.parse(storedHistory));
    }
  }, []);

  // Save history to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem("watchHistory", JSON.stringify(watchHistory));
  }, [watchHistory]);

  // Function to add a video to history
  const addToHistory = (video) => {
    setWatchHistory((prev) => {
      // Avoid duplicates
      const exists = prev.find((v) => v.id === video.id);
      if (exists) return prev;
      return [...prev, video];
    });
  };

  // Function to clear history
  const clearHistory = () => setWatchHistory([]);

  return (
    <WatchHistoryContext.Provider
      value={{ watchHistory, addToHistory, clearHistory }}
    >
      {children}
    </WatchHistoryContext.Provider>
  );
};
