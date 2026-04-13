import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  X, Phone, Video, Send, Mic, Camera, Smile, Image as ImageIcon,
  Info, VideoOff, MicOff, MessageSquare
} from "lucide-react";

// --- 1. SUB-COMPONENTS ---

// A simple lightweight emoji picker to avoid heavy library dependencies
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

// The Full Screen Call Modal
const CallModal = ({ call, onEnd }) => {
  const localVideoRef = useRef(null);
  const [timer, setTimer] = useState(0);
  const [micMuted, setMicMuted] = useState(false);
  const [videoStopped, setVideoStopped] = useState(false);

  useEffect(() => {
    let interval;
    if (call?.active) {
      interval = setInterval(() => setTimer((t) => t + 1), 1000);
      // Request camera/mic for the "local" preview
      navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        .then((stream) => {
          if (localVideoRef.current) localVideoRef.current.srcObject = stream;
        })
        .catch((err) => console.log("Media access denied", err));
    }
    return () => {
      clearInterval(interval);
      if (localVideoRef.current?.srcObject) {
        localVideoRef.current.srcObject.getTracks().forEach((t) => t.stop());
      }
    };
  }, [call]);

  if (!call) return null;

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <div className="fixed inset-0 bg-gray-950 z-[100] flex flex-col animate-in fade-in duration-300">
      {/* Main Video / Avatar Area */}
      <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
        {call.type === "video" ? (
          <>
            {/* Remote User (Simulated) */}
            <div className="absolute inset-0 flex items-center justify-center">
                <img 
                  src={call.remoteUser?.avatar || "https://via.placeholder.com/400"} 
                  className="w-full h-full object-cover opacity-50" 
                  alt="Remote" 
                />
                <div className="absolute text-center z-10">
                    <h2 className="text-3xl font-bold text-white shadow-sm">{call.remoteUser?.name}</h2>
                    <p className="text-gray-300 mt-2 font-mono text-xl">{formatTime(timer)}</p>
                </div>
            </div>
            
            {/* Local Video (PiP) */}
            <div className="absolute top-20 right-6 w-32 h-48 bg-gray-800 rounded-2xl overflow-hidden shadow-2xl border-2 border-white/20 z-20">
              <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover transform scale-x-[-1]" />
            </div>
          </>
        ) : (
          // Audio Call UI
          <div className="flex flex-col items-center animate-pulse">
            <div className="w-40 h-40 rounded-full p-1 border-4 border-gray-800 shadow-2xl mb-8 relative">
                <img 
                    src={call.remoteUser?.avatar || "https://via.placeholder.com/200"} 
                    className="w-full h-full rounded-full object-cover" 
                    alt="Caller" 
                />
            </div>
            <h2 className="text-4xl font-bold text-white mb-2">{call.remoteUser?.name}</h2>
            <p className="text-green-400 text-2xl font-mono mt-4">{formatTime(timer)}</p>
          </div>
        )}
      </div>

      {/* Controls Footer */}
      <div className="h-32 bg-gray-900/90 backdrop-blur-xl flex items-center justify-center gap-6 pb-safe border-t border-white/5">
        <button
          onClick={() => setMicMuted(!micMuted)}
          className={`p-5 rounded-full transition-all ${
            micMuted ? "bg-red-500/20 text-red-500" : "bg-gray-800 text-white hover:bg-gray-700"
          }`}
        >
          {micMuted ? <MicOff size={28} /> : <Mic size={28} />}
        </button>

        {call.type === "video" && (
          <button
            onClick={() => setVideoStopped(!videoStopped)}
            className={`p-5 rounded-full transition-all ${
              videoStopped ? "bg-red-500/20 text-red-500" : "bg-gray-800 text-white hover:bg-gray-700"
            }`}
          >
            {videoStopped ? <VideoOff size={28} /> : <Video size={28} />}
          </button>
        )}

        <button
          onClick={onEnd}
          className="p-5 bg-red-500 rounded-full text-white hover:bg-red-600 shadow-lg shadow-red-500/30 transition transform hover:scale-105 active:scale-95"
        >
          <Phone size={32} className="rotate-[135deg]" />
        </button>
      </div>
    </div>
  );
};

// --- 2. MAIN CHAT COMPONENT ---

