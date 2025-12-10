import { createContext, useContext, useState } from "react";

const PlayerContext = createContext();
export const usePlayer = () => useContext(PlayerContext);

export const PlayerProvider = ({ children }) => {
  const [currentVideo, setCurrentVideo] = useState(null);

  // Existing PiP state (kept)
  const [isPiP, setIsPiP] = useState(false);

  // NEW: full watch modal toggle
  const [showWatchModal, setShowWatchModal] = useState(false);

  // NEW: mini-player toggle (YouTube-style)
  const [isMiniPlayer, setIsMiniPlayer] = useState(false);

  return (
    <PlayerContext.Provider
      value={{
        currentVideo,
        setCurrentVideo,

        isPiP,
        setIsPiP,

        showWatchModal,
        setShowWatchModal,

        isMiniPlayer,
        setIsMiniPlayer,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
};
