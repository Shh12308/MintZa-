import {
  createContext,
  useContext,
  useState,
  useCallback,
} from "react";

const CallOverlayContext = createContext(null);

export const CallOverlayProvider = ({ children }) => {
  const [callData, setCallData] = useState(null);
  const [callHistory, setCallHistory] = useState([]);
  const [activeCall, setActiveCall] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [isHost, setIsHost] = useState(false);

  const [callSettings, setCallSettings] = useState({
    videoQuality: "720p",
    audioQuality: "standard",
    enableRecording: false,
    enableNoiseSuppression: true,
    enableEchoCancellation: true,
    autoAnswerCalls: false,
    showCallNotifications: true,
  });

  /* ---------------- CALL ACTIONS ---------------- */

  const startCall = useCallback(
    (chatId, type = "video") => {
      const newCall = {
        id: Date.now().toString(),
        chatId,
        type,
        startTime: new Date(),
        muted: false,
        minimized: false,
        position: { x: 20, y: 20 },
        participants: ["me", chatId],
        status: "connecting",
      };

      setCallData(newCall);
      setActiveCall(newCall);
      return newCall.id;
    },
    []
  );

  const endCall = useCallback(() => {
    if (!activeCall) return;

    const endTime = new Date();
    const duration = Math.floor(
      (endTime - new Date(activeCall.startTime)) / 1000
    );

    const updatedCall = {
      ...activeCall,
      endTime,
      duration,
      status: "ended",
    };

    setCallHistory((prev) => [updatedCall, ...prev].slice(0, 50));
    setCallData(null);
    setActiveCall(null);
  }, [activeCall]);

  const receiveIncomingCall = useCallback(
    (callerId, callerName, type = "video") => {
      const call = {
        id: Date.now().toString(),
        callerId,
        callerName,
        type,
        startTime: new Date(),
      };
      setIncomingCall(call);
      return call.id;
    },
    []
  );

  const acceptIncomingCall = useCallback(() => {
    if (!incomingCall) return;
    const newCall = {
      ...incomingCall,
      chatId: incomingCall.callerId,
      status: "connected",
      participants: ["me", incomingCall.callerId],
    };
    setCallData(newCall);
    setActiveCall(newCall);
    setIncomingCall(null);
  }, [incomingCall]);

  const declineIncomingCall = useCallback(() => {
    if (!incomingCall) return;
    const declined = {
      ...incomingCall,
      endTime: new Date(),
      status: "declined",
    };
    setCallHistory((prev) => [declined, ...prev]);
    setIncomingCall(null);
  }, [incomingCall]);

  /* ---------------- UI ---------------- */

  const toggleMinimize = () => {
    setCallData((prev) =>
      prev ? { ...prev, minimized: !prev.minimized } : null
    );
  };

  const moveCall = (position) => {
    setCallData((prev) => (prev ? { ...prev, position } : null));
  };

  const updateCallSettings = (settings) => {
    setCallSettings((prev) => ({ ...prev, ...settings }));
  };

  const addParticipant = (id, name) => {
    setParticipants((prev) => [...prev, { id, name }]);
  };

  const removeParticipant = (id) => {
    setParticipants((prev) => prev.filter((p) => p.id !== id));
  };

  const toggleHost = () => setIsHost((p) => !p);
  const clearCallHistory = () => setCallHistory([]);
  const deleteCallFromHistory = (id) =>
    setCallHistory((prev) => prev.filter((c) => c.id !== id));

  return (
    <CallOverlayContext.Provider
      value={{
        callData,
        callHistory,
        activeCall,
        incomingCall,
        callSettings,
        participants,
        isHost,
        startCall,
        endCall,
        receiveIncomingCall,
        acceptIncomingCall,
        declineIncomingCall,
        toggleMinimize,
        moveCall,
        updateCallSettings,
        addParticipant,
        removeParticipant,
        toggleHost,
        clearCallHistory,
        deleteCallFromHistory,
      }}
    >
      {children}
    </CallOverlayContext.Provider>
  );
};

export const useCallOverlay = () => {
  const context = useContext(CallOverlayContext);
  if (!context) {
    throw new Error("useCallOverlay must be used inside CallOverlayProvider");
  }
  return context;
};
