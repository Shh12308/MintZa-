import { createContext, useState, useContext, useEffect, useCallback } from "react";
import { useNotifications } from "./NotificationContext";

const CallOverlayContext = createContext();

export const CallOverlayProvider = ({ children }) => {
  const [callData, setCallData] = useState(null); // { chatId, type, muted, minimized, position }
  const [callHistory, setCallHistory] = useState([]);
  const [activeCall, setActiveCall] = useState(null);
  const [incomingCall, setIncomingCall] = useState(null);
  const [callSettings, setCallSettings] = useState({
    videoQuality: "720p",
    audioQuality: "standard",
    enableRecording: false,
    enableNoiseSuppression: true,
    enableEchoCancellation: true,
    autoAnswerCalls: false,
    showCallNotifications: true,
    defaultCamera: "",
    defaultMicrophone: "",
    defaultSpeaker: ""
  });
  const [participants, setParticipants] = useState([]);
  const [isHost, setIsHost] = useState(false);
  const { addNotification } = useNotifications();

  // Load settings from localStorage
  useEffect(() => {
    const savedSettings = localStorage.getItem("callSettings");
    if (savedSettings) {
      try {
        setCallSettings(JSON.parse(savedSettings));
      } catch (error) {
        console.error("Error parsing call settings:", error);
      }
    }

    const savedHistory = localStorage.getItem("callHistory");
    if (savedHistory) {
      try {
        setCallHistory(JSON.parse(savedHistory));
      } catch (error) {
        console.error("Error parsing call history:", error);
      }
    }
  }, []);

  // Save settings to localStorage when they change
  useEffect(() => {
    localStorage.setItem("callSettings", JSON.stringify(callSettings));
  }, [callSettings]);

  // Save call history to localStorage when it changes
  useEffect(() => {
    localStorage.setItem("callHistory", JSON.stringify(callHistory));
  }, [callHistory]);

  const startCall = useCallback((chatId, type = "video", isOutgoing = true) => {
    const newCall = {
      id: Date.now().toString(),
      chatId,
      type,
      isOutgoing,
      startTime: new Date(),
      muted: false,
      minimized: false,
      position: { x: 20, y: 20 },
      participants: [isOutgoing ? "me" : chatId],
      status: "connecting"
    };
    
    setCallData(newCall);
    setActiveCall(newCall);
    
    if (isOutgoing && callSettings.showCallNotifications) {
      addNotification({
        type: "info",
        title: `Calling ${chatId}...`,
        message: `Starting ${type} call`,
        duration: 5000
      });
    }
    
    return newCall.id;
  }, [callSettings.showCallNotifications, addNotification]);

  const endCall = useCallback((callId) => {
    const currentCall = callId ? callHistory.find(c => c.id === callId) : activeCall;
    
    if (!currentCall) return;
    
    const endTime = new Date();
    const duration = Math.floor((endTime - new Date(currentCall.startTime)) / 1000);
    
    // Update call history
    const updatedCall = {
      ...currentCall,
      endTime,
      duration,
      status: "ended"
    };
    
    setCallHistory(prev => [updatedCall, ...prev].slice(0, 50)); // Keep only last 50 calls
    
    // Clear active call
    setCallData(null);
    setActiveCall(null);
    
    if (callSettings.showCallNotifications) {
      addNotification({
        type: "info",
        title: "Call ended",
        message: `Duration: ${formatDuration(duration)}`,
        duration: 3000
      });
    }
    
    return updatedCall;
  }, [activeCall, callHistory, callSettings.showCallNotifications, addNotification]);

  const receiveIncomingCall = useCallback((callerId, callerName, type = "video") => {
    const newIncomingCall = {
      id: Date.now().toString(),
      callerId,
      callerName,
      type,
      startTime: new Date()
    };
    
    setIncomingCall(newIncomingCall);
    
    if (callSettings.showCallNotifications) {
      addNotification({
        type: "call",
        title: `Incoming ${type} call`,
        message: `${callerName} is calling you`,
        duration: 10000,
        actions: [
          { label: "Accept", action: () => acceptIncomingCall(newIncomingCall.id) },
          { label: "Decline", action: () => declineIncomingCall(newIncomingCall.id) }
        ]
      });
    }
    
    // Auto-answer if enabled
    if (callSettings.autoAnswerCalls) {
      setTimeout(() => acceptIncomingCall(newIncomingCall.id), 1000);
    }
    
    return newIncomingCall.id;
  }, [callSettings.showCallNotifications, callSettings.autoAnswerCalls, addNotification]);

  const acceptIncomingCall = useCallback((callId) => {
    if (!incomingCall || incomingCall.id !== callId) return;
    
    const newCall = {
      ...incomingCall,
      chatId: incomingCall.callerId,
      isOutgoing: false,
      muted: false,
      minimized: false,
      position: { x: 20, y: 20 },
      status: "connected"
    };
    
    setCallData(newCall);
    setActiveCall(newCall);
    setIncomingCall(null);
    
    if (callSettings.showCallNotifications) {
      addNotification({
        type: "success",
        title: "Call accepted",
        message: `Connected with ${incomingCall.callerName}`,
        duration: 3000
      });
    }
    
    return newCall.id;
  }, [incomingCall, callSettings.showCallNotifications, addNotification]);

  const declineIncomingCall = useCallback((callId) => {
    if (!incomingCall || incomingCall.id !== callId) return;
    
    const declinedCall = {
      ...incomingCall,
      endTime: new Date(),
      status: "declined"
    };
    
    setCallHistory(prev => [declinedCall, ...prev]);
    setIncomingCall(null);
    
    if (callSettings.showCallNotifications) {
      addNotification({
        type: "info",
        title: "Call declined",
        message: `You declined the call from ${incomingCall.callerName}`,
        duration: 3000
      });
    }
    
    return declinedCall.id;
  }, [incomingCall, callSettings.showCallNotifications, addNotification]);

  const toggleMinimize = useCallback(() => {
    setCallData((prev) => {
      if (!prev) return null;
      return { ...prev, minimized: !prev.minimized };
    });
  }, []);

  const moveCall = useCallback((position) => {
    setCallData((prev) => {
      if (!prev) return null;
      return { ...prev, position };
    });
  }, []);

  const updateCallSettings = useCallback((newSettings) => {
    setCallSettings(prev => ({ ...prev, ...newSettings }));
  }, []);

  const addParticipant = useCallback((participantId, participantName) => {
    setParticipants(prev => [...prev, { id: participantId, name: participantName }]);
    
    if (activeCall) {
      setActiveCall(prev => {
        if (!prev) return null;
        return {
          ...prev,
          participants: [...prev.participants, participantId]
        };
      });
    }
  }, [activeCall]);

  const removeParticipant = useCallback((participantId) => {
    setParticipants(prev => prev.filter(p => p.id !== participantId));
    
    if (activeCall) {
      setActiveCall(prev => {
        if (!prev) return null;
        return {
          ...prev,
          participants: prev.participants.filter(p => p !== participantId)
        };
      });
    }
  }, [activeCall]);

  const toggleHost = useCallback(() => {
    setIsHost(prev => !prev);
  }, []);

  const muteParticipant = useCallback((participantId) => {
    // This would integrate with the actual call implementation
    if (callSettings.showCallNotifications) {
      const participant = participants.find(p => p.id === participantId);
      addNotification({
        type: "info",
        title: "Participant muted",
        message: `${participant?.name || participantId} has been muted`,
        duration: 3000
      });
    }
  }, [participants, callSettings.showCallNotifications, addNotification]);

  const formatDuration = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? h + ':' : ''}${m < 10 ? '0' + m : m}:${s < 10 ? '0' + s : s}`;
  };

  const clearCallHistory = useCallback(() => {
    setCallHistory([]);
  }, []);

  const deleteCallFromHistory = useCallback((callId) => {
    setCallHistory(prev => prev.filter(call => call.id !== callId));
  }, []);

  return (
    <CallOverlayContext.Provider value={{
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
      muteParticipant,
      clearCallHistory,
      deleteCallFromHistory
    }}>
      {children}
    </CallOverlayContext.Provider>
  );
};

export const useCallOverlay = () => useContext(CallOverlayContext);
