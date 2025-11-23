import { createContext, useContext, useState } from "react";

const PlayerContext = createContext();
export const usePlayer = () => useContext(PlayerContext);

export const PlayerProvider = ({ children }) => {
  const [currentVideo, setCurrentVideo] = useState(null);
  const [isPiP, setIsPiP] = useState(false);

  return (
    <PlayerContext.Provider value={{ currentVideo, setCurrentVideo, isPiP, setIsPiP }}>
      {children}
    </PlayerContext.Provider>
  );
};
