import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  X, Phone, Video, Send, Mic, Camera, Smile, Image as ImageIcon,
  Info, VideoOff, MicOff, MessageSquare, Film, Check, CheckCheck,
  UserPlus, LogOut, Ban, Trash2, BarChart2, Plus, CircleDot, Users
} from "lucide-react";

// Import your external components
import { callHandler } from "../services/callHandler";
import CallModal from "./CallModal"; 
import { MediaPreview } from "./GalleryPicker";
import GifPicker from "./GifPicker";

// --- 1. SUB-COMPONENTS ---

// Simple Emoji Picker
const SimpleEmojiPicker = ({ onSelect, onClose }) => {
  const emojis = ['😀','😂','😍','🥰','😎','🤔','👍','👎','🔥','❤️','🎉','✨','💯','👀','🙏','💪','😭','😡','🤯','🥳','😴','🤒','🤢','👻','💩','🤖','👽','🎃'];
  return (
    <div className="absolute bottom-24 left-4 bg-gray-800 p-3 rounded-2xl shadow-2xl border border-gray-700 grid grid-cols-6 gap-2 z-50 fade-in w-72">
      {emojis.map((e, i) => (
        <button key={i} onClick={() => { onSelect(e); onClose(); }} className="text-xl hover:bg-gray-700 rounded p-1 transition">{e}</button>
      ))}
    </div>
  );
};

// Typing Indicator (3 Dots)
const TypingIndicator = () => (
  <div className="flex justify-start px-4 pb-2">
    <div className="bg-gray-800 rounded-2xl px-4 py-2 flex items-center gap-1">
      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></span>
      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }}></span>
    </div>
  </div>
);

// Active User Bubble (Snapchat style)
const ActiveUserBubble = ({ users }) => {
  if (!users || users.length === 0) return null;
  
  return (
    <div className="absolute bottom-24 right-4 z-20 flex flex-col items-center space-y-1 animate-fade-in">
      {users.slice(0, 2).map((user, i) => (
        <div key={user.id} className="relative" style={{ zIndex: 10 - i }}>
          <img 
            src={user.avatar} 
            className="w-10 h-10 rounded-full border-2 border-green-500 shadow-lg object-cover"
            title={`${user.name} is viewing`}
          />
          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border border-gray-900" />
        </div>
      ))}
    </div>
  );
};

