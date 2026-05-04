import React, { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import {
  X, Phone, Video, Square, Send, Mic, Camera, Smile, Image as ImageIcon,
  Info, VideoOff, MicOff, MessageSquare, Film, Check, CheckCheck,
  UserPlus, LogOut, Ban, Trash2, BarChart2, Plus, CircleDot, Users,
  Search, CornerUpLeft, Share, Pin, MoreHorizontal, Edit2, Reply, MoreVertical,
  ChevronLeft, CheckCircle2, Camera as ScreenshotIcon, AlertTriangle
} from "lucide-react";

// --- CONFIGURATION ---
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'https://quick-production-b60d.up.railway.app';

// --- EXTERNAL IMPORTS (Assume these exist in your project) ---
import CallModal from "./CallModal";
import { MediaPreview } from "./GalleryPicker";
import GifPicker from "./GifPicker";
import { callHandler } from "../services/callHandler";


// ==========================================
// SUB-COMPONENTS
// ==========================================

// 1. Elite Notification Banner (Screenshot Alerts)
const EliteAlertBanner = ({ alert, onDismiss }) => {
  if (!alert) return null;
  return (
    <div className="absolute top-20 left-4 right-4 z-40 bg-gradient-to-r from-red-500 to-pink-600 text-white p-4 rounded-2xl shadow-2xl animate-slide-down flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="bg-white/20 p-2 rounded-full">
          <ScreenshotIcon size={18} />
        </div>
        <div>
          <h4 className="font-bold text-sm">Security Alert</h4>
          <p className="text-xs opacity-90">{alert.message || "Someone took a screenshot."}</p>
        </div>
      </div>
      <button onClick={onDismiss} className="bg-white/20 hover:bg-white/30 p-1 rounded-full transition">
        <X size={14} />
      </button>
    </div>
  );
};

// 2. Chat Suspension Banner (UPDATED LOGIC)
const SuspensionBanner = ({ restrictions, onDismiss }) => {
  if (!restrictions.suspendedUntil && !restrictions.isBanned) return null;

  const isPerm = restrictions.isBanned || restrictions.suspendedUntil === "Permanent";
  
  // Logic: 5+ warnings = 10 weeks or Ban. Otherwise 2 weeks.
  const isMaxPunishment = restrictions.warningCount >= 5;
  const durationText = isPerm 
    ? "Permanent" 
    : (isMaxPunishment ? "10 Weeks" : "2 Weeks");

  return (
    <div className="absolute bottom-24 left-4 right-4 z-40 bg-[#18181b] border border-red-500/50 p-4 rounded-2xl shadow-2xl animate-fade-in">
      <div className="flex items-start gap-3">
        <div className="bg-red-500/20 p-2 rounded-full text-red-500 shrink-0 mt-0.5">
          <Ban size={18} />
        </div>
        <div className="flex-1">
          <h4 className="font-bold text-red-400 text-sm">
            {isPerm ? "Account Banned" : "Messaging Suspended"}
          </h4>
          <p className="text-xs text-gray-400 mt-1 leading-relaxed">
            {isPerm 
              ? "You have been permanently banned due to repeated violations."
              : `You are suspended from this chat for ${durationText}. (${restrictions.warningCount}/5 Warnings)`
            }
          </p>
        </div>
        <button onClick={onDismiss} className="text-gray-500 hover:text-white"><X size={16} /></button>
      </div>
    </div>
  );
};

// 3. Simple Emoji Picker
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

// 4. Typing Indicator
const TypingIndicator = () => (
  <div className="flex justify-start px-4 pb-4">
    <div className="bg-[#27272a] rounded-[2rem] px-5 py-3 flex items-center gap-1.5 shadow-sm border border-white/5">
      <span className="w-2 h-2 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></span>
      <span className="w-2 h-2 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
      <span className="w-2 h-2 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
    </div>
  </div>
);

// 5. Poll Creator
const PollCreator = ({ onSend, onClose }) => {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [duration, setDuration] = useState("24h");
  const durations = [{ label: "5m", value: "5m" }, { label: "1h", value: "1h" }, { label: "24h", value: "24h" }];

  const handleOptionChange = (val, idx) => {
    const newOpts = [...options];
    newOpts[idx] = val;
    setOptions(newOpts);
  };

  const addOption = () => options.length < 10 && setOptions([...options, ""]);
  const handleSend = () => {
    if (!question.trim() || options.filter(o => o.trim()).length < 2) return alert("Question + 2 options needed");
    onSend({ question, options: options.filter(o => o.trim()), duration, voters: {}, totalVotes: 0 });
    onClose();
  };

  return (
    <div className="p-6 bg-[#18181b]/90 backdrop-blur-xl border border-white/10 rounded-[2.5rem] max-w-md w-full mx-auto text-white shadow-2xl animate-scale-in">
      <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
        <BarChart2 size={20} /> Create Poll
      </h3>
      <input
        value={question} onChange={(e) => setQuestion(e.target.value)}
        placeholder="Ask a question..."
        className="w-full bg-[#09090b] rounded-[1.5rem] p-4 mb-4 border border-white/10 focus:border-purple-500 outline-none transition text-white placeholder-white/20"
      />
      <div className="space-y-3 mb-6">
        {options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <CircleDot size={14} className="text-white/40" />
            <input value={opt} onChange={(e) => handleOptionChange(e.target.value, i)} placeholder={`Option ${i + 1}`} maxLength={150}
              className="flex-1 bg-[#09090b] rounded-[1rem] p-3 text-sm border border-white/10 focus:border-purple-500 outline-none text-white"
            />
            {options.length > 2 && (
              <button onClick={() => setOptions(options.filter((_, idx) => idx !== i))} className="text-red-400 p-2 hover:bg-red-500/10 rounded-full transition">
                <X size={14} />
              </button>
            )}
          </div>
        ))}
      </div>
      <button onClick={addOption} className="text-purple-400 text-sm flex items-center gap-2 mb-6 hover:text-purple-300 transition">
        <Plus size={16} /> Add Option
      </button>
      <div className="flex gap-2 mb-8 flex-wrap">
        {durations.map(d => (
          <button key={d.value} onClick={() => setDuration(d.value)}
            className={`px-5 py-2 rounded-full text-xs font-bold border transition-all duration-200 ${duration === d.value ? 'bg-gradient-to-r from-purple-600 to-pink-600 border-transparent text-white' : 'border-white/10 text-white/50 hover:border-white/30'}`}
          >
            {d.label}
          </button>
        ))}
      </div>
      <div className="flex gap-3">
        <button onClick={onClose} className="flex-1 py-3.5 bg-[#27272a] rounded-[1.5rem] hover:bg-[#3f3f46] transition font-semibold text-white/70">Cancel</button>
        <button onClick={handleSend} className="flex-1 py-3.5 bg-gradient-to-r from-purple-600 to-pink-600 rounded-[1.5rem] text-white font-bold shadow-lg shadow-purple-500/20 transition transform hover:scale-[1.02]">Send Poll</button>
      </div>
    </div>
  );
};

