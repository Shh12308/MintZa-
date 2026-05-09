// src/utils/callApi.js
import { getAuthHeader } from './auth'; // Assuming you have a helper to get the JWT token
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:8080";

// 1. Start a Call (Caller)
export const startCall = async (receiverId, type = 'video') => {
  const response = await fetch(`${BACKEND_URL}/api/calls/start`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader() // { "Authorization": "Bearer <token>" }
    },
    body: JSON.stringify({ receiverId, type })
  });
  
  if (!response.ok) throw new Error("Failed to start call");
  return response.json(); // Returns: { callId, channelName, agoraToken }
};

// 2. End a Call
export const endCall = async (callId) => {
  const response = await fetch(`${BACKEND_URL}/api/calls/end`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader()
    },
    body: JSON.stringify({ callId })
  });
  return response.json();
};

// 3. Get Agora Token (For the Receiver or Re-joining)
// The backend endpoint is /api/agora/token
export const getAgoraToken = async (channelName, uid) => {
  const response = await fetch(`${BACKEND_URL}/api/agora/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeader()
    },
    body: JSON.stringify({ channelName, uid })
  });

  if (!response.ok) throw new Error("Failed to get token");
  return response.json(); // Returns: { token, appId }
};
