import React, { useState, useEffect, useRef, useContext, useCallback, useMemo } from "react";
import AgoraRTC from "agora-rtc-sdk-ng";
import OneSignal from "react-onesignal";
import { format, isToday, isYesterday, formatDistanceToNow } from "date-fns";
import EmojiPicker from "emoji-picker-react";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { v4 as uuidv4 } from "uuid";
import io from 'socket.io-client';
import {
  Camera, X, Send, Mic, Video, Image, Smile, Paperclip, Search, MoreVertical,
  Heart, ThumbsUp, Frown, Download, Phone, Share2, Reply,
  Trash2, Edit3, Shield, Zap, Clock, Eye, EyeOff, Filter, Grid, List,
  Play, Pause, Volume2, VolumeX, Maximize, Minimize, RefreshCw, Lock,
  Unlock, Users, Settings, Bell, LogOut, UserPlus, Hash, AtSign,
  ChevronLeft, ChevronRight, Upload, Cloud, Wifi, WifiOff, Check, CheckCheck,
  Flame, Sparkles
} from "lucide-react";

// API Functions (replacing the stubs)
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

const updateUserStatusAPI = async (status) => {
  try {
    const response = await fetch('/api/users/status', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ status })
    });
    
    if (!response.ok) throw new Error('Failed to update status');
    return await response.json();
  } catch (error) {
    console.error('Error updating user status:', error);
    throw error;
  }
};

