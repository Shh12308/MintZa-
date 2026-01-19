import React, { useState, useEffect, useRef, useContext, useCallback, useMemo } from "react";
import AgoraRTC from "agora-rtc-sdk-ng";
import OneSignal from "react-onesignal";
import { format, isToday, isYesterday, formatDistanceToNow } from "date-fns";
import EmojiPicker from "emoji-picker-react";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { v4 as uuidv4 } from "uuid";

/* ============================================================
   🔐 CRYPTO HELPERS — AES-256-GCM + SHA-256 (Enhanced)
   ============================================================ */

const formatDate = (timestamp) => {
  const date = new Date(timestamp);
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, "MMM d, yyyy");
};

const GROUP_SECRET = "super-secret-passphrase-change-this";

// Enhanced crypto with key derivation and salt management
async function getEncryptionKey(salt = "default-salt") {
  const encoder = new TextEncoder();

  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    encoder.encode(GROUP_SECRET),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return await window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptMessage(plaintext, salt = "default-salt") {
  const encoder = new TextEncoder();
  const key = await getEncryptionKey(salt);
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(plaintext)
  );

  return {
    iv: Array.from(iv),
    data: Array.from(new Uint8Array(ciphertext)),
  };
}

async function decryptMessage(enc, salt = "default-salt") {
  try {
    const key = await getEncryptionKey(salt);
    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: new Uint8Array(enc.iv) },
      key,
      new Uint8Array(enc.data)
    );

    return new TextDecoder().decode(plaintext);
  } catch (e) {
    return "[Unable to decrypt]";
  }
}

async function hashMessage(text) {
  const bytes = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/* ============================================================
   CONTEXT FOR STATE MANAGEMENT
   ============================================================ */

const MessagesContext = React.createContext();

const MessagesProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [activeChat, setActiveChat] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [typingUsers, setTypingUsers] = useState(new Map());
  const [notifications, setNotifications] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  
  return (
    <MessagesContext.Provider value={{
      currentUser, 
      setCurrentUser,
      activeChat,
      setActiveChat,
      onlineUsers,
      setOnlineUsers,
      typingUsers,
      setTypingUsers,
      notifications,
      setNotifications,
      unreadCounts,
      setUnreadCounts
    }}>
      {children}
    </MessagesContext.Provider>
  );
};

const useMessages = () => useContext(MessagesContext);

/* ============================================================
   API HELPERS — BACKEND ROUTES (Enhanced)
   ============================================================ */

const API_BASE = "https://your-backend.example.com";

// Enhanced API with error handling and retries
async function apiRequest(url, options = {}, retries = 3) {
  try {
    const response = await fetch(`${API_BASE}${url}`, {
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${localStorage.getItem("token")}`,
        ...options.headers
      },
      ...options
    });
    
    if (!response.ok) throw new Error(`API Error: ${response.status}`);
    
    return await response.json();
  } catch (error) {
    if (retries > 0) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      return apiRequest(url, options, retries - 1);
    }
    throw error;
  }
}

async function fetchUsersAPI(groupId) {
  return apiRequest(`/api/groups/${groupId}/users`);
}

async function fetchMessagesAPI(chatId, page = 1, limit = 50) {
  return apiRequest(`/api/chats/${chatId}/messages?page=${page}&limit=${limit}`);
}

async function sendMessageAPI(payload) {
  return apiRequest("/api/messages", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

async function editMessageAPI(msgId, encryptedPayload) {
  return apiRequest(`/api/messages/${msgId}`, {
    method: "PUT",
    body: JSON.stringify(encryptedPayload)
  });
}

async function deleteMessageAPI(msgId) {
  return apiRequest(`/api/messages/${msgId}`, { method: "DELETE" });
}

async function reactMessageAPI(msgId, reaction) {
  return apiRequest(`/api/messages/${msgId}/react`, {
    method: "POST",
    body: JSON.stringify({ reaction })
  });
}

async function uploadMediaAPI(file) {
  const formData = new FormData();
  formData.append("file", file);
  
  return apiRequest("/api/media", {
    method: "POST",
    body: formData,
    headers: {} // Let browser set content-type for formData
  });
}

async function fetchAgoraToken(channelName, uid) {
  return apiRequest(`/api/agora/token?channelName=${channelName}&uid=${uid}`);
}

async function fetchRequestsAPI(userId) {
  return apiRequest(`/api/users/${userId}/message-requests`);
}

async function acceptRequestAPI(reqId, senderId) {
  await apiRequest("/api/chats", {
    method: "POST",
    body: JSON.stringify({ sender_id: senderId })
  });
  
  return apiRequest(`/api/message-requests/${reqId}`, { method: "DELETE" });
}

async function rejectRequestAPI(reqId) {
  return apiRequest(`/api/message-requests/${reqId}`, { method: "DELETE" });
}

async function createGroupAPI(groupData) {
  return apiRequest("/api/groups", {
    method: "POST",
    body: JSON.stringify(groupData)
  });
}

async function updateGroupAPI(groupId, groupData) {
  return apiRequest(`/api/groups/${groupId}`, {
    method: "PUT",
    body: JSON.stringify(groupData)
  });
}

async function addUsersToGroupAPI(groupId, userIds) {
  return apiRequest(`/api/groups/${groupId}/users`, {
    method: "POST",
    body: JSON.stringify({ userIds })
  });
}

async function removeUserFromGroupAPI(groupId, userId) {
  return apiRequest(`/api/groups/${groupId}/users/${userId}`, { method: "DELETE" });
}

async function leaveGroupAPI(groupId) {
  return apiRequest(`/api/groups/${groupId}/leave`, { method: "POST" });
}

async function searchUsersAPI(query) {
  return apiRequest(`/api/users/search?q=${encodeURIComponent(query)}`);
}

async function updateUserStatusAPI(status) {
  return apiRequest("/api/users/status", {
    method: "PUT",
    body: JSON.stringify({ status })
  });
}

async function markMessagesAsReadAPI(chatId) {
  return apiRequest(`/api/chats/${chatId}/read`, { method: "POST" });
}

async function fetchChatsAPI() {
  return apiRequest("/api/chats");
}

async function createPollAPI(chatId, pollData) {
  return apiRequest(`/api/chats/${chatId}/polls`, {
    method: "POST",
    body: JSON.stringify(pollData)
  });
}

async function votePollAPI(pollId, optionId) {
  return apiRequest(`/api/polls/${pollId}/vote`, {
    method: "POST",
    body: JSON.stringify({ optionId })
  });
}

/* ============================================================
   ONE-SIGNAL NOTIFICATIONS
   ============================================================ */

const initializeOneSignal = async (userId) => {
  try {
    await OneSignal.init({ 
      appId: "YOUR_ONE_SIGNAL_APP_ID",
      allowLocalhostAsSecureOrigin: true 
    });
    
    OneSignal.setExternalUserId(userId);
    
    // Handle notification received
    OneSignal.on("notificationDisplay", (event) => {
      console.log("Notification displayed:", event);
    });
    
    // Handle notification clicked
    OneSignal.on("notificationClick", (event) => {
      console.log("Notification clicked:", event);
      // Navigate to the relevant chat
    });
  } catch (error) {
    console.error("OneSignal initialization failed:", error);
  }
};

/* ============================================================
   WEBSOCKET FOR REAL-TIME FEATURES
   ============================================================ */

const useWebSocket = () => {
  const { 
    currentUser, 
    setOnlineUsers, 
    setTypingUsers, 
    setNotifications,
    setUnreadCounts,
    activeChat 
  } = useMessages();
  
  const [socket, setSocket] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState("disconnected");
  
  useEffect(() => {
    if (!currentUser) return;
    
    const newSocket = new WebSocket(`wss://your-backend.example.com/ws?userId=${currentUser.id}`);
    
    newSocket.onopen = () => {
      setConnectionStatus("connected");
      console.log("WebSocket connected");
    };
    
    newSocket.onclose = () => {
      setConnectionStatus("disconnected");
      console.log("WebSocket disconnected");
      // Attempt to reconnect after 3 seconds
      setTimeout(() => setSocket(newSocket), 3000);
    };
    
    newSocket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      switch (data.type) {
        case "user_online":
          setOnlineUsers(prev => new Set([...prev, data.userId]));
          break;
        case "user_offline":
          setOnlineUsers(prev => {
            const newSet = new Set(prev);
            newSet.delete(data.userId);
            return newSet;
          });
          break;
        case "typing_start":
          setTypingUsers(prev => new Map(prev.set(data.chatId, data.userId)));
          break;
        case "typing_stop":
          setTypingUsers(prev => {
            const newMap = new Map(prev);
            if (newMap.get(data.chatId) === data.userId) {
              newMap.delete(data.chatId);
            }
            return newMap;
          });
          break;
        case "new_message":
          // Update unread count if not in active chat
          if (activeChat?.id !== data.chatId) {
            setUnreadCounts(prev => ({
              ...prev,
              [data.chatId]: (prev[data.chatId] || 0) + 1
            }));
          }
          
          // Show notification
          setNotifications(prev => [data.notification, ...prev.slice(0, 9)]);
          break;
        case "message_read":
          // Update read receipts
          break;
        default:
          console.log("Unknown WebSocket message type:", data.type);
      }
    };
    
    setSocket(newSocket);
    
    return () => {
      newSocket.close();
    };
  }, [currentUser, activeChat, setOnlineUsers, setTypingUsers, setNotifications, setUnreadCounts]);
  
  const sendMessage = useCallback((message) => {
    if (socket && connectionStatus === "connected") {
      socket.send(JSON.stringify(message));
    }
  }, [socket, connectionStatus]);
  
  return { socket, connectionStatus, sendMessage };
};

