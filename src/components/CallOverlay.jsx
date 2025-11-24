import { createContext, useState, useContext } from "react";

const CallOverlayContext = createContext();

export const CallOverlayProvider = ({ children }) => {
  const [callData, setCallData] = useState(null); // { chatId, type, muted, minimized, position }

  const startCall = (chatId, type = "video") => {
    setCallData({ chatId, type, muted: false, minimized: false, position: { x: 20, y: 20 } });
  };

  const endCall = () => setCallData(null);

  const toggleMinimize = () =>
    setCallData((prev) => prev && { ...prev, minimized: !prev.minimized });

  const moveCall = (position) =>
    setCallData((prev) => prev && { ...prev, position });

  return (
    <CallOverlayContext.Provider value={{ callData, startCall, endCall, toggleMinimize, moveCall }}>
      {children}
    </CallOverlayContext.Provider>
  );
};

export const useCallOverlay = () => useContext(CallOverlayContext);