const fetchChatsAPI = async () => {
  try {
    const response = await fetch('/api/chats', {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    
    if (!response.ok) throw new Error('Failed to fetch chats');
    const data = await response.json();
    // Ensure we return an array even if the API returns something else
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error fetching chats:', error);
    return [];
  }
};

const searchUsersAPI = async (query) => {
  try {
    const response = await fetch(`/api/users/search?q=${encodeURIComponent(query)}`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    
    if (!response.ok) throw new Error('Failed to search users');
    const data = await response.json();
    // Ensure we return an array even if the API returns something else
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error searching users:', error);
    return [];
  }
};

const fetchMessagesAPI = async (chatId) => {
  try {
    const response = await fetch(`/api/chats/${chatId}/messages`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    
    if (!response.ok) throw new Error('Failed to fetch messages');
    const data = await response.json();
    // Ensure we return an array even if the API returns something else
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Error fetching messages:', error);
    return [];
  }
};

const decryptMessage = async (encryptedData) => {
  try {
    // In a real implementation, this would decrypt the message
    // For now, we'll just return the encrypted data as is
    return encryptedData.content || "[Decrypted message]";
  } catch (error) {
    console.error('Error decrypting message:', error);
    return "[Unable to decrypt]";
  }
};

const uploadMediaAPI = async (file) => {
  try {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch('/api/media/upload', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: formData
    });
    
    if (!response.ok) throw new Error('Failed to upload media');
    return await response.json();
  } catch (error) {
    console.error('Error uploading media:', error);
    throw error;
  }
};

const sendMessageAPI = async (messageData) => {
  try {
    const response = await fetch('/api/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(messageData)
    });
    
    if (!response.ok) throw new Error('Failed to send message');
    return await response.json();
  } catch (error) {
    console.error('Error sending message:', error);
    throw error;
  }
};

const createGroupAPI = async (groupData) => {
  try {
    const response = await fetch('/api/groups', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(groupData)
    });
    
    if (!response.ok) throw new Error('Failed to create group');
    return await response.json();
  } catch (error) {
    console.error('Error creating group:', error);
    throw error;
  }
};

const markMessagesAsReadAPI = async (chatId) => {
  try {
    const response = await fetch(`/api/chats/${chatId}/read`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    
    if (!response.ok) throw new Error('Failed to mark messages as read');
    return await response.json();
  } catch (error) {
    console.error('Error marking messages as read:', error);
    throw error;
  }
};

const editMessageAPI = async (messageId, content) => {
  try {
    const response = await fetch(`/api/messages/${messageId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ content })
    });
    
    if (!response.ok) throw new Error('Failed to edit message');
    return await response.json();
  } catch (error) {
    console.error('Error editing message:', error);
    throw error;
  }
};

const deleteMessageAPI = async (messageId) => {
  try {
    const response = await fetch(`/api/messages/${messageId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    
    if (!response.ok) throw new Error('Failed to delete message');
    return await response.json();
  } catch (error) {
    console.error('Error deleting message:', error);
    throw error;
  }
};

const reactMessageAPI = async (messageId, emoji) => {
  try {
    const response = await fetch(`/api/messages/${messageId}/react`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({ emoji })
    });
    
    if (!response.ok) throw new Error('Failed to react to message');
    return await response.json();
  } catch (error) {
    console.error('Error reacting to message:', error);
    throw error;
  }
};

// CallModal Component (simplified version)
const CallModal = ({ chat, callType, onClose }) => {
  const [callState, setCallState] = useState("connecting");
  const [callDuration, setCallDuration] = useState(0);
  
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
    setCallState("ended");
    onClose();
  };
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg w-full max-w-4xl h-3/4 flex flex-col">
        <div className="flex justify-between items-center p-4 border-b border-gray-700">
          <h2 className="text-xl font-bold">
            {callType === "video" ? "Video" : "Voice"} Call with {chat?.name || 'Unknown'}
          </h2>
          <button onClick={endCall} className="p-2 rounded-full hover:bg-gray-700">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 flex items-center justify-center">
          {callState === "connecting" && (
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
              <p>Connecting to {chat?.name || 'recipient'}...</p>
            </div>
          )}
          
          {callState === "connected" && (
            <div className="text-center">
              <div className="w-32 h-32 bg-gray-700 rounded-full mx-auto mb-4 flex items-center justify-center">
                {callType === "video" ? <Video className="w-16 h-16" /> : <Phone className="w-16 h-16" />}
              </div>
              <p className="text-2xl font-bold mb-2">{formatCallDuration(callDuration)}</p>
              <p>Call with {chat?.name || 'recipient'}</p>
            </div>
          )}
        </div>
        
        <div className="flex justify-center items-center p-4 space-x-4">
          <button
            onClick={endCall}
            className="p-3 bg-red-600 rounded-full hover:bg-red-700"
            title="End call"
          >
            <Phone className="w-6 h-6 transform rotate-135" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   🔐 ADVANCED CRYPTO SYSTEM — Military Grade Encryption
   ============================================================ */

const CRYPTO_CONFIG = {
  algorithm: 'AES-256-GCM',
  keyDerivation: 'PBKDF2',
  iterations: 100000,
  hash: 'SHA-256',
  saltLength: 32,
  ivLength: 12
};

class AdvancedCrypto {
  static async deriveKey(password, salt) {
    const encoder = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      'PBKDF2',
      false,
      ['deriveKey']
    );

    return window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt,
        iterations: CRYPTO_CONFIG.iterations,
        hash: CRYPTO_CONFIG.hash
      },
      keyMaterial,
      { name: CRYPTO_CONFIG.algorithm, length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  static async encryptMessage(plaintext, password) {
    const encoder = new TextEncoder();
    const salt = window.crypto.getRandomValues(new Uint8Array(CRYPTO_CONFIG.saltLength));
    const iv = window.crypto.getRandomValues(new Uint8Array(CRYPTO_CONFIG.ivLength));
    
    const key = await this.deriveKey(password, salt);
    const encrypted = await window.crypto.subtle.encrypt(
      { name: CRYPTO_CONFIG.algorithm, iv },
      key,
      encoder.encode(plaintext)
    );

    return {
      encrypted: Array.from(new Uint8Array(encrypted)),
      salt: Array.from(salt),
      iv: Array.from(iv)
    };
  }

  static async decryptMessage(encryptedData, password) {
    try {
      const decoder = new TextDecoder();
      const key = await this.deriveKey(password, new Uint8Array(encryptedData.salt));
      
      const decrypted = await window.crypto.subtle.decrypt(
        { name: CRYPTO_CONFIG.algorithm, iv: new Uint8Array(encryptedData.iv) },
        key,
        new Uint8Array(encryptedData.encrypted)
      );

      return decoder.decode(decrypted);
    } catch (error) {
      throw new Error('Decryption failed');
    }
  }

  static async hashMessage(message) {
    const encoder = new TextEncoder();
    const data = encoder.encode(message);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }
}

/* ============================================================
   🎨 ADVANCED MEDIA PROCESSING
   ============================================================ */

class MediaProcessor {
  static async processImage(file, options = {}) {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        const { maxWidth = 1920, maxHeight = 1080, quality = 0.9, filter = 'none' } = options;
        
        let width = img.width;
        let height = img.height;
        
        if (width > maxWidth) {
          height = (maxWidth / width) * height;
          width = maxWidth;
        }
        
        if (height > maxHeight) {
          width = (maxHeight / height) * width;
          height = maxHeight;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        // Apply filters
        if (filter !== 'none') {
          ctx.filter = filter;
        }
        
        ctx.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob(resolve, 'image/jpeg', quality);
      };
      
      img.src = URL.createObjectURL(file);
    });
  }

  static async generateThumbnail(file) {
    return this.processImage(file, { maxWidth: 200, maxHeight: 200, quality: 0.7 });
  }

  static async applyFilter(file, filterType) {
    const filters = {
      vintage: 'sepia(0.5) contrast(1.2) brightness(0.9)',
      blackWhite: 'grayscale(1) contrast(1.2)',
      dramatic: 'contrast(1.4) saturate(1.2)',
      cold: 'hue-rotate(180deg) saturate(0.8)',
      warm: 'hue-rotate(-30deg) saturate(1.3) brightness(1.1)',
      dreamy: 'blur(1px) brightness(1.1) contrast(0.9)'
    };
    
    return this.processImage(file, { filter: filters[filterType] || 'none' });
  }
}

/* ============================================================
   📱 ADVANCED SOCKET.IO IMPLEMENTATION
   ============================================================ */

class AdvancedSocket {
  constructor(userId, token) {
    this.socket = null;
    this.userId = userId;
    this.token = token;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.reconnectDelay = 1000;
    this.messageQueue = [];
    this.typingTimers = new Map();
    this.presence = 'online';
    this.heartbeatInterval = null;
  }

  connect() {
    this.socket = io(process.env.REACT_APP_SOCKET_URL || 'wss://your-backend.example.com', {
      auth: {
        token: this.token,
        userId: this.userId
      },
      transports: ['websocket', 'polling'],
      upgrade: true,
      rememberUpgrade: true,
      timeout: 20000,
      forceNew: true
    });

    this.setupEventHandlers();
    this.startHeartbeat();
  }

  setupEventHandlers() {
    this.socket.on('connect', () => {
      console.log('🔗 Socket connected');
      this.reconnectAttempts = 0;
      this.flushMessageQueue();
      this.updatePresence('online');
    });

    this.socket.on('disconnect', (reason) => {
      console.log('🔌 Socket disconnected:', reason);
      this.handleReconnect();
    });

    this.socket.on('connect_error', (error) => {
      console.error('🚫 Connection error:', error);
      this.handleReconnect();
    });

    // Message events
    this.socket.on('message:new', this.handleNewMessage.bind(this));
    this.socket.on('message:edit', this.handleMessageEdit.bind(this));
    this.socket.on('message:delete', this.handleMessageDelete.bind(this));
    this.socket.on('message:reaction', this.handleMessageReaction.bind(this));
    this.socket.on('message:read', this.handleMessageRead.bind(this));
    this.socket.on('message:delivery', this.handleMessageDelivery.bind(this));

    // Typing events
    this.socket.on('typing:start', this.handleTypingStart.bind(this));
    this.socket.on('typing:stop', this.handleTypingStop.bind(this));

    // Presence events
    this.socket.on('presence:update', this.handlePresenceUpdate.bind(this));
    this.socket.on('user:online', this.handleUserOnline.bind(this));
    this.socket.on('user:offline', this.handleUserOffline.bind(this));

    // Call events
    this.socket.on('call:incoming', this.handleIncomingCall.bind(this));
    this.socket.on('call:accepted', this.handleCallAccepted.bind(this));
    this.socket.on('call:rejected', this.handleCallRejected.bind(this));
    this.socket.on('call:ended', this.handleCallEnded.bind(this));

    // Gallery events
    this.socket.on('gallery:update', this.handleGalleryUpdate.bind(this));
    this.socket.on('media:upload_progress', this.handleUploadProgress.bind(this));
  }

  handleReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts);
      console.log(`🔄 Reconnecting in ${delay}ms... (attempt ${this.reconnectAttempts + 1})`);
      
      setTimeout(() => {
        this.reconnectAttempts++;
        this.connect();
      }, delay);
    }
  }

  startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      if (this.socket?.connected) {
        this.socket.emit('heartbeat', { timestamp: Date.now() });
      }
    }, 30000);
  }

  // Message methods
  sendMessage(chatId, content, options = {}) {
    const message = {
      id: uuidv4(),
      chatId,
      content,
      type: options.type || 'text',
      timestamp: Date.now(),
      userId: this.userId,
      ...options
    };

    if (this.socket?.connected) {
      this.socket.emit('message:send', message);
    } else {
      this.messageQueue.push(message);
    }

    return message;
  }

  sendEphemeralMessage(chatId, content, ttl, options = {}) {
    return this.sendMessage(chatId, content, {
      ...options,
      ephemeral: true,
      ttl, // Time to live in milliseconds
      expiresAt: Date.now() + ttl
    });
  }

  sendReply(chatId, content, replyToId, options = {}) {
    return this.sendMessage(chatId, content, {
      ...options,
      replyTo: replyToId
    });
  }

  editMessage(messageId, newContent) {
    this.socket.emit('message:edit', {
      messageId,
      content: newContent,
      timestamp: Date.now()
    });
  }

  deleteMessage(messageId, deleteForEveryone = false) {
    this.socket.emit('message:delete', {
      messageId,
      deleteForEveryone,
      timestamp: Date.now()
    });
  }

  addReaction(messageId, emoji) {
    this.socket.emit('message:reaction', {
      messageId,
      emoji,
      timestamp: Date.now()
    });
  }

  markAsRead(chatId, messageIds) {
    this.socket.emit('message:read', {
      chatId,
      messageIds,
      timestamp: Date.now()
    });
  }

  // Typing methods
  startTyping(chatId) {
    if (this.typingTimers.has(chatId)) {
      clearTimeout(this.typingTimers.get(chatId));
    }

    this.socket.emit('typing:start', { chatId });
    
    const timer = setTimeout(() => {
      this.stopTyping(chatId);
    }, 3000);

    this.typingTimers.set(chatId, timer);
  }

  stopTyping(chatId) {
    this.socket.emit('typing:stop', { chatId });
    
    if (this.typingTimers.has(chatId)) {
      clearTimeout(this.typingTimers.get(chatId));
      this.typingTimers.delete(chatId);
    }
  }

  // Presence methods
  updatePresence(status, customStatus = '') {
    this.presence = status;
    this.socket.emit('presence:update', {
      status,
      customStatus,
      timestamp: Date.now()
    });
  }

  // Call methods
  initiateCall(chatId, callType, options = {}) {
    this.socket.emit('call:initiate', {
      chatId,
      callType, // 'voice' or 'video'
      ...options
    });
  }

  acceptCall(callId) {
    this.socket.emit('call:accept', { callId });
  }

  rejectCall(callId) {
    this.socket.emit('call:reject', { callId });
  }

  endCall(callId) {
    this.socket.emit('call:end', { callId });
  }

  // Gallery methods
  uploadMedia(file, chatId, options = {}) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('chatId', chatId);
    formData.append('options', JSON.stringify(options));

    this.socket.emit('media:upload', {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      chatId,
      options
    });

    // Upload file through HTTP and emit progress through socket
    const xhr = new XMLHttpRequest();
    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        this.socket.emit('media:upload_progress', {
          fileName: file.name,
          progress: (e.loaded / e.total) * 100
        });
      }
    });

    xhr.open('POST', '/api/media/upload');
    xhr.setRequestHeader('Authorization', `Bearer ${this.token}`);
    xhr.send(formData);
  }

  // Event handlers (to be implemented by components)
  handleNewMessage(data) { /* Implemented in component */ }
  handleMessageEdit(data) { /* Implemented in component */ }
  handleMessageDelete(data) { /* Implemented in component */ }
  handleMessageReaction(data) { /* Implemented in component */ }
  handleMessageRead(data) { /* Implemented in component */ }
  handleMessageDelivery(data) { /* Implemented in component */ }
  handleTypingStart(data) { /* Implemented in component */ }
  handleTypingStop(data) { /* Implemented in component */ }
  handlePresenceUpdate(data) { /* Implemented in component */ }
  handleUserOnline(data) { /* Implemented in component */ }
  handleUserOffline(data) { /* Implemented in component */ }
  handleIncomingCall(data) { /* Implemented in component */ }
  handleCallAccepted(data) { /* Implemented in component */ }
  handleCallRejected(data) { /* Implemented in component */ }
  handleCallEnded(data) { /* Implemented in component */ }
  handleGalleryUpdate(data) { /* Implemented in component */ }
  handleUploadProgress(data) { /* Implemented in component */ }

  flushMessageQueue() {
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();
      this.socket.emit('message:send', message);
    }
  }

  disconnect() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
    
    this.socket?.disconnect();
  }
}