const ChatModule = ({ chat, currentUser, onInitiateCall }) => {
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const videoRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const audioRecorderRef = useRef(null);

  // State
  const [messages, setMessages] = useState(chat?.messages || []);
  const [newMessage, setNewMessage] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [recordedVideoBlob, setRecordedVideoBlob] = useState(null);
  
  // Recording States
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);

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

  // Handlers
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
    setRecordedVideoBlob(null);
    setNewMessage("");
    setShowMediaModal(false);
    
    // Here you would make the API call
    // fetch(`/api/chats/${chat.id}/messages`, { ... })
  };

  // --- Camera Logic ---
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: true,
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      console.error("Camera access denied", err);
      alert("Camera permission is required.");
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

  // Long Press for Video, Tap for Photo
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
      // It was a short press, take photo
      takePhoto();
    }
  };

  // --- Voice Recorder Logic (Merged from VoiceRecorder.jsx) ---
  const toggleAudioRecording = async () => {
    if (isRecordingAudio) {
      // Stop
      if (audioRecorderRef.current && audioRecorderRef.current.state !== "inactive") {
        audioRecorderRef.current.stop();
      }
    } else {
      // Start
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
        alert("Microphone access is required.");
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
                {/* Back button logic would go here */}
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
          <button
            onClick={() => onInitiateCall("audio")}
            className="p-2.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition"
            title="Audio Call"
          >
            <Phone size={22} />
          </button>
          <button
            onClick={() => onInitiateCall("video")}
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
              {msg.type === "image" && (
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

      {/* --- CAMERA MODAL --- */}
      {showMediaModal && (
        <div className="absolute inset-0 bg-black z-[60] flex flex-col">
          <div className="h-16 flex items-center justify-between px-4 bg-gray-900 z-10">
            <button
              onClick={() => {
                setShowMediaModal(false);
                stopCamera();
              }}
              className="text-white p-2"
            >
              <X size={24} />
            </button>
            <span className="text-white font-medium">Camera</span>
            <button
              onClick={() => {
                if (capturedImage) sendMessage("image", capturedImage);
                setShowMediaModal(false);
              }}
              disabled={!capturedImage}
              className="text-blue-400 font-bold disabled:opacity-50"
            >
              Send
            </button>
          </div>

          <div className="flex-1 relative bg-black flex items-center justify-center">
            {isRecordingVideo && (
              <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20 bg-red-600/80 text-white px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-2">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                {(recordingDuration / 1000).toFixed(1)}s
              </div>
            )}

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

            {/* Shutter / Record Button */}
            <div className="absolute bottom-8 left-0 right-0 flex justify-center z-20">
              <button
                onMouseDown={() => window.camTimer = handleCameraPressStart()}
                onMouseUp={() => handleCameraPressEnd(window.camTimer)}
                onTouchStart={() => window.camTimer = handleCameraPressStart()}
                onTouchEnd={() => handleCameraPressEnd(window.camTimer)}
                className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center active:scale-90 transition bg-transparent"
              >
                <div className={`w-12 h-12 rounded-full transition-colors ${isRecordingVideo ? 'bg-red-500 scale-50' : 'bg-white'}`}></div>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// --- 3. PAGE WRAPPER (Usage Example) ---

export default function ChatPage() {
  const [activeCall, setActiveCall] = useState(null);

  // Mock Data
  const mockChat = {
    id: "1",
    name: "Jessica Doe",
    avatar: "https://i.pravatar.cc/150?img=5",
    isOnline: true,
    messages: [
      { id: 1, fromSelf: false, type: "text", content: "Hey! Check this out.", timestamp: new Date().toISOString() },
    ],
  };

  const handleStartCall = (type) => {
    setActiveCall({
      type,
      active: true,
      remoteUser: mockChat,
    });
  };

  const handleEndCall = () => {
    setActiveCall(null);
  };

  return (
    <div className="w-full h-screen bg-black flex items-center justify-center">
      <div className="w-full max-w-md h-full bg-gray-950 relative overflow-hidden sm:rounded-xl sm:h-[90vh] sm:my-[5vh] sm:border sm:border-gray-800 shadow-2xl">
        <ChatModule chat={mockChat} onInitiateCall={handleStartCall} />
        
        {activeCall && (
          <CallModal call={activeCall} onEnd={handleEndCall} />
        )}
      </div>
    </div>
  );
}