/* ============================================================
   AGORA VIDEO CALLING (Enhanced)
   ============================================================ */

const useAgora = (channelName, onUserJoined, onUserLeft) => {
  const [client, setClient] = useState(null);
  const [localTracks, setLocalTracks] = useState({ audio: null, video: null });
  const [remoteUsers, setRemoteUsers] = useState(new Map());
  const [isJoined, setIsJoined] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  
  const { currentUser } = useMessages();
  
  useEffect(() => {
    if (!channelName || !currentUser) return;
    
    const initAgora = async () => {
      try {
        const { token, appId } = await fetchAgoraToken(channelName, currentUser.id);
        
        const rtcClient = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
        setClient(rtcClient);
        
        // Create local tracks
        const [audioTrack, videoTrack] = await Promise.all([
          AgoraRTC.createMicrophoneAudioTrack(),
          AgoraRTC.createCameraVideoTrack()
        ]);
        
        setLocalTracks({ audio: audioTrack, video: videoTrack });
        
        // Join channel
        await rtcClient.join(appId, channelName, token, currentUser.id);
        await rtcClient.publish([audioTrack, videoTrack]);
        setIsJoined(true);
        
        // Handle remote users
        rtcClient.on("user-published", async (user, mediaType) => {
          await rtcClient.subscribe(user, mediaType);
          
          if (mediaType === "video") {
            setRemoteUsers(prev => new Map(prev.set(user.uid, user)));
            onUserJoined && onUserJoined(user);
          }
          
          if (mediaType === "audio") {
            user.audioTrack.play();
          }
        });
        
        rtcClient.on("user-unpublished", (user, mediaType) => {
          if (mediaType === "video") {
            setRemoteUsers(prev => {
              const newMap = new Map(prev);
              newMap.delete(user.uid);
              return newMap;
            });
            onUserLeft && onUserLeft(user);
          }
        });
        
        rtcClient.on("user-left", (user) => {
          setRemoteUsers(prev => {
            const newMap = new Map(prev);
            newMap.delete(user.uid);
            return newMap;
          });
          onUserLeft && onUserLeft(user);
        });
        
      } catch (error) {
        console.error("Agora initialization failed:", error);
      }
    };
    
    initAgora();
    
    return () => {
      if (client) {
        client.leave();
        localTracks.audio && localTracks.audio.close();
        localTracks.video && localTracks.video.close();
      }
    };
  }, [channelName, currentUser, onUserJoined, onUserLeft]);
  
  const toggleMute = () => {
    if (localTracks.audio) {
      if (isMuted) {
        localTracks.audio.setEnabled(true);
      } else {
        localTracks.audio.setEnabled(false);
      }
      setIsMuted(!isMuted);
    }
  };
  
  const toggleVideo = () => {
    if (localTracks.video) {
      if (isVideoOff) {
        localTracks.video.setEnabled(true);
      } else {
        localTracks.video.setEnabled(false);
      }
      setIsVideoOff(!isVideoOff);
    }
  };
  
  const toggleScreenShare = async () => {
    if (!isScreenSharing) {
      try {
        const screenTrack = await AgoraRTC.createScreenVideoTrack();
        await client.unpublish(localTracks.video);
        await client.publish(screenTrack);
        setIsScreenSharing(true);
        
        screenTrack.on("track-ended", () => {
          toggleScreenShare();
        });
      } catch (error) {
        console.error("Screen sharing failed:", error);
      }
    } else {
      await client.unpublish(localTracks.video);
      await client.publish(localTracks.video);
      setIsScreenSharing(false);
    }
  };
  
  return {
    client,
    localTracks,
    remoteUsers,
    isJoined,
    isMuted,
    isVideoOff,
    isScreenSharing,
    toggleMute,
    toggleVideo,
    toggleScreenShare
  };
};

/* ============================================================
   ICONS — SVG components (Expanded)
   ============================================================ */

function IconHeart({ className = "w-5 h-5", filled = false }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
    </svg>
  );
}

function IconPencil({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
    </svg>
  );
}

function IconTrash({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="3 6 5 6 21 6"></polyline>
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
    </svg>
  );
}

function IconImage({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
      <circle cx="8.5" cy="8.5" r="1.5"></circle>
      <polyline points="21 15 16 10 5 21"></polyline>
    </svg>
  );
}

function IconSend({ className = "w-6 h-6" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="22" y1="2" x2="11" y2="13"></line>
      <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
    </svg>
  );
}

function IconCheck({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
  );
}

function IconX({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
  );
}

function IconPhone({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
    </svg>
  );
}

function IconVideo({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polygon points="23 7 16 12 23 17 23 7"></polygon>
      <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
    </svg>
  );
}

function IconMic({ className = "w-5 h-5", muted = false }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
      <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
      <line x1="12" y1="19" x2="12" y2="23"></line>
      <line x1="8" y1="23" x2="16" y2="23"></line>
      {muted && <line x1="1" y1="1" x2="23" y2="23"></line>}
    </svg>
  );
}

