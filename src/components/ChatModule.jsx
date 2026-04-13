import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  X, Phone, Video, MoreVertical, Send, Mic, Camera,
  Image as ImageIcon, Smile, UserPlus, ShieldAlert, UserX,
  ChevronRight, Info, Film, Gif, Trash2, LogOut
} from "lucide-react";
import EmojiPicker from "emoji-picker-react";
// Ensure these are installed: agora-rtc-sdk-ng, mic-recorder-to-mp3

export default function ChatModule({ chat, active, onOpen, onClose, onStartCall, currentUser, backendUrl }) {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const longPressTimer = useRef(null);
  const messagesEndRef = useRef(null);

  // --- State ---
  const [messages, setMessages] = useState(chat?.messages ?? []);
  const [newMessage, setNewMessage] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [mediaTab, setMediaTab] = useState("gallery"); // gallery, camera, gif
  const [showChatInfo, setShowChatInfo] = useState(false);
  
  // Recording States
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [capturedImage, setCapturedImage] = useState(null); // For camera preview
  const [recordedVideoBlob, setRecordedVideoBlob] = useState(null);

  // --- SAFETY & AGE LOGIC ---
  const isUserAdult = useMemo(() => {
    if (!currentUser?.dob) return true; // Default to adult if unknown
    const age = new Date().getFullYear() - new Date(currentUser.dob).getFullYear();
    return age >= 18;
  }, [currentUser]);

  // Determine if the other user(s) are adults. 
  // In a real app, you'd fetch specific participant data. Here we check a flag on the chat or simulate.
  // Assuming chat.hasAdults or chat.isGroup.
  const isChatRestricted = useMemo(() => {
    if (chat.type === 'group') {
       // In groups, if any minor is present with an adult, restrict features for everyone to be safe
       return chat.hasMixedAges; 
    }
    // DM
    return isUserAdult !== chat.remoteUserIsAdult;
  }, [chat, isUserAdult]);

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

  // --- Helper: Moderation ---
  const moderateText = (text) => {
    if (isChatRestricted) {
      const badWords = ["badword", "hate", "violence"]; // Replace with real list/API
      return badWords.reduce((acc, word) => acc.replaceAll(word, "***"), text);
    }
    return text;
  };

  // --- Camera & Media Logic (Snapchat Style) ---
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: true });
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
    }
  };

  const handleCameraPressStart = () => {
    if (isChatRestricted) return alert("Media sharing is restricted for this chat.");
    
    longPressTimer.current = setTimeout(() => {
      setIsRecordingVideo(true);
      setRecordingDuration(0);
      startRecordingVideo();
    }, 300); // 300ms hold to start video
  };

  const handleCameraPressEnd = () => {
    clearTimeout(longPressTimer.current);
    if (isRecordingVideo) {
      stopRecordingVideo();
    } else {
      // It was a tap, take photo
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
      stopCamera(); // Stop stream after recording
    };
    mediaRecorderRef.current.start();
  };

  const stopRecordingVideo = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
  };

  const handleFileUpload = (e) => {
    if (isChatRestricted && (e.target.files[0].type.startsWith('image') || e.target.files[0].type.startsWith('video'))) {
      alert("Media sharing is restricted for this chat.");
      return;
    }
    // Handle file upload logic here
    console.log("File selected:", e.target.files[0]);
  };

  // --- Sending Logic ---
  const sendMessage = async (type, content) => {
    if (!content && type === 'text') return;
    
    const payload = { type, content };
    
    // Optimistic UI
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
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify(payload),
      });
    } catch (e) {
      console.error("Send failed", e);
    }
    
    // Reset states
    setCapturedImage(null);
    setRecordedVideoBlob(null);
    setShowMediaModal(false);
  };

  const handleInitiateCall = (type) => {
    if (isChatRestricted) {
      alert("Calls are restricted between minors and adults for safety.");
      return;
    }
    // Pass necessary data to the parent CallModal
    onStartCall({
      chatId: chat.id,
      type, // 'audio' or 'video'
      remoteUser: chat.type === 'dm' ? chat.participants[0] : null
    });
  };

  const handleNavigateProfile = (userId) => {
    navigate(`/viewprofile/${userId}`);
    onClose(); // Close chat modal to view profile
  };

  // --- Render ---
  if (!active) {
    return (
      <div onClick={onOpen} className="bg-gray-800 p-4 rounded-xl mb-2 flex items-center gap-3 cursor-pointer hover:bg-gray-700 transition">
        <img src={chat.avatar || "https://via.placeholder.com/50"} className="w-12 h-12 rounded-full" />
        <div>
          <h3 className="font-bold text-white">{chat.name}</h3>
          <p className="text-xs text-gray-400 truncate w-48">{chat.lastMessage || "Tap to open chat"}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-950 z-50 flex flex-col font-sans">
      
      {/* --- HEADER --- */}
      <header className="h-16 bg-gray-900/90 backdrop-blur-md border-b border-white/10 flex items-center justify-between px-4 shrink-0">
        {/* Left: Close + Profile */}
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
                src={chat.avatar || "https://via.placeholder.com/50"} 
                className="w-9 h-9 rounded-full object-cover border border-white/20" 
              />
              <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-gray-900 ${chat.isOnline ? 'bg-green-500' : 'bg-gray-500'}`} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white leading-tight">{chat.name}</h2>
              <p className="text-[10px] text-gray-400">
                {chat.isOnline ? 'Active now' : 'Last seen recently'}
                {isChatRestricted && <span className="ml-1 text-yellow-500">• Restricted Mode</span>}
              </p>
            </div>
          </div>
        </div>

        {/* Middle: Info Button */}
        <button 
          onClick={() => setShowChatInfo(true)}
          className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-full transition"
        >
          <Info size={20} />
        </button>

        {/* Right: Calls */}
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
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.fromSelf ? 'justify-end' : 'justify-start'}`}>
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
                {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
              </span>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* --- INPUT AREA --- */}
      <div className="p-3 bg-gray-900 border-t border-white/10 pb-safe">
        {/* Emoji Picker */}
        {showEmoji && (
          <div className="absolute bottom-20 left-4 z-50">
            <EmojiPicker onEmojiClick={(e) => setNewMessage(prev => prev + e.emoji)} />
          </div>
        )}

        <div className="flex items-end gap-2">
          {/* Camera Button (Snapchat Logic) */}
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

          {/* Gallery / GIF Button */}
          <button 
            onClick={() => { setShowMediaModal(true); setMediaTab('gallery'); }}
            className="p-3 rounded-full text-gray-400 bg-gray-800 hover:text-blue-400 shrink-0 transition"
          >
            <ImageIcon size={24} />
          </button>

          {/* Text Input */}
          <div className="flex-1 bg-gray-800 rounded-2xl flex items-center px-4 py-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder={isChatRestricted ? "Restricted chat..." : "Message..."}
              className="bg-transparent w-full text-white text-sm focus:outline-none"
            />
            <button onClick={() => setShowEmoji(!showEmoji)} className="text-gray-400 hover:text-yellow-400 ml-2">
              <Smile size={20} />
            </button>
          </div>

          {/* Mic Button (Voice Note) */}
          <button 
            disabled={isChatRestricted}
            className={`p-3 rounded-full ${isChatRestricted ? 'text-gray-600' : 'text-pink-500 bg-gray-800'} shrink-0 transition`}
            // Mic logic implementation similar to previous step or use library
          >
            <Mic size={24} />
          </button>

          {/* Send Button */}
          <button 
            onClick={() => sendMessage('text', newMessage)}
            className="p-3 rounded-full bg-blue-600 text-white hover:bg-blue-500 shrink-0 shadow-lg shadow-blue-600/30 transition"
          >
            <Send size={20} />
          </button>
        </div>
      </div>

      {/* --- MEDIA MODAL (Gallery/Camera/GIF) --- */}
      {showMediaModal && (
        <div className="fixed inset-0 bg-black z-[60] flex flex-col">
          <div className="h-14 bg-gray-900 flex items-center justify-between px-4 border-b border-white/10">
            <button onClick={() => { setShowMediaModal(false); stopCamera(); }} className="text-white"><X size={24} /></button>
            <div className="flex bg-gray-800 rounded-lg p-1">
              {['gallery', 'camera', 'gif'].map(tab => (
                <button
                  key={tab}
                  onClick={() => { setMediaTab(tab); if(tab === 'camera') startCamera(); }}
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
              Send to {chat.name}
            </button>
          </div>

          <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
            
            {/* Tab: Camera */}
            {mediaTab === 'camera' && (
              <div className="relative w-full h-full flex flex-col items-center justify-center">
                {isRecordingVideo && (
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 bg-red-600/80 text-white px-3 py-1 rounded-full text-xs flex items-center gap-2">
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                    {recordingDuration / 1000}s
                  </div>
                )}
                
                {!capturedImage && !recordedVideoBlob ? (
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                ) : (
                  <div className="relative w-full h-full flex items-center justify-center bg-black">
                    {capturedImage && <img src={capturedImage} className="max-w-full max-h-full" />}
                    {recordedVideoBlob && <video src={URL.createObjectURL(recordedVideoBlob)} controls className="max-w-full max-h-full" />}
                    <button onClick={() => { setCapturedImage(null); setRecordedVideoBlob(null); startCamera(); }} className="absolute top-4 right-4 p-2 bg-black/50 rounded-full text-white">
                      <X size={20} />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Tab: Gallery */}
            {mediaTab === 'gallery' && (
              <div className="w-full p-4 grid grid-cols-3 gap-2 overflow-y-auto h-full content-start">
                <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*,video/*" />
                {/* Mock Gallery Items */}
                {[1,2,3,4,5,6].map(i => (
                  <div key={i} onClick={() => fileInputRef.current.click()} className="aspect-square bg-gray-800 rounded-lg cursor-pointer hover:opacity-80 transition" />
                ))}
              </div>
            )}

            {/* Tab: GIF */}
            {mediaTab === 'gif' && (
              <div className="w-full p-4 grid grid-cols-2 gap-2 overflow-y-auto h-full content-start">
                 {/* Mock GIFs */}
                 {[1,2,3,4].map(i => (
                  <img 
                    key={i} 
                    src={`https://media.giphy.com/media/${i === 1 ? 'xT9IgusfDfqpQF7QAo/giphy.gif' : '3o7TKrEzvGbkm1u0W8/giphy.gif'}`} 
                    className="w-full rounded-lg cursor-pointer hover:opacity-80 transition"
                    onClick={() => sendMessage('gif', `https://media.giphy.com/media/${i === 1 ? 'xT9IgusfDfqpQF7QAo' : '3o7TKrEzvGbkm1u0W8'}/giphy.gif`)}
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

            {/* Chat Header Info */}
            <div className="flex flex-col items-center mb-6">
              <img src={chat.avatar} className="w-20 h-20 rounded-full mb-3" />
              <h3 className="text-lg font-bold">{chat.name}</h3>
              {isChatRestricted && <div className="mt-2 bg-yellow-500/20 text-yellow-500 text-xs px-2 py-1 rounded flex items-center gap-1"><ShieldAlert size={12} /> Restricted Interaction</div>}
            </div>

            {/* Actions */}
            <div className="space-y-2">
              <button className="w-full flex items-center gap-3 p-3 hover:bg-white/5 rounded-xl text-left text-red-400" onClick={() => { /* Leave Chat Logic */ }}>
                <LogOut size={20} /> Leave Chat
              </button>
              
              {chat.type === 'group' && currentUser?.role === 'admin' && (
                 <div className="pt-4 border-t border-white/10">
                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Admin Controls</h4>
                    {chat.participants?.map(p => (
                      <div key={p.id} className="flex items-center justify-between p-2 hover:bg-white/5 rounded-lg">
                        <div className="flex items-center gap-2" onClick={() => handleNavigateProfile(p.id)}>
                           <img src={p.avatar} className="w-8 h-8 rounded-full" />
                           <span className="text-sm">{p.name}</span>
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
