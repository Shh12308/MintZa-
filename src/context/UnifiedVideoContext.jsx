import React, { createContext, useContext, useState, useCallback } from "react";

// Create context
const UnifiedVideoContext = createContext();

// Custom hook for easy access
export const useUnifiedVideo = () => {
  const context = useContext(UnifiedVideoContext);
  if (!context) {
    throw new Error("useUnifiedVideo must be used within UnifiedVideoProvider");
  }
  return context;
};

// Provider component
export const UnifiedVideoProvider = ({ children }) => {
  const [currentVideo, setCurrentVideo] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  const playVideo = useCallback((video) => {
    setCurrentVideo(video);
    setIsPlaying(true);
  }, []);

  const pauseVideo = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const stopVideo = useCallback(() => {
    setCurrentVideo(null);
    setIsPlaying(false);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const value = {
    currentVideo,
    isPlaying,
    volume,
    isMuted,
    setVolume,
    playVideo,
    pauseVideo,
    stopVideo,
    toggleMute,
  };

  return (
    <UnifiedVideoContext.Provider value={value}>
      {children}
    </UnifiedVideoContext.Provider>
  );
};