function IconScreenShare({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M13 9V3.5L18.5 9M6 20h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-5l-3 3H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2z"></path>
      <polyline points="8 11 12 15 16 11"></polyline>
    </svg>
  );
}

function IconSearch({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="8"></circle>
      <path d="m21 21-4.35-4.35"></path>
    </svg>
  );
}

function IconMoreVertical({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="1"></circle>
      <circle cx="12" cy="5" r="1"></circle>
      <circle cx="12" cy="19" r="1"></circle>
    </svg>
  );
}

function IconPaperclip({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path>
    </svg>
  );
}

function IconSmile({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10"></circle>
      <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
      <line x1="9" y1="9" x2="9.01" y2="9"></line>
      <line x1="15" y1="9" x2="15.01" y2="9"></line>
    </svg>
  );
}

function IconGif({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5z" />
    </svg>
  );
}

function IconSticker({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
    </svg>
  );
}

function IconBack({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="19" y1="12" x2="5" y2="12"></line>
      <polyline points="12 19 5 12 12 5"></polyline>
    </svg>
  );
}

function IconSettings({ className = "w-5 h-5" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3"></circle>
      <path d="M12 1v6m0 6v6m4.22-13.22l4.24 4.24M1.54 9.96l4.24 4.24M1.54 14.04l4.24-4.24M18.46 14.04l4.24-4.24"></path>
    </svg>
  );
}

/* ============================================================
   MESSAGE COMPONENTS
   ============================================================ */