// Poll Creator Component
const PollCreator = ({ onSend, onClose, groupId }) => {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [duration, setDuration] = useState("24h");

  const durations = [
    { label: "5m", value: "5m" }, { label: "30m", value: "30m" }, 
    { label: "1h", value: "1h" }, { label: "6h", value: "6h" }, 
    { label: "12h", value: "12h" }, { label: "24h", value: "24h" }
  ];

  const handleOptionChange = (val, idx) => {
    const newOpts = [...options];
    newOpts[idx] = val;
    setOptions(newOpts);
  };

  const handleStartCall = () => {
  console.log("Call started");
  // your call start logic here
};

const handleEndCall = () => {
  console.log("Call ended");
  // your call end logic here
};

  const addOption = () => {
    if (options.length < 10) setOptions([...options, ""]);
  };

  const handleSend = () => {
    if (!question.trim() || options.filter(o => o.trim()).length < 2) {
      alert("Please provide a question and at least 2 options.");
      return;
    }
    onSend({
      question, 
      options: options.filter(o => o.trim()), 
      duration,
      voters: {},
      totalVotes: 0
    });
    onClose();
  };

  return (
    <div className="p-6 bg-gray-900 rounded-xl max-w-md w-full mx-auto text-white">
      <h3 className="text-lg font-bold mb-4">Create Poll</h3>
      <input 
        value={question} 
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Ask a question..."
        maxLength={150}
        className="w-full bg-gray-800 rounded-lg p-3 mb-4 border border-gray-700 focus:border-blue-500 outline-none"
      />
      
      <div className="space-y-2 mb-4">
        {options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <CircleDot size={16} className="text-gray-500" />
            <input 
              value={opt}
              onChange={(e) => handleOptionChange(e.target.value, i)}
              placeholder={`Option ${i + 1}`}
              maxLength={150}
              className="flex-1 bg-gray-800 rounded-lg p-2 text-sm border border-gray-700 focus:border-blue-500 outline-none"
            />
            {options.length > 2 && (
              <button onClick={() => setOptions(options.filter((_, idx) => idx !== i))} className="text-red-400 p-1">
                <X size={16} />
              </button>
            )}
          </div>
        ))}
      </div>

      <button onClick={addOption} className="text-blue-400 text-sm flex items-center gap-1 mb-4">
        <Plus size={16} /> Add Option
      </button>

      <div className="flex gap-2 mb-6 flex-wrap">
        {durations.map(d => (
          <button 
            key={d.value}
            onClick={() => setDuration(d.value)}
            className={`px-3 py-1 rounded-full text-xs font-medium border ${duration === d.value ? 'bg-blue-600 border-blue-600' : 'border-gray-600 text-gray-400'}`}
          >
            {d.label}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <button onClick={onClose} className="flex-1 py-2 bg-gray-700 rounded-lg">Cancel</button>
        <button onClick={handleSend} className="flex-1 py-2 bg-blue-600 rounded-lg font-bold">Send Poll</button>
      </div>
    </div>
  );
};

// Poll Message View
const PollView = ({ poll, onVote, fromSelf }) => {
  return (
    <div className="min-w-[220px]">
      <p className="font-bold text-sm mb-2">{poll.question}</p>
      <div className="space-y-2">
        {poll.options.map((opt, i) => {
          const percentage = poll.totalVotes > 0 ? Math.round((Object.values(poll.voters).filter(v => v === i).length / poll.totalVotes) * 100) : 0;
          return (
            <button 
              key={i} 
              onClick={() => !fromSelf && onVote(i)}
              className="relative w-full text-left bg-gray-900/40 rounded-lg p-2 overflow-hidden border border-gray-700/50 group"
            >
              <div className="absolute inset-0 bg-blue-600/30 transition-all" style={{ width: `${percentage}%` }}></div>
              <div className="relative flex justify-between z-10 text-xs">
                <span>{opt}</span>
                <span>{percentage}%</span>
              </div>
            </button>
          );
        })}
      </div>
      <p className="text-[10px] text-gray-400 mt-2">{poll.totalVotes} votes • Ends in {poll.duration}</p>
    </div>
  );
};

// Chat Settings Modal
const ChatSettingsModal = ({ chat, onClose, currentUser }) => {
  const isGroup = chat.type === 'group';
  const [selectedUsers, setSelectedUsers] = useState([]);

  const toggleUserSelect = (userId) => {
    if (selectedUsers.includes(userId)) {
      setSelectedUsers(selectedUsers.filter(id => id !== userId));
    } else {
      setSelectedUsers([...selectedUsers, userId]);
    }
  };

  const handleLeaveGroup = () => {
    if (window.confirm("Are you sure you want to leave this group?")) {
      console.log("Leaving group...");
      // Logic to remove user from group
      onClose();
    }
  };

  const handleBlockSelected = () => {
    if (selectedUsers.length === 0) return;
    if (window.confirm(`Block ${selectedUsers.length} user(s)?`)) {
      console.log("Blocking users:", selectedUsers);
      // Logic to block users
      setSelectedUsers([]);
    }
  };

  const handleDeleteChat = () => {
    if (window.confirm("Delete this chat for you? This cannot be undone.")) {
      console.log("Deleting chat...");
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4">
      <div className="bg-gray-900 rounded-2xl w-full max-w-md text-white overflow-hidden shadow-2xl border border-gray-800">
        {/* Header */}
        <div className="relative h-24 bg-gradient-to-b from-blue-600/40 to-transparent flex items-center justify-center">
          <img src={chat.avatar} className="w-16 h-16 rounded-full border-4 border-gray-900 absolute -bottom-8 shadow-xl object-cover" />
        </div>
        <div className="pt-10 pb-4 text-center border-b border-gray-800">
          <h2 className="text-xl font-bold">{chat.name}</h2>
          <p className="text-xs text-gray-400 mt-1">
            {isGroup ? `${chat.participants?.length || 0} members` : 'Private Chat'}
          </p>
        </div>

        <div className="p-4 space-y-4">
          {isGroup ? (
            <>
              {/* Participants List for Group */}
              <div className="max-h-48 overflow-y-auto space-y-2">
                <h3 className="text-xs font-bold text-gray-500 uppercase">Participants</h3>
                {chat.participants?.map(p => (
                  <div 
                    key={p.id} 
                    onClick={() => p.id !== currentUser.id && toggleUserSelect(p.id)}
                    className={`flex items-center justify-between p-2 rounded-lg transition cursor-pointer ${selectedUsers.includes(p.id) ? 'bg-red-500/20' : 'hover:bg-gray-800'}`}
                  >
                    <div className="flex items-center gap-3">
                      <img src={p.avatar} className="w-8 h-8 rounded-full object-cover" />
                      <span className="text-sm font-medium">{p.name}</span>
                    </div>
                    {selectedUsers.includes(p.id) && <Ban size={16} className="text-red-400" />}
                  </div>
                ))}
              </div>

              {selectedUsers.length > 0 && (
                <button onClick={handleBlockSelected} className="w-full py-2 bg-red-600/20 text-red-400 rounded-lg text-sm font-bold flex items-center justify-center gap-2">
                  <Ban size={16} /> Block Selected ({selectedUsers.length})
                </button>
              )}

              <button onClick={handleLeaveGroup} className="w-full py-2 bg-gray-800 text-white rounded-lg text-sm font-bold flex items-center justify-center gap-2 hover:bg-gray-700">
                <LogOut size={16} /> Leave Group
              </button>
            </>
          ) : (
            <>
              {/* DM Options */}
              <button onClick={handleDeleteChat} className="w-full py-2 bg-red-600/20 text-red-400 rounded-lg text-sm font-bold flex items-center justify-center gap-2">
                <Trash2 size={16} /> Delete Chat
              </button>
              <button onClick={() => { alert("User Blocked"); onClose(); }} className="w-full py-2 bg-gray-800 text-white rounded-lg text-sm font-bold flex items-center justify-center gap-2 hover:bg-gray-700">
                <Ban size={16} /> Block User
              </button>
            </>
          )}
          
          <button onClick={onClose} className="w-full py-2 bg-gray-700/50 rounded-lg text-gray-300 text-sm">Close</button>
        </div>
      </div>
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

  // Determine chat type
  const isGroup = chat?.type === 'group';

  // State
  const [messages, setMessages] = useState(chat?.messages || []);
  const [newMessage, setNewMessage] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  
  // Modals
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showPollCreator, setShowPollCreator] = useState(false);
  
  // Media Specifics
  const [mediaTab, setMediaTab] = useState("camera"); // 'camera' | 'gallery' | 'poll'
  const [capturedImage, setCapturedImage] = useState(null);
  
  // Recording States
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);

  // Call Modal State
  const [activeCall, setActiveCall] = useState(null);

  // Interaction State (Simulated for UI)
  const [isTyping, setIsTyping] = useState(false);
  const [viewingUsers, setViewingUsers] = useState([]);

  // Effects
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Simulate typing and viewing presence for UI Demo
  useEffect(() => {
    const t = setTimeout(() => {
      if (Math.random() > 0.7) setIsTyping(prev => !prev);
    }, 5000);

    // Simulate active viewers (Snapchat bubble)
    if (chat) {
      // Filter out current user
      const others = (chat.participants || [chat]).filter(p => p.id !== currentUser?.id);
      if (others.length > 0 && Math.random() > 0.5) {
        setViewingUsers([others[0]]); // Show one random active user
      }
    }

    return () => clearTimeout(t);
  }, [chat, currentUser]);

  // ... (Media Support & Recording logic unchanged for brevity) ...
  const hasMediaSupport = () => typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
  
  useEffect(() => {
    let interval;
    if (isRecordingVideo) interval = setInterval(() => setRecordingDuration((p) => p + 100), 100);
    return () => clearInterval(interval);
  }, [isRecordingVideo]);

  // --- Handlers ---

  const sendMessage = (type, content, extraData = null) => {
    if (!content && type === "text") return;

    const tempMsg = {
      id: Date.now(),
      fromSelf: true,
      type,
      content,
      timestamp: new Date().toISOString(),
      status: "sent", // sent, delivered, seen
      ...extraData
    };

    setMessages((prev) => [...prev, tempMsg]);
    
    // Reset UI
    setCapturedImage(null);
    setNewMessage("");
    setShowMediaModal(false);
    setShowGifPicker(false);
    setShowPollCreator(false);
    
    // Simulate "Seen" logic after a delay
    if (Math.random() > 0.5) {
      setTimeout(() => {
        setMessages(prev => prev.map(m => m.id === tempMsg.id ? {...m, status: 'seen'} : m));
      }, 2000);
    }
  };

  const handleGifSelect = (gif) => {
    const url = gif.media && gif.media[0] && (gif.media[0].tinygif?.url || gif.media[0].gif?.url) || gif.url;
    if (url) sendMessage("gif", url);
  };

  const handleCreatePoll = (pollData) => {
    sendMessage("poll", "New Poll", { poll: pollData });
  };

  const handleVote = (msgId, optionIndex) => {
    setMessages(prev => prev.map(msg => {
      if (msg.id === msgId && msg.type === 'poll') {
        const newPoll = { ...msg.poll };
        // Simple vote logic (allowing revoting for demo)
        if (!newPoll.voters[currentUser.id]) newPoll.totalVotes++;
        newPoll.voters[currentUser.id] = optionIndex;
        return { ...msg, poll: newPoll };
      }
      return msg;
    }));
  };

  // ... (Camera & Gallery Logic unchanged) ...
  const startCamera = async () => {
    if (!hasMediaSupport()) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) { console.error("Camera error", err); }
  };

  const stopCamera = () => {
    if (streamRef.current) { streamRef.current.getTracks().forEach(track => track.stop()); streamRef.current = null; }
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
          sendMessage("video", URL.createObjectURL(blob));
          setIsRecordingVideo(false);
          stopCamera();
          setShowMediaModal(false);
        };
        mediaRecorderRef.current.start();
      }
    }, 300);
    return timer;
  };

  const handleCameraPressEnd = (timerId) => {
    clearTimeout(timerId);
    if (isRecordingVideo) mediaRecorderRef.current?.stop();
    else takePhoto();
  };

  const handleFilePick = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setCapturedImage(URL.createObjectURL(file));
  };

  const handleSendMedia = () => {
    if (!capturedImage) return;
    // Simplified logic for demo
    sendMessage(isRecordingVideo ? "video" : "image", capturedImage);
  };

  const toggleAudioRecording = async () => {
    if (!hasMediaSupport()) return;
    if (isRecordingAudio) {
      if (audioRecorderRef.current) audioRecorderRef.current.stop();
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        audioRecorderRef.current = recorder;
        const chunks = [];
        recorder.ondataavailable = (e) => chunks.push(e.data);
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: "audio/webm" });
          sendMessage("voice", URL.createObjectURL(blob));
          stream.getTracks().forEach(t => t.stop());
          setIsRecordingAudio(false);
        };
        recorder.start();
        setIsRecordingAudio(true);
      } catch (err) { console.error("Mic error", err); }
    }
  };

  if (!chat) return <div className="text-white p-4">Loading chat...</div>;

  return (
    <div className="flex-1 flex flex-col bg-gray-950 h-full relative font-sans">
      
      {/* --- HEADER --- */}
      <header className="h-16 bg-gray-900/90 backdrop-blur-md border-b border-white/10 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setShowSettingsModal(true)}>
          <button className="p-2 -ml-2 text-gray-400 hover:text-white md:hidden">
            <X size={24} />
          </button>
          <div className="relative">
            <img src={chat.avatar} className="w-10 h-10 rounded-full object-cover border border-white/20" alt={chat.name} />
            {!isGroup && <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-gray-900 ${chat.isOnline ? "bg-green-500" : "bg-gray-500"}`} />}
            {isGroup && <span className="absolute -bottom-1 -right-1 bg-gray-700 rounded-full p-0.5"><Users size={12} className="text-gray-300"/></span>}
          </div>
          <div>
            <h2 className="text-base font-bold text-white leading-tight">{chat.name}</h2>
            <p className="text-[11px] text-gray-400">
              {isTyping ? "typing..." : (isGroup ? "Tap for group info" : (chat.isOnline ? "Active now" : "Last seen recently"))}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button onClick={() => handleStartCall("audio")} className="p-2.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition"><Phone size={22} /></button>
          <button onClick={() => handleStartCall("video")} className="p-2.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition"><Video size={22} /></button>
          <button onClick={() => setShowSettingsModal(true)} className="p-2.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition"><Info size={22} /></button>
        </div>
      </header>

      {/* --- MESSAGES AREA --- */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth relative">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-gray-600 text-sm gap-2">
            <MessageSquare size={48} className="opacity-50" />
            <span>No messages yet.</span>
          </div>
        )}
        
        {isTyping && <TypingIndicator />}

        {messages.map((msg, idx) => (
          <div key={msg.id || idx} className={`flex ${msg.fromSelf ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[75%] p-3 rounded-2xl shadow-sm ${msg.fromSelf ? "bg-blue-600 text-white rounded-br-sm" : "bg-gray-800 text-gray-100 rounded-bl-sm"}`}>
              
              {msg.type === "text" && <p className="text-sm leading-relaxed break-words">{msg.content}</p>}
              
              {(msg.type === "image" || msg.type === "gif") && (
                <img src={msg.content} className="rounded-lg max-w-full" alt="sent" />
              )}
              
              {msg.type === "video" && (
                <video src={msg.content} controls className="rounded-lg max-w-full" />
              )}
              
              {msg.type === "voice" && (
                <audio src={msg.content} controls className="w-40 h-8" />
              )}

              {msg.type === "poll" && <PollView poll={msg.poll} onVote={(idx) => handleVote(msg.id, idx)} fromSelf={msg.fromSelf} />}

              <div className="flex items-center justify-end gap-1 mt-1">
                <span className="text-[10px] opacity-70">
                  {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                </span>
                {msg.fromSelf && (
                  <span className="text-[10px] flex items-center">
                    {msg.status === 'seen' 
                      ? <CheckCheck size={12} className="text-blue-300" /> 
                      : <CheckCheck size={12} className="opacity-70" />
                    }
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
        
        {/* Active User Bubble (Snapchat style) */}
        <ActiveUserBubble users={viewingUsers} />
      </div>

      {/* --- INPUT AREA --- */}
      <div className="p-3 bg-gray-900 border-t border-white/10 pb-safe relative z-20">
        {showEmoji && <SimpleEmojiPicker onSelect={(e) => setNewMessage(p => p + e)} onClose={() => setShowEmoji(false)} />}

        <div className="flex items-end gap-2">
          <button
            onClick={() => { setShowMediaModal(true); setMediaTab("camera"); startCamera(); }}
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
            <button onClick={() => setShowGifPicker(true)} className="text-gray-400 hover:text-purple-400 ml-2 transition"><Film size={20} /></button>
            <button onClick={() => setShowEmoji(!showEmoji)} className="text-gray-400 hover:text-yellow-400 ml-2"><Smile size={20} /></button>
          </div>

          <button
            onClick={toggleAudioRecording}
            className={`p-3 rounded-full shrink-0 transition ${isRecordingAudio ? "bg-red-500 text-white animate-pulse" : "bg-gray-800 text-gray-400 hover:text-blue-400"}`}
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
      {showGifPicker && <div className="fixed inset-0 z-[60]"><GifPicker onSelect={handleGifSelect} onClose={() => setShowGifPicker(false)} /></div>}

      {/* --- MEDIA MODAL (Camera + Gallery + Poll) --- */}
      {showMediaModal && (
        <div className="absolute inset-0 bg-black z-[60] flex flex-col">
          <div className="h-16 flex items-center justify-between px-4 bg-gray-900 z-10 border-b border-gray-800">
            <button onClick={() => { setShowMediaModal(false); stopCamera(); }} className="text-white p-2"><X size={24} /></button>
            
            <div className="flex bg-gray-800 rounded-lg p-1">
              {['camera', 'gallery', ...(isGroup ? ['poll'] : [])].map(tab => (
                <button 
                  key={tab}
                  onClick={() => { setMediaTab(tab); if(tab !== 'camera') stopCamera(); }}
                  className={`px-4 py-1.5 rounded-md text-xs font-bold capitalize transition ${mediaTab === tab ? "bg-blue-600 text-white" : "text-gray-400"}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {mediaTab !== 'poll' && (
              <button onClick={handleSendMedia} disabled={!capturedImage} className="text-blue-400 font-bold disabled:opacity-50">Send</button>
            )}
            {mediaTab === 'poll' && <div />}
          </div>

          <div className="flex-1 relative bg-black flex items-center justify-center">
            {/* Camera View */}
            {mediaTab === "camera" && (
              <>
                {!capturedImage ? (
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                ) : (
                  <img src={capturedImage} className="max-w-full max-h-full" alt="Preview" />
                )}
                <div className="absolute bottom-8 left-0 right-0 flex justify-center z-20">
                  <button
                    onMouseDown={() => window.camTimer = handleCameraPressStart()}
                    onMouseUp={() => handleCameraPressEnd(window.camTimer)}
                    onTouchStart={() => window.camTimer = handleCameraPressStart()}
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
                <input type="file" accept="image/*,video/*" onChange={handleFilePick} className="hidden" id="media-picker" />
                {!capturedImage ? (
                  <label htmlFor="media-picker" className="flex flex-col items-center cursor-pointer text-gray-400 hover:text-white">
                    <ImageIcon size={64} />
                    <span className="mt-4 font-medium">Tap to select Photo or Video</span>
                  </label>
                ) : (
                  <div className="relative flex flex-col items-center">
                    <MediaPreview media={{ url: capturedImage, type: 'image' }} />
                    <button onClick={() => setCapturedImage(null)} className="mt-4 px-4 py-2 bg-gray-800 rounded-full text-white text-sm">Retake</button>
                  </div>
                )}
              </div>
            )}

            {/* Poll View */}
            {mediaTab === "poll" && (
              <div className="w-full p-4">
                <PollCreator onSend={handleCreatePoll} onClose={() => setShowMediaModal(false)} groupId={chat.id} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- SETTINGS MODAL --- */}
      {showSettingsModal && (
        <ChatSettingsModal 
          chat={chat} 
          currentUser={currentUser} 
          onClose={() => setShowSettingsModal(false)} 
        />
      )}

      {/* --- CALL MODAL --- */}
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
