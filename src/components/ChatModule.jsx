import React, { useState, useEffect, useRef, useCallback } from "react";
import { io } from "socket.io-client";
import {
  X, Phone, Video, Square, Send, Mic, Camera, Smile, Image as ImageIcon,
  Info, VideoOff, MicOff, MessageSquare, Film, Check, CheckCheck,
  UserPlus, LogOut, Ban, Trash2, BarChart2, Plus, CircleDot, Users,
  Search, CornerUpLeft, Share, Pin, Edit2, Reply, MoreVertical,
  ChevronLeft, CheckCircle2, Camera as ScreenshotIcon, AlertTriangle,
  Play, Pause
} from "lucide-react";

import CallModal from "./CallModal";
import { MediaPreview } from "./GalleryPicker";
import GifPicker from "./GifPicker";
import { BACKEND } from "../utils/api";

// ==========================================
// SUB-COMPONENTS
// ==========================================

const EliteAlertBanner = ({ alert, onDismiss }) => {
  if (!alert) return null;
  return (
    <div className="absolute top-20 left-4 right-4 z-40 bg-gradient-to-r from-red-500 to-pink-600 text-white p-4 rounded-2xl shadow-2xl animate-slide-down flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="bg-white/20 p-2 rounded-full"><ScreenshotIcon size={18} /></div>
        <div>
          <h4 className="font-bold text-sm">Security Alert</h4>
          <p className="text-xs opacity-90">{alert.message || "Someone took a screenshot."}</p>
        </div>
      </div>
      <button onClick={onDismiss} className="bg-white/20 hover:bg-white/30 p-1 rounded-full transition"><X size={14} /></button>
    </div>
  );
};

const SuspensionBanner = ({ restrictions, onDismiss }) => {
  if (!restrictions.suspendedUntil && !restrictions.isBanned) return null;
  const isPerm = restrictions.isBanned || restrictions.suspendedUntil === "Permanent";
  const isMaxPunishment = restrictions.warningCount >= 5;
  const durationText = isPerm ? "Permanent" : (isMaxPunishment ? "10 Weeks" : "2 Weeks");
  return (
    <div className="absolute bottom-24 left-4 right-4 z-40 bg-[#18181b] border border-red-500/50 p-4 rounded-2xl shadow-2xl animate-fade-in">
      <div className="flex items-start gap-3">
        <div className="bg-red-500/20 p-2 rounded-full text-red-500 shrink-0 mt-0.5"><Ban size={18} /></div>
        <div className="flex-1">
          <h4 className="font-bold text-red-400 text-sm">{isPerm ? "Account Banned" : "Messaging Suspended"}</h4>
          <p className="text-xs text-gray-400 mt-1 leading-relaxed">
            {isPerm ? "You have been permanently banned." : `Suspended for ${durationText}. (${restrictions.warningCount}/5 Warnings)`}
          </p>
        </div>
        <button onClick={onDismiss} className="text-gray-500 hover:text-white"><X size={16} /></button>
      </div>
    </div>
  );
};

const SimpleEmojiPicker = ({ onSelect, onClose }) => {
  const emojis = ['😀','😂','😍','🥰','😎','🤔','👍','👎','🔥','❤️','🎉','✨','💯','👀','🙏','💪','😭','😡','🤯','🥳','😴','🤒','🤢','👻','💩'];
  return (
    <div className="absolute bottom-24 left-4 bg-[#18181b]/90 backdrop-blur-xl border border-white/10 p-4 rounded-[2rem] shadow-2xl grid grid-cols-6 gap-2 z-50 animate-fade-in w-72">
      {emojis.map((e, i) => (
        <button key={i} onClick={() => { onSelect(e); onClose(); }} className="text-3xl p-2 rounded-full hover:bg-white/10 transition active:scale-90">{e}</button>
      ))}
    </div>
  );
};

const TypingIndicator = () => (
  <div className="flex justify-start px-4 pb-4">
    <div className="bg-[#27272a] rounded-[2rem] px-5 py-3 flex items-center gap-1.5 shadow-sm border border-white/5">
      <span className="w-2 h-2 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></span>
      <span className="w-2 h-2 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
      <span className="w-2 h-2 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
    </div>
  </div>
);

// ==========================================
// NEW: VoiceMessagePlayer Component
// ==========================================
const VoiceMessagePlayer = ({ src, fromSelf }) => {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [waveform, setWaveform] = useState([]);
  const [isLoadingWave, setIsLoadingWave] = useState(true);

  // Generate waveform from audio data
  useEffect(() => {
    let cancelled = false;
    const generateWaveform = async () => {
      try {
        const response = await fetch(src);
        const arrayBuffer = await response.arrayBuffer();
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        if (cancelled) return;
        const channelData = audioBuffer.getChannelData(0);
        const numBars = 38;
        const blockSize = Math.floor(channelData.length / numBars);
        const bars = [];
        for (let i = 0; i < numBars; i++) {
          let sum = 0;
          for (let j = 0; j < blockSize; j++) {
            sum += Math.abs(channelData[i * blockSize + j]);
          }
          bars.push(sum / blockSize);
        }
        const max = Math.max(...bars);
        setWaveform(bars.map(b => Math.max(0.12, b / max)));
      } catch (e) {
        // CORS or decode error → simulated waveform
        if (!cancelled) {
          setWaveform(Array.from({ length: 38 }, () => Math.random() * 0.65 + 0.2));
        }
      } finally {
        if (!cancelled) setIsLoadingWave(false);
      }
    };
    if (src) generateWaveform();
    return () => { cancelled = true; };
  }, [src]);

  const togglePlay = useCallback(() => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
  }, [isPlaying]);

  const handleTimeUpdate = useCallback(() => {
    if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    if (audioRef.current && audioRef.current.duration && isFinite(audioRef.current.duration)) {
      setDuration(audioRef.current.duration);
    }
  }, []);

  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    setCurrentTime(0);
  }, []);

  const handleWaveformClick = useCallback((index) => {
    if (audioRef.current && duration > 0) {
      const seekTime = (index / waveform.length) * duration;
      audioRef.current.currentTime = seekTime;
      setCurrentTime(seekTime);
      if (!isPlaying) {
        audioRef.current.play().catch(() => {});
        setIsPlaying(true);
      }
    }
  }, [duration, waveform.length, isPlaying]);

  const formatTime = (seconds) => {
    if (!seconds || !isFinite(seconds)) return "0:00";
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const progress = duration > 0 ? currentTime / duration : 0;
  const playedBars = Math.floor(progress * waveform.length);

  return (
    <div className="flex items-center gap-3 min-w-[200px] max-w-[280px]">
      <audio
        ref={audioRef}
        src={src}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
        preload="metadata"
      />
      <button
        onClick={togglePlay}
        className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center shrink-0 transition active:scale-90"
      >
        {isPlaying ? <Pause size={16} className="text-white" fill="white" /> : <Play size={16} className="text-white ml-0.5" fill="white" />}
      </button>
      <div className="flex items-center gap-[2px] flex-1 h-9 cursor-pointer" onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const ratio = x / rect.width;
        const barIndex = Math.floor(ratio * waveform.length);
        handleWaveformClick(barIndex);
      }}>
        {isLoadingWave ? (
          Array.from({ length: 38 }).map((_, i) => (
            <div key={i} className="w-[3px] rounded-full bg-white/20 animate-pulse" style={{ height: '35%' }} />
          ))
        ) : (
          waveform.map((height, i) => (
            <div
              key={i}
              className={`w-[3px] rounded-full transition-colors duration-150 ${
                i < playedBars
                  ? (fromSelf ? 'bg-white' : 'bg-blue-400')
                  : (fromSelf ? 'bg-white/40' : 'bg-white/25')
              }`}
              style={{ height: `${Math.max(12, height * 100)}%` }}
            />
          ))
        )}
      </div>
      <span className="text-[11px] text-white/60 shrink-0 min-w-[32px] text-right tabular-nums">
        {isPlaying ? formatTime(currentTime) : formatTime(duration)}
      </span>
    </div>
  );
};