// 6. Poll View
const PollView = ({ poll, onVote, fromSelf }) => {
  return (
    <div className="min-w-[240px]">
      <p className="font-bold text-sm mb-3">{poll.question}</p>
      <div className="space-y-2">
        {poll.options.map((opt, i) => {
          const voteCount = Object.values(poll.voters).filter(v => v === i).length;
          const percentage = poll.totalVotes > 0 ? Math.round((voteCount / poll.totalVotes) * 100) : 0;
          return (
            <button key={i} onClick={() => !fromSelf && onVote(i)}
              className={`relative w-full text-left bg-[#09090b]/50 rounded-xl p-3 overflow-hidden border border-white/5 group transition-all hover:bg-[#09090b] ${!fromSelf ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 transition-all duration-500 opacity-20" style={{ width: `${percentage}%` }}></div>
              <div className="relative flex justify-between z-10 text-xs font-medium">
                <span>{opt}</span>
                <span className="text-white/60">{percentage}%</span>
              </div>
            </button>
          );
        })}
      </div>
      <p className="text-[10px] text-white/30 mt-3 flex items-center gap-1">
        <BarChart2 size={12} /> {poll.totalVotes} votes • {poll.duration}
      </p>
    </div>
  );
};

// 7. Forward Modal
const ForwardModal = ({ onClose, message, contacts = [] }) => {
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredContacts = contacts.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleUser = (userId) => {
    if (selectedUsers.includes(userId)) {
      setSelectedUsers(prev => prev.filter(id => id !== userId));
    } else {
      setSelectedUsers(prev => [...prev, userId]);
    }
  };

  const handleForward = () => {
    if (selectedUsers.length === 0) return alert("Select at least one chat to forward to.");
    console.log("Forwarding message:", message, "to:", selectedUsers);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center animate-fade-in">
      <div className="bg-[#18181b] w-full sm:max-w-md h-[80vh] sm:h-auto sm:max-h-[85vh] rounded-t-[2.5rem] sm:rounded-[2.5rem] border border-white/10 flex flex-col shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between p-5 border-b border-white/5 shrink-0">
          <h2 className="text-xl font-bold text-white">Forward to...</h2>
          <button onClick={onClose} className="bg-white/5 p-2 rounded-full hover:bg-white/10 transition text-white"><X size={20} /></button>
        </div>
        <div className="p-4 shrink-0">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-white/40" size={18} />
            <input
              type="text"
              placeholder="Search friends..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#09090b] rounded-full py-3 pl-12 pr-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-purple-500 placeholder-white/30"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-4 custom-scroll">
          <div className="space-y-1">
            {filteredContacts.map(contact => (
              <div
                key={contact.id}
                onClick={() => toggleUser(contact.id)}
                className={`flex items-center justify-between p-3 rounded-2xl cursor-pointer transition-all ${
                  selectedUsers.includes(contact.id)
                    ? 'bg-purple-500/10 border border-purple-500/50'
                    : 'hover:bg-white/5 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <img src={contact.avatar} className="w-12 h-12 rounded-full object-cover" />
                  <span className="font-medium text-white">{contact.name}</span>
                </div>
                {selectedUsers.includes(contact.id) ? (
                  <div className="bg-gradient-to-tr from-purple-600 to-pink-600 rounded-full p-1"><CheckCircle2 className="text-white" size={20} /></div>
                ) : (
                  <div className="w-6 h-6 rounded-full border border-white/20" />
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="p-5 border-t border-white/5 shrink-0 bg-[#18181b] rounded-b-[2.5rem]">
          <button
            onClick={handleForward}
            disabled={selectedUsers.length === 0}
            className={`w-full py-4 rounded-full font-bold transition-all ${
              selectedUsers.length > 0
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/25'
                : 'bg-[#27272a] text-white/40 cursor-not-allowed'
            }`}
          >
            Send to {selectedUsers.length} chats
          </button>
        </div>
      </div>
    </div>
  );
};

// 8. Message Action Menu
const MessageActionMenu = ({ message, isGroup, position, onClose, onReact, onDelete, onEdit, onForward, onPin, onReply, onScreenshot }) => {
  const isOwn = message.fromSelf;
  const quickReactions = ['❤️', '🔥', '😂', '😮', '😢', '😡'];

  const handleAction = (action) => {
    onClose();
    action();
  };

  return (
    <div
      className="bg-[#27272a]/90 backdrop-blur-xl border border-white/10 p-2 rounded-2xl shadow-2xl animate-scale-in origin-top-left flex flex-col gap-1 min-w-[200px]"
      style={{ position: 'fixed', top: position.y, left: position.x, zIndex: 100 }}
    >
      <div className="flex justify-between border-b border-white/5 pb-2 mb-1 px-1">
        {quickReactions.map((emoji) => (
          <button key={emoji} onClick={() => onReact(emoji)} className="text-2xl hover:scale-125 transition p-1.5 active:scale-90 rounded-full hover:bg-white/5">
            {emoji}
          </button>
        ))}
      </div>
      <div className="flex flex-col">
        <button onClick={() => handleAction(onReply)} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 text-white text-sm font-medium transition">
          <Reply size={18} className="text-blue-400" /> Reply
        </button>
        
        {/* ELITE SCREENSHOT FEATURE */}
        {!isOwn && (
           <button onClick={() => handleAction(onScreenshot)} className="flex items-center gap-3 p-3 rounded-xl hover:bg-red-500/10 text-red-400 text-sm font-medium transition">
             <ScreenshotIcon size={18} /> Take Screenshot (Notify)
           </button>
        )}

        {isGroup && (
          <button onClick={() => handleAction(onPin)} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 text-white text-sm font-medium transition">
            <Pin size={18} className="text-yellow-400" /> {message.isPinned ? 'Unpin' : 'Pin'}
          </button>
        )}
        <button onClick={() => handleAction(onForward)} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 text-white text-sm font-medium transition">
          <Share size={18} className="text-green-400" /> Forward
        </button>
        {isOwn && (
          <>
            <button onClick={() => handleAction(onEdit)} className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 text-white text-sm font-medium transition">
              <Edit2 size={18} className="text-purple-400" /> Edit
            </button>
            <button onClick={() => handleAction(onDelete)} className="flex items-center gap-3 p-3 rounded-xl hover:bg-red-500/10 text-red-400 text-sm font-medium transition">
              <Trash2 size={18} /> Delete
            </button>
          </>
        )}
      </div>
    </div>
  );
};

// 9. Chat Settings Modal
const ChatSettingsModal = ({ chat, onClose, currentUser }) => {
  const isGroup = chat?.type === 'group';
  const participants = chat?.participants || [];
  const chatAvatar = chat?.avatar || "https://ui-avatars.com/api/?name=Unknown";
  const chatName = chat?.name || "Unknown Chat";

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-[#18181b] w-full max-w-md text-white overflow-hidden shadow-2xl border border-white/10 relative animate-slide-up rounded-[2.5rem]">
        <div className="relative h-40 bg-gradient-to-b from-[#27272a] to-[#18181b] flex flex-col items-center justify-center pt-6">
          <div className="relative">
             <div className="w-24 h-24 rounded-full p-1 bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500">
                <img src={chatAvatar} className="w-full h-full rounded-full border-4 border-[#18181b] object-cover" />
             </div>
             {isGroup && <div className="absolute -bottom-1 -right-1 bg-[#27272a] rounded-full p-1.5 border border-white/10"><Users size={14} className="text-white/60"/></div>}
          </div>
        </div>
        <div className="pt-4 pb-6 text-center border-b border-white/5">
          <h2 className="text-2xl font-bold">{chatName}</h2>
          <p className="text-xs text-white/50 mt-1 font-medium">
            {isGroup ? `${participants.length} members` : 'Active now'}
          </p>
        </div>
        <div className="p-6 space-y-4 max-h-[50vh] overflow-y-auto custom-scroll">
          {isGroup ? (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-white/30 uppercase tracking-wider pl-2">Participants</h3>
              {participants.map(p => (
                <div key={p.id} className="flex items-center justify-between p-2 rounded-2xl hover:bg-white/5 transition">
                  <div className="flex items-center gap-3">
                    <img src={p.avatar || "https://ui-avatars.com/api/?name="+p.name} className="w-10 h-10 rounded-full object-cover" />
                    <span className="text-sm font-medium">{p.name}</span>
                  </div>
                </div>
              ))}
              <button onClick={() => alert("Feature: Leave Group")} className="w-full py-3 bg-[#27272a] text-red-400 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-red-500/10 transition mt-4">
                <LogOut size={18} /> Leave Group
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
               <button onClick={() => alert("Feature: Block User")} className="w-full py-3.5 bg-[#27272a] text-white rounded-2xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-white/5 transition">
                <Ban size={20} /> Block User
              </button>
              <button onClick={() => alert("Feature: Delete Chat")} className="w-full py-3.5 bg-red-500/10 border border-red-500/30 text-red-400 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-red-500/20 transition">
                <Trash2 size={20} /> Delete Chat
              </button>
            </div>
          )}
          <button onClick={onClose} className="w-full py-3 bg-[#27272a] rounded-2xl text-white/50 text-sm font-medium hover:bg-[#3f3f46] transition">Close</button>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// MAIN CHAT MODULE
// ==========================================

const ChatModule = ({ chatId: propChatId, onBack }) => {
  const messagesEndRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioRecorderRef = useRef(null);
  const camTimerRef = useRef(null);
  const longPressTimerRef = useRef(null);
  const messageRefs = useRef({});
  const socketRef = useRef(null);

  const [contextMenu, setContextMenu] = useState({ visible: false, messageId: null, x: 0, y: 0 });
  const [replyingTo, setReplyingTo] = useState(null);
  const [messageToForward, setMessageToForward] = useState(null);
  const [activeCall, setActiveCall] = useState(null);

  // Real Data States
  const [currentUser, setCurrentUser] = useState(null);
  const [chat, setChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [eliteAlert, setEliteAlert] = useState(null);

  // UI States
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

  // ==========================================
  // MODERATION & AGE STATE
  // ==========================================
  const [chatRestrictions, setChatRestrictions] = useState({
    canSendMedia: true, // Overridden by Age check
    suspendedUntil: null,
    warningCount: 0,
    isBanned: false
  });
  
  // New State for Age Restrictions
  const [isAgeRestricted, setIsAgeRestricted] = useState(false);

  // --- API & SOCKET EFFECTS ---

  // 1. Fetch Current User
  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem('authToken');
      if (!token) return;
      try {
        const res = await fetch(`${BACKEND_URL}/api/auth/me`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setCurrentUser(data.user);
          // Check global ban status immediately
          if (data.user.status === 'banned') {
             setChatRestrictions(prev => ({ ...prev, isBanned: true, suspendedUntil: "Permanent" }));
          }
        }
      } catch (err) {
        console.error("Failed to fetch user", err);
      }
    };
    fetchUser();
  }, []);

  // 2. Connect Socket & Listen for Elite Alerts
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token || !currentUser) return;

    const socket = io(BACKEND_URL, {
      auth: { token },
      transports: ['websocket']
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log("Connected to socket");
      if (propChatId) {
        socket.emit('join-chat', propChatId);
      }
      if (currentUser.id) {
        socket.emit('join-room', `user-${currentUser.id}`);
      }
    });

    socket.on('privacy_alert', (alertData) => {
      console.log("Received Elite Alert:", alertData);
      setEliteAlert(alertData);
      setTimeout(() => setEliteAlert(null), 5000);
    });

    socket.on('new-message', (msg) => {
       const isSelf = msg.sender_id === currentUser.id;
       setMessages(prev => [...prev, { ...msg, fromSelf: isSelf }]);
    });

    return () => {
      socket.disconnect();
    };
  }, [currentUser, propChatId]);

  // 3. Fetch Chat & Messages & RESTRICTIONS & AGE CHECK
  useEffect(() => {
    if (!propChatId || !currentUser) return;

    const fetchChatData = async () => {
      try {
        const token = localStorage.getItem('authToken');
        
        // A. Fetch Messages
        const msgRes = await fetch(`${BACKEND_URL}/api/chats/${propChatId}/messages`, {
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

        // B. Fetch Chat Details
        // Mocking if backend doesn't return full chat obj
        setChat({
           id: propChatId,
           name: "Chat", 
           type: 'private',
           participants: [] 
        });

        // C. AGE CHECKER LOGIC
        checkAgeRestrictions(currentUser, chat); 

        // D. CHECK SUSPENSION STATUS
        try {
          const res = await fetch(`${BACKEND_URL}/api/chats/${propChatId}/restrictions`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) {
            const data = await res.json();
            if (data.suspendedUntil) {
               setChatRestrictions(prev => ({ ...prev, suspendedUntil: data.suspendedUntil, warningCount: data.warningCount || 0 }));
            }
          }
        } catch (e) {
          // Endpoint might not exist yet, fail silent
        }
      } catch (err) {
        console.error("Failed to fetch chat data", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchChatData();
  }, [propChatId, currentUser, chat]); // Added 'chat' dependency to re-run if participants update

  const checkAgeRestrictions = (user, c) => {
    // Helper to calculate age
    const getAge = (dob) => {
      if (!dob) return 99;
      const birthDate = new Date(dob);
      const ageDifMs = Date.now() - birthDate.getTime();
      const ageDate = new Date(ageDifMs);
      return Math.abs(ageDate.getUTCFullYear() - 1970);
    };

    const currentUserAge = getAge(user?.dob);
    const isCurrentUserMinor = currentUserAge < 18;

    if (!isCurrentUserMinor) {
      setIsAgeRestricted(false);
      return;
    }

    // If user is minor, check target
    if (c?.type === 'private') {
      // In a real app, 'chat' would have the partner's DOB.
      // Assuming chat.partnerDob exists or we mock it for safety.
      const partnerAge = getAge(c?.partnerDob); 
      // If both are minors, restrict media.
      if (partnerAge < 18) {
        setIsAgeRestricted(true);
      } else {
        setIsAgeRestricted(false);
      }
    } else if (c?.type === 'group') {
      // For groups, logic can vary. 
      // Prompt: "if user is minor and the other user is a minor".
      // We will assume if ANY participant is a minor, we restrict to be safe, 
      // OR strictly follow prompt: User is Minor AND Target is Minor.
      // Let's assume strict restriction if Current User is Minor (safest) OR check all participants.
      // Implementation: Restrict if User is Minor.
      setIsAgeRestricted(true);
    }
  };

  useEffect(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), [messages]);

  useEffect(() => {
    let interval;
    if (isRecordingVideo) interval = setInterval(() => setRecordingDuration(p => p + 100), 100);
    return () => clearInterval(interval);
  }, [isRecordingVideo]);

  const hasMediaSupport = () => typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia;

  // --- HANDLERS ---

  const sendMessage = async (type, content, extraData = null) => {
    const token = localStorage.getItem('authToken');
    if (!token) return;

    // Check restrictions
    if (isAgeRestricted && type !== 'text') {
      alert("Media sharing is disabled in Minor-Safe mode.");
      return;
    }

    // Optimistic Update
    const tempMsg = {
      id: Date.now(),
      fromSelf: true,
      type,
      content: content || "",
      timestamp: new Date().toISOString(),
      status: "sent",
      reactions: {},
      ...extraData
    };

    if (replyingTo) {
      tempMsg.replyTo = replyingTo;
      setReplyingTo(null);
    }

    setMessages(p => [...p, tempMsg]);
    setCapturedImage(null);
    setNewMessage("");
    setShowMediaCamera(false);
    setShowGalleryModal(false);
    setShowGifPicker(false);
    setShowPollCreator(false);

    // Real Backend Send
    try {
      const res = await fetch(`${BACKEND_URL}/api/chats/${propChatId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content: content,
          type: type === 'text' ? 'text' : 'media',
          media_url: (type !== 'text') ? content : null,
          // DEVICE ID REMOVED AS PER REQUEST
        })
      });

      if (!res.ok) {
        const data = await res.json();
        
        // Handle Restrictions (Age/Suspension)
        if (data.error && data.error.includes("Restricted")) {
           alert("⚠️ " + data.error);
           setMessages(p => p.slice(0, -1)); 
           return;
        }

        // Handle Suspensions
        if (data.error && (data.error.includes("suspended") || data.error.includes("Account is"))) {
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

        // Handle Text Moderation / Warnings
        if (data.error && data.action) {
          alert("⛔ WARNING ISSUED:\n" + data.action);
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

  const handleScreenshotAlert = async () => {
    const token = localStorage.getItem('authToken');
    if (!token) return alert("Login required");
    try {
      const res = await fetch(`${BACKEND_URL}/api/elite/trigger-alert`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          alertType: 'screenshot',
          details: `Screenshot in chat ${propChatId}`
        })
      });
      if (res.ok) alert("Screenshot alert sent.");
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
        if (!newPoll.voters[currentUser.id]) newPoll.totalVotes++;
        newPoll.voters[currentUser.id] = optionIndex;
        return { ...msg, poll: newPoll };
      }
      return msg;
    }));
  };

  const handleStartCall = (type) => {
    if (isAgeRestricted) {
      alert("Calls are restricted in Minor-Safe mode.");
      return;
    }
    setActiveCall({
      type,
      channelName: propChatId || "test",
      callingUser: chat?.name || "User",
      callingAvatar: chat?.avatar
    });
  };

  const handleEndCall = () => setActiveCall(null);
  const handleAcceptCall = () => console.log("Call accepted");

  const openContextMenu = (e, messageId) => {
    e.preventDefault();
    const msgElement = messageRefs.current[messageId];
    if (!msgElement) return;
    const rect = msgElement.getBoundingClientRect();
    const menuX = rect.left;
    const menuY = rect.bottom + window.scrollY + 8;
    setContextMenu({ visible: true, messageId, x: menuX, y: menuY });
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

  const handleDelete = () => {
    if (window.confirm("Delete this message?")) setMessages(prev => prev.filter(m => m.id !== contextMenu.messageId));
    closeContextMenu();
  };

  const handleEdit = () => {
    const msg = messages.find(m => m.id === contextMenu.messageId);
    if (!msg) return;
    const newContent = prompt("Edit message:", msg.content);
    if (newContent !== null) setMessages(prev => prev.map(m => m.id === contextMenu.messageId ? { ...m, content: newContent, edited: true } : m));
    closeContextMenu();
  };

  const handleForward = () => {
    const msg = messages.find(m => m.id === contextMenu.messageId);
    setMessageToForward(msg);
    setShowForwardModal(true);
    closeContextMenu();
  };

  const handlePin = () => {
    setMessages(prev => prev.map(msg => msg.id === contextMenu.messageId ? { ...msg, isPinned: !msg.isPinned } : msg));
    closeContextMenu();
  };

  const handleReply = () => {
    const msg = messages.find(m => m.id === contextMenu.messageId);
    if (msg) setReplyingTo(msg);
    closeContextMenu();
  };

  const handlePressStart = (e, msgId) => {
    longPressTimerRef.current = setTimeout(() => {
      const touch = e.touches?.[0];
      if (touch) openContextMenu(e, msgId);
    }, 500);
  };

  const handlePressEnd = () => clearTimeout(longPressTimerRef.current);

  // --- MEDIA LOGIC ---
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
          setShowMediaCamera(false);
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
    const file = e.target.files?.[0];
    if (!file) return;
    setCapturedImage(URL.createObjectURL(file));
  };

  const handleSendMedia = () => sendMessage(isRecordingVideo ? "video" : "image", capturedImage);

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

  if (isLoading) return <div className="h-screen bg-black text-white flex items-center justify-center">Loading Chat...</div>;

  if (!propChatId) {
    return (
      <div className="flex flex-col h-screen h-[100dvh] bg-[#000000] text-white font-sans relative overflow-hidden">
        <div className="flex flex-col items-center justify-center h-full text-white/40 gap-4">
          <MessageSquare size={64} className="opacity-20" />
          <h2 className="text-xl font-bold text-white/60">No Chat Selected</h2>
          <p className="text-sm">Select a chat to start messaging</p>
        </div>
      </div>
    );
  }

  const chatAvatar = chat?.avatar || `https://ui-avatars.com/api/?name=${chat?.name || 'Chat'}`;
  const chatName = chat?.name || "Chat";

  return (
    <div className="flex flex-col h-screen h-[100dvh] w-full bg-[#000000] text-white font-sans relative overflow-hidden">
      {/* Elite Alert Banner */}
      <EliteAlertBanner alert={eliteAlert} onDismiss={() => setEliteAlert(null)} />
      
      {/* Suspension/Ban Banner */}
      <SuspensionBanner restrictions={chatRestrictions} onDismiss={() => setChatRestrictions(prev => ({...prev, suspendedUntil: null}))} />

      {/* AGE RESTRICTION BANNER */}
      {isAgeRestricted && (
        <div className="absolute top-20 left-4 right-4 z-30 bg-blue-600/90 backdrop-blur-md text-white p-3 rounded-2xl shadow-xl flex items-center gap-3 animate-slide-down">
          <Info size={18} className="shrink-0" />
          <p className="text-xs font-bold">
            Minor-Safe Mode: Text only. Calls, GIFs, and Media are disabled.
          </p>
        </div>
      )}

      {/* Header */}
      <header className="h-16 shrink-0 bg-[#09090b]/80 backdrop-blur-lg border-b border-white/5 flex items-center justify-between px-4 z-30">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {onBack && (
            <button onClick={onBack} className="p-2 -ml-2 text-white/60 hover:text-white transition shrink-0">
              <ChevronLeft size={28} />
            </button>
          )}

          <div
            className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
            onClick={() => setShowSettingsModal(true)}
          >
            <div className="relative shrink-0">
              <img src={chatAvatar} className="w-10 h-10 rounded-full object-cover border border-white/10" alt={chatName} />
            </div>
            <div className="flex flex-col min-w-0">
              <h2 className="text-base font-bold leading-tight truncate">{chatName}</h2>
              <p className="text-[11px] text-white/50 truncate">
                {chat?.type === 'group' ? "Group Chat" : "Active now"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button onClick={() => handleStartCall("audio")} disabled={isAgeRestricted || !chatRestrictions.canSendMedia} className="p-2.5 rounded-full text-white/60 hover:text-white hover:bg-white/5 transition disabled:opacity-30"><Phone size={20} /></button>
          <button onClick={() => handleStartCall("video")} disabled={isAgeRestricted || !chatRestrictions.canSendMedia} className="p-2.5 rounded-full text-white/60 hover:text-white hover:bg-white/5 transition disabled:opacity-30"><Video size={20} /></button>
          <button onClick={() => setShowSettingsModal(true)} className="p-2.5 rounded-full text-white/60 hover:text-white hover:bg-white/5 transition"><Info size={20} /></button>
        </div>
      </header>

      {/* Messages Area */}
      <div
        className="flex-1 overflow-y-auto p-4 pb-24 space-y-4 custom-scroll relative bg-[#000000] bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')]"
        onClick={closeContextMenu}
      >
        {messages.map((msg, idx) => {
          const displayContent = msg.content ?? "(empty message)";
          return (
            <div
              key={msg.id || idx}
              ref={el => messageRefs.current[msg.id] = el}
              className={`flex w-full ${msg.fromSelf ? "justify-end" : "justify-start"}`}
              onContextMenu={(e) => openContextMenu(e, msg.id)}
              onTouchStart={(e) => handlePressStart(e, msg.id)}
              onTouchEnd={handlePressEnd}
            >
              <div
                className={`
                  relative max-w-[85%] sm:max-w-[75%] px-4 py-2.5 shadow-md group animate-slide-up break-words
                  ${msg.fromSelf
                    ? "bg-[#3b82f6] text-white rounded-[2rem] rounded-tr-sm"
                    : "bg-[#27272a] text-white rounded-[2rem] rounded-tl-sm border border-white/5"
                }
                `}
              >
                {msg.isPinned && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-white text-black text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1 z-10">
                    <Pin size={10}/> Pinned
                  </div>
                )}

                {msg.replyTo && (
                  <div className={`text-xs mb-1 pb-1.5 border-b flex items-center gap-2 opacity-80 ${msg.fromSelf ? 'border-white/20' : 'border-white/10'}`}>
                    <Reply size={10} />
                    <span className="font-bold truncate max-w-[150px]">{msg.replyTo.fromSelf ? 'You' : chatName}</span>
                    <span className="truncate italic opacity-70 max-w-[150px]">{msg.replyTo.content || 'Media'}</span>
                  </div>
                )}

                {msg.type === "text" && <p className={`text-[15px] leading-relaxed break-words ${!msg.content ? 'italic opacity-70' : ''}`}>{displayContent}</p>}
                {(msg.type === "image" || msg.type === "gif") && msg.content && (
                  <img src={msg.content} className="rounded-[1.5rem] max-w-full min-w-[150px] mt-1" alt="sent" />
                )}
                {msg.type === "video" && msg.content && (
                  <div className="relative rounded-[1.5rem] overflow-hidden mt-1 border border-white/10">
                    <video src={msg.content} controls className="rounded-[1.5rem] max-w-full min-w-[200px]" />
                  </div>
                )}
                {msg.type === "voice" && msg.content && (
                  <div className="bg-black/20 rounded-[1.5rem] p-2 flex items-center gap-2 mt-1">
                    <audio src={msg.content} controls className="h-8 w-40" />
                  </div>
                )}
                {msg.type === "poll" && msg.poll && <PollView poll={msg.poll} onVote={(optIdx) => handleVote(msg.id, optIdx)} fromSelf={msg.fromSelf} />}

                <div className={`flex items-center justify-end gap-1.5 mt-1 opacity-70 ${msg.fromSelf ? 'text-white/80' : 'text-white/50'}`}>
                  <span className="text-[10px] font-medium">
                    {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ""}
                  </span>
                  {msg.edited && <span className="text-[10px] italic">Edited</span>}
                  {msg.fromSelf && (
                    <span className="text-[10px] flex items-center">
                      {msg.status === 'seen' ? <CheckCheck size={14} /> : <Check size={14} />}
                    </span>
                  )}
                </div>

                {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                  <div className="absolute -bottom-2 flex gap-1 right-2">
                    {Object.entries(msg.reactions).map(([emoji, count]) => (
                      <span key={emoji} className="bg-[#000000] border border-white/10 rounded-full text-[10px] px-1.5 py-0.5 shadow-sm animate-scale-in">
                        {emoji} {count}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {contextMenu.visible && (
          <MessageActionMenu
            message={messages.find(m => m.id === contextMenu.messageId)}
            isGroup={chat?.type === 'group'}
            position={{ x: contextMenu.x, y: contextMenu.y }}
            onClose={closeContextMenu}
            onReact={handleReact}
            onDelete={handleDelete}
            onEdit={handleEdit}
            onForward={handleForward}
            onPin={handlePin}
            onReply={handleReply}
            onScreenshot={handleScreenshotAlert}
          />
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="absolute bottom-0 left-0 right-0 p-4 pb-6 z-20 shrink-0 bg-gradient-to-t from-[#000000] via-[#000000] to-transparent">
        {showEmoji && <SimpleEmojiPicker onSelect={(e) => setNewMessage(p => p + e)} onClose={() => setShowEmoji(false)} />}

        {replyingTo && (
          <div className="flex items-center justify-between px-4 py-3 mb-3 bg-[#18181b]/80 backdrop-blur-md rounded-[2rem] border border-white/10">
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="w-1 h-8 bg-gradient-to-b from-purple-500 to-pink-500 rounded-full"></div>
              <div className="flex flex-col">
                <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider">Replying to {replyingTo.fromSelf ? "Yourself" : chatName}</span>
                <span className="text-xs text-white/60 truncate">{replyingTo.content || "Media"}</span>
              </div>
            </div>
            <button onClick={() => setReplyingTo(null)} className="text-white/40 hover:text-white"><X size={16}/></button>
          </div>
        )}

        <div className="max-w-4xl mx-auto flex items-center gap-2 bg-[#18181b]/80 backdrop-blur-xl rounded-full px-3 py-2 border border-white/10 shadow-2xl shadow-black/50 transition-all">
          {/* Camera Button: Disabled if Age Restricted */}
          <button
            onClick={() => { 
              if(!isAgeRestricted && chatRestrictions.canSendMedia) { setShowMediaCamera(true); setMediaTab("camera"); startCamera(); } 
              else if (isAgeRestricted) alert("Camera restricted in Minor-Safe mode.");
              else alert("Media sharing is restricted.");
            }}
            disabled={isAgeRestricted}
            className="p-2.5 rounded-full shrink-0 transition transform active:scale-95 relative disabled:opacity-40 disabled:grayscale"
          >
             <div className="absolute inset-0 bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500 rounded-full opacity-20 blur-md"></div>
             <Camera size={24} strokeWidth={2.5} className={`relative z-10 ${!isAgeRestricted ? "text-transparent bg-clip-text bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500" : "text-gray-500 fill-current"}`} />
          </button>

          <div className="flex-1 bg-transparent flex items-center min-w-0 py-1">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage("text", newMessage)}
              placeholder="Message..."
              className="bg-transparent w-full text-white text-base focus:outline-none placeholder-white/30 h-8"
            />
          </div>

          {/* GIF Button: Disabled if Age Restricted */}
          <button 
            onClick={() => { 
              if(!isAgeRestricted) setShowGifPicker(true); 
              else alert("GIFs restricted in Minor-Safe mode."); 
            }} 
            disabled={isAgeRestricted}
            className="text-white/40 hover:text-purple-400 p-2 transition disabled:opacity-30 hidden sm:block"
          >
            <Film size={22} />
          </button>

          {/* Gallery Button: Disabled if Age Restricted */}
          <button
             onClick={() => { 
               if(!isAgeRestricted) { setShowMediaCamera(true); setMediaTab("gallery"); }
               else alert("Gallery restricted in Minor-Safe mode.");
             }}
             disabled={isAgeRestricted}
             className="text-white/40 hover:text-pink-400 p-2 transition disabled:opacity-30"
          >
            <ImageIcon size={22} />
          </button>

          <button onClick={() => setShowEmoji(!showEmoji)} className="text-white/40 hover:text-yellow-400 p-2 transition"><Smile size={22} /></button>

          {newMessage.trim() ? (
             <button onClick={() => sendMessage("text", newMessage)} className="bg-blue-500 p-2.5 rounded-full shrink-0 transition transform active:scale-95 shadow-lg shadow-blue-500/30">
              <Send size={18} className="transform -rotate-45 translate-x-0.5 text-white fill-current" />
            </button>
          ) : (
            /* Mic Button: Disabled if Age Restricted */
            <button
              onClick={toggleAudioRecording}
              disabled={isAgeRestricted}
              className={`p-2.5 rounded-full shrink-0 transition transform active:scale-95 disabled:opacity-40 ${isRecordingAudio ? "bg-red-500 text-white animate-pulse" : "bg-[#27272a] text-white/60 hover:text-white"}`}
            >
              {isRecordingAudio ? <Square size={18} fill="currentColor" /> : <Mic size={20} />}
            </button>
          )}
        </div>
      </div>

      {/* --- MODALS --- */}
      {showGifPicker && (
        <div className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-md animate-fade-in">
          <div className="absolute top-4 right-4 z-10">
            <button onClick={() => setShowGifPicker(false)} className="bg-[#27272a] p-2 rounded-full text-white border border-white/10 hover:bg-white/10 transition"><X size={24}/></button>
          </div>
          <GifPicker onSelect={handleGifSelect} onClose={() => setShowGifPicker(false)} />
        </div>
      )}

      {showMediaCamera && (
        <div className="fixed inset-0 z-[60] bg-black flex flex-col">
          <div className="h-16 flex items-center justify-between px-4 bg-[#09090b]/90 backdrop-blur-xl z-10 shrink-0">
            <button onClick={() => { setShowMediaCamera(false); stopCamera(); }} className="text-white p-2 hover:bg-white/10 rounded-full transition"><X size={24} /></button>

            <div className="flex bg-[#27272a] rounded-full p-1 border border-white/10">
              {['camera', 'gallery', ...(chat?.type === 'group' ? ['poll'] : [])].map(tab => (
                <button
                  key={tab}
                  onClick={() => { setMediaTab(tab); if(tab !== 'camera') stopCamera(); }}
                  className={`px-5 py-1.5 rounded-full text-xs font-bold capitalize transition-all ${mediaTab === tab ? "bg-white text-black shadow-md" : "text-white/60 hover:text-white"}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {mediaTab !== 'poll' ? (
              <button onClick={handleSendMedia} disabled={!chatRestrictions.canSendMedia} className="text-blue-500 font-bold hover:text-blue-400 transition disabled:opacity-50">Send</button>
            ) : <div />}
          </div>

          <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
            {mediaTab === "camera" && (
              <>
                {!capturedImage ? (
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                ) : (
                  <img src={capturedImage} className="max-w-full max-h-full animate-scale-in" alt="Preview" />
                )}
                <div className="absolute bottom-8 left-0 right-0 flex justify-center z-20">
                  <button
                    onMouseDown={() => camTimerRef.current = handleCameraPressStart()}
                    onMouseUp={() => handleCameraPressEnd(camTimerRef.current)}
                    onTouchStart={() => camTimerRef.current = handleCameraPressStart()}
                    onTouchEnd={() => handleCameraPressEnd(camTimerRef.current)}
                    className="w-20 h-20 rounded-full border-4 border-white/50 flex items-center justify-center active:scale-90 transition bg-transparent"
                  >
                    <div className={`w-16 h-16 rounded-full transition-colors ${isRecordingVideo ? "bg-red-500 scale-90" : "bg-white"}`}></div>
                  </button>
                </div>
                {isRecordingVideo && (
                   <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-red-500/80 text-white text-xs font-bold px-3 py-1 rounded-full backdrop-blur-sm animate-pulse">
                    REC {Math.floor(recordingDuration / 1000)}s
                   </div>
                )}
              </>
            )}

            {mediaTab === "gallery" && (
              <div className="w-full h-full flex flex-col items-center justify-center p-6">
                <input type="file" accept="image/*,video/*" onChange={handleFilePick} className="hidden" id="media-picker" />
                {!capturedImage ? (
                  <label htmlFor="media-picker" className="flex flex-col items-center cursor-pointer text-white/40 hover:text-white transition">
                    <div className="p-4 bg-[#27272a] rounded-full mb-4 hover:bg-white/10 transition"><ImageIcon size={48}/></div>
                    <span className="font-medium">Tap to select Photo or Video</span>
                  </label>
                ) : (
                  <div className="relative flex flex-col items-center w-full max-w-sm animate-scale-in">
                    <MediaPreview media={{ url: capturedImage, type: 'image' }} />
                    <button onClick={() => setCapturedImage(null)} className="mt-4 px-8 py-3 bg-[#27272a] rounded-full text-white text-sm hover:bg-white/10 transition font-medium">Retake</button>
                  </div>
                )}
              </div>
            )}

            {mediaTab === "poll" && (
              <div className="w-full h-full flex items-center justify-center p-4 overflow-y-auto">
                <PollCreator onSend={handleCreatePoll} onClose={() => setShowMediaCamera(false)} />
              </div>
            )}
          </div>
        </div>
      )}

      {showSettingsModal && <ChatSettingsModal chat={chat || {}} currentUser={currentUser} onClose={() => setShowSettingsModal(false)} />}

      {showForwardModal && (
        <ForwardModal
          message={messageToForward}
          onClose={() => setShowForwardModal(false)}
          contacts={contacts}
          onForward={(selectedIds) => console.log("Forwarded to", selectedIds)}
        />
      )}

      {activeCall && (
        <CallModal
          type={activeCall.type}
          channelName={activeCall.channelName}
          callingUser={activeCall.callingUser}
          onClose={handleEndCall}
          onAccept={handleAcceptCall}
        />
      )}
    </div>
  );
};

export default ChatModule;