/* ============================================================
   📚 CONTEXT FOR STATE MANAGEMENT
   ============================================================ */

const MessagesContext = React.createContext();

const MessagesProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [activeChat, setActiveChat] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [typingUsers, setTypingUsers] = useState(new Map());
  const [notifications, setNotifications] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [messages, setMessages] = useState(new Map());
  const [gallery, setGallery] = useState(new Map());
  const [socket, setSocket] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  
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
      setUnreadCounts,
      messages,
      setMessages,
      gallery,
      setGallery,
      socket,
      setSocket,
      connectionStatus,
      setConnectionStatus
    }}>
      {children}
    </MessagesContext.Provider>
  );
};

const useMessages = () => useContext(MessagesContext);

/* ============================================================
   📸 ADVANCED CAMERA COMPONENT
   ============================================================ */

const AdvancedCamera = ({ onCapture, onClose }) => {
  const [isStreaming, setIsStreaming] = useState(false);
  const [facingMode, setFacingMode] = useState('user');
  const [flash, setFlash] = useState(false);
  const [filter, setFilter] = useState('none');
  const [capturedImage, setCapturedImage] = useState(null);
  const [timer, setTimer] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const recordingTimerRef = useRef(null);

  const filters = {
    none: 'none',
    vintage: 'sepia(0.5) contrast(1.2) brightness(0.9)',
    blackWhite: 'grayscale(1) contrast(1.2)',
    dramatic: 'contrast(1.4) saturate(1.2)',
    cold: 'hue-rotate(180deg) saturate(0.8)',
    warm: 'hue-rotate(-30deg) saturate(1.3) brightness(1.1)',
    dreamy: 'blur(1px) brightness(1.1) contrast(0.9)'
  };

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [facingMode]);

  const startCamera = async () => {
    try {
      const constraints = {
        video: {
          facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: true
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsStreaming(true);
      }
    } catch (error) {
      console.error('Failed to start camera:', error);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsStreaming(false);
  };

  const switchCamera = () => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      // Apply filter
      context.filter = filters[filter];
      context.drawImage(video, 0, 0);
      
      const imageData = canvas.toDataURL('image/jpeg', 0.9);
      setCapturedImage(imageData);
    }
  };

  const startTimer = () => {
    let count = 3;
    setTimer(count);
    
    timerRef.current = setInterval(() => {
      count--;
      setTimer(count);
      
      if (count === 0) {
        clearInterval(timerRef.current);
        setTimer(0);
        capturePhoto();
      }
    }, 1000);
  };

  const startRecording = () => {
    const options = {
      mimeType: 'video/webm;codecs=vp9,opus'
    };
    
    try {
      const mediaRecorder = new MediaRecorder(streamRef.current, options);
      const chunks = [];
      
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setCapturedImage(url);
        setIsRecording(false);
        setRecordingTime(0);
      };
      
      mediaRecorder.start();
      setIsRecording(true);
      
      recordingTimerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
      
      // Stop recording after 60 seconds
      setTimeout(() => {
        if (mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
          clearInterval(recordingTimerRef.current);
        }
      }, 60000);
    } catch (error) {
      console.error('Failed to start recording:', error);
    }
  };

  const stopRecording = () => {
    if (streamRef.current) {
      const tracks = streamRef.current.getTracks();
      tracks.forEach(track => {
        if (track.readyState === 'recording') {
          track.stop();
        }
      });
    }
    clearInterval(recordingTimerRef.current);
    setIsRecording(false);
  };

  const retake = () => {
    setCapturedImage(null);
  };

  const sendPhoto = () => {
    if (capturedImage) {
      onCapture(capturedImage, 'image');
      onClose();
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-gray-900">
        <button onClick={onClose} className="p-2 hover:bg-gray-800 rounded-full">
          <X className="w-6 h-6 text-white" />
        </button>
        
        <div className="flex items-center space-x-4">
          {/* Timer */}
          <button
            onClick={startTimer}
            className="p-2 hover:bg-gray-800 rounded-full"
            disabled={timer > 0}
          >
            <Clock className="w-6 h-6 text-white" />
          </button>
          
          {/* Flash */}
          <button
            onClick={() => setFlash(!flash)}
            className={`p-2 rounded-full ${flash ? 'bg-yellow-500' : 'hover:bg-gray-800'}`}
          >
            <Zap className="w-6 h-6 text-white" />
          </button>
          
          {/* Switch Camera */}
          <button
            onClick={switchCamera}
            className="p-2 hover:bg-gray-800 rounded-full"
          >
            <RefreshCw className="w-6 h-6 text-white" />
          </button>
        </div>
      </div>

      {/* Camera View */}
      <div className="flex-1 relative">
        {capturedImage ? (
          <img src={capturedImage} alt="Captured" className="w-full h-full object-contain" />
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
              style={{ filter: filters[filter] }}
            />
            
            {/* Timer Overlay */}
            {timer > 0 && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-8xl font-bold text-white bg-black bg-opacity-50 rounded-full w-32 h-32 flex items-center justify-center">
                  {timer}
                </div>
              </div>
            )}
            
            {/* Recording Indicator */}
            {isRecording && (
              <div className="absolute top-4 left-4 flex items-center space-x-2 bg-red-600 px-3 py-1 rounded-full">
                <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
                <span className="text-white font-medium">{formatTime(recordingTime)}</span>
              </div>
            )}
          </>
        )}
        
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Controls */}
      <div className="p-4 bg-gray-900">
        {capturedImage ? (
          <div className="flex items-center justify-center space-x-4">
            <button
              onClick={retake}
              className="p-4 bg-gray-700 rounded-full hover:bg-gray-600"
            >
              <RefreshCw className="w-6 h-6 text-white" />
            </button>
            
            <button
              onClick={sendPhoto}
              className="p-4 bg-blue-600 rounded-full hover:bg-blue-700"
            >
              <Send className="w-6 h-6 text-white" />
            </button>
          </div>
        ) : (
          <>
            {/* Filter Selector */}
            <div className="flex items-center justify-center space-x-2 mb-4 overflow-x-auto">
              {Object.entries(filters).map(([key, value]) => (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  className={`px-3 py-1 rounded-full text-sm whitespace-nowrap ${
                    filter === key ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300'
                  }`}
                >
                  {key.charAt(0).toUpperCase() + key.slice(1)}
                </button>
              ))}
            </div>
            
            <div className="flex items-center justify-center space-x-6">
              {/* Gallery */}
              <button className="p-3 hover:bg-gray-800 rounded-full">
                <Image className="w-6 h-6 text-white" />
              </button>
              
              {/* Capture */}
              <button
                onClick={capturePhoto}
                className="p-4 bg-white rounded-full hover:bg-gray-200"
              >
                <Camera className="w-8 h-8 text-gray-800" />
              </button>
              
              {/* Video Record */}
              <button
                onMouseDown={startRecording}
                onMouseUp={stopRecording}
                onTouchStart={startRecording}
                onTouchEnd={stopRecording}
                className={`p-4 rounded-full ${isRecording ? 'bg-red-600' : 'bg-gray-700'} hover:bg-opacity-80`}
              >
                <Video className="w-6 h-6 text-white" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/* ============================================================
   🖼️ ADVANCED GALLERY SYSTEM
   ============================================================ */

const MediaGallery = ({ userId, onClose }) => {
  const [media, setMedia] = useState([]);
  const [viewMode, setViewMode] = useState('grid'); // grid or list
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [filter, setFilter] = useState('all'); // all, images, videos, gifs
  const [sortBy, setSortBy] = useState('date'); // date, name, size
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploadProgress, setUploadProgress] = useState({});
  const { socket } = useMessages();

  useEffect(() => {
    loadGallery();
  }, [userId]);

  const loadGallery = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/users/${userId}/gallery`);
      const data = await response.json();
      // Ensure we always have an array
      setMedia(Array.isArray(data.media) ? data.media : []);
    } catch (error) {
      console.error('Failed to load gallery:', error);
      setMedia([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredMedia = useMemo(() => {
    if (!Array.isArray(media)) return [];
    
    let filtered = [...media];

    // Apply filter
    if (filter !== 'all') {
      filtered = filtered.filter(item => {
        if (filter === 'images') return item.type.startsWith('image/');
        if (filter === 'videos') return item.type.startsWith('video/');
        if (filter === 'gifs') return item.type === 'image/gif';
        return true;
      });
    }

    // Apply search
    if (searchQuery) {
      filtered = filtered.filter(item => 
        item.name && item.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'date':
          return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        case 'name':
          return (a.name || '').localeCompare(b.name || '');
        case 'size':
          return (b.size || 0) - (a.size || 0);
        default:
          return 0;
      }
    });

    return filtered;
  }, [media, filter, sortBy, searchQuery]);

  const handleUpload = async (files) => {
    if (!files || !files.length) return;
    
    for (const file of files) {
      const uploadId = uuidv4();
      setUploadProgress(prev => ({ ...prev, [uploadId]: 0 }));

      try {
        const thumbnail = await MediaProcessor.generateThumbnail(file);
        const processedFile = await MediaProcessor.processImage(file);

        // Emit upload start
        socket?.emit('gallery:upload_start', {
          uploadId,
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type
        });

        // Upload file
        const formData = new FormData();
        formData.append('file', processedFile);
        formData.append('thumbnail', thumbnail);
        formData.append('uploadId', uploadId);

        const xhr = new XMLHttpRequest();
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            const progress = (e.loaded / e.total) * 100;
            setUploadProgress(prev => ({ ...prev, [uploadId]: progress }));
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status === 200) {
            try {
              const response = JSON.parse(xhr.responseText);
              if (response && response.media) {
                setMedia(prev => [...prev, response.media]);
              }
            } catch (error) {
              console.error('Error parsing upload response:', error);
            }
            setUploadProgress(prev => {
              const newProgress = { ...prev };
              delete newProgress[uploadId];
              return newProgress;
            });
          }
        });

        xhr.open('POST', '/api/gallery/upload');
        xhr.setRequestHeader('Authorization', `Bearer ${localStorage.getItem('token')}`);
        xhr.send(formData);
      } catch (error) {
        console.error('Upload failed:', error);
        setUploadProgress(prev => {
          const newProgress = { ...prev };
          delete newProgress[uploadId];
          return newProgress;
        });
      }
    }
  };

  const handleDelete = async (mediaId) => {
    try {
      await fetch(`/api/gallery/${mediaId}`, { method: 'DELETE' });
      setMedia(prev => prev.filter(item => item.id !== mediaId));
    } catch (error) {
      console.error('Failed to delete media:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex flex-col">
      {/* Header */}
      <div className="bg-gray-900 border-b border-gray-700 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <button onClick={onClose} className="p-2 hover:bg-gray-800 rounded-full">
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold">Media Gallery</h2>
          </div>
          
          <div className="flex items-center space-x-2">
            {/* View Mode Toggle */}
            <div className="flex bg-gray-800 rounded-lg p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded ${viewMode === 'grid' ? 'bg-blue-600' : 'hover:bg-gray-700'}`}
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded ${viewMode === 'list' ? 'bg-blue-600' : 'hover:bg-gray-700'}`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            {/* Filter Dropdown */}
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="bg-gray-800 text-white px-3 py-2 rounded-lg"
            >
              <option value="all">All Media</option>
              <option value="images">Images</option>
              <option value="videos">Videos</option>
              <option value="gifs">GIFs</option>
            </select>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-gray-800 text-white px-3 py-2 rounded-lg"
            >
              <option value="date">Date</option>
              <option value="name">Name</option>
              <option value="size">Size</option>
            </select>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mt-4 relative">
          <Search className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search media..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Upload Area */}
      <div className="p-4 border-b border-gray-700">
        <label className="flex items-center justify-center w-full p-8 border-2 border-dashed border-gray-600 rounded-lg cursor-pointer hover:border-blue-500 transition-colors">
          <Upload className="w-8 h-8 mr-2" />
          <span className="text-lg">Click to upload or drag and drop</span>
          <input
            type="file"
            multiple
            accept="image/*,video/*"
            onChange={(e) => handleUpload(e.target.files)}
            className="hidden"
          />
        </label>
      </div>

      {/* Media Grid/List */}
      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <RefreshCw className="w-8 h-8 animate-spin" />
          </div>
        ) : filteredMedia.length === 0 ? (
          <div className="text-center text-gray-400 mt-8">
            <Image className="w-16 h-16 mx-auto mb-4" />
            <p>No media found</p>
          </div>
        ) : (
          <div className={viewMode === 'grid' ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4' : 'space-y-2'}>
            {filteredMedia.map((item) => (
              <MediaItem
                key={item.id}
                media={item}
                viewMode={viewMode}
                onClick={() => setSelectedMedia(item)}
                onDelete={() => handleDelete(item.id)}
                uploadProgress={uploadProgress[item.uploadId]}
              />
            ))}
          </div>
        )}
      </div>

      {/* Media Preview Modal */}
      {selectedMedia && (
        <MediaPreview
          media={selectedMedia}
          onClose={() => setSelectedMedia(null)}
          onDelete={() => handleDelete(selectedMedia.id)}
        />
      )}
    </div>
  );
};

const MediaItem = ({ media, viewMode, onClick, onDelete, uploadProgress }) => {
  const [isHovered, setIsHovered] = useState(false);

  if (viewMode === 'list') {
    return (
      <div
        className="flex items-center p-3 bg-gray-800 rounded-lg hover:bg-gray-700 cursor-pointer"
        onClick={onClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="w-16 h-16 bg-gray-700 rounded-lg mr-4 overflow-hidden">
          {media.type && media.type.startsWith('image/') ? (
            <img src={media.thumbnail || media.url} alt={media.name} className="w-full h-full object-cover" />
          ) : (
            <div className="flex items-center justify-center h-full">
              <Play className="w-6 h-6" />
            </div>
          )}
        </div>
        
        <div className="flex-1">
          <p className="font-medium">{media.name || 'Unnamed media'}</p>
          <p className="text-sm text-gray-400">
            {media.createdAt ? format(new Date(media.createdAt), 'MMM d, yyyy') : 'Unknown date'} • {media.size ? `${(media.size / 1024 / 1024).toFixed(2)} MB` : 'Unknown size'}
          </p>
        </div>

        {isHovered && (
          <div className="flex space-x-2">
            <button className="p-2 hover:bg-gray-600 rounded-full">
              <Download className="w-4 h-4" />
            </button>
            <button className="p-2 hover:bg-gray-600 rounded-full">
              <Share2 className="w-4 h-4" />
            </button>
            <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="p-2 hover:bg-red-600 rounded-full">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="relative group cursor-pointer"
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="aspect-square bg-gray-700 rounded-lg overflow-hidden">
        {uploadProgress !== undefined ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
              <p className="text-sm">{Math.round(uploadProgress)}%</p>
            </div>
          </div>
        ) : media.type && media.type.startsWith('image/') ? (
          <img src={media.thumbnail || media.url} alt={media.name} className="w-full h-full object-cover" />
        ) : (
          <div className="flex items-center justify-center h-full">
            <Play className="w-12 h-12" />
          </div>
        )}
      </div>

      {isHovered && (
        <div className="absolute inset-0 bg-black bg-opacity-50 rounded-lg flex items-center justify-center">
          <div className="flex space-x-2">
            <button className="p-2 bg-white bg-opacity-20 rounded-full hover:bg-opacity-30">
              <Download className="w-4 h-4 text-white" />
            </button>
            <button className="p-2 bg-white bg-opacity-20 rounded-full hover:bg-opacity-30">
              <Share2 className="w-4 h-4 text-white" />
            </button>
            <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="p-2 bg-red-600 bg-opacity-80 rounded-full hover:bg-opacity-100">
              <Trash2 className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>
      )}

      {media.ephemeral && (
        <div className="absolute top-2 right-2 p-1 bg-black bg-opacity-50 rounded-full">
          <Clock className="w-3 h-3 text-white" />
        </div>
      )}
    </div>
  );
};

const MediaPreview = ({ media, onClose, onDelete }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const videoRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === ' ' && media.type && media.type.startsWith('video/')) togglePlay();
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [media.type]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      containerRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
    setIsFullscreen(!isFullscreen);
  };

  const handleVolumeChange = (e) => {
    const newVolume = e.target.value;
    setVolume(newVolume);
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-95 z-50 flex items-center justify-center">
      <div ref={containerRef} className="relative max-w-6xl max-h-screen">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 bg-black bg-opacity-50 rounded-full hover:bg-opacity-70 z-10"
        >
          <X className="w-6 h-6 text-white" />
        </button>

        {/* Media Content */}
        <div className="relative">
          {media.type && media.type.startsWith('image/') ? (
            <img
              src={media.url}
              alt={media.name}
              className="max-w-full max-h-screen object-contain"
            />
          ) : (
            <video
              ref={videoRef}
              src={media.url}
              className="max-w-full max-h-screen"
              controls={false}
              onClick={togglePlay}
            />
          )}

          {/* Controls Overlay */}
          {showControls && (
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  {media.type && media.type.startsWith('video/') && (
                    <button onClick={togglePlay} className="p-2 hover:bg-white hover:bg-opacity-20 rounded-full">
                      {isPlaying ? <Pause className="w-6 h-6 text-white" /> : <Play className="w-6 h-6 text-white" />}
                    </button>
                  )}
                  
                  <div className="flex items-center space-x-2">
                    <Volume2 className="w-5 h-5 text-white" />
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={volume}
                      onChange={handleVolumeChange}
                      className="w-24"
                    />
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button onClick={toggleFullscreen} className="p-2 hover:bg-white hover:bg-opacity-20 rounded-full">
                    {isFullscreen ? <Minimize className="w-6 h-6 text-white" /> : <Maximize className="w-6 h-6 text-white" />}
                  </button>
                  <button onClick={onDelete} className="p-2 hover:bg-red-600 hover:bg-opacity-50 rounded-full">
                    <Trash2 className="w-6 h-6 text-white" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Media Info */}
        <div className="absolute top-4 left-4 bg-black bg-opacity-50 rounded-lg p-3">
          <p className="text-white font-medium">{media.name || 'Unnamed media'}</p>
          <p className="text-sm text-gray-300">
            {media.createdAt ? format(new Date(media.createdAt), 'MMM d, yyyy h:mm a') : 'Unknown date'}
          </p>
          {media.ephemeral && (
            <p className="text-xs text-yellow-400 flex items-center mt-1">
              <Clock className="w-3 h-3 mr-1" />
              View once - {media.expiresAt ? formatDistanceToNow(new Date(media.expiresAt), { addSuffix: true }) : 'Unknown expiry'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   💬 ADVANCED MESSAGE COMPONENT
   ============================================================ */

const AdvancedMessage = ({ message, isOwn, onReply, onReact, onEdit, onDelete }) => {
  const [showActions, setShowActions] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.content || '');
  const [viewingMedia, setViewingMedia] = useState(null);

  const handleSaveEdit = () => {
    onEdit(message.id, editText);
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditText(message.content || '');
    setIsEditing(false);
  };

  const reactions = [
    { emoji: "❤️", icon: Heart },
    { emoji: "👍", icon: ThumbsUp },
    { emoji: "😂", icon: Smile },
    { emoji: "😮", icon: Sparkles },
    { emoji: "😢", icon: Frown },
    { emoji: "🔥", icon: Flame }
  ];

  return (
    <div
      className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4 group`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Reply Reference */}
      {message.replyTo && (
        <div className={`flex items-center mb-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
          <div className={`max-w-xs flex items-center p-2 rounded-lg ${isOwn ? 'bg-blue-700' : 'bg-gray-700'}`}>
            <Reply className="w-3 h-3 mr-1" />
            <span className="text-xs">Replying to {message.replyTo.senderName || 'someone'}</span>
          </div>
        </div>
      )}

      <div className={`relative max-w-lg ${isOwn ? 'order-2' : 'order-1'}`}>
        <div
          className={`px-4 py-2 rounded-2xl ${
            isOwn
              ? 'bg-blue-600 text-white rounded-br-none'
              : 'bg-gray-200 text-gray-800 rounded-bl-none'
          } ${message.ephemeral ? 'border-2 border-yellow-400' : ''}`}
        >
          {/* Ephemeral Indicator */}
          {message.ephemeral && (
            <div className="flex items-center text-xs text-yellow-600 mb-1">
              <Clock className="w-3 h-3 mr-1" />
              Disappears in {message.expiresAt ? formatDistanceToNow(new Date(message.expiresAt), { addSuffix: true }) : 'unknown time'}
            </div>
          )}

          {/* Message Content */}
          {isEditing ? (
            <div>
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="w-full p-2 rounded bg-white bg-opacity-20 text-white resize-none"
                rows="3"
                autoFocus
              />
              <div className="flex justify-end mt-2 space-x-2">
                <button
                  onClick={handleCancelEdit}
                  className="px-3 py-1 text-xs bg-gray-600 rounded-full hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="px-3 py-1 text-xs bg-blue-500 rounded-full hover:bg-blue-600"
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Text Content */}
              {message.type === 'text' && (
                <p className="whitespace-pre-wrap break-words">{message.content || ''}</p>
              )}

              {/* Image Content */}
              {message.type === 'image' && (
                <div className="relative">
                  <img
                    src={message.content}
                    alt="Image"
                    className="rounded-lg max-w-full cursor-pointer"
                    onClick={() => setViewingMedia(message.content)}
                  />
                  {message.options?.allowReply && (
                    <div className="absolute top-2 right-2 p-1 bg-black bg-opacity-50 rounded-full">
                      <Reply className="w-3 h-3 text-white" />
                    </div>
                  )}
                </div>
              )}

              {/* Video Content */}
              {message.type === 'video' && (
                <video
                  src={message.content}
                  controls
                  className="rounded-lg max-w-full"
                />
              )}

              {/* GIF Content */}
              {message.type === 'gif' && (
                <img
                  src={message.content}
                  alt="GIF"
                  className="rounded-lg max-w-full"
                />
              )}

              {/* Voice Message */}
              {message.type === 'voice' && (
                <div className="flex items-center space-x-2">
                  <button className="p-2 bg-white bg-opacity-20 rounded-full hover:bg-opacity-30">
                    <Play className="w-4 h-4" />
                  </button>
                  <div className="flex-1">
                    <div className="h-8 bg-white bg-opacity-20 rounded-full">
                      <div className="h-full w-1/3 bg-white bg-opacity-40 rounded-full"></div>
                    </div>
                  </div>
                  <span className="text-xs">0:15</span>
                </div>
              )}

              {/* File Content */}
              {message.type === 'file' && (
                <div className="flex items-center space-x-2">
                  <Paperclip className="w-5 h-5" />
                  <div>
                    <p className="font-medium">{message.fileName || 'File'}</p>
                    <p className="text-xs opacity-70">{message.fileSize || 'Unknown size'}</p>
                  </div>
                  <button className="p-1 hover:bg-white hover:bg-opacity-20 rounded">
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}

          {/* Reactions */}
          {message.reactions && Array.isArray(message.reactions) && message.reactions.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {message.reactions.map((reaction, index) => (
                <div
                  key={index}
                  className="flex items-center px-2 py-1 bg-white bg-opacity-20 rounded-full text-xs"
                >
                  <span>{reaction.emoji}</span>
                  <span className="ml-1">{reaction.count || 0}</span>
                </div>
              ))}
            </div>
          )}

          {/* Message Status */}
          <div className="flex items-center justify-between mt-1">
            <span className={`text-xs ${isOwn ? 'text-blue-100' : 'text-gray-500'}`}>
              {message.timestamp ? format(new Date(message.timestamp), 'h:mm a') : ''}
              {message.edited && ' (edited)'}
            </span>
            
            {isOwn && (
              <div className="flex items-center space-x-1">
                {message.delivered && <Check className="w-3 h-3" />}
                {message.read && <CheckCheck className="w-3 h-3" />}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        {showActions && !message.deleted && (
          <div className={`absolute ${isOwn ? 'left-full' : 'right-full'} top-0 flex flex-col space-y-1 ml-2`}>
            <button
              onClick={() => onReply(message)}
              className="p-1.5 bg-gray-700 rounded-full hover:bg-gray-600"
              title="Reply"
            >
              <Reply className="w-4 h-4 text-white" />
            </button>
            
            <button
              onClick={() => setShowReactions(!showReactions)}
              className="p-1.5 bg-gray-700 rounded-full hover:bg-gray-600"
              title="React"
            >
              <Smile className="w-4 h-4 text-white" />
            </button>

            {isOwn && (
              <>
                <button
                  onClick={() => setIsEditing(true)}
                  className="p-1.5 bg-gray-700 rounded-full hover:bg-gray-600"
                  title="Edit"
                >
                  <Edit3 className="w-4 h-4 text-white" />
                </button>
                
                <button
                  onClick={() => onDelete(message.id)}
                  className="p-1.5 bg-red-600 rounded-full hover:bg-red-700"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4 text-white" />
                </button>
              </>
            )}
          </div>
        )}

        {/* Reactions Picker */}
        {showReactions && (
          <div className={`absolute ${isOwn ? 'left-full' : 'right-full'} top-8 ml-2 bg-gray-800 rounded-lg p-2 shadow-lg`}>
            <div className="flex space-x-1">
              {reactions.map(({ emoji, icon: Icon }) => (
                <button
                  key={emoji}
                  onClick={() => {
                    onReact(message.id, emoji);
                    setShowReactions(false);
                  }}
                  className="p-2 hover:bg-gray-700 rounded-full transition-colors"
                  title={emoji}
                >
                  <span className="text-xl">{emoji}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Media Preview Modal */}
      {viewingMedia && (
        <MediaPreview
          media={{ url: viewingMedia, type: 'image', name: 'Image' }}
          onClose={() => setViewingMedia(null)}
        />
      )}
    </div>
  );
};

/* ============================================================
   📡 ADVANCED SOCKET.IO HOOK
   ============================================================ */

const useAdvancedSocket = () => {
  const { 
    currentUser, 
    setOnlineUsers, 
    setTypingUsers, 
    setNotifications,
    setUnreadCounts,
    activeChat,
    messages,
    setMessages
  } = useMessages();
  
  const [socket, setSocket] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  
  useEffect(() => {
    if (!currentUser) return;
    
    const socketInstance = new AdvancedSocket(currentUser.id, localStorage.getItem('token'));
    
    // Set up event handlers
    socketInstance.handleNewMessage = (data) => {
      if (!data || !data.chatId) return;
      
      setMessages(prev => {
        const newMessages = new Map(prev);
        const chatMessages = newMessages.get(data.chatId) || [];
        newMessages.set(data.chatId, [...chatMessages, data]);
        return newMessages;
      });
      
      if (activeChat?.id !== data.chatId) {
        setUnreadCounts(prev => ({
          ...prev,
          [data.chatId]: (prev[data.chatId] || 0) + 1
        }));
      }
    };

    socketInstance.handleTypingStart = (data) => {
      if (!data || !data.chatId || !data.userId) return;
      setTypingUsers(prev => new Map(prev.set(data.chatId, data.userId)));
    };

    socketInstance.handleTypingStop = (data) => {
      if (!data || !data.chatId || !data.userId) return;
      setTypingUsers(prev => {
        const newMap = new Map(prev);
        if (newMap.get(data.chatId) === data.userId) {
          newMap.delete(data.chatId);
        }
        return newMap;
      });
    };

    socketInstance.handlePresenceUpdate = (data) => {
      if (!data || !data.userId) return;
      
      if (data.status === 'online') {
        setOnlineUsers(prev => new Set([...prev, data.userId]));
      } else {
        setOnlineUsers(prev => {
          const newSet = new Set(prev);
          newSet.delete(data.userId);
          return newSet;
        });
      }
    };
    
    socketInstance.connect();
    setSocket(socketInstance);
    setConnectionStatus('connected');
    
    return () => {
      socketInstance.disconnect();
    };
  }, [currentUser, activeChat]);
  
  return { socket, connectionStatus };
};

/* ============================================================
   🎯 MAIN MESSAGES PAGE
   ============================================================ */

const Messages = ({ currentUser }) => {
  const [activeTab, setActiveTab] = useState('chat');
  const [showCamera, setShowCamera] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null);
  const [messageText, setMessageText] = useState('');
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [showNewGroupModal, setShowNewGroupModal] = useState(false);
  const [newChatUser, setNewChatUser] = useState("");
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupMembers, setNewGroupMembers] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [chats, setChats] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCallModal, setShowCallModal] = useState(false);
  const [callType, setCallType] = useState("video");
  
  const {
    messages,
    setMessages,
    activeChat,
    setActiveChat,
    onlineUsers,
    setOnlineUsers,
    typingUsers,
    setTypingUsers,
    notifications,
    setNotifications,
    unreadCounts,
    setUnreadCounts,
    connectionStatus,
    setConnectionStatus
  } = useMessages();
  
  const { socket } = useAdvancedSocket();
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  // Initialize current user and OneSignal
  useEffect(() => {
    if (currentUser) {
      initializeOneSignal(currentUser.id);
      updateUserStatusAPI("online");
      
      return () => {
        updateUserStatusAPI("offline");
      };
    }
  }, [currentUser]);
  
  // Fetch chats
  useEffect(() => {
    const fetchChats = async () => {
      try {
        const userChats = await fetchChatsAPI();
        setChats(userChats);
      } catch (error) {
        console.error("Failed to fetch chats:", error);
        setChats([]);
      }
    };
    
    fetchChats();
  }, []);
  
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
        setSearchResults([]);
      }
    };
    
    const timeoutId = setTimeout(searchUsers, 500);
    return () => clearTimeout(timeoutId);
  }, [newChatUser]);
  
  // Fetch messages when active chat changes
  useEffect(() => {
    if (!activeChat) return;
    
    const fetchMessages = async () => {
      try {
        const fetchedMessages = await fetchMessagesAPI(activeChat.id);
        
        // Decrypt messages
        const decryptedMessages = await Promise.all(
          fetchedMessages.map(async (message) => {
            const content = await decryptMessage(message);
            return { ...message, content };
          })
        );
        
        setMessages(prev => new Map(prev.set(activeChat.id, decryptedMessages)));
      } catch (error) {
        console.error("Failed to fetch messages:", error);
        setMessages(prev => new Map(prev.set(activeChat.id, [])));
      }
    };
    
    fetchMessages();
  }, [activeChat]);
  
  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, activeChat]);
  
  // Handle typing indicator
  useEffect(() => {
    if (!messageText || !activeChat || !socket) return;
    
    socket.startTyping(activeChat.id);
    
    return () => {
      socket.stopTyping(activeChat.id);
    };
  }, [messageText, activeChat, socket]);
  
  const handleSendMessage = async () => {
    if (!messageText.trim() || !activeChat || !socket) return;
    
    try {
      const message = socket.sendMessage(
        activeChat.id,
        messageText,
        {
          replyTo: replyingTo?.id,
          type: 'text'
        }
      );
      
      setMessages(prev => {
        const newMessages = new Map(prev);
        const chatMessages = newMessages.get(activeChat.id) || [];
        newMessages.set(activeChat.id, [...chatMessages, message]);
        return newMessages;
      });
      
      setMessageText('');
      setReplyingTo(null);
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };
  
  const handleFileUpload = async (file) => {
    if (!activeChat || !socket) return;
    
    try {
      const uploaded = await uploadMediaAPI(file);
      const message = socket.sendMessage(
        activeChat.id,
        uploaded.url,
        {
          type: file.type.startsWith("image/") ? "image" : 
                file.type.startsWith("video/") ? "video" : "file",
          fileName: file.name
        }
      );
      
      setMessages(prev => {
        const newMessages = new Map(prev);
        const chatMessages = newMessages.get(activeChat.id) || [];
        newMessages.set(activeChat.id, [...chatMessages, message]);
        return newMessages;
      });
    } catch (error) {
      console.error("Failed to upload file:", error);
    }
  };
  
  const handleCapture = (media, type) => {
    if (!activeChat || !socket) return;

    const options = {
      type,
      ephemeral: type === 'image', // Images are ephemeral by default
      ttl: 24 * 60 * 60 * 1000, // 24 hours
      allowReply: true
    };

    socket.sendMessage(activeChat.id, media, options);
  };
  
  const handleCreateNewChat = async (user) => {
    try {
      // Check if chat already exists
      const existingChat = chats.find(chat => 
        chat.type === "dm" && 
        chat.participants && chat.participants.includes(currentUser.id) && 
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
        setChats(prev => [...prev, newChat]);
      }
      
      setShowNewChatModal(false);
      setNewChatUser("");
      setSearchResults([]);
    } catch (error) {
      console.error("Failed to create new chat:", error);
    }
  };
  
  const handleCreateNewGroup = async () => {
    if (!newGroupName.trim() || !newGroupMembers.length) return;
    
    try {
      const newGroup = await createGroupAPI({
        name: newGroupName,
        members: [currentUser.id, ...newGroupMembers.map(member => member.id)],
        admins: [currentUser.id]
      });
      
      setActiveChat(newGroup);
      setChats(prev => [...prev, newGroup]);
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
  
  const handleEditMessage = async (messageId, newContent) => {
    try {
      await editMessageAPI(messageId, { content: newContent });
      
      setMessages(prev => {
        const newMessages = new Map(prev);
        const chatMessages = newMessages.get(activeChat.id) || [];
        newMessages.set(
          activeChat.id,
          chatMessages.map(message => 
            message.id === messageId 
              ? { ...message, content: newContent, edited: true }
              : message
          )
        );
        return newMessages;
      });
    } catch (error) {
      console.error("Failed to edit message:", error);
    }
  };
  
  const handleDeleteMessage = async (messageId) => {
    try {
      await deleteMessageAPI(messageId);
      
      setMessages(prev => {
        const newMessages = new Map(prev);
        const chatMessages = newMessages.get(activeChat.id) || [];
        newMessages.set(
          activeChat.id,
          chatMessages.map(message => 
            message.id === messageId 
              ? { ...message, deleted: true }
              : message
          )
        );
        return newMessages;
      });
    } catch (error) {
      console.error("Failed to delete message:", error);
    }
  };
  
  const handleReactMessage = async (messageId, emoji) => {
    try {
      await reactMessageAPI(messageId, emoji);
      
      setMessages(prev => {
        const newMessages = new Map(prev);
        const chatMessages = newMessages.get(activeChat.id) || [];
        
        newMessages.set(
          activeChat.id,
          chatMessages.map(message => {
            if (message.id === messageId) {
              const reactions = message.reactions || [];
              const existingReactionIndex = reactions.findIndex(r => r.emoji === emoji);
              
              if (existingReactionIndex >= 0) {
                // Update existing reaction
                const newReactions = [...reactions];
                newReactions[existingReactionIndex].count += 1;
                return { ...message, reactions: newReactions };
              } else {
                // Add new reaction
                return {
                  ...message,
                  reactions: [...reactions, { emoji, count: 1 }]
                };
              }
            }
            return message;
          })
        );
        
        return newMessages;
      });
    } catch (error) {
      console.error("Failed to react to message:", error);
    }
  };
  
  const formatLastMessage = (message) => {
    if (!message) return "No messages yet";
    
    if (message.type === "text") return message.content || "Text message";
    if (message.type === "image") return "📷 Image";
    if (message.type === "video") return "🎥 Video";
    if (message.type === "file") return "📎 File";
    if (message.type === "poll") return "📊 Poll";
    if (message.type === "voice") return "🎤 Voice message";
    
    return "Message";
  };

  const filteredChats = useMemo(() => {
    if (!Array.isArray(chats)) return [];
    if (!searchQuery) return chats;
    
    return chats.filter(chat => 
      chat.name && chat.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [chats, searchQuery]);

  const isTyping = typingUsers.has(activeChat?.id);
  const typingUser = isTyping ? "Someone" : null;
  
  return (
    <MessagesProvider>
      <div className="flex h-screen bg-gray-900 text-white">
        {/* Connection Status */}
        {connectionStatus !== 'connected' && (
          <div className="absolute top-0 left-0 right-0 bg-red-600 text-white text-center py-1 z-50 flex items-center justify-center">
            {connectionStatus === 'connecting' ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Reconnecting...
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4 mr-2" />
                Connection lost. Trying to reconnect...
              </>
            )}
          </div>
        )}

        {/* Chat List */}
        <div className="w-full md:w-80 bg-gray-800 border-r border-gray-700 flex flex-col">
          <div className="p-4 border-b border-gray-700">
            <h1 className="text-2xl font-bold mb-4">Messages</h1>
            
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search messages..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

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
                        <h3 className="font-semibold truncate">{chat.name || 'Unknown Chat'}</h3>
                        <span className="text-xs text-gray-400">
                          {chat.lastMessage && chat.lastMessage.timestamp ? 
                            formatDistanceToNow(new Date(chat.lastMessage.timestamp), { addSuffix: true }) : 
                            ''}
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

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col">
          {/* Chat Header */}
          <div className="p-4 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-gray-600 rounded-full mr-3"></div>
              <div>
                <h2 className="font-semibold">{activeChat?.name || 'Select a chat'}</h2>
                <p className="text-sm text-gray-400">
                  {onlineUsers.has(activeChat?.id) ? 'Online' : 'Offline'}
                  {isTyping && ` • ${typingUser} is typing...`}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowGallery(true)}
                className="p-2 hover:bg-gray-700 rounded-full"
                title="Gallery"
              >
                <Image className="w-5 h-5" />
              </button>
              
              <button
                onClick={() => {
                  setCallType("voice");
                  setShowCallModal(true);
                }}
                className="p-2 hover:bg-gray-700 rounded-full"
                title="Voice call"
              >
                <Phone className="w-5 h-5" />
              </button>
              
              <button
                onClick={() => {
                  setCallType("video");
                  setShowCallModal(true);
                }}
                className="p-2 hover:bg-gray-700 rounded-full"
                title="Video call"
              >
                <Video className="w-5 h-5" />
              </button>
              
              <button className="p-2 hover:bg-gray-700 rounded-full">
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4">
            {(messages.get(activeChat?.id) || []).map(message => (
              <AdvancedMessage
                key={message.id}
                message={message}
                isOwn={message.userId === currentUser.id}
                onReply={setReplyingTo}
                onReact={(id, emoji) => socket?.addReaction(id, emoji)}
                onEdit={(id, content) => handleEditMessage(id, content)}
                onDelete={(id) => handleDeleteMessage(id)}
              />
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Reply Preview */}
          {replyingTo && (
            <div className="px-4 py-2 bg-gray-800 border-t border-gray-700 flex items-center justify-between">
              <div className="flex items-center flex-1">
                <Reply className="w-4 h-4 mr-2 text-gray-400" />
                <span className="text-sm text-gray-400">Replying to {replyingTo.senderName || 'someone'}</span>
              </div>
              <button
                onClick={() => setReplyingTo(null)}
                className="p-1 hover:bg-gray-700 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Message Input */}
          <div className="p-4 bg-gray-800 border-t border-gray-700">
            <div className="flex items-end space-x-2">
              <button
                onClick={() => setShowCamera(true)}
                className="p-2 hover:bg-gray-700 rounded-full"
                title="Camera"
              >
                <Camera className="w-5 h-5" />
              </button>

              <button className="p-2 hover:bg-gray-700 rounded-full">
                <Paperclip onClick={() => fileInputRef.current?.click()} />
              </button>

              <div className="flex-1">
                <textarea
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder="Type a message..."
                  className="w-full px-4 py-2 bg-gray-700 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                  rows={1}
                />
              </div>

              <button
                onClick={handleSendMessage}
                disabled={!messageText.trim()}
                className="p-2 bg-blue-600 rounded-full hover:bg-blue-700 disabled:opacity-50"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
            
            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => e.target.files[0] && handleFileUpload(e.target.files[0])}
              className="hidden"
              accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
            />
          </div>
        </div>

        {/* Camera Modal */}
        {showCamera && (
          <AdvancedCamera
            onCapture={handleCapture}
            onClose={() => setShowCamera(false)}
          />
        )}

        {/* Gallery Modal */}
        {showGallery && (
          <MediaGallery
            userId={currentUser.id}
            onClose={() => setShowGallery(false)}
          />
        )}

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
                  <X className="w-5 h-5" />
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
                        <p className="font-semibold">{user.name || 'Unknown User'}</p>
                        <p className="text-sm text-gray-400">{user.status || ''}</p>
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
                  <X className="w-5 h-5" />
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
                        <span className="text-sm">{member.name || 'Unknown'}</span>
                        <button
                          onClick={() => handleRemoveGroupMember(member.id)}
                          className="ml-1 text-gray-400 hover:text-white"
                        >
                          <X className="w-3 h-3" />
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
                        <span>{user.name || 'Unknown User'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              <button
                onClick={handleCreateNewGroup}
                disabled={!newGroupName.trim() || !newGroupMembers.length}
                className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed"
              >
                Create Group
              </button>
            </div>
          </div>
        )}

        {/* Call Modal */}
        {showCallModal && (
          <CallModal
            chat={activeChat}
            callType={callType}
            onClose={() => setShowCallModal(false)}
          />
        )}
      </div>
    </MessagesProvider>
  );
};

export default Messages;
