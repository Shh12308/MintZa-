// src/hooks/useCallManager.js
import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { startCall, endCall, getAgoraToken } from "../utils/callApi";

const SOCKET_URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:8080";

export const useCallManager = () => {
  const [socket, setSocket] = useState(null);
  
  // Call State
  const [incomingCall, setIncomingCall] = useState(null); // { channelName, callerId, type }
  const [activeCall, setActiveCall] = useState(null);     // { channelName, type, isVideo }
  const [localUser, setLocalUser] = useState(null);       // To get our UID

  useEffect(() => {
    // 1. Connect to Socket
    const token = localStorage.getItem("auth_token"); // Or wherever you store JWT
    if (!token) return;

    const newSocket = io(SOCKET_URL, {
      auth: { token }, // Passes token to your backend middleware
      transports: ["websocket"]
    });

    setSocket(newSocket);

    // 2. Listen for Incoming Call
    newSocket.on("incoming-call", (data) => {
      // data = { callId, channelName, callerId, type, callerName }
      console.log("📞 Incoming call from:", data);
      setIncomingCall(data);
    });

    return () => {
      newSocket.disconnect();
    };
  }, []);

  // Actions
  const initiateCall = async (receiverId, type) => {
    try {
      // Hit backend /api/calls/start
      const result = await startCall(receiverId, type);
      
      // The backend returns agoraToken for the caller
      setActiveCall({
        channelName: result.channelName,
        type: type,
        agoraToken: result.agoraToken,
        isVideo: type === 'video'
      });
    } catch (err) {
      console.error("Error starting call:", err);
    }
  };

  const acceptCall = async () => {
    if (!incomingCall) return;

    // The receiver needs to generate their OWN token because the backend event didn't send one
    // We generate a random UID or fetch user ID
    const uid = Math.floor(Math.random() * 100000); 
    const tokenData = await getAgoraToken(incomingCall.channelName, uid);

    setActiveCall({
      channelName: incomingCall.channelName,
      type: incomingCall.type,
      agoraToken: tokenData.token, // Our token
      isVideo: incomingCall.type === 'video',
      callingUser: incomingCall.callerName
    });
    
    setIncomingCall(null); // Clear incoming prompt
  };

  const rejectCall = () => {
    setIncomingCall(null);
    // Ideally emit a 'reject' event to backend/socket here
  };

  const leaveCall = async (callId) => {
    if (callId) {
      await endCall(callId);
    }
    setActiveCall(null);
  };

  return {
    socket,
    incomingCall,
    activeCall,
    initiateCall,
    acceptCall,
    rejectCall,
    leaveCall
  };
};