const PollCreator = ({ onSend, onClose }) => {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [duration, setDuration] = useState("24h");
  const durations = [{ label: "5m", value: "5m" }, { label: "1h", value: "1h" }, { label: "24h", value: "24h" }];
  const handleOptionChange = (val, idx) => { const o = [...options]; o[idx] = val; setOptions(o); };
  const addOption = () => options.length < 10 && setOptions([...options, ""]);
  const handleSend = () => {
    if (!question.trim() || options.filter(o => o.trim()).length < 2) return;
    onSend({ question, options: options.filter(o => o.trim()), duration, voters: {}, totalVotes: 0 });
    onClose();
  };
  return (
    <div className="p-6 bg-[#18181b]/90 backdrop-blur-xl border border-white/10 rounded-[2.5rem] max-w-md w-full mx-auto text-white shadow-2xl animate-scale-in">
      <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600"><BarChart2 size={20} /> Create Poll</h3>
      <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask a question..." className="w-full bg-[#09090b] rounded-[1.5rem] p-4 mb-4 border border-white/10 focus:border-purple-500 outline-none text-white placeholder-white/20" />
      <div className="space-y-3 mb-6">
        {options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <CircleDot size={14} className="text-white/40" />
            <input value={opt} onChange={(e) => handleOptionChange(e.target.value, i)} placeholder={`Option ${i + 1}`} maxLength={150} className="flex-1 bg-[#09090b] rounded-[1rem] p-3 text-sm border border-white/10 focus:border-purple-500 outline-none text-white" />
            {options.length > 2 && <button onClick={() => setOptions(options.filter((_, idx) => idx !== i))} className="text-red-400 p-2 hover:bg-red-500/10 rounded-full transition"><X size={14} /></button>}
          </div>
        ))}
      </div>
      <button onClick={addOption} className="text-purple-400 text-sm flex items-center gap-2 mb-6 hover:text-purple-300"><Plus size={16} /> Add Option</button>
      <div className="flex gap-2 mb-8 flex-wrap">
        {durations.map(d => (
          <button key={d.value} onClick={() => setDuration(d.value)} className={`px-5 py-2 rounded-full text-xs font-bold border transition-all ${duration === d.value ? 'bg-gradient-to-r from-purple-600 to-pink-600 border-transparent text-white' : 'border-white/10 text-white/50 hover:border-white/30'}`}>{d.label}</button>
        ))}
      </div>
      <div className="flex gap-3">
        <button onClick={onClose} className="flex-1 py-3.5 bg-[#27272a] rounded-[1.5rem] hover:bg-[#3f3f46] font-semibold text-white/70">Cancel</button>
        <button onClick={handleSend} className="flex-1 py-3.5 bg-gradient-to-r from-purple-600 to-pink-600 rounded-[1.5rem] text-white font-bold shadow-lg shadow-purple-500/20">Send Poll</button>
      </div>
    </div>
  );
};

const PollView = ({ poll, onVote, fromSelf }) => (
  <div className="min-w-[240px]">
    <p className="font-bold text-sm mb-3">{poll.question}</p>
    <div className="space-y-2">
      {poll.options.map((opt, i) => {
        const voteCount = Object.values(poll.voters).filter(v => v === i).length;
        const percentage = poll.totalVotes > 0 ? Math.round((voteCount / poll.totalVotes) * 100) : 0;
        return (
          <button key={i} onClick={() => !fromSelf && onVote(i)} className={`relative w-full text-left bg-[#09090b]/50 rounded-xl p-3 overflow-hidden border border-white/5 ${!fromSelf ? 'cursor-pointer' : 'cursor-default'}`}>
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 transition-all duration-500 opacity-20" style={{ width: `${percentage}%` }}></div>
            <div className="relative flex justify-between z-10 text-xs font-medium"><span>{opt}</span><span className="text-white/60">{percentage}%</span></div>
          </button>
        );
      })}
    </div>
    <p className="text-[10px] text-white/30 mt-3 flex items-center gap-1"><BarChart2 size={12} /> {poll.totalVotes} votes • {poll.duration}</p>
  </div>
);

