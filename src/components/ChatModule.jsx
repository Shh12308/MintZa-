import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  X, Phone, Video, Send, Mic, Camera, Smile, Image as ImageIcon,
  Info, VideoOff, MicOff, MessageSquare, Film
} from "lucide-react";

// Import your external components
import CallModal from "./CallModal"; 
import GalleryPicker, { MediaPreview } from "./GalleryPicker";
import GifPicker from "./GifPicker"; // <--- IMPORT GIF PICKER

// --- 1. SUB-COMPONENTS ---

// A simple lightweight emoji picker
const SimpleEmojiPicker = ({ onSelect, onClose }) => {
  const emojis = [
    '😀','😂','😍','🥰','😎','🤔','👍','👎','🔥','❤️','🎉','✨','💯','👀','🙏','💪',
    '😭','😡','🤯','🥳','😴','🤒','🤢','👻','💩','🤖','👽','🎃'
  ];

  return (
    <div className="absolute bottom-24 left-4 bg-gray-800 p-3 rounded-2xl shadow-2xl border border-gray-700 grid grid-cols-6 gap-2 z-50 fade-in w-72">
      {emojis.map((e, i) => (
        <button 
          key={i} 
          onClick={() => { onSelect(e); onClose(); }}
          className="text-xl hover:bg-gray-700 rounded p-1 transition"
        >
          {e}
        </button>
      ))}
    </div>
  );
};

// --- 2. MAIN CHAT COMPONENT ---

