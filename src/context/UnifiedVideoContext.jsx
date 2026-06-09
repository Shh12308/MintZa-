import React, {
  createContext,
  useContext,
  useState,
  useCallback,
} from "react";

const UnifiedVideoContext = createContext();

export const useUnifiedVideo = () => {
  const context = useContext(UnifiedVideoContext);

  if (!context) {
    throw new Error(
      "useUnifiedVideo must be used within UnifiedVideoProvider"
    );
  }

  return context;
};

export const UnifiedVideoProvider = ({ children }) => {
  const [currentVideo, setCurrentVideo] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  const [isMiniPlayer, setIsMiniPlayer] = useState(false);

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
    setIsMiniPlayer(false);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const value = {
    // Video State
    currentVideo,
    setCurrentVideo,

    // Playback State
    isPlaying,
    setIsPlaying,

    // Audio State
    volume,
    setVolume,
    isMuted,
    setIsMuted,
    toggleMute,

    // Mini Player
    isMiniPlayer,
    setIsMiniPlayer,

    // Actions
    playVideo,
    pauseVideo,
    stopVideo,
  };

  return (
    <UnifiedVideoContext.Provider value={value}>
      {children}
    </UnifiedVideoContext.Provider>
  );
};

export default UnifiedVideoContext;