const ForwardModal = ({ onClose, message, contacts = [] }) => {
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const filteredContacts = contacts.filter(c => (c.name || "").toLowerCase().includes(searchTerm.toLowerCase()));
  const toggleUser = (userId) => setSelectedUsers(prev => prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]);
  return (
    <div className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center animate-fade-in">
      <div className="bg-[#18181b] w-full sm:max-w-md h-[80vh] sm:h-auto sm:max-h-[85vh] rounded-t-[2.5rem] sm:rounded-[2.5rem] border border-white/10 flex flex-col shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between p-5 border-b border-white/5 shrink-0">
          <h2 className="text-xl font-bold text-white">Forward to...</h2>
          <button onClick={onClose} className="bg-white/5 p-2 rounded-full hover:bg-white/10 text-white"><X size={20} /></button>
        </div>
        <div className="p-4 shrink-0">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={18} />
            <input type="text" placeholder="Search friends..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full bg-[#09090b] rounded-full py-3 pl-12 pr-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-purple-500 placeholder-white/30" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          {filteredContacts.map(contact => (
            <div key={contact.id} onClick={() => toggleUser(contact.id)} className={`flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all ${selectedUsers.includes(contact.id) ? 'bg-purple-500/10 border border-purple-500/50' : 'hover:bg-white/5 border border-transparent'}`}>
              <div className="flex items-center gap-3">
                <img src={contact.avatar} className="w-12 h-12 rounded-full object-cover" alt="" />
                <span className="font-medium text-white">{contact.name}</span>
              </div>
              {selectedUsers.includes(contact.id) ? <div className="bg-gradient-to-tr from-purple-600 to-pink-600 rounded-full p-1"><CheckCircle2 className="text-white" size={20} /></div> : <div className="w-6 h-6 rounded-full border border-white/20" />}
            </div>
          ))}
        </div>
        <div className="p-5 border-t border-white/5 shrink-0 bg-[#18181b] rounded-b-[2.5rem]">
          <button onClick={() => { if (selectedUsers.length) onClose(); }} disabled={selectedUsers.length === 0} className={`w-full py-4 rounded-full font-bold transition-all ${selectedUsers.length > 0 ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/25' : 'bg-[#27272a] text-white/40 cursor-not-allowed'}`}>
            Send to {selectedUsers.length} chats
          </button>
        </div>
      </div>
    </div>
  );
};