const MessageItem = ({ message, isOwn, onEdit, onDelete, onReact }) => {
  const [showActions, setShowActions] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.content);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  
  const { currentUser } = useMessages();
  
  const handleSaveEdit = () => {
    onEdit(message.id, editText);
    setIsEditing(false);
  };
  
  const handleCancelEdit = () => {
    setEditText(message.content);
    setIsEditing(false);
  };
  
  const handleEmojiSelect = (emojiObject) => {
    setEditText(prev => prev + emojiObject.emoji);
  };
  
  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return format(date, "h:mm a");
  };
  
  const formatDate = (timestamp) => {
    const date = new Date(timestamp);
    if (isToday(date)) return "Today";
    if (isYesterday(date)) return "Yesterday";
    return format(date, "MMM d, yyyy");
  };
  
  return (
    <div 
      className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-4 group`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
        isOwn 
          ? "bg-blue-600 text-white" 
          : "bg-gray-200 text-gray-800"
      }`}>
        {!isOwn && (
          <div className="font-semibold text-sm mb-1">
            {message.sender_name}
          </div>
        )}
        
        {message.deleted ? (
          <div className="italic text-gray-500">
            {isOwn ? "You deleted this message" : "This message was deleted"}
          </div>
        ) : isEditing ? (
          <div>
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="w-full p-1 rounded bg-white bg-opacity-20 text-white resize-none"
              rows="2"
            />
            <div className="flex justify-end mt-1 space-x-2">
              <button
                onClick={handleCancelEdit}
                className="text-xs px-2 py-1 rounded bg-gray-500 bg-opacity-50 hover:bg-opacity-70"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                className="text-xs px-2 py-1 rounded bg-white bg-opacity-20 hover:bg-opacity-40"
              >
                Save
              </button>
            </div>
          </div>
        ) : (
          <div>
            {message.type === "text" && (
              <div className="whitespace-pre-wrap break-words">
                {message.content}
              </div>
            )}
            
            {message.type === "image" && (
              <img 
                src={message.content} 
                alt="Shared image" 
                className="rounded max-w-full h-auto cursor-pointer"
                onClick={() => window.open(message.content, "_blank")}
              />
            )}
            
            {message.type === "video" && (
              <video 
                src={message.content} 
                controls 
                className="rounded max-w-full h-auto"
              />
            )}
            
            {message.type === "file" && (
              <div className="flex items-center space-x-2">
                <IconPaperclip />
                <a 
                  href={message.content} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="underline"
                >
                  {message.fileName || "Shared file"}
                </a>
              </div>
            )}
            
            {message.type === "poll" && (
              <PollDisplay poll={message.pollData} />
            )}
            
            {message.type === "voice" && (
              <audio src={message.content} controls className="w-full" />
            )}
            
            {message.reactions && message.reactions.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {message.reactions.map((reaction, index) => (
                  <span 
                    key={index}
                    className="px-2 py-1 bg-white bg-opacity-20 rounded-full text-xs"
                  >
                    {reaction.emoji} {reaction.count}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
        
        <div className="flex justify-between items-center mt-1">
          <span className={`text-xs ${isOwn ? "text-blue-100" : "text-gray-500"}`}>
            {formatTime(message.timestamp)}
          </span>
          
          {message.read && isOwn && (
            <span className="text-xs text-blue-100">✓✓</span>
          )}
        </div>
      </div>
      
      {showActions && !message.deleted && (
        <div className={`flex flex-col space-y-1 ml-2 ${isOwn ? "order-first" : ""}`}>
          <button
            onClick={() => onReact(message.id, "❤️")}
            className="p-1 rounded-full hover:bg-gray-200"
            title="React"
          >
            <IconHeart filled={message.reactions?.some(r => r.emoji === "❤️")} />
          </button>
          
          {isOwn && (
            <>
              <button
                onClick={() => setIsEditing(true)}
                className="p-1 rounded-full hover:bg-gray-200"
                title="Edit"
              >
                <IconPencil />
              </button>
              
              <button
                onClick={() => onDelete(message.id)}
                className="p-1 rounded-full hover:bg-gray-200"
                title="Delete"
              >
                <IconTrash />
              </button>
            </>
          )}
        </div>
      )}
      
      {showEmojiPicker && (
        <div className="absolute bottom-12 right-0 z-10">
          <EmojiPicker onEmojiClick={handleEmojiSelect} />
        </div>
      )}
    </div>
  );
};

const MessageDateSeparator = ({ date }) => (
  <div className="flex items-center justify-center my-4">
    <div className="bg-gray-300 text-gray-700 text-xs px-3 py-1 rounded-full">
      {date}
    </div>
  </div>
);

const PollDisplay = ({ poll }) => {
  const [selectedOption, setSelectedOption] = useState(null);
  const [hasVoted, setHasVoted] = useState(false);
  
  const handleVote = async (optionId) => {
    if (hasVoted) return;
    
    try {
      await votePollAPI(poll.id, optionId);
      setSelectedOption(optionId);
      setHasVoted(true);
    } catch (error) {
      console.error("Failed to vote in poll:", error);
    }
  };
  
  const totalVotes = poll.options.reduce((sum, option) => sum + option.votes, 0);
  
  return (
    <div className="bg-white bg-opacity-10 rounded-lg p-3 mt-2">
      <h4 className="font-semibold mb-2">{poll.question}</h4>
      <div className="space-y-2">
        {poll.options.map((option) => {
          const percentage = totalVotes > 0 ? (option.votes / totalVotes) * 100 : 0;
          const isSelected = selectedOption === option.id;
          
          return (
            <div
              key={option.id}
              className={`relative p-2 rounded cursor-pointer ${
                isSelected ? "bg-blue-500 bg-opacity-30" : "bg-white bg-opacity-10"
              } ${hasVoted ? "cursor-not-allowed" : "hover:bg-opacity-20"}`}
              onClick={() => handleVote(option.id)}
            >
              <div className="flex justify-between items-center">
                <span>{option.text}</span>
                <span>{option.votes} votes</span>
              </div>
              <div 
                className="absolute bottom-0 left-0 h-1 bg-blue-500 rounded-b"
                style={{ width: `${percentage}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="text-xs mt-2 text-gray-300">
        {totalVotes} votes • Poll ends {formatDistanceToNow(new Date(poll.expiresAt), { addSuffix: true })}
      </div>
    </div>
  );
};

/* ============================================================
   CHAT COMPONENTS
   ============================================================ */

const ChatList = () => {
  const { 
    currentUser, 
    activeChat, 
    setActiveChat, 
    onlineUsers, 
    unreadCounts,
    notifications 
  } = useMessages();
  
  const [chats, setChats] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  
  useEffect(() => {
    const fetchChats = async () => {
      try {
        const userChats = await fetchChatsAPI();
        setChats(userChats);
      } catch (error) {
        console.error("Failed to fetch chats:", error);
      }
    };
    
    fetchChats();
  }, []);
  
  const filteredChats = useMemo(() => {
    if (!searchQuery) return chats;
    
    return chats.filter(chat => 
      chat.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [chats, searchQuery]);
  
  const handleChatClick = async (chat) => {
    setActiveChat(chat);
    
    // Mark messages as read
    try {
      await markMessagesAsReadAPI(chat.id);
      setUnreadCounts(prev => ({
        ...prev,
        [chat.id]: 0
      }));
    } catch (error) {
      console.error("Failed to mark messages as read:", error);
    }
  };
  
  const formatLastMessage = (message) => {
    if (!message) return "No messages yet";
    
    if (message.type === "text") return message.content;
    if (message.type === "image") return "📷 Image";
    if (message.type === "video") return "🎥 Video";
    if (message.type === "file") return "📎 File";
    if (message.type === "poll") return "📊 Poll";
    if (message.type === "voice") return "🎤 Voice message";
    
    return "Message";
  };
  
  return (
    <div className="flex flex-col h-full bg-gray-800 border-r border-gray-700">
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Messages</h2>
          <div className="flex space-x-2">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 rounded-full hover:bg-gray-700"
            >
              <IconSmile />
              {notifications.length > 0 && (
                <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full"></span>
              )}
            </button>
            <button className="p-2 rounded-full hover:bg-gray-700">
              <IconSettings />
            </button>
          </div>
        </div>
        
        <div className="relative">
          <input
            type="text"
            placeholder="Search conversations"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-700 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <IconSearch className="absolute left-3 top-2.5 text-gray-400" />
        </div>
      </div>
      
      {showNotifications && (
        <div className="p-4 border-b border-gray-700">
          <h3 className="font-semibold mb-2">Notifications</h3>
          {notifications.length === 0 ? (
            <p className="text-gray-400 text-sm">No new notifications</p>
          ) : (
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {notifications.map((notification, index) => (
                <div key={index} className="p-2 bg-gray-700 rounded">
                  <p className="text-sm">{notification.content}</p>
                  <p className="text-xs text-gray-400">
                    {formatDistanceToNow(new Date(notification.timestamp), { addSuffix: true })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      
      <div className="flex-1 overflow-y-auto">
        {filteredChats.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <p>No conversations yet</p>
            <p className="text-sm">Start a new chat to get started</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-700">
            {filteredChats.map((chat) => (
              <div
                key={chat.id}
                onClick={() => handleChatClick(chat)}
                className={`flex items-center p-4 hover:bg-gray-700 cursor-pointer ${
                  activeChat?.id === chat.id ? "bg-gray-700" : ""
                }`}
              >
                <div className="relative mr-3">
                  <img
                    src={chat.avatar || `https://picsum.photos/seed/${chat.id}/40/40`}
                    alt={chat.name}
                    className="w-12 h-12 rounded-full"
                  />
                  {onlineUsers.has(chat.id) && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-800"></span>
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-semibold truncate">{chat.name}</h3>
                    <span className="text-xs text-gray-400">
                      {chat.lastMessage && formatDistanceToNow(new Date(chat.lastMessage.timestamp), { addSuffix: true })}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <p className="text-sm text-gray-400 truncate">
                      {formatLastMessage(chat.lastMessage)}
                    </p>
                    {unreadCounts[chat.id] > 0 && (
                      <span className="ml-2 px-2 py-1 text-xs bg-blue-600 text-white rounded-full">
                        {unreadCounts[chat.id] > 9 ? "9+" : unreadCounts[chat.id]}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const ChatWindow = () => {
  const { 
    activeChat, 
    currentUser, 
    onlineUsers, 
    typingUsers 
  } = useMessages();
  
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [audioChunks, setAudioChunks] = useState([]);
  const [showPollCreator, setShowPollCreator] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [showCallModal, setShowCallModal] = useState(false);
  const [callType, setCallType] = useState("video"); // "video" or "voice"
  
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const { sendMessage } = useWebSocket();
  
  // Fetch messages when active chat changes
  useEffect(() => {
    if (!activeChat) return;
    
    const fetchMessages = async () => {
      setIsLoading(true);
      try {
        const fetchedMessages = await fetchMessagesAPI(activeChat.id);
        
        // Decrypt messages
        const decryptedMessages = await Promise.all(
          fetchedMessages.map(async (message) => {
            const content = await decryptMessage(message.encrypted);
            return { ...message, content };
          })
        );
        
        setMessages(decryptedMessages);
      } catch (error) {
        console.error("Failed to fetch messages:", error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchMessages();
  }, [activeChat]);
  
  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);
  
  // Handle typing indicator
  useEffect(() => {
    if (!messageText || !activeChat) return;
    
    const timer = setTimeout(() => {
      sendMessage({
        type: "typing_stop",
        chatId: activeChat.id
      });
    }, 1000);
    
    sendMessage({
      type: "typing_start",
      chatId: activeChat.id
    });
    
    return () => clearTimeout(timer);
  }, [messageText, activeChat, sendMessage]);
  
  const handleSendMessage = async () => {
    if (!messageText.trim() || !activeChat) return;
    
    try {
      const encrypted = await encryptMessage(messageText, activeChat.id);
      const hash = await hashMessage(messageText);
      
      const newMessage = await sendMessageAPI({
        chatId: activeChat.id,
        encrypted,
        hash,
        type: "text",
        sender_id: currentUser.id
      });
      
      // Add message to local state
      setMessages(prev => [...prev, {
        ...newMessage,
        content: messageText,
        sender_name: currentUser.name
      }]);
      
      setMessageText("");
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };
  
  const handleFileUpload = async (file) => {
    if (!activeChat) return;
    
    try {
      const uploaded = await uploadMediaAPI(file);
      const encrypted = await encryptMessage(uploaded.url, activeChat.id);
      const hash = await hashMessage(uploaded.url);
      
      const newMessage = await sendMessageAPI({
        chatId: activeChat.id,
        encrypted,
        hash,
        type: file.type.startsWith("image/") ? "image" : 
              file.type.startsWith("video/") ? "video" : "file",
        sender_id: currentUser.id,
        fileName: file.name
      });
      
      // Add message to local state
      setMessages(prev => [...prev, {
        ...newMessage,
        content: uploaded.url,
        fileName: file.name,
        sender_name: currentUser.name
      }]);
    } catch (error) {
      console.error("Failed to upload file:", error);
    }
  };
  
  const handleEmojiSelect = (emojiObject) => {
    setMessageText(prev => prev + emojiObject.emoji);
    setShowEmojiPicker(false);
  };
  
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: "audio/ogg" });
        const formData = new FormData();
        formData.append("file", blob, "voice-message.ogg");
        
        try {
          const uploaded = await uploadMediaAPI(formData);
          const encrypted = await encryptMessage(uploaded.url, activeChat.id);
          const hash = await hashMessage(uploaded.url);
          
          const newMessage = await sendMessageAPI({
            chatId: activeChat.id,
            encrypted,
            hash,
            type: "voice",
            sender_id: currentUser.id
          });
          
          // Add message to local state
          setMessages(prev => [...prev, {
            ...newMessage,
            content: uploaded.url,
            sender_name: currentUser.name
          }]);
        } catch (error) {
          console.error("Failed to upload voice message:", error);
        }
      };
      
      recorder.start();
      setMediaRecorder(recorder);
      setAudioChunks(chunks);
      setIsRecording(true);
    } catch (error) {
      console.error("Failed to start recording:", error);
    }
  };
  
  const stopRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
      mediaRecorder.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
    }
  };
  
  const addPollOption = () => {
    setPollOptions(prev => [...prev, ""]);
  };
  
  const updatePollOption = (index, value) => {
    setPollOptions(prev => {
      const newOptions = [...prev];
      newOptions[index] = value;
      return newOptions;
    });
  };
  
  const removePollOption = (index) => {
    if (pollOptions.length <= 2) return;
    
    setPollOptions(prev => {
      const newOptions = [...prev];
      newOptions.splice(index, 1);
      return newOptions;
    });
  };
  
  const createPoll = async () => {
    if (!pollQuestion.trim() || pollOptions.some(option => !option.trim())) return;
    
    try {
      const pollData = await createPollAPI(activeChat.id, {
        question: pollQuestion,
        options: pollOptions.filter(option => option.trim()),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours from now
      });
      
      const encrypted = await encryptMessage(JSON.stringify(pollData), activeChat.id);
      const hash = await hashMessage(JSON.stringify(pollData));
      
      const newMessage = await sendMessageAPI({
        chatId: activeChat.id,
        encrypted,
        hash,
        type: "poll",
        sender_id: currentUser.id
      });
      
      // Add message to local state
      setMessages(prev => [...prev, {
        ...newMessage,
        content: JSON.stringify(pollData),
        pollData,
        sender_name: currentUser.name
      }]);
      
      setShowPollCreator(false);
      setPollQuestion("");
      setPollOptions(["", ""]);
    } catch (error) {
      console.error("Failed to create poll:", error);
    }
  };
  
  const handleEditMessage = async (messageId, newContent) => {
    try {
      const encrypted = await encryptMessage(newContent, activeChat.id);
      const hash = await hashMessage(newContent);
      
      await editMessageAPI(messageId, { encrypted, hash });
      
      setMessages(prev => 
        prev.map(message => 
          message.id === messageId 
            ? { ...message, content: newContent, edited: true }
            : message
        )
      );
    } catch (error) {
      console.error("Failed to edit message:", error);
    }
  };
  
  const handleDeleteMessage = async (messageId) => {
    try {
      await deleteMessageAPI(messageId);
      
      setMessages(prev => 
        prev.map(message => 
          message.id === messageId 
            ? { ...message, deleted: true }
            : message
        )
      );
    } catch (error) {
      console.error("Failed to delete message:", error);
    }
  };
  
  const handleReactMessage = async (messageId, emoji) => {
    try {
      await reactMessageAPI(messageId, emoji);
      
      setMessages(prev => 
        prev.map(message => {
          if (message.id === messageId) {
            const existingReactionIndex = message.reactions?.findIndex(r => r.emoji === emoji);
            
            if (existingReactionIndex >= 0) {
              // Update existing reaction
              const newReactions = [...message.reactions];
              newReactions[existingReactionIndex].count += 1;
              return { ...message, reactions: newReactions };
            } else {
              // Add new reaction
              return {
                ...message,
                reactions: [...(message.reactions || []), { emoji, count: 1 }]
              };
            }
          }
          return message;
        })
      );
    } catch (error) {
      console.error("Failed to react to message:", error);
    }
  };
  
  const isTyping = typingUsers.has(activeChat?.id);
  const typingUser = isTyping ? "Someone" : null;
  
  if (!activeChat) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-900 text-gray-400">
        <div className="text-center">
          <div className="mb-4">
            <img 
              src="https://picsum.photos/seed/messages/200/200" 
              alt="Messages" 
              className="w-32 h-32 mx-auto rounded-full"
            />
          </div>
          <h2 className="text-2xl font-bold mb-2">Messages</h2>
          <p>Send and receive messages without keeping your phone online.</p>
          <p className="text-sm mt-2">Use WhatsApp on up to 4 linked devices and 1 phone at the same time.</p>
        </div>
      </div>
    );
  }
  
  return (
    <DndProvider backend={HTML5Backend}>
      <div className="flex flex-col h-full bg-gray-900">
        {/* Chat Header */}
        <div className="flex items-center justify-between p-4 bg-gray-800 border-b border-gray-700">
          <div className="flex items-center">
            <button className="mr-3 md:hidden">
              <IconBack />
            </button>
            
            <img
              src={activeChat.avatar || `https://picsum.photos/seed/${activeChat.id}/40/40`}
              alt={activeChat.name}
              className="w-10 h-10 rounded-full mr-3"
            />
            
            <div>
              <h2 className="font-semibold">{activeChat.name}</h2>
              <p className="text-xs text-gray-400">
                {onlineUsers.has(activeChat.id) 
                  ? "Online" 
                  : isTyping 
                    ? `${typingUser} is typing...` 
                    : "Offline"
                }
              </p>
            </div>
          </div>
          
          <div className="flex space-x-2">
            <button
              onClick={() => {
                setCallType("voice");
                setShowCallModal(true);
              }}
              className="p-2 rounded-full hover:bg-gray-700"
              title="Voice call"
            >
              <IconPhone />
            </button>
            
            <button
              onClick={() => {
                setCallType("video");
                setShowCallModal(true);
              }}
              className="p-2 rounded-full hover:bg-gray-700"
              title="Video call"
            >
              <IconVideo />
            </button>
            
            <button className="p-2 rounded-full hover:bg-gray-700">
              <IconSearch />
            </button>
            
            <button className="p-2 rounded-full hover:bg-gray-700">
              <IconMoreVertical />
            </button>
          </div>
        </div>
        
        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {isLoading ? (
            <div className="flex justify-center py-4">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
            </div>
          ) : (
            <>
              {messages.map((message, index) => {
                const isOwn = message.sender_id === currentUser.id;
                const showDateSeparator = index === 0 || 
                  new Date(message.timestamp).toDateString() !== new Date(messages[index - 1].timestamp).toDateString();
                
                return (
                  <React.Fragment key={message.id}>
                    {showDateSeparator && (
                      <MessageDateSeparator 
                        date={formatDate(message.timestamp)} 
                      />
                    )}
                    <MessageItem
                      message={message}
                      isOwn={isOwn}
                      onEdit={handleEditMessage}
                      onDelete={handleDeleteMessage}
                      onReact={handleReactMessage}
                    />
                  </React.Fragment>
                );
              })}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>
        
        {/* Message Input */}
        <div className="p-4 bg-gray-800 border-t border-gray-700">
          {showPollCreator && (
            <div className="mb-4 p-3 bg-gray-700 rounded-lg">
              <h3 className="font-semibold mb-2">Create a Poll</h3>
              <input
                type="text"
                placeholder="Ask a question"
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                className="w-full p-2 mb-2 bg-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              
              {pollOptions.map((option, index) => (
                <div key={index} className="flex items-center mb-2">
                  <input
                    type="text"
                    placeholder={`Option ${index + 1}`}
                    value={option}
                    onChange={(e) => updatePollOption(index, e.target.value)}
                    className="flex-1 p-2 mr-2 bg-gray-600 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  
                  {pollOptions.length > 2 && (
                    <button
                      onClick={() => removePollOption(index)}
                      className="p-1 rounded hover:bg-gray-600"
                    >
                      <IconX className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
              
              <div className="flex justify-between">
                <button
                  onClick={addPollOption}
                  className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Add Option
                </button>
                
                <div className="space-x-2">
                  <button
                    onClick={() => setShowPollCreator(false)}
                    className="px-3 py-1 bg-gray-600 text-white rounded hover:bg-gray-700"
                  >
                    Cancel
                  </button>
                  
                  <button
                    onClick={createPoll}
                    className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    Create Poll
                  </button>
                </div>
              </div>
            </div>
          )}
          
          <div className="flex items-end space-x-2">
            <button className="p-2 rounded-full hover:bg-gray-700">
              <IconSmile onClick={() => setShowEmojiPicker(!showEmojiPicker)} />
            </button>
            
            <button className="p-2 rounded-full hover:bg-gray-700">
              <IconPaperclip onClick={() => fileInputRef.current?.click()} />
            </button>
            
            <button className="p-2 rounded-full hover:bg-gray-700">
              <IconGif onClick={() => setShowGifPicker(!showGifPicker)} />
            </button>
            
            <button className="p-2 rounded-full hover:bg-gray-700">
              <IconSticker onClick={() => setShowStickerPicker(!showStickerPicker)} />
            </button>
            
            <div className="flex-1 relative">
              <input
                type="text"
                placeholder="Type a message"
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
                className="w-full px-4 py-2 bg-gray-700 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              
              {showEmojiPicker && (
                <div className="absolute bottom-12 left-0 z-10">
                  <EmojiPicker onEmojiClick={handleEmojiSelect} />
                </div>
              )}
            </div>
            
            {messageText.trim() ? (
              <button
                onClick={handleSendMessage}
                className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700"
              >
                <IconSend />
              </button>
            ) : (
              <button
                onMouseDown={startRecording}
                onMouseUp={stopRecording}
                onTouchStart={startRecording}
                onTouchEnd={stopRecording}
                className={`p-2 rounded-full ${isRecording ? "bg-red-600" : "hover:bg-gray-700"}`}
              >
                <IconMic muted={isRecording} />
              </button>
            )}
          </div>
          
          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => e.target.files[0] && handleFileUpload(e.target.files[0])}
            className="hidden"
            accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
          />
        </div>
        
        {/* Call Modal */}
        {showCallModal && (
          <CallModal
            chat={activeChat}
            callType={callType}
            onClose={() => setShowCallModal(false)}
          />
        )}
      </div>
    </DndProvider>
  );
};

/* ============================================================
   CALL COMPONENTS
   ============================================================ */

const CallModal = ({ chat, callType, onClose }) => {
  const [callState, setCallState] = useState("connecting"); // "connecting", "connected", "ended"
  const [callDuration, setCallDuration] = useState(0);
  const { currentUser } = useMessages();
  
  const {
    client,
    localTracks,
    remoteUsers,
    isJoined,
    isMuted,
    isVideoOff,
    isScreenSharing,
    toggleMute,
    toggleVideo,
    toggleScreenShare
  } = useAgora(
    `call-${chat.id}-${Date.now()}`,
    () => setCallState("connected"),
    () => setCallState("ended")
  );
  
  // Update call duration
  useEffect(() => {
    if (callState !== "connected") return;
    
    const interval = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);
    
    return () => clearInterval(interval);
  }, [callState]);
  
  const formatCallDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };
  
  const endCall = () => {
    if (client) {
      client.leave();
      localTracks.audio && localTracks.audio.close();
      localTracks.video && localTracks.video.close();
    }
    setCallState("ended");
    onClose();
  };
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg w-full max-w-4xl h-3/4 flex flex-col">
        <div className="flex justify-between items-center p-4 border-b border-gray-700">
          <h2 className="text-xl font-bold">
            {callType === "video" ? "Video" : "Voice"} Call with {chat.name}
          </h2>
          <button onClick={endCall} className="p-2 rounded-full hover:bg-gray-700">
            <IconX />
          </button>
        </div>
        
        <div className="flex-1 flex flex-col md:flex-row">
          {/* Remote Video */}
          <div className="flex-1 relative bg-gray-900">
            {callState === "connecting" && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
                  <p>Connecting to {chat.name}...</p>
                </div>
              </div>
            )}
            
            {callState === "connected" && remoteUsers.size === 0 && (
              <div className="absolute inset-0 flex items-center justify-center">
                <p>Waiting for {chat.name} to join...</p>
              </div>
            )}
            
            {Array.from(remoteUsers.values()).map(user => (
              <div
                key={user.uid}
                id={`remote-video-${user.uid}`}
                className="w-full h-full"
              />
            ))}
            
            {callState === "connected" && (
              <div className="absolute bottom-4 left-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded">
                {formatCallDuration(callDuration)}
              </div>
            )}
          </div>
          
          {/* Local Video */}
          {callType === "video" && (
            <div className="w-full md:w-64 h-64 md:h-auto bg-gray-900 relative">
              <div
                id="local-video"
                className="w-full h-full"
              />
              
              {isVideoOff && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
                  <img
                    src={currentUser.avatar || `https://picsum.photos/seed/${currentUser.id}/200/200`}
                    alt="You"
                    className="w-24 h-24 rounded-full"
                  />
                </div>
              )}
            </div>
          )}
        </div>
        
        {/* Call Controls */}
        <div className="flex justify-center items-center p-4 space-x-4">
          <button
            onClick={toggleMute}
            className={`p-3 rounded-full ${isMuted ? "bg-red-600" : "bg-gray-700"} hover:bg-opacity-80`}
            title={isMuted ? "Unmute" : "Mute"}
          >
            <IconMic muted={isMuted} />
          </button>
          
          {callType === "video" && (
            <>
              <button
                onClick={toggleVideo}
                className={`p-3 rounded-full ${isVideoOff ? "bg-red-600" : "bg-gray-700"} hover:bg-opacity-80`}
                title={isVideoOff ? "Turn on camera" : "Turn off camera"}
              >
                <IconVideo />
              </button>
              
              <button
                onClick={toggleScreenShare}
                className={`p-3 rounded-full ${isScreenSharing ? "bg-blue-600" : "bg-gray-700"} hover:bg-opacity-80`}
                title={isScreenSharing ? "Stop sharing screen" : "Share screen"}
              >
                <IconScreenShare />
              </button>
            </>
          )}
          
          <button
            onClick={endCall}
            className="p-3 bg-red-600 rounded-full hover:bg-red-700"
            title="End call"
          >
            <IconPhone className="transform rotate-135" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   MESSAGE REQUESTS COMPONENT
   ============================================================ */

const MessageRequests = () => {
  const [requests, setRequests] = useState([]);
  const { currentUser } = useMessages();
  
  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const userRequests = await fetchRequestsAPI(currentUser.id);
        setRequests(userRequests);
      } catch (error) {
        console.error("Failed to fetch message requests:", error);
      }
    };
    
    fetchRequests();
  }, [currentUser]);
  
  const handleAcceptRequest = async (request) => {
    try {
      await acceptRequestAPI(request.id, request.sender.id);
      setRequests(prev => prev.filter(r => r.id !== request.id));
    } catch (error) {
      console.error("Failed to accept request:", error);
    }
  };
  
  const handleRejectRequest = async (requestId) => {
    try {
      await rejectRequestAPI(requestId);
      setRequests(prev => prev.filter(r => r.id !== requestId));
    } catch (error) {
      console.error("Failed to reject request:", error);
    }
  };
  
  return (
    <div className="flex-1 p-4 overflow-y-auto bg-gray-900">
      <h2 className="text-xl font-bold mb-4">Message Requests</h2>
      
      {requests.length === 0 ? (
        <div className="text-center text-gray-400 mt-8">
          <p>No message requests</p>
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map(request => (
            <div key={request.id} className="bg-gray-800 rounded-lg p-4">
              <div className="flex items-start">
                <img
                  src={request.sender.avatar || `https://picsum.photos/seed/${request.sender.id}/50/50`}
                  alt={request.sender.name}
                  className="w-12 h-12 rounded-full mr-3"
                />
                
                <div className="flex-1">
                  <h3 className="font-semibold">{request.sender.name}</h3>
                  <p className="text-gray-400 text-sm mb-2">{request.message}</p>
                  <p className="text-xs text-gray-500">
                    {formatDistanceToNow(new Date(request.timestamp), { addSuffix: true })}
                  </p>
                </div>
              </div>
              
              <div className="flex justify-end mt-3 space-x-2">
                <button
                  onClick={() => handleRejectRequest(request.id)}
                  className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600"
                >
                  Decline
                </button>
                
                <button
                  onClick={() => handleAcceptRequest(request)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Accept
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ============================================================
   GROUP MANAGEMENT COMPONENT
   ============================================================ */

const GroupManagement = ({ group, onClose }) => {
  const [groupName, setGroupName] = useState(group.name);
  const [groupDescription, setGroupDescription] = useState(group.description || "");
  const [groupMembers, setGroupMembers] = useState(group.members || []);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showAddMembers, setShowAddMembers] = useState(false);
  const [isAdmin, setIsAdmin] = useState(group.admins?.includes(currentUser.id));
  
  const { currentUser } = useMessages();
  
  useEffect(() => {
    const searchUsers = async () => {
      if (!searchQuery.trim()) {
        setSearchResults([]);
        return;
      }
      
      try {
        const results = await searchUsersAPI(searchQuery);
        // Filter out existing members
        const filteredResults = results.filter(user => 
          !groupMembers.some(member => member.id === user.id)
        );
        setSearchResults(filteredResults);
      } catch (error) {
        console.error("Failed to search users:", error);
      }
    };
    
    const timeoutId = setTimeout(searchUsers, 500);
    return () => clearTimeout(timeoutId);
  }, [searchQuery, groupMembers]);
  
  const handleUpdateGroup = async () => {
    try {
      await updateGroupAPI(group.id, {
        name: groupName,
        description: groupDescription
      });
      onClose();
    } catch (error) {
      console.error("Failed to update group:", error);
    }
  };
  
  const handleAddMember = async (user) => {
    try {
      await addUsersToGroupAPI(group.id, [user.id]);
      setGroupMembers(prev => [...prev, user]);
      setSearchResults(prev => prev.filter(u => u.id !== user.id));
    } catch (error) {
      console.error("Failed to add member:", error);
    }
  };
  
  const handleRemoveMember = async (userId) => {
    try {
      await removeUserFromGroupAPI(group.id, userId);
      setGroupMembers(prev => prev.filter(member => member.id !== userId));
    } catch (error) {
      console.error("Failed to remove member:", error);
    }
  };
  
  const handleLeaveGroup = async () => {
    if (window.confirm("Are you sure you want to leave this group?")) {
      try {
        await leaveGroupAPI(group.id);
        onClose();
      } catch (error) {
        console.error("Failed to leave group:", error);
      }
    }
  };
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg w-full max-w-md max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center p-4 border-b border-gray-700">
          <h2 className="text-xl font-bold">Group Settings</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-gray-700">
            <IconX />
          </button>
        </div>
        
        <div className="p-4">
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">Group Name</label>
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="w-full p-2 bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={!isAdmin}
            />
          </div>
          
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">Description</label>
            <textarea
              value={groupDescription}
              onChange={(e) => setGroupDescription(e.target.value)}
              className="w-full p-2 bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows="3"
              disabled={!isAdmin}
            />
          </div>
          
          <div className="mb-4">
            <div className="flex justify-between items-center mb-2">
              <label className="text-sm font-medium">Members ({groupMembers.length})</label>
              {isAdmin && (
                <button
                  onClick={() => setShowAddMembers(!showAddMembers)}
                  className="text-blue-500 hover:text-blue-400 text-sm"
                >
                  Add Members
                </button>
              )}
            </div>
            
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {groupMembers.map(member => (
                <div key={member.id} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <img
                      src={member.avatar || `https://picsum.photos/seed/${member.id}/32/32`}
                      alt={member.name}
                      className="w-8 h-8 rounded-full mr-2"
                    />
                    <span>{member.name}</span>
                    {group.admins?.includes(member.id) && (
                      <span className="ml-2 text-xs bg-blue-600 px-2 py-1 rounded">Admin</span>
                    )}
                  </div>
                  
                  {isAdmin && member.id !== currentUser.id && (
                    <button
                      onClick={() => handleRemoveMember(member.id)}
                      className="text-red-500 hover:text-red-400"
                    >
                      <IconX className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
          
          {showAddMembers && (
            <div className="mb-4">
              <input
                type="text"
                placeholder="Search users to add"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full p-2 bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
              />
              
              {searchResults.length > 0 && (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {searchResults.map(user => (
                    <div key={user.id} className="flex items-center justify-between">
                      <div className="flex items-center">
                        <img
                          src={user.avatar || `https://picsum.photos/seed/${user.id}/32/32`}
                          alt={user.name}
                          className="w-8 h-8 rounded-full mr-2"
                        />
                        <span>{user.name}</span>
                      </div>
                      
                      <button
                        onClick={() => handleAddMember(user)}
                        className="text-blue-500 hover:text-blue-400"
                      >
                        Add
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          
          <div className="flex justify-between">
            <button
              onClick={handleLeaveGroup}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            >
              Leave Group
            </button>
            
            {isAdmin && (
              <button
                onClick={handleUpdateGroup}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Save Changes
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   MAIN MESSAGES PAGE (Enhanced)
   ============================================================ */

export default function MessagesPage({ currentUser }) {
  const [tab, setTab] = useState("chats");
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [showNewGroupModal, setShowNewGroupModal] = useState(false);
  const [newChatUser, setNewChatUser] = useState("");
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupMembers, setNewGroupMembers] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [showGroupManagement, setShowGroupManagement] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  
  const { 
    setCurrentUser,
    activeChat,
    setActiveChat,
    onlineUsers,
    setOnlineUsers,
    connectionStatus
  } = useMessages();
  
  const { sendMessage } = useWebSocket();
  
  // Initialize current user and OneSignal
  useEffect(() => {
    setCurrentUser(currentUser);
    initializeOneSignal(currentUser.id);
    
    // Update user status to online
    updateUserStatusAPI("online");
    
    // Set status to offline when leaving
    return () => {
      updateUserStatusAPI("offline");
    };
  }, [currentUser, setCurrentUser]);
  
  // Handle search for new chat
  useEffect(() => {
    const searchUsers = async () => {
      if (!newChatUser.trim()) {
        setSearchResults([]);
        return;
      }
      
      try {
        const results = await searchUsersAPI(newChatUser);
        setSearchResults(results);
      } catch (error) {
        console.error("Failed to search users:", error);
      }
    };
    
    const timeoutId = setTimeout(searchUsers, 500);
    return () => clearTimeout(timeoutId);
  }, [newChatUser]);
  
  const handleCreateNewChat = async (user) => {
    try {
      // Check if chat already exists
      const existingChats = await fetchChatsAPI();
      const existingChat = existingChats.find(chat => 
        chat.type === "dm" && 
        chat.participants.includes(currentUser.id) && 
        chat.participants.includes(user.id)
      );
      
      if (existingChat) {
        setActiveChat(existingChat);
      } else {
        // Create new chat
        const newChat = await sendMessageAPI({
          type: "dm",
          participants: [currentUser.id, user.id]
        });
        setActiveChat(newChat);
      }
      
      setShowNewChatModal(false);
      setNewChatUser("");
      setSearchResults([]);
    } catch (error) {
      console.error("Failed to create new chat:", error);
    }
  };
  
  const handleCreateNewGroup = async () => {
    if (!newGroupName.trim() || newGroupMembers.length === 0) return;
    
    try {
      const newGroup = await createGroupAPI({
        name: newGroupName,
        members: [currentUser.id, ...newGroupMembers.map(member => member.id)],
        admins: [currentUser.id]
      });
      
      setActiveChat(newGroup);
      setShowNewGroupModal(false);
      setNewGroupName("");
      setNewGroupMembers([]);
    } catch (error) {
      console.error("Failed to create new group:", error);
    }
  };
  
  const handleAddGroupMember = (user) => {
    if (newGroupMembers.some(member => member.id === user.id)) return;
    
    setNewGroupMembers(prev => [...prev, user]);
  };
  
  const handleRemoveGroupMember = (userId) => {
    setNewGroupMembers(prev => prev.filter(member => member.id !== userId));
  };
  
  const handleOpenGroupManagement = () => {
    if (activeChat && activeChat.type === "group") {
      setSelectedGroup(activeChat);
      setShowGroupManagement(true);
    }
  };
  
  return (
    <MessagesProvider>
      <div className="flex h-screen bg-gray-900 text-white">
        {/* Connection Status Indicator */}
        {connectionStatus !== "connected" && (
          <div className="absolute top-0 left-0 right-0 bg-red-600 text-white text-center py-1 z-50">
            {connectionStatus === "connecting" ? "Reconnecting..." : "Connection lost. Trying to reconnect..."}
          </div>
        )}
        
        {/* Sidebar with Chat List */}
        <div className="w-full md:w-80 flex flex-col">
          <ChatList />
          
          {/* New Chat/Group Buttons */}
          <div className="p-4 border-t border-gray-700">
            <div className="flex space-x-2">
              <button
                onClick={() => setShowNewChatModal(true)}
                className="flex-1 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                New Chat
              </button>
              
              <button
                onClick={() => setShowNewGroupModal(true)}
                className="flex-1 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                New Group
              </button>
            </div>
          </div>
        </div>
        
        {/* Main Content Area */}
        <div className="flex-1 flex flex-col">
          {tab === "chats" && <ChatWindow />}
          {tab === "requests" && <MessageRequests />}
        </div>
        
        {/* New Chat Modal */}
        {showNewChatModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-800 rounded-lg w-full max-w-md p-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">New Chat</h2>
                <button
                  onClick={() => {
                    setShowNewChatModal(false);
                    setNewChatUser("");
                    setSearchResults([]);
                  }}
                  className="p-1 rounded hover:bg-gray-700"
                >
                  <IconX />
                </button>
              </div>
              
              <input
                type="text"
                placeholder="Search for users"
                value={newChatUser}
                onChange={(e) => setNewChatUser(e.target.value)}
                className="w-full p-2 bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
                autoFocus
              />
              
              {searchResults.length > 0 && (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {searchResults.map(user => (
                    <div
                      key={user.id}
                      onClick={() => handleCreateNewChat(user)}
                      className="flex items-center p-2 hover:bg-gray-700 rounded cursor-pointer"
                    >
                      <img
                        src={user.avatar || `https://picsum.photos/seed/${user.id}/40/40`}
                        alt={user.name}
                        className="w-10 h-10 rounded-full mr-3"
                      />
                      <div>
                        <p className="font-semibold">{user.name}</p>
                        <p className="text-sm text-gray-400">{user.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* New Group Modal */}
        {showNewGroupModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-gray-800 rounded-lg w-full max-w-md p-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">New Group</h2>
                <button
                  onClick={() => {
                    setShowNewGroupModal(false);
                    setNewGroupName("");
                    setNewGroupMembers([]);
                    setSearchResults([]);
                  }}
                  className="p-1 rounded hover:bg-gray-700"
                >
                  <IconX />
                </button>
              </div>
              
              <input
                type="text"
                placeholder="Group name"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                className="w-full p-2 bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
                autoFocus
              />
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Add members</label>
                <input
                  type="text"
                  placeholder="Search for users"
                  value={newChatUser}
                  onChange={(e) => setNewChatUser(e.target.value)}
                  className="w-full p-2 bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 mb-2"
                />
                
                {newGroupMembers.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {newGroupMembers.map(member => (
                      <div
                        key={member.id}
                        className="flex items-center bg-gray-700 rounded-full px-2 py-1"
                      >
                        <img
                          src={member.avatar || `https://picsum.photos/seed/${member.id}/24/24`}
                          alt={member.name}
                          className="w-6 h-6 rounded-full mr-1"
                        />
                        <span className="text-sm">{member.name}</span>
                        <button
                          onClick={() => handleRemoveGroupMember(member.id)}
                          className="ml-1 text-gray-400 hover:text-white"
                        >
                          <IconX className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                {searchResults.length > 0 && (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {searchResults.map(user => (
                      <div
                        key={user.id}
                        onClick={() => handleAddGroupMember(user)}
                        className="flex items-center p-2 hover:bg-gray-700 rounded cursor-pointer"
                      >
                        <img
                          src={user.avatar || `https://picsum.photos/seed/${user.id}/32/32`}
                          alt={user.name}
                          className="w-8 h-8 rounded-full mr-3"
                        />
                        <span>{user.name}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              <button
                onClick={handleCreateNewGroup}
                disabled={!newGroupName.trim() || newGroupMembers.length === 0}
                className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed"
              >
                Create Group
              </button>
            </div>
          </div>
        )}
        
        {/* Group Management Modal */}
        {showGroupManagement && selectedGroup && (
          <GroupManagement
            group={selectedGroup}
            onClose={() => {
              setShowGroupManagement(false);
              setSelectedGroup(null);
            }}
          />
        )}
      </div>
    </MessagesProvider>
  );
}
export { MessagesProvider };
export default Messages;