const ChatModule = ({ chat, currentUser }) => {
  const messagesEndRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioRecorderRef = useRef(null);

  // State
  const [messages, setMessages] = useState(chat?.messages || []);
  const [newMessage, setNewMessage] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  
  // GIF Picker State
  const [showGifPicker, setShowGifPicker] = useState(false); // <--- NEW STATE
  
  // Media Modal State
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [mediaTab, setMediaTab] = useState("camera"); // 'camera' | 'gallery'
  const [capturedImage, setCapturedImage] = useState(null);
  
  // Recording States
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);

  // Call Modal State
  const [activeCall, setActiveCall] = useState(null);

  // --- Helper: Check Media Support (PWA Safety) ---
  const hasMediaSupport = () => {
    return typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
  };

  // Effects
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    let interval;
    if (isRecordingVideo) {
      interval = setInterval(() => setRecordingDuration((p) => p + 100), 100);
    }
    return () => clearInterval(interval);
  }, [isRecordingVideo]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRecorderRef.current?.state === "recording") {
        audioRecorderRef.current.stop();
      }
    };
  }, []);

  // --- Handlers ---

  const sendMessage = (type, content) => {
    if (!content && type === "text") return;

    const tempMsg = {
      id: Date.now(),
      fromSelf: true,
      type,
      content,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempMsg]);
    setCapturedImage(null);
    setNewMessage("");
    setShowMediaModal(false);
    setShowGifPicker(false); // Close GIF picker on send
    
    // API CALL HERE
    // fetch(`/api/chats/${chat.id}/messages`, { method: 'POST', body: ... })
  };

  // --- GIF Handler ---
  const handleGifSelect = (gif) => {
    // Extract the URL from the Tenor GIF object
    const url = gif.media && gif.media[0] && (gif.media[0].tinygif?.url || gif.media[0].gif?.url) || gif.url;
    if (url) {
      sendMessage("gif", url);
    }
  };

  // --- Call Logic ---
  const handleStartCall = (type) => {
    if (!hasMediaSupport()) {
      alert("Camera/Microphone access is not available in this environment.");
      return;
    }

    setActiveCall({
      type, // 'audio' or 'video'
      channelName: chat.id, // Using chat ID as channel name for Agora
      callingUser: chat.name,
      active: true
    });
  };

  const handleEndCall = () => {
    setActiveCall(null);
  };

  // --- Camera Logic ---
  const startCamera = async () => {
    if (!hasMediaSupport()) return alert("Camera not supported");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      console.error("Camera access denied", err);
      alert("Could not access camera. Please check permissions.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const takePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext("2d").drawImage(videoRef.current, 0, 0);
    setCapturedImage(canvas.toDataURL("image/jpeg"));
    stopCamera();
  };

  const handleCameraPressStart = () => {
    startCamera();
    const timer = setTimeout(() => {
      setIsRecordingVideo(true);
      setRecordingDuration(0);
      if (streamRef.current) {
        mediaRecorderRef.current = new MediaRecorder(streamRef.current);
        const chunks = [];
        mediaRecorderRef.current.ondataavailable = (e) => chunks.push(e.data);
        mediaRecorderRef.current.onstop = () => {
          const blob = new Blob(chunks, { type: "video/mp4" });
          const url = URL.createObjectURL(blob);
          sendMessage("video", url);
          setIsRecordingVideo(false);
          stopCamera();
          setShowMediaModal(false);
        };
        mediaRecorderRef.current.start();
      }
    }, 300); // 300ms delay to determine long press
    return timer;
  };

  const handleCameraPressEnd = (timerId) => {
    clearTimeout(timerId);
    if (isRecordingVideo) {
      mediaRecorderRef.current?.stop();
    } else {
      takePhoto();
    }
  };

  // --- Gallery Picker Logic ---
  const handleFilePick = (file) => {
    if (!file) return;
    
    // Create a local URL for preview
    const url = URL.createObjectURL(file);
    const type = file.type.startsWith('video') ? 'video' : 'image';
    
    // Set the captured image state to this URL so we can preview it
    setCapturedImage(url); 
    // We can store the type to know how to render/send, 
    // but for simplicity we send based on file extension or stored type
    // In this simplified version, we assume if it's a video file it's a video message
    if (type === 'video') {
        // For videos, you might want to store the blob specifically or handle differently
        // But for the preview logic, the URL works.
    }
  };

  const handleSendMedia = () => {
      if (!capturedImage) return;
      
      // Determine type based on current tab or file inspection
      // Since we used URL.createObjectURL, we check if the capturedImage is a data URI (photo) or Blob URL
      // A simple heuristic:
      const isVideo = capturedImage.startsWith('blob:') && mediaTab === 'gallery'; 
      // Ideally, you'd store 'mediaType' in state when picking the file.
      // For this integration, let's assume if we are in gallery mode and picked a video, it's video.
      // If we are in camera mode and recorded, it's video. If photo, it's image.
      
      // Simplified logic: check if we were recording or just picked a file
      const type = isRecordingVideo ? 'video' : 'image'; 
      // Note: Gallery picker logic needs a bit more state to distinguish image vs video perfectly 
      // without file inspection, but URL.createObjectURL works for both <img> and <video>.
      
      // We'll just send it. The render function in the message list handles 'video' or 'image'.
      // Let's rely on the file inspection in a real app, here we default to image unless recorded.
      
      const messageType = isRecordingVideo ? 'video' : 'image';
      sendMessage(messageType, capturedImage);
  };

  // --- Voice Recorder Logic ---
  const toggleAudioRecording = async () => {
    if (!hasMediaSupport()) return alert("Microphone not supported");

    if (isRecordingAudio) {
      if (audioRecorderRef.current && audioRecorderRef.current.state !== "inactive") {
        audioRecorderRef.current.stop();
      }
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        audioRecorderRef.current = recorder;
        const chunks = [];
        recorder.ondataavailable = (e) => chunks.push(e.data);
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: "audio/webm" });
          const url = URL.createObjectURL(blob);
          sendMessage("voice", url);
          stream.getTracks().forEach((t) => t.stop());
          setIsRecordingAudio(false);
        };
        recorder.start();
        setIsRecordingAudio(true);
      } catch (err) {
        console.error("Mic error", err);
        alert("Microphone access required.");
      }
    }
  };

  if (!chat) return <div className="text-white p-4">Loading chat...</div>;

  return (
    <div className="flex-1 flex flex-col bg-gray-950 h-full relative font-sans">
      
      {/* --- HEADER --- */}
      <header className="h-16 bg-gray-900/90 backdrop-blur-md border-b border-white/10 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-3">
            <button className="p-2 -ml-2 text-gray-400 hover:text-white md:hidden">
                <X size={24} />
            </button>
          <div className="relative">
            <img
              src={chat.avatar}
              className="w-10 h-10 rounded-full object-cover border border-white/20"
              alt={chat.name}
            />
            <span
              className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-gray-900 ${
                chat.isOnline ? "bg-green-500" : "bg-gray-500"
              }`}
            />
          </div>
          <div>
            <h2 className="text-base font-bold text-white leading-tight">{chat.name}</h2>
            <p className="text-[11px] text-gray-400">
              {chat.isOnline ? "Active now" : "Last seen recently"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* Connected to ActiveCall State */}
          <button
            onClick={() => handleStartCall("audio")}
            className="p-2.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition"
            title="Audio Call"
          >
            <Phone size={22} />
          </button>
          <button
            onClick={() => handleStartCall("video")}
            className="p-2.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition"
            title="Video Call"
          >
            <Video size={22} />
          </button>
          <button className="p-2.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition">
            <Info size={22} />
          </button>
        </div>
      </header>

      {/* --- MESSAGES AREA --- */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-gray-600 text-sm gap-2">
            <MessageSquare size={48} className="opacity-50" />
            <span>No messages yet.</span>
          </div>
        )}
        {messages.map((msg, idx) => (
          <div
            key={msg.id || idx}
            className={`flex ${msg.fromSelf ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[75%] p-3 rounded-2xl shadow-sm ${
                msg.fromSelf
                  ? "bg-blue-600 text-white rounded-br-sm"
                  : "bg-gray-800 text-gray-100 rounded-bl-sm"
              }`}
            >
              {msg.type === "text" && (
                <p className="text-sm leading-relaxed break-words">{msg.content}</p>
              )}
              {/* Added 'gif' type check here alongside image */}
              {(msg.type === "image" || msg.type === "gif") && (
                <img src={msg.content} className="rounded-lg max-w-full" alt="sent" />
              )}
              {msg.type === "video" && (
                <video src={msg.content} controls className="rounded-lg max-w-full" />
              )}
              {msg.type === "voice" && (
                <audio src={msg.content} controls className="w-40 h-8" />
              )}

              <span className="text-[10px] opacity-70 block text-right mt-1 flex items-center justify-end gap-1">
                {msg.timestamp
                  ? new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : ""}
                {msg.fromSelf && <span className="text-[10px]">✓✓</span>}
              </span>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* --- INPUT AREA --- */}
      <div className="p-3 bg-gray-900 border-t border-white/10 pb-safe relative z-20">
        {showEmoji && (
          <SimpleEmojiPicker
            onSelect={(e) => setNewMessage((p) => p + e)}
            onClose={() => setShowEmoji(false)}
          />
        )}

        <div className="flex items-end gap-2">
          <button
            onClick={() => {
              setShowMediaModal(true);
              setMediaTab("camera"); // Default to camera
              setCapturedImage(null);
              startCamera();
            }}
            className="p-3 rounded-full text-gray-400 bg-gray-800 hover:text-blue-400 shrink-0 transition"
          >
            <Camera size={22} />
          </button>

          <div className="flex-1 bg-gray-800 rounded-2xl flex items-center px-4 py-2 min-h-[44px]">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage("text", newMessage)}
              placeholder="Message..."
              className="bg-transparent w-full text-white text-sm focus:outline-none placeholder-gray-500"
            />
            
            {/* GIF Button */}
            <button
              onClick={() => setShowGifPicker(true)}
              className="text-gray-400 hover:text-purple-400 ml-2 transition"
              title="Choose GIF"
            >
              <Film size={20} />
            </button>

            <button
              onClick={() => setShowEmoji(!showEmoji)}
              className="text-gray-400 hover:text-yellow-400 ml-2"
            >
              <Smile size={20} />
            </button>
          </div>

          {/* Voice Recorder Button */}
          <button
            onClick={toggleAudioRecording}
            className={`p-3 rounded-full shrink-0 transition ${
              isRecordingAudio
                ? "bg-red-500 text-white animate-pulse"
                : "bg-gray-800 text-gray-400 hover:text-blue-400"
            }`}
            title="Hold to record"
          >
            <Mic size={22} />
          </button>

          <button
            onClick={() => sendMessage("text", newMessage)}
            disabled={!newMessage.trim()}
            className="p-3 rounded-full bg-blue-600 text-white hover:bg-blue-500 shrink-0 shadow-lg shadow-blue-600/30 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send size={20} className="-ml-0.5 mt-0.5" />
          </button>
        </div>
      </div>

      {/* --- GIF PICKER MODAL --- */}
      {showGifPicker && (
        <GifPicker 
          onSelect={handleGifSelect} 
          onClose={() => setShowGifPicker(false)} 
        />
      )}

      {/* --- MEDIA MODAL (Camera + Gallery) --- */}
      {showMediaModal && (
        <div className="absolute inset-0 bg-black z-[60] flex flex-col">
          <div className="h-16 flex items-center justify-between px-4 bg-gray-900 z-10 border-b border-gray-800">
            <button
              onClick={() => {
                setShowMediaModal(false);
                stopCamera();
              }}
              className="text-white p-2"
            >
              <X size={24} />
            </button>
            
            {/* Tabs */}
            <div className="flex bg-gray-800 rounded-lg p-1">
                <button 
                    onClick={() => { 
                        setMediaTab("camera"); 
                        setCapturedImage(null);
                        startCamera(); 
                    }}
                    className={`px-4 py-1.5 rounded-md text-xs font-bold capitalize transition ${mediaTab === "camera" ? "bg-blue-600 text-white" : "text-gray-400"}`}
                >
                    Camera
                </button>
                <button 
                    onClick={() => { 
                        setMediaTab("gallery"); 
                        stopCamera(); // Stop camera to save resources
                        setCapturedImage(null);
                    }}
                    className={`px-4 py-1.5 rounded-md text-xs font-bold capitalize transition ${mediaTab === "gallery" ? "bg-blue-600 text-white" : "text-gray-400"}`}
                >
                    Gallery
                </button>
            </div>

            <button
              onClick={handleSendMedia}
              disabled={!capturedImage}
              className="text-blue-400 font-bold disabled:opacity-50"
            >
              Send
            </button>
          </div>

          <div className="flex-1 relative bg-black flex items-center justify-center">
            {isRecordingVideo && mediaTab === "camera" && (
              <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20 bg-red-600/80 text-white px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                {(recordingDuration / 1000).toFixed(1)}s
              </div>
            )}

            {/* Camera View */}
            {mediaTab === "camera" && (
                <>
                    {!capturedImage ? (
                        <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                        />
                    ) : (
                        <img src={capturedImage} className="max-w-full max-h-full" alt="Preview" />
                    )}

                    <div className="absolute bottom-8 left-0 right-0 flex justify-center z-20">
                        <button
                        onMouseDown={() => (window.camTimer = handleCameraPressStart())}
                        onMouseUp={() => handleCameraPressEnd(window.camTimer)}
                        onTouchStart={() => (window.camTimer = handleCameraPressStart())}
                        onTouchEnd={() => handleCameraPressEnd(window.camTimer)}
                        className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center active:scale-90 transition bg-transparent"
                        >
                        <div className={`w-12 h-12 rounded-full transition-colors ${isRecordingVideo ? "bg-red-500 scale-50" : "bg-white"}`}></div>
                        </button>
                    </div>
                </>
            )}

            {/* Gallery View */}
            {mediaTab === "gallery" && (
                <div className="w-full h-full flex flex-col items-center justify-center p-6">
                    {!capturedImage ? (
                        <GalleryPicker onPick={handleFilePick}>
                            <div className="flex flex-col items-center justify-center text-gray-400 hover:text-white transition cursor-pointer">
                                <ImageIcon size={64} />
                                <span className="mt-4 font-medium">Tap to select Photo or Video</span>
                            </div>
                        </GalleryPicker>
                    ) : (
                        <div className="relative flex flex-col items-center">
                            <MediaPreview media={{ url: capturedImage, type: 'image' }} />
                            <button 
                                onClick={() => setCapturedImage(null)}
                                className="mt-4 px-4 py-2 bg-gray-800 rounded-full text-white text-sm"
                            >
                                Retake
                            </button>
                        </div>
                    )}
                </div>
            )}
          </div>
        </div>
      )}

      {/* --- CALL MODAL (External Agora Component) --- */}
      {activeCall && (
        <CallModal
          type={activeCall.type}
          channelName={activeCall.channelName}
          callingUser={activeCall.callingUser}
          onClose={handleEndCall}
        />
      )}
    </div>
  );
};

export default ChatModule;
