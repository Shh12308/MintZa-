import { createContext, useContext, useState } from "react";

export const UnifiedVideoContext = createContext(null);

export const UnifiedVideoProvider = ({ children }) => {
  const [currentVideo, setCurrentVideo] = useState(null);
  const [isMiniPlayer, setIsMiniPlayer] = useState(false);

  const value = {
    currentVideo,
    setCurrentVideo,
    isMiniPlayer,
    setIsMiniPlayer,
  };

  return (
    <UnifiedVideoContext.Provider value={value}>
      {children}
    </UnifiedVideoContext.Provider>
  );
};

// ✅ RENAMED (VERY IMPORTANT)
export const useUnifiedVideo = () => {
  const context = useContext(UnifiedVideoContext);

  if (!context) {
    throw new Error("useUnifiedVideo must be used inside UnifiedVideoProvider");
  }

  return context;
};