const MessageActionMenu = ({ message, isGroup, position, onClose, onReact, onDelete, onEdit, onForward, onPin, onReply, onScreenshot }) => {
  const isOwn = message?.fromSelf;
  const quickReactions = ['❤️', '🔥', '😂', '😮', '😢', '😡'];
  return (
    <div className="bg-[#27272a]/90 backdrop-blur-xl border border-white/10 p-2 rounded-2xl shadow-2xl animate-scale-in flex flex-col gap-1 min-w-[200px]" style={{ position: 'fixed', top: position.y, left: position.x, zIndex: 100 }}>
      <div className="flex justify-between border-b border-white/5 pb-2 mb-1 px-1">
        {quickReactions.map(emoji => <button key={emoji} onClick={() => onReact(emoji)} className="text-2xl hover:scale-125 transition p-1.5 active:scale-90 rounded-full hover:bg-white/5">{emoji}</button>)}
      </div>
      <div className="flex flex-col">
        <button onClick={() => { onClose(); onReply(); }} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 text-white text-sm font-medium"><Reply size={18} className="text-blue-400" /> Reply</button>
        {!isOwn && <button onClick={() => { onClose(); onScreenshot(); }} className="flex items-center gap-3 p-3 rounded-xl hover:bg-red-500/10 text-red-400 text-sm font-medium"><ScreenshotIcon size={18} /> Screenshot (Notify)</button>}
        {isGroup && <button onClick={() => { onClose(); onPin(); }} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 text-white text-sm font-medium"><Pin size={18} className="text-yellow-400" /> {message?.isPinned ? 'Unpin' : 'Pin'}</button>}
        <button onClick={() => { onClose(); onForward(); }} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 text-white text-sm font-medium"><Share size={18} className="text-green-400" /> Forward</button>
        {isOwn && (
          <>
            <button onClick={() => { onClose(); onEdit(); }} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 text-white text-sm font-medium"><Edit2 size={18} className="text-purple-400" /> Edit</button>
            <button onClick={() => { onClose(); onDelete(); }} className="flex items-center gap-3 p-3 rounded-xl hover:bg-red-500/10 text-red-400 text-sm font-medium"><Trash2 size={18} /> Delete</button>
          </>
        )}
      </div>
    </div>
  );
};

const ChatSettingsModal = ({ chat, onClose }) => {
  const isGroup = chat?.type === 'group';
  const participants = chat?.participants || [];
  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-[#18181b] w-full max-w-md text-white overflow-hidden shadow-2xl border border-white/10 animate-slide-up rounded-[2.5rem]">
        <div className="relative h-40 bg-gradient-to-b from-[#27272a] to-[#18181b] flex flex-col items-center justify-center pt-6">
          <div className="relative">
            <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500">
              <img src={chat?.avatar || `https://ui-avatars.com/api/?name=${chat?.name || 'Chat'}`} className="w-full h-full rounded-full border-4 border-[#18181b] object-cover" alt="" />
            </div>
          </div>
        </div>
        <div className="pt-4 pb-6 text-center border-b border-white/5">
          <h2 className="text-2xl font-bold">{chat?.name || "Chat"}</h2>
          <p className="text-xs text-white/50 mt-1">{isGroup ? `${participants.length} members` : 'Active now'}</p>
        </div>
        <div className="p-6 space-y-4">
          <button onClick={onClose} className="w-full py-3 bg-[#27272a] rounded-2xl text-white/50 text-sm font-medium hover:bg-[#3f3f46] transition">Close</button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// MAIN CHAT MODULE
// ==========================================

const MAX_RECORDING_MS = 5 * 60 * 1000; // 5 minutes max

const ChatModule = ({ 
  chatId: propChatId, 
  chatName: propChatName,
  chatAvatar: propChatAvatar,
  chatType: propChatType,
  onBack
}) => {
  const messagesEndRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);          // NEW: store chunks separately
  const audioStreamRef = useRef(null);         // NEW: keep stream ref for cleanup
  const camTimerRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const messageRefs = useRef({});
  const socketRef = useRef(null);
  const audioRecordingStartRef = useRef(null);  // NEW
  const audioRecordingIntervalRef = useRef(null); // NEW
  const autoStopTimeoutRef = useRef(null);       // NEW

  const [contextMenu, setContextMenu] = useState({ visible: false, messageId: null, x: 0, y: 0 });
  const [replyingTo, setReplyingTo] = useState(null);
  const [messageToForward, setMessageToForward] = useState(null);
  const [activeCall, setActiveCall] = useState(null);

  const [currentUser, setCurrentUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [eliteAlert, setEliteAlert] = useState(null);

  const [newMessage, setNewMessage] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const [showMediaCamera, setShowMediaCamera] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showPollCreator, setShowPollCreator] = useState(false);
  const [showForwardModal, setShowForwardModal] = useState(false);
  const [contacts, setContacts] = useState([]);

  const [mediaTab, setMediaTab] = useState("camera");
  const [capturedImage, setCapturedImage] = useState(null);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [audioRecordingDuration, setAudioRecordingDuration] = useState(0); // NEW

  const [chatRestrictions, setChatRestrictions] = useState({
    canSendMedia: true,
    suspendedUntil: null,
    warningCount: 0,
    isBanned: false
  });
  const [isAgeRestricted, setIsAgeRestricted] = useState(false);

  const chat = {
    id: propChatId,
    name: propChatName || "Chat",
    avatar: propChatAvatar || `https://ui-avatars.com/api/?name=${propChatName || 'Chat'}`,
    type: propChatType || 'private',
    participants: []
  };

  // 1. Fetch Current User
  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem('authToken');
      if (!token) return;
      try {
        const res = await fetch(`${BACKEND}/api/users/me`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setCurrentUser(data.user);
          if (data.user?.status === 'banned') {
            setChatRestrictions(prev => ({ ...prev, isBanned: true, suspendedUntil: "Permanent" }));
          }
          if (data.user?.dob) {
            const age = getAge(data.user.dob);
            if (age < 18) setIsAgeRestricted(true);
          }
        }
      } catch (err) { console.error("Failed to fetch user", err); }
    };
    fetchUser();
  }, []);

  const getAge = (dob) => {
    if (!dob) return 99;
    const birthDate = new Date(dob);
    const ageDifMs = Date.now() - birthDate.getTime();
    return Math.abs(new Date(ageDifMs).getUTCFullYear() - 1970);
  };

  // 2. Socket
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token || !currentUser) return;
    const socket = io(BACKEND, { auth: { token }, transports: ['websocket'] });
    socketRef.current = socket;
    socket.on('connect', () => {
      if (propChatId) socket.emit('join-chat', propChatId);
      if (currentUser.id) socket.emit('join-room', `user-${currentUser.id}`);
    });
    socket.on('privacy_alert', (alertData) => {
      setEliteAlert(alertData);
      setTimeout(() => setEliteAlert(null), 5000);
    });
    socket.on('new-message', (msg) => {
      setMessages(prev => [...prev, { ...msg, fromSelf: msg.sender_id === currentUser.id }]);
    });
    return () => { socket.disconnect(); };
  }, [currentUser, propChatId]);

  // 3. Fetch Messages & Restrictions
  useEffect(() => {
    if (!propChatId || !currentUser) return;
    const fetchChatData = async () => {
      try {
        const token = localStorage.getItem('authToken');
        const msgRes = await fetch(`${BACKEND}/api/chats/${propChatId}/messages`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (msgRes.ok) {
          const data = await msgRes.json();
          const formatted = (data.messages || []).map(m => ({
            ...m,
            fromSelf: m.sender_id === currentUser?.id,
            reactions: m.reactions || {},
            status: 'seen'
          }));
          setMessages(formatted);
        }
        try {
          const res = await fetch(`${BACKEND}/api/chats/${propChatId}/restrictions`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
            const data = await res.json();
            if (data.suspendedUntil) {
              setChatRestrictions(prev => ({ ...prev, suspendedUntil: data.suspendedUntil, warningCount: data.warningCount || 0 }));
            }
          }
        } catch (e) { }
      } catch (err) {
        console.error("Failed to fetch chat data", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchChatData();
  }, [propChatId, currentUser]);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  useEffect(() => {
    let interval;
    if (isRecordingVideo) interval = setInterval(() => setRecordingDuration(p => p + 100), 100);
    return () => clearInterval(interval);
  }, [isRecordingVideo]);

  // NEW: Cleanup audio recording on unmount
  useEffect(() => {
    return () => {
      if (audioRecordingIntervalRef.current) clearInterval(audioRecordingIntervalRef.current);
      if (autoStopTimeoutRef.current) clearTimeout(autoStopTimeoutRef.current);
      if (audioStreamRef.current) audioStreamRef.current.getTracks().forEach(t => t.stop());
    };
  }, []);

  const hasMediaSupport = () => typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia;

  // NEW: Format milliseconds to M:SS
  const formatRecordingDuration = (ms) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // --- SEND TEXT/MEDIA MESSAGE (existing, unchanged) ---
  const sendMessage = async (type, content, extraData = null) => {
    const token = localStorage.getItem('authToken');
    if (!token) return;
    if (isAgeRestricted && type !== 'text') {
      alert("Media sharing is disabled in Minor-Safe mode.");
      return;
    }
    const tempMsg = {
      id: Date.now(),
      fromSelf: true,
      type, content: content || "",
      timestamp: new Date().toISOString(),
      status: "sent",
      reactions: {},
      ...extraData
    };
    if (replyingTo) { tempMsg.replyTo = replyingTo; setReplyingTo(null); }
    setMessages(p => [...p, tempMsg]);
    setCapturedImage(null);
    setNewMessage("");
    setShowMediaCamera(false);
    setShowGalleryModal(false);
    setShowGifPicker(false);
    setShowPollCreator(false);
    try {
      const res = await fetch(`${BACKEND}/api/chats/${propChatId}/messages`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: content,
          type: type === 'text' ? 'text' : 'media',
          media_url: (type !== 'text') ? content : null,
        })
      });
      if (!res.ok) {
        const data = await res.json();
        if (data.error?.includes("Restricted") || data.error?.includes("suspended") || data.error?.includes("Account")) {
          setChatRestrictions(prev => ({
            ...prev,
            suspendedUntil: data.until || "Permanent",
            warningCount: data.warningCount || 0,
            isBanned: data.isBanned
          }));
          alert("⛔ " + (data.action || data.error));
          setMessages(p => p.slice(0, -1));
          return;
        }
        if (data.error && data.action) {
          alert("⛔ WARNING: " + data.action);
          setMessages(p => p.slice(0, -1));
          return;
        }
        throw new Error(data.error || "Failed to send");
      }
    } catch (err) {
      console.error("Send failed", err);
      setMessages(p => p.slice(0, -1));
    }
  };

  // ==========================================
  // NEW: VOICE MESSAGE RECORDING & SENDING
  // ==========================================
  const startAudioRecording = async () => {
    if (!hasMediaSupport()) return;
    if (isAgeRestricted) {
      alert("Voice messages are disabled in Minor-Safe mode.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;

      const recorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/webm')
            ? 'audio/webm'
            : 'audio/ogg'
      });
      audioRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        // Cleanup interval & timeout
        if (audioRecordingIntervalRef.current) {
          clearInterval(audioRecordingIntervalRef.current);
          audioRecordingIntervalRef.current = null;
        }
        if (autoStopTimeoutRef.current) {
          clearTimeout(autoStopTimeoutRef.current);
          autoStopTimeoutRef.current = null;
        }

        const actualMime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: actualMime });
        
        // Stop mic stream
        if (audioStreamRef.current) {
          audioStreamRef.current.getTracks().forEach(t => t.stop());
          audioStreamRef.current = null;
        }

        setIsRecordingAudio(false);
        setAudioRecordingDuration(0);
        audioRecordingStartRef.current = null;

        // Don't send very short recordings (< 0.5s)
        if (blob.size < 1000) return;

        // Send the voice message
        sendVoiceMessage(blob, actualMime);
      };

      recorder.start(100); // collect data every 100ms
      setIsRecordingAudio(true);
      audioRecordingStartRef.current = Date.now();

      // Start duration counter
      audioRecordingIntervalRef.current = setInterval(() => {
        if (audioRecordingStartRef.current) {
          const elapsed = Date.now() - audioRecordingStartRef.current;
          setAudioRecordingDuration(elapsed);
          // Auto-stop at max duration
          if (elapsed >= MAX_RECORDING_MS) {
            stopAudioRecording();
          }
        }
      }, 100);

      // Safety auto-stop
      autoStopTimeoutRef.current = setTimeout(() => {
        stopAudioRecording();
      }, MAX_RECORDING_MS + 500);

    } catch (err) {
      console.error("Mic error", err);
      alert("Could not access microphone. Please allow microphone permissions.");
    }
  };

  const stopAudioRecording = () => {
    if (audioRecorderRef.current && audioRecorderRef.current.state !== 'inactive') {
      audioRecorderRef.current.stop();
    }
  };

  const cancelAudioRecording = () => {
    // Stop the recorder without sending
    if (audioRecorderRef.current) {
      // Remove the onstop handler so it doesn't send
      audioRecorderRef.current.onstop = null;
      if (audioRecorderRef.current.state !== 'inactive') {
        audioRecorderRef.current.stop();
      }
      audioRecorderRef.current = null;
    }
    audioChunksRef.current = [];

    // Cleanup
    if (audioRecordingIntervalRef.current) {
      clearInterval(audioRecordingIntervalRef.current);
      audioRecordingIntervalRef.current = null;
    }
    if (autoStopTimeoutRef.current) {
      clearTimeout(autoStopTimeoutRef.current);
      autoStopTimeoutRef.current = null;
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach(t => t.stop());
      audioStreamRef.current = null;
    }

    setIsRecordingAudio(false);
    setAudioRecordingDuration(0);
    audioRecordingStartRef.current = null;
  };

  const sendVoiceMessage = async (blob, mimeType) => {
    const token = localStorage.getItem('authToken');
    if (!token) return;

    // Determine file extension
    let ext = 'webm';
    if (mimeType.includes('ogg')) ext = 'ogg';
    else if (mimeType.includes('mp4') || mimeType.includes('mpeg')) ext = 'mp4';

    const localUrl = URL.createObjectURL(blob);

    // Optimistic local message
    const tempMsg = {
      id: Date.now(),
      fromSelf: true,
      type: 'voice',
      content: localUrl,
      media_url: localUrl,
      timestamp: new Date().toISOString(),
      status: "sent",
      reactions: {},
    };
    if (replyingTo) { tempMsg.replyTo = replyingTo; setReplyingTo(null); }
    setMessages(p => [...p, tempMsg]);

    try {
      const formData = new FormData();
      formData.append('voice', blob, `voice-${Date.now()}.${ext}`);
      formData.append('type', 'voice');
      formData.append('content', '');

      const res = await fetch(`${BACKEND}/api/chats/${propChatId}/messages`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.error?.includes("Restricted") || data.error?.includes("suspended") || data.error?.includes("Account")) {
          setChatRestrictions(prev => ({
            ...prev,
            suspendedUntil: data.until || "Permanent",
            warningCount: data.warningCount || 0,
            isBanned: data.isBanned
          }));
          alert("⛔ " + (data.action || data.error));
          setMessages(p => p.slice(0, -1));
          URL.revokeObjectURL(localUrl);
          return;
        }
        throw new Error(data.error || "Failed to send voice message");
      }

      const result = await res.json();
      // Replace temp message with server message (which has the S3 URL)
      if (result.message?.media_url) {
        setMessages(prev => prev.map(m =>
          m.id === tempMsg.id
            ? { ...m, content: result.message.media_url, media_url: result.message.media_url, id: result.message.id }
            : m
        ));
        URL.revokeObjectURL(localUrl);
      }
    } catch (err) {
      console.error("Voice send failed", err);
      setMessages(p => p.slice(0, -1));
      URL.revokeObjectURL(localUrl);
    }
  };

  const handleScreenshotAlert = async () => {
    const token = localStorage.getItem('authToken');
    if (!token) return;
    try {
      await fetch(`${BACKEND}/api/elite/trigger-alert`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ alertType: 'screenshot', details: `Screenshot in chat ${propChatId}` })
      });
      alert("Screenshot alert sent.");
    } catch (err) { console.error(err); }
  };

  const handleGifSelect = (gif) => {
    const url = gif?.media?.[0]?.tinygif?.url || gif?.url || "";
    sendMessage("gif", url);
  };

  const handleCreatePoll = (pollData) => sendMessage("poll", "New Poll", { poll: pollData });

  const handleVote = (msgId, optionIndex) => {
    setMessages(prev => prev.map(msg => {
      if (msg.id === msgId && msg.type === 'poll') {
        const newPoll = { ...msg.poll };
        if (!newPoll.voters[currentUser?.id]) newPoll.totalVotes++;
        newPoll.voters[currentUser?.id] = optionIndex;
        return { ...msg, poll: newPoll };
      }
      return msg;
    }));
  };

  const handleStartCall = (type) => {
    if (isAgeRestricted) { alert("Calls are restricted in Minor-Safe mode."); return; }
    setActiveCall({ type, channelName: propChatId || "test", callingUser: chat.name, callingAvatar: chat.avatar });
  };
  const handleEndCall = () => setActiveCall(null);

  // Context Menu
  const openContextMenu = (e, messageId) => {
    e.preventDefault();
    const el = messageRefs.current[messageId];
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setContextMenu({ visible: true, messageId, x: rect.left, y: rect.bottom + 8 });
  };
  const closeContextMenu = () => setContextMenu({ visible: false, messageId: null, x: 0, y: 0 });

  const handleReact = (emoji) => {
    setMessages(prev => prev.map(msg => {
      if (msg.id === contextMenu.messageId) {
        const reactions = msg.reactions || {};
        reactions[emoji] = (reactions[emoji] || 0) + 1;
        return { ...msg, reactions };
      }
      return msg;
    }));
    closeContextMenu();
  };
  const handleDelete = () => { if (window.confirm("Delete?")) setMessages(prev => prev.filter(m => m.id !== contextMenu.messageId)); closeContextMenu(); };
  const handleEdit = () => { const msg = messages.find(m => m.id === contextMenu.messageId); if (msg) { const c = prompt("Edit:", msg.content); if (c !== null) setMessages(prev => prev.map(m => m.id === contextMenu.messageId ? { ...m, content: c, edited: true } : m)); } closeContextMenu(); };
  const handleForward = () => { setMessageToForward(messages.find(m => m.id === contextMenu.messageId)); setShowForwardModal(true); closeContextMenu(); };
  const handlePin = () => { setMessages(prev => prev.map(msg => msg.id === contextMenu.messageId ? { ...msg, isPinned: !msg.isPinned } : msg)); closeContextMenu(); };
  const handleReply = () => { const msg = messages.find(m => m.id === contextMenu.messageId); if (msg) setReplyingTo(msg); };
  const handlePressStart = (e, msgId) => { longPressTimerRef.current = setTimeout(() => openContextMenu(e, msgId), 500); };
  const handlePressEnd = () => clearTimeout(longPressTimerRef.current);

  // Media
  const startCamera = async () => {
    if (!hasMediaSupport()) return;
    try { const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: true }); streamRef.current = stream; if (videoRef.current) videoRef.current.srcObject = stream; } catch (err) { console.error("Camera error", err); }
  };
  const stopCamera = () => { if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; } };
  const takePhoto = () => { if (!videoRef.current) return; const c = document.createElement("canvas"); c.width = videoRef.current.videoWidth; c.height = videoRef.current.videoHeight; c.getContext("2d").drawImage(videoRef.current, 0, 0); setCapturedImage(c.toDataURL("image/jpeg")); stopCamera(); };

  const handleCameraPressStart = () => {
    startCamera();
    const timer = setTimeout(() => {
      setIsRecordingVideo(true); setRecordingDuration(0);
      if (streamRef.current) {
        mediaRecorderRef.current = new MediaRecorder(streamRef.current);
        const chunks = [];
        mediaRecorderRef.current.ondataavailable = (e) => chunks.push(e.data);
        mediaRecorderRef.current.onstop = () => { const blob = new Blob(chunks, { type: "video/mp4" }); sendMessage("video", URL.createObjectURL(blob)); setIsRecordingVideo(false); stopCamera(); setShowMediaCamera(false); };
        mediaRecorderRef.current.start();
      }
    }, 300);
    return timer;
  };
  const handleCameraPressEnd = (timerId) => { clearTimeout(timerId); if (isRecordingVideo) mediaRecorderRef.current?.stop(); else takePhoto(); };
  const handleFilePick = (e) => { const file = e.target.files?.[0]; if (file) setCapturedImage(URL.createObjectURL(file)); };
  const handleSendMedia = () => sendMessage(isRecordingVideo ? "video" : "image", capturedImage);

  if (isLoading) return <div className="h-screen bg-black text-white flex items-center justify-center">Loading...</div>;

  if (!propChatId) {
    return (
      <div className="flex flex-col h-screen bg-[#000000] text-white items-center justify-center text-white/40 gap-4">
        <MessageSquare size={64} className="opacity-20" />
        <h2 className="text-xl font-bold text-white/60">No Chat Selected</h2>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen h-[100dvh] w-full bg-[#000000] text-white font-sans relative overflow-hidden">
      <EliteAlertBanner alert={eliteAlert} onDismiss={() => setEliteAlert(null)} />
      <SuspensionBanner restrictions={chatRestrictions} onDismiss={() => setChatRestrictions(prev => ({...prev, suspendedUntil: null}))} />

      {isAgeRestricted && (
        <div className="absolute top-20 left-4 right-4 z-30 bg-blue-600/90 backdrop-blur-md text-white p-3 rounded-2xl shadow-xl flex items-center gap-3 animate-slide-down">
          <Info size={18} className="shrink-0" />
          <p className="text-xs font-bold">Minor-Safe Mode: Text only. Calls, GIFs, and Media are disabled.</p>
        </div>
      )}

      {/* Header */}
      <header className="h-16 shrink-0 bg-[#09090b]/80 backdrop-blur-lg border-b border-white/5 flex items-center justify-between px-4 z-30">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {onBack && <button onClick={onBack} className="p-2 -ml-2 text-white/60 hover:text-white transition shrink-0"><ChevronLeft size={28} /></button>}
          <div className="flex items-center gap-3 cursor-pointer flex-1 min-w-0" onClick={() => setShowSettingsModal(true)}>
            <img src={chat.avatar} className="w-10 h-10 rounded-full object-cover border border-white/10" alt="" />
            <div className="flex flex-col min-w-0">
              <h2 className="text-base font-bold leading-tight truncate">{chat.name}</h2>
              <p className="text-[11px] text-white/50 truncate">{chat.type === 'group' ? "Group Chat" : "Active now"}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button onClick={() => handleStartCall("audio")} disabled={isAgeRestricted} className="p-2.5 rounded-full text-white/60 hover:text-white hover:bg-white/5 transition disabled:opacity-30"><Phone size={20} /></button>
          <button onClick={() => handleStartCall("video")} disabled={isAgeRestricted} className="p-2.5 rounded-full text-white/60 hover:text-white hover:bg-white/5 transition disabled:opacity-30"><Video size={20} /></button>
          <button onClick={() => setShowSettingsModal(true)} className="p-2.5 rounded-full text-white/60 hover:text-white hover:bg-white/5 transition"><Info size={20} /></button>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 pb-24 space-y-4 custom-scroll relative" onClick={closeContextMenu}>
        {messages.map((msg, idx) => (
          <div
            key={msg.id || idx}
            ref={el => messageRefs.current[msg.id] = el}
            className={`flex w-full ${msg.fromSelf ? "justify-end" : "justify-start"}`}
            onContextMenu={(e) => openContextMenu(e, msg.id)}
            onTouchStart={(e) => handlePressStart(e, msg.id)}
            onTouchEnd={handlePressEnd}
          >
            <div className={`relative max-w-[85%] px-4 py-2.5 shadow-md break-words ${msg.fromSelf ? "bg-[#3b82f6] text-white rounded-[2rem] rounded-tr-sm" : "bg-[#27272a] text-white rounded-[2rem] rounded-tl-sm border border-white/5"}`}>
              {msg.isPinned && <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white text-black text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1 z-10"><Pin size={10}/> Pinned</div>}
              {msg.replyTo && <div className={`text-xs mb-1 pb-1.5 border-b flex items-center gap-2 opacity-80 ${msg.fromSelf ? 'border-white/20' : 'border-white/10'}`}><Reply size={10} /><span className="font-bold truncate max-w-[150px]">{msg.replyTo.fromSelf ? 'You' : chat.name}</span><span className="truncate italic opacity-70 max-w-[150px]">{msg.replyTo.content || 'Media'}</span></div>}
              {msg.type === "text" && <p className="text-[15px] leading-relaxed break-words">{msg.content || "(empty)"}</p>}
              {(msg.type === "image" || msg.type === "gif") && msg.content && <img src={msg.content} className="rounded-[1.5rem] max-w-full min-w-[150px] mt-1" alt="" />}
              {msg.type === "video" && msg.content && <video src={msg.content} controls className="rounded-[1.5rem] max-w-full min-w-[200px] mt-1" />}
              {/* UPDATED: Voice message uses VoiceMessagePlayer */}
              {(msg.type === "voice" || msg.type === "audio") && (msg.content || msg.media_url) && (
                <VoiceMessagePlayer src={msg.content || msg.media_url} fromSelf={msg.fromSelf} />
              )}
              {msg.type === "poll" && msg.poll && <PollView poll={msg.poll} onVote={(optIdx) => handleVote(msg.id, optIdx)} fromSelf={msg.fromSelf} />}
              <div className={`flex items-center justify-end gap-1.5 mt-1 opacity-70 ${msg.fromSelf ? 'text-white/80' : 'text-white/50'}`}>
                <span className="text-[10px] font-medium">{msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""}</span>
                {msg.edited && <span className="text-[10px] italic">Edited</span>}
                {msg.fromSelf && <span className="text-[10px] flex items-center">{msg.status === 'seen' ? <CheckCheck size={14} /> : <Check size={14} />}</span>}
              </div>
              {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                <div className="absolute -bottom-2 flex gap-1 right-2">
                  {Object.entries(msg.reactions).map(([emoji, count]) => (
                    <span key={emoji} className="bg-[#000000] border border-white/10 rounded-full text-[10px] px-1.5 py-0.5 shadow-sm">{emoji} {count}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {contextMenu.visible && <MessageActionMenu message={messages.find(m => m.id === contextMenu.messageId)} isGroup={chat.type === 'group'} position={{ x: contextMenu.x, y: contextMenu.y }} onClose={closeContextMenu} onReact={handleReact} onDelete={handleDelete} onEdit={handleEdit} onForward={handleForward} onPin={handlePin} onReply={handleReply} onScreenshot={handleScreenshotAlert} />}
        <div ref={messagesEndRef} />
      </div>

      {/* ============================================================ */}
      {/* UPDATED: Input Bar — with recording state UI                 */}
      {/* ============================================================ */}
      <div className="absolute bottom-0 left-0 right-0 p-4 pb-6 z-20 shrink-0 bg-gradient-to-t from-[#000000] via-[#000000] to-transparent">
        {showEmoji && !isRecordingAudio && <SimpleEmojiPicker onSelect={(e) => setNewMessage(p => p + e)} onClose={() => setShowEmoji(false)} />}
        {replyingTo && !isRecordingAudio && (
          <div className="flex items-center justify-between px-4 py-3 mb-3 bg-[#18181b]/80 backdrop-blur-md rounded-[2rem] border border-white/10">
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="w-1 h-8 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full"></div>
              <div className="flex flex-col">
                <span className="text-[10px] text-purple-400 font-bold uppercase">Replying to {replyingTo.fromSelf ? "Yourself" : chat.name}</span>
                <span className="text-xs text-white/60 truncate">{replyingTo.content || "Media"}</span>
              </div>
            </div>
            <button onClick={() => setReplyingTo(null)} className="text-white/40 hover:text-white"><X size={16}/></button>
          </div>
        )}

        {/* NEW: Recording UI replaces the normal input when recording */}
        {isRecordingAudio ? (
          <div className="max-w-4xl mx-auto flex items-center gap-3 bg-[#18181b]/80 backdrop-blur-xl rounded-full px-4 py-3 border border-red-500/30 shadow-2xl shadow-red-500/10">
            {/* Pulsing red dot + timer */}
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <div className="relative shrink-0">
                <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                <div className="absolute inset-0 w-3 h-3 bg-red-500 rounded-full animate-ping opacity-40" />
              </div>
              <span className="text-red-400 font-mono font-bold text-lg tabular-nums">
                {formatRecordingDuration(audioRecordingDuration)}
              </span>
              <div className="flex gap-[2px] items-center h-6 ml-2">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-[2px] bg-red-400/60 rounded-full animate-pulse"
                    style={{
                      height: `${20 + Math.random() * 80}%`,
                      animationDelay: `${i * 0.1}s`,
                      animationDuration: `${0.5 + Math.random() * 0.5}s`
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Cancel button */}
            <button
              onClick={cancelAudioRecording}
              className="p-2.5 rounded-full bg-white/10 hover:bg-red-500/20 text-white/70 hover:text-red-400 transition shrink-0"
              title="Cancel recording"
            >
              <Trash2 size={20} />
            </button>

            {/* Stop & Send button */}
            <button
              onClick={stopAudioRecording}
              className="bg-gradient-to-r from-red-500 to-pink-500 p-3 rounded-full shrink-0 transition shadow-lg shadow-red-500/30 hover:shadow-red-500/50 active:scale-90"
              title="Send voice message"
            >
              <Send size={18} className="transform -rotate-45 translate-x-0.5 text-white fill-current" />
            </button>
          </div>
        ) : (
          /* Normal input bar */
          <div className="max-w-4xl mx-auto flex items-center gap-2 bg-[#18181b]/80 backdrop-blur-xl rounded-full px-3 py-2 border border-white/10 shadow-2xl">
            <button onClick={() => { if(!isAgeRestricted) { setShowMediaCamera(true); setMediaTab("camera"); startCamera(); } else alert("Camera restricted in Minor-Safe mode."); }} disabled={isAgeRestricted} className="p-2.5 rounded-full shrink-0 transition disabled:opacity-40"><Camera size={24} strokeWidth={2.5} className={!isAgeRestricted ? "text-purple-400" : "text-gray-500"} /></button>
            <div className="flex-1 flex items-center min-w-0 py-1">
              <input type="text" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} onKeyDown={(e) => e.key === "Enter" && newMessage.trim() && sendMessage("text", newMessage)} placeholder="Message..." className="bg-transparent w-full text-white text-base focus:outline-none placeholder-white/30 h-8" />
            </div>
            <button onClick={() => { if(!isAgeRestricted) setShowGifPicker(true); else alert("GIFs restricted."); }} disabled={isAgeRestricted} className="text-white/40 hover:text-purple-400 p-2 transition disabled:opacity-30 hidden sm:block"><Film size={22} /></button>
            <button onClick={() => { if(!isAgeRestricted) { setShowMediaCamera(true); setMediaTab("gallery"); } else alert("Gallery restricted."); }} disabled={isAgeRestricted} className="text-white/40 hover:text-pink-400 p-2 transition disabled:opacity-30"><ImageIcon size={22} /></button>
            <button onClick={() => setShowEmoji(!showEmoji)} className="text-white/40 hover:text-yellow-400 p-2 transition"><Smile size={22} /></button>
            {newMessage.trim() ? (
              <button onClick={() => sendMessage("text", newMessage)} className="bg-blue-500 p-2.5 rounded-full shrink-0 transition shadow-lg shadow-blue-500/30"><Send size={18} className="transform -rotate-45 translate-x-0.5 text-white fill-current" /></button>
            ) : (
              /* UPDATED: Mic button now starts recording (hold not required) */
              <button
                onClick={startAudioRecording}
                disabled={isAgeRestricted}
                className={`p-2.5 rounded-full shrink-0 transition disabled:opacity-40 bg-[#27272a] text-white/60 hover:text-white hover:bg-[#3f3f46] active:scale-90`}
                title="Voice message"
              >
                <Mic size={20} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      {showGifPicker && (
        <div className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-md animate-fade-in">
          <div className="absolute top-4 right-4 z-10"><button onClick={() => setShowGifPicker(false)} className="bg-[#27272a] p-2 rounded-full text-white border border-white/10 hover:bg-white/10"><X size={24}/></button></div>
          <GifPicker onSelect={handleGifSelect} onClose={() => setShowGifPicker(false)} />
        </div>
      )}

      {showMediaCamera && (
        <div className="fixed inset-0 z-[60] bg-black flex flex-col">
          <div className="h-16 flex items-center justify-between px-4 bg-[#09090b]/90 backdrop-blur-xl z-10 shrink-0">
            <button onClick={() => { setShowMediaCamera(false); stopCamera(); }} className="text-white p-2 hover:bg-white/10 rounded-full"><X size={24} /></button>
            <div className="flex bg-[#27272a] rounded-full p-1 border border-white/10">
              {['camera', 'gallery', ...(chat.type === 'group' ? ['poll'] : [])].map(tab => (
                <button key={tab} onClick={() => { setMediaTab(tab); if(tab !== 'camera') stopCamera(); }} className={`px-5 py-1.5 rounded-full text-xs font-bold capitalize transition-all ${mediaTab === tab ? "bg-white text-black shadow-md" : "text-white/60 hover:text-white"}`}>{tab}</button>
              ))}
            </div>
            {mediaTab !== 'poll' ? <button onClick={handleSendMedia} className="text-blue-500 font-bold">Send</button> : <div />}
          </div>
          <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
            {mediaTab === "camera" && (
              <>{!capturedImage ? <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" /> : <img src={capturedImage} className="max-w-full max-h-full" alt="Preview" />}
              <div className="absolute bottom-8 left-0 right-0 flex justify-center z-20">
                <button onMouseDown={() => camTimerRef.current = handleCameraPressStart()} onMouseUp={() => handleCameraPressEnd(camTimerRef.current)} onTouchStart={() => camTimerRef.current = handleCameraPressStart()} onTouchEnd={() => handleCameraPressEnd(camTimerRef.current)} className="w-20 h-20 rounded-full border-4 border-white/50 flex items-center justify-center active:scale-90 transition bg-transparent">
                  <div className={`w-16 h-16 rounded-full transition-colors ${isRecordingVideo ? "bg-red-500 scale-90" : "bg-white"}`}></div>
                </button>
              </div>
              {isRecordingVideo && <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-500/80 text-white text-xs font-bold px-3 py-1 rounded-full animate-pulse">REC {Math.floor(recordingDuration / 1000)}s</div>}</>
            )}
            {mediaTab === "gallery" && (
              <div className="w-full h-full flex flex-col items-center justify-center p-6">
                <input type="file" accept="image/*,video/*" onChange={handleFilePick} className="hidden" id="media-picker" />
                {!capturedImage ? (
                  <label htmlFor="media-picker" className="flex flex-col items-center cursor-pointer text-white/40 hover:text-white transition">
                    <div className="p-4 bg-[#27272a] rounded-full mb-4 hover:bg-white/10"><ImageIcon size={48}/></div>
                    <span className="font-medium">Tap to select Photo or Video</span>
                  </label>
                ) : (
                  <div className="relative flex flex-col items-center w-full max-w-sm">
                    <MediaPreview media={{ url: capturedImage, type: 'image' }} />
                    <button onClick={() => setCapturedImage(null)} className="mt-4 px-8 py-3 bg-[#27272a] rounded-full text-white text-sm hover:bg-white/10 font-medium">Retake</button>
                  </div>
                )}
              </div>
            )}
            {mediaTab === "poll" && <div className="w-full h-full flex items-center justify-center p-4 overflow-y-auto"><PollCreator onSend={handleCreatePoll} onClose={() => setShowMediaCamera(false)} /></div>}
          </div>
        </div>
      )}

      {showSettingsModal && <ChatSettingsModal chat={chat} onClose={() => setShowSettingsModal(false)} />}
      {showForwardModal && <ForwardModal message={messageToForward} onClose={() => setShowForwardModal(false)} contacts={contacts} />}
      {activeCall && <CallModal type={activeCall.type} channelName={activeCall.channelName} callingUser={activeCall.callingUser} onClose={handleEndCall} />}
    </div>
  );
};

export default ChatModule;
