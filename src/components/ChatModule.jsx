import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  X, Phone, Video, MoreVertical, Send, Mic, Camera,
  Image as ImageIcon, Smile, UserPlus, ShieldAlert, UserX,
  ChevronRight, Info, Film, Gif, Trash2, LogOut
} from "lucide-react";
import EmojiPicker from "emoji-picker-react";

// Placeholder avatar constant
const PLACEHOLDER_AVATAR = "https://via.placeholder.com/50";

export default function ChatModule({ chat, active, onOpen, onClose, onStartCall, currentUser, backendUrl }) {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const longPressTimer = useRef(null);
  const messagesEndRef = useRef(null);

  // --- State ---
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [mediaTab, setMediaTab] = useState("gallery");
  const [showChatInfo, setShowChatInfo] = useState(false);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [capturedImage, setCapturedImage] = useState(null);
  const [recordedVideoBlob, setRecordedVideoBlob] = useState(null);

  // --- EARLY RETURN BEFORE ANY HOOKS THAT USE CHAT ---
  // Note: React hooks must be called unconditionally, so we handle undefined inside hooks
  
  // --- SAFETY & AGE LOGIC ---
  const isUserAdult = useMemo(() => {
    if (!currentUser?.dob) return true;
    const age = new Date().getFullYear() - new Date(currentUser.dob).getFullYear();
    return age >= 18;
  }, [currentUser?.dob]);

  const isChatRestricted = useMemo(() => {
    if (!chat) return false;
    if (chat?.type === 'group') {
      return chat?.hasMixedAges ?? false;
    }
    return isUserAdult !== (chat?.remoteUserIsAdult ?? true);
  }, [chat, isUserAdult]);

  // Sync messages when chat changes
  useEffect(() => {
    if (chat?.messages) {
      setMessages(chat.messages);
    } else {
      setMessages([]);
    }
  }, [chat?.messages, chat?.id]);

  // --- Effects ---
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    let interval;
    if (isRecordingVideo) {
      interval = setInterval(() => setRecordingDuration(p => p + 100), 100);
    }
    return () => clearInterval(interval);
  }, [isRecordingVideo]);

  // --- NULL CHECK FOR ENTIRE COMPONENT ---
  if (!chat) {
    return (
      <div className="text-white p-4">Loading chat...</div>
    );
  }

  // --- Helper: Safe avatar access ---
  const getAvatar = (source) => {
    if (!source) return PLACEHOLDER_AVATAR;
    return source;
  };

  // --- Helper: Moderation ---
  const moderateText = (text) => {
    if (!text) return "";
    if (isChatRestricted) {
      const badWords = ["badword", "hate", "violence"];
      return badWords.reduce((acc, word) => acc.replaceAll(word, "***"), text);
    }
    return text;
  };

  // --- Camera & Media Logic ---
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: "environment" }, 
        audio: true 
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setMediaTab("camera");
      setShowMediaModal(true);
    } catch (err) {
      console.error("Camera access denied", err);
      alert("Camera permission is required for this feature.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const handleCameraPressStart = () => {
    if (isChatRestricted) return alert("Media sharing is restricted for this chat.");
    longPressTimer.current = setTimeout(() => {
      setIsRecordingVideo(true);
      setRecordingDuration(0);
      startRecordingVideo();
    }, 300);
  };

  const handleCameraPressEnd = () => {
    clearTimeout(longPressTimer.current);
    if (isRecordingVideo) {
      stopRecordingVideo();
    } else {
      takePhoto();
    }
  };

  const takePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext("2d").drawImage(videoRef.current, 0, 0);
    setCapturedImage(canvas.toDataURL("image/jpeg"));
  };

  const startRecordingVideo = async () => {
    if (!streamRef.current) return;
    mediaRecorderRef.current = new MediaRecorder(streamRef.current);
    const chunks = [];
    mediaRecorderRef.current.ondataavailable = e => chunks.push(e.data);
    mediaRecorderRef.current.onstop = () => {
      const blob = new Blob(chunks, { type: "video/mp4" });
      setRecordedVideoBlob(blob);
      setIsRecordingVideo(false);
      stopCamera();
    };
    mediaRecorderRef.current.start();
  };

  const stopRecordingVideo = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (isChatRestricted && (file.type.startsWith('image') || file.type.startsWith('video'))) {
      alert("Media sharing is restricted for this chat.");
      return;
    }
    console.log("File selected:", file);
  };

  // --- Sending Logic ---
  const sendMessage = async (type, content) => {
    if (!content && type === 'text') return;
    
    const payload = { type, content };
    const tempMsg = {
      id: Date.now(),
      fromSelf: true,
      type,
      content,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, tempMsg]);

    try {
      await fetch(`${backendUrl}/chats/${chat.id}/messages`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json", 
          "Authorization": `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify(payload),
      });
    } catch (e) {
      console.error("Send failed", e);
    }
    
    setCapturedImage(null);
    setRecordedVideoBlob(null);
    setShowMediaModal(false);
    setNewMessage("");
  };

  const handleInitiateCall = (type) => {
    if (isChatRestricted) {
      alert("Calls are restricted between minors and adults for safety.");
      return;
    }
    const remoteUser = chat.type === 'dm' && chat.participants?.[0] ? chat.participants[0] : null;
    onStartCall({
      chatId: chat.id,
      type,
      remoteUser
    });
  };

  const handleNavigateProfile = (userId) => {
    if (!userId) return;
    navigate(`/viewprofile/${userId}`);
    onClose();
  };

  // --- Render: Inactive Chat Preview ---
  if (!active) {
    return (
      <div onClick={onOpen} className="bg-gray-800 p-4 rounded-xl mb-2 flex items-center gap-3 cursor-pointer hover:bg-gray-700 transition">
        <img 
          src={getAvatar(chat.avatar)} 
          className="w-12 h-12 rounded-full" 
          alt={chat.name || "Chat"} 
        />
        <div>
          <h3 className="font-bold text-white">{chat.name || "Unknown Chat"}</h3>
          <p className="text-xs text-gray-400 truncate w-48">
            {chat.lastMessage || "Tap to open chat"}
          </p>
        </div>
      </div>
    );
  }

  // --- Render: Active Chat ---
  return (
    <div className="fixed inset-0 bg-gray-950 z-50 flex flex-col font-sans">
      
      {/* --- HEADER --- */}
      <header className="h-16 bg-gray-900/90 backdrop-blur-md border-b border-white/10 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={onClose} className="p-2 -ml-2 text-gray-400 hover:text-white rounded-full hover:bg-white/10">
            <X size={24} />
          </button>
          
          <div 
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => handleNavigateProfile(chat.remoteUserId)}
          >
            <div className="relative">
              <img 
                src={getAvatar(chat.avatar)} 
                className="w-9 h-9 rounded-full object-cover border border-white/20" 
                alt={chat.name || "User"} 
              />
              <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-gray-900 ${chat.isOnline ? 'bg-green-500' : 'bg-gray-500'}`} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white leading-tight">{chat.name || "Unknown"}</h2>
              <p className="text-[10px] text-gray-400">
                {chat.isOnline ? 'Active now' : 'Last seen recently'}
                {isChatRestricted && <span className="ml-1 text-yellow-500">• Restricted Mode</span>}
              </p>
            </div>
          </div>
        </div>

        <button 
          onClick={() => setShowChatInfo(true)}
          className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-full transition"
        >
          <Info size={20} />
        </button>

        <div className="flex items-center gap-2">
          <button 
            onClick={() => handleInitiateCall('audio')}
            disabled={isChatRestricted}
            className={`p-2 rounded-full transition ${isChatRestricted ? 'text-gray-600 cursor-not-allowed' : 'text-green-500 hover:bg-green-500/20'}`}
          >
            <Phone size={22} />
          </button>
          <button 
            onClick={() => handleInitiateCall('video')}
            disabled={isChatRestricted}
            className={`p-2 rounded-full transition ${isChatRestricted ? 'text-gray-600 cursor-not-allowed' : 'text-blue-500 hover:bg-blue-500/20'}`}
          >
            <Video size={22} />
          </button>
        </div>
      </header>

      {/* --- MESSAGES AREA --- */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-950 scroll-smooth">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full text-gray-500 text-sm">
            No messages yet. Say hello!
          </div>
        )}
        {messages.map((msg, idx) => (
          <div key={msg.id || idx} className={`flex ${msg.fromSelf ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[75%] p-3 rounded-2xl ${
              msg.fromSelf 
                ? 'bg-blue-600 text-white rounded-br-sm' 
                : 'bg-gray-800 text-gray-100 rounded-bl-sm'
            }`}>
              {msg.type === 'text' && <p className="text-sm leading-relaxed">{moderateText(msg.content)}</p>}
              {msg.type === 'image' && <img src={msg.content} className="rounded-lg max-w-full" alt="sent" />}
              {msg.type === 'video' && <video src={msg.content} controls className="rounded-lg max-w-full" />}
              {msg.type === 'gif' && <img src={msg.content} className="rounded-lg w-48" alt="gif" />}
              {msg.type === 'voice' && <audio src={msg.content} controls className="w-40" />}
              
              <span className="text-[10px] opacity-70 block text-right mt-1">
                {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}
              </span>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* --- INPUT AREA --- */}
      <div className="p-3 bg-gray-900 border-t border-white/10 pb-safe">
        {showEmoji && (
          <div className="absolute bottom-20 left-4 z-50">
            <EmojiPicker onEmojiClick={(e) => setNewMessage(prev => prev + e.emoji)} />
          </div>
        )}

        <div className="flex items-end gap-2">
          <button 
            disabled={isChatRestricted}
            onMouseDown={handleCameraPressStart}
            onMouseUp={handleCameraPressEnd}
            onMouseLeave={handleCameraPressEnd}
            onTouchStart={handleCameraPressStart}
            onTouchEnd={handleCameraPressEnd}
            className={`p-3 rounded-full ${isChatRestricted ? 'text-gray-600' : 'text-purple-400 bg-gray-800'} shrink-0 active:scale-95 transition`}
            title="Tap for photo, Hold for video"
          >
            <Camera size={24} />
          </button>

          <button 
            onClick={() => { setShowMediaModal(true); setMediaTab('gallery'); }}
            className="p-3 rounded-full text-gray-400 bg-gray-800 hover:text-blue-400 shrink-0 transition"
          >
            <ImageIcon size={24} />
          </button>

          <div className="flex-1 bg-gray-800 rounded-2xl flex items-center px-4 py-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage('text', newMessage)}
              placeholder={isChatRestricted ? "Restricted chat..." : "Message..."}
              className="bg-transparent w-full text-white text-sm focus:outline-none"
            />
            <button onClick={() => setShowEmoji(!showEmoji)} className="text-gray-400 hover:text-yellow-400 ml-2">
              <Smile size={20} />
            </button>
          </div>

          <button 
            disabled={isChatRestricted}
            className={`p-3 rounded-full ${isChatRestricted ? 'text-gray-600' : 'text-pink-500 bg-gray-800'} shrink-0 transition`}
          >
            <Mic size={24} />
          </button>

          <button 
            onClick={() => sendMessage('text', newMessage)}
            disabled={!newMessage.trim()}
            className="p-3 rounded-full bg-blue-600 text-white hover:bg-blue-500 shrink-0 shadow-lg shadow-blue-600/30 transition disabled:opacity-50"
          >
            <Send size={20} />
          </button>
        </div>
      </div>

      {/* --- MEDIA MODAL --- */}
      {showMediaModal && (
        <div className="fixed inset-0 bg-black z-[60] flex flex-col">
          <div className="h-14 bg-gray-900 flex items-center justify-between px-4 border-b border-white/10">
            <button onClick={() => { setShowMediaModal(false); stopCamera(); }} className="text-white"><X size={24} /></button>
            <div className="flex bg-gray-800 rounded-lg p-1">
              {['gallery', 'camera', 'gif'].map(tab => (
                <button
                  key={tab}
                  onClick={() => { setMediaTab(tab); if(tab === 'camera') startCamera(); else stopCamera(); }}
                  className={`px-4 py-1.5 rounded-md text-xs font-bold capitalize transition ${mediaTab === tab ? 'bg-blue-600 text-white' : 'text-gray-400'}`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <button 
              onClick={() => {
                if(capturedImage) sendMessage('image', capturedImage);
                if(recordedVideoBlob) {
                   const url = URL.createObjectURL(recordedVideoBlob);
                   sendMessage('video', url);
                }
              }}
              disabled={!capturedImage && !recordedVideoBlob}
              className={`text-blue-400 font-bold text-sm ${!capturedImage && !recordedVideoBlob ? 'opacity-50' : ''}`}
            >
              Send
            </button>
          </div>

          <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
            {mediaTab === 'camera' && (
              <div className="relative w-full h-full flex flex-col items-center justify-center">
                {isRecordingVideo && (
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 bg-red-600/80 text-white px-3 py-1 rounded-full text-xs flex items-center gap-2">
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                    {(recordingDuration / 1000).toFixed(1)}s
                  </div>
                )}
                
                {!capturedImage && !recordedVideoBlob ? (
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                ) : (
                  <div className="relative w-full h-full flex items-center justify-center bg-black">
                    {capturedImage && <img src={capturedImage} className="max-w-full max-h-full" alt="Preview" />}
                    {recordedVideoBlob && <video src={URL.createObjectURL(recordedVideoBlob)} controls className="max-w-full max-h-full" />}
                    <button onClick={() => { setCapturedImage(null); setRecordedVideoBlob(null); startCamera(); }} className="absolute top-4 right-4 p-2 bg-black/50 rounded-full text-white">
                      <X size={20} />
                    </button>
                  </div>
                )}
              </div>
            )}

            {mediaTab === 'gallery' && (
              <div className="w-full p-4 grid grid-cols-3 gap-2 overflow-y-auto h-full content-start">
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*,video/*" />
                {[1,2,3,4,5,6].map(i => (
                  <div key={i} onClick={() => fileInputRef.current?.click()} className="aspect-square bg-gray-800 rounded-lg cursor-pointer hover:opacity-80 transition" />
                ))}
              </div>
            )}

            {mediaTab === 'gif' && (
              <div className="w-full p-4 grid grid-cols-2 gap-2 overflow-y-auto h-full content-start">
                {[1,2,3,4].map(i => (
                  <img 
                    key={i} 
                    src={`https://media.giphy.com/media/${i === 1 ? 'xT9IgusfDfqpQF7QAo' : '3o7TKrEzvGbkm1u0W8'}/giphy.gif`} 
                    className="w-full rounded-lg cursor-pointer hover:opacity-80 transition"
                    onClick={() => sendMessage('gif', `https://media.giphy.com/media/${i === 1 ? 'xT9IgusfDfqpQF7QAo' : '3o7TKrEzvGbkm1u0W8'}/giphy.gif`)}
                    alt="GIF"
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- CHAT INFO MODAL --- */}
      {showChatInfo && (
        <div className="fixed inset-0 bg-black/80 z-[70] flex items-center justify-end sm:items-center sm:justify-center backdrop-blur-sm">
          <div className="bg-gray-900 w-full sm:w-80 h-full sm:h-auto sm:rounded-2xl p-6 flex flex-col animate-slide-in-right">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">Chat Info</h2>
              <button onClick={() => setShowChatInfo(false)}><X size={24} /></button>
            </div>

            <div className="flex flex-col items-center mb-6">
              <img 
                src={getAvatar(chat.avatar)} 
                className="w-20 h-20 rounded-full mb-3" 
                alt={chat.name || "Chat"} 
              />
              <h3 className="text-lg font-bold">{chat.name || "Unknown Chat"}</h3>
              {isChatRestricted && (
                <div className="mt-2 bg-yellow-500/20 text-yellow-500 text-xs px-2 py-1 rounded flex items-center gap-1">
                  <ShieldAlert size={12} /> Restricted Interaction
                </div>
              )}
            </div>

            <div className="space-y-2">
              <button className="w-full flex items-center gap-3 p-3 hover:bg-white/5 rounded-xl text-left text-red-400">
                <LogOut size={20} /> Leave Chat
              </button>
              
              {chat.type === 'group' && currentUser?.role === 'admin' && Array.isArray(chat.participants) && (
                 <div className="pt-4 border-t border-white/10">
                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Admin Controls</h4>
                    {chat.participants.map((p) => (
                      <div key={p.id || Math.random()} className="flex items-center justify-between p-2 hover:bg-white/5 rounded-lg">
                        <div 
                          className="flex items-center gap-2 cursor-pointer" 
                          onClick={() => handleNavigateProfile(p.id)}
                        >
                           <img 
                             src={getAvatar(p.avatar)} 
                             className="w-8 h-8 rounded-full" 
                             alt={p.name || "User"} 
                           />
                           <span className="text-sm">{p.name || "Unknown"}</span>
                        </div>
                        <button className="text-red-500 p-1 hover:bg-red-500/10 rounded-full">
                           <UserX size={16} />
                        </button>
                      </div>
                    ))}
                 </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
