import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  X, Phone, Video, Send, Mic, Camera, Smile, Image as ImageIcon,
  Info, VideoOff, MicOff, MessageSquare, Film, Check, CheckCheck,
  UserPlus, LogOut, Ban, Trash2, BarChart2, Plus, CircleDot, Users,
  Search, CornerUpLeft, Share, Pin, MoreHorizontal, Edit2, Reply, MoreVertical, 
  ChevronLeft, CheckCircle2
} from "lucide-react";

// Import your external components
// Assuming these exist in your project structure
import CallModal from "./CallModal"; 
import { MediaPreview } from "./GalleryPicker";
import GifPicker from "./GifPicker";
import { callHandler } from "../services/callHandler";

// --- MOCK DATA ---
const MOCK_CURRENT_USER = {
  id: "user-me",
  name: "You",
  avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=me"
};

const MOCK_CHAT = {
  id: "test-chat-1",
  name: "Test User",
  avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=testuser",
  type: "private",
  isOnline: true,
  messages: []
};

const MOCK_GROUP_CHAT = {
  id: "test-group-1",
  name: "Test Group",
  avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=group",
  type: "group",
  isOnline: false,
  participants: [
    { id: "user-1", name: "Alice", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=alice" },
    { id: "user-2", name: "Bob", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=bob" },
  ],
  messages: []
};

// Mock Users for Forwarding
const MOCK_CONTACTS = [
  { id: "user-1", name: "Alice", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=alice" },
  { id: "user-2", name: "Bob", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=bob" },
  { id: "user-3", name: "Charlie", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=charlie" },
  { id: "user-4", name: "David", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=david" },
  { id: "user-5", name: "Eve", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=eve" },
];

// --- SUB-COMPONENTS ---

const SimpleEmojiPicker = ({ onSelect, onClose }) => {
  const emojis = ['😀','😂','😍','🥰','😎','🤔','👍','👎','🔥','❤️','🎉','✨','💯','👀','🙏','💪','😭','😡','🤯','🥳','😴','🤒','🤢','👻','💩'];
  return (
    <div className="absolute bottom-24 left-4 glass-card p-4 rounded-2xl shadow-2xl border border-[var(--border-color)] grid grid-cols-6 gap-2 z-50 animate-fade-in w-72">
      {emojis.map((e, i) => (
        <button key={i} onClick={() => { onSelect(e); onClose(); }} className="text-2xl p-2 rounded-lg hover:bg-[var(--bg-hover)] transition">{e}</button>
      ))}
    </div>
  );
};

const TypingIndicator = () => (
  <div className="flex justify-start px-4 pb-2">
    <div className="bg-[var(--bg-tertiary)] rounded-2xl px-4 py-3 flex items-center gap-1 border border-[var(--border-color)]">
      <span className="w-2 h-2 bg-[var(--text-muted)] rounded-full animate-bounce" style={{ animationDelay: '0s' }}></span>
      <span className="w-2 h-2 bg-[var(--text-muted)] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
      <span className="w-2 h-2 bg-[var(--text-muted)] rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
    </div>
  </div>
);

const PollCreator = ({ onSend, onClose }) => {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [duration, setDuration] = useState("24h");

  const durations = [
    { label: "5m", value: "5m" }, { label: "1h", value: "1h" }, 
    { label: "12h", value: "12h" }, { label: "24h", value: "24h" }
  ];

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
    <div className="p-6 glass-card rounded-2xl max-w-md w-full mx-auto text-[var(--text-primary)] border border-[var(--border-color)] shadow-2xl animate-scale-in">
      <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-[var(--accent-color)]">
        <BarChart2 size={20} /> Create Poll
      </h3>
      <input 
        value={question} onChange={(e) => setQuestion(e.target.value)}
        placeholder="Ask a question..."
        className="w-full bg-[var(--bg-primary)] rounded-xl p-4 mb-4 border border-[var(--border-color)] focus:border-[var(--accent-color)] outline-none transition text-[var(--text-primary)]"
      />
      <div className="space-y-3 mb-6">
        {options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <CircleDot size={14} className="text-[var(--text-muted)]" />
            <input value={opt} onChange={(e) => handleOptionChange(e.target.value, i)} placeholder={`Option ${i + 1}`} maxLength={150}
              className="flex-1 bg-[var(--bg-primary)] rounded-lg p-3 text-sm border border-[var(--border-color)] focus:border-[var(--accent-color)] outline-none text-[var(--text-primary)]"
            />
            {options.length > 2 && (
              <button onClick={() => setOptions(options.filter((_, idx) => idx !== i))} className="text-[var(--danger-color)] p-2 hover:bg-[var(--danger-color)]/10 rounded-full transition">
                <X size={14} />
              </button>
            )}
          </div>
        ))}
      </div>
      <button onClick={addOption} className="text-[var(--accent-color)] text-sm flex items-center gap-2 mb-6 hover:text-[var(--accent-hover)] transition">
        <Plus size={16} /> Add Option
      </button>
      <div className="flex gap-2 mb-8 flex-wrap">
        {durations.map(d => (
          <button key={d.value} onClick={() => setDuration(d.value)}
            className={`px-4 py-2 rounded-full text-xs font-bold border transition-all duration-200 ${duration === d.value ? 'bg-[var(--accent-color)] border-[var(--accent-color)]' : 'border-[var(--border-color)] text-[var(--text-muted)]'}`}
          >
            {d.label}
          </button>
        ))}
      </div>
      <div className="flex gap-3">
        <button onClick={onClose} className="flex-1 py-3 bg-[var(--bg-hover)] rounded-xl hover:bg-[var(--bg-tertiary)] transition font-semibold text-[var(--text-secondary)]">Cancel</button>
        <button onClick={handleSend} className="premium-btn flex-1 py-3 rounded-xl text-white shadow-lg shadow-[var(--accent-color)]/20 transition">Send Poll</button>
      </div>
    </div>
  );
};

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
              className={`relative w-full text-left bg-[var(--bg-primary)]/40 rounded-xl p-3 overflow-hidden border border-[var(--border-color)] group transition-all hover:bg-[var(--bg-hover)] ${!fromSelf ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <div className="absolute inset-0 bg-[var(--accent-color)]/20 transition-all duration-500" style={{ width: `${percentage}%` }}></div>
              <div className="relative flex justify-between z-10 text-xs font-medium">
                <span>{opt}</span>
                <span>{percentage}%</span>
              </div>
            </button>
          );
        })}
      </div>
      <p className="text-[10px] text-[var(--text-muted)] mt-3 flex items-center gap-1">
        <BarChart2 size={12} /> {poll.totalVotes} votes • {poll.duration}
      </p>
    </div>
  );
};

// --- NEW: FORWARD MODAL COMPONENT ---

const ForwardModal = ({ onClose, message }) => {
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredContacts = MOCK_CONTACTS.filter(c => 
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
    // Logic to send message to selected chats would go here
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center animate-fade-in">
      <div className="glass-card w-full sm:max-w-md h-[70vh] sm:h-auto sm:max-h-[80vh] rounded-t-3xl sm:rounded-3xl border border-[var(--border-color)] flex flex-col shadow-2xl animate-slide-up">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--border-color)] shrink-0">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">Forward to...</h2>
          <button onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1">
            <X size={24} />
          </button>
        </div>

        {/* Search */}
        <div className="p-4 shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[var(--text-muted)]" size={18} />
            <input 
              type="text" 
              placeholder="Search chats..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[var(--bg-tertiary)] rounded-full py-2 pl-10 pr-4 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-color)]"
            />
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto custom-scroll px-4 pb-4">
          <div className="space-y-2">
            {filteredContacts.map(contact => (
              <div 
                key={contact.id}
                onClick={() => toggleUser(contact.id)}
                className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all border ${
                  selectedUsers.includes(contact.id) 
                    ? 'bg-[var(--accent-color)]/10 border-[var(--accent-color)]' 
                    : 'bg-[var(--bg-secondary)] border-transparent hover:bg-[var(--bg-hover)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <img src={contact.avatar} className="w-10 h-10 rounded-full object-cover" />
                  <span className="font-medium text-[var(--text-primary)]">{contact.name}</span>
                </div>
                
                {selectedUsers.includes(contact.id) ? (
                  <CheckCircle2 className="text-[var(--accent-color)]" size={20} />
                ) : (
                  <div className="w-5 h-5 rounded-full border border-[var(--text-muted)]" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--border-color)] shrink-0">
          <button 
            onClick={handleForward}
            disabled={selectedUsers.length === 0}
            className={`w-full py-3 rounded-xl font-bold transition-all ${
              selectedUsers.length > 0 
                ? 'premium-btn text-white' 
                : 'bg-[var(--bg-tertiary)] text-[var(--text-muted)] cursor-not-allowed'
            }`}
          >
            Forward Message
          </button>
        </div>
      </div>
    </div>
  );
};

// --- MESSAGE OPTIONS MENU ---

const MessageActionMenu = ({ message, isGroup, position, onClose, onReact, onDelete, onEdit, onForward, onPin, onReply }) => {
  const isOwn = message.fromSelf;
  const quickReactions = ['❤️', '👍', '😂', '😮', '😢', '😡'];

  const handleAction = (action) => {
    onClose();
    action();
  };

  return (
    <div 
      className="glass-card rounded-2xl shadow-2xl border border-[var(--border-color)] p-2 animate-scale-in origin-top-left"
      style={{ position: 'fixed', top: position.y, left: position.x, width: '280px', zIndex: 100 }}
    >
      <div className="flex justify-between border-b border-[var(--border-color)] pb-2 mb-2 px-2">
        {quickReactions.map((emoji) => (
          <button key={emoji} onClick={() => onReact(emoji)} className="text-2xl hover:scale-125 transition p-1 active:scale-90">
            {emoji}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-1">
        <button onClick={() => handleAction(onReply)} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-sm font-medium transition">
          <Reply size={18} className="text-[var(--accent-color)]" /> Reply
        </button>
        
        {isGroup && (
          <button onClick={() => handleAction(onPin)} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-sm font-medium transition">
            <Pin size={18} className="text-yellow-400" /> {message.isPinned ? 'Unpin' : 'Pin'}
          </button>
        )}

        <button onClick={() => handleAction(onForward)} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-sm font-medium transition">
          <Share size={18} className="text-green-400" /> Forward
        </button>

        {isOwn && (
          <>
            <button onClick={() => handleAction(onEdit)} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--bg-hover)] text-[var(--text-primary)] text-sm font-medium transition">
              <Edit2 size={18} className="text-purple-400" /> Edit
            </button>
            <button onClick={() => handleAction(onDelete)} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--danger-color)]/10 text-[var(--danger-color)] text-sm font-medium transition">
              <Trash2 size={18} /> Delete
            </button>
          </>
        )}
      </div>
    </div>
  );
};

// --- SETTINGS MODAL ---
const ChatSettingsModal = ({ chat, onClose, currentUser }) => {
  const isGroup = chat?.type === 'group';
  const participants = chat?.participants || [];
  const chatAvatar = chat?.avatar || MOCK_CHAT.avatar;
  const chatName = chat?.name || "Unknown Chat";

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="glass-card rounded-3xl w-full max-w-md text-[var(--text-primary)] overflow-hidden shadow-2xl border border-[var(--border-color)] relative animate-slide-up">
        <div className="relative h-32 bg-gradient-to-b from-[var(--accent-color)]/20 to-[var(--bg-secondary)] flex items-center justify-center">
          <img src={chatAvatar} className="w-24 h-24 rounded-full border-4 border-[var(--bg-secondary)] absolute -bottom-12 shadow-2xl object-cover" />
        </div>
        <div className="pt-16 pb-6 text-center border-b border-[var(--border-color)]">
          <h2 className="text-2xl font-bold">{chatName}</h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {isGroup ? `${participants.length} members` : 'Private Chat'}
          </p>
        </div>

        <div className="p-6 space-y-4 max-h-[50vh] overflow-y-auto custom-scroll">
          {isGroup ? (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider">Participants</h3>
              {participants.map(p => (
                <div key={p.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-[var(--bg-hover)] transition border border-transparent">
                  <div className="flex items-center gap-3">
                    <img src={p.avatar} className="w-10 h-10 rounded-full object-cover" />
                    <span className="text-sm font-medium">{p.name}</span>
                  </div>
                </div>
              ))}
              <button onClick={() => alert("Feature: Leave Group")} className="w-full py-3 bg-[var(--bg-hover)] text-[var(--text-primary)] rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:text-[var(--danger-color)] transition mt-4">
                <LogOut size={18} /> Leave Group
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
               <button onClick={() => alert("Feature: Delete Chat")} className="w-full py-4 bg-[var(--danger-color)]/10 border border-[var(--danger-color)]/30 text-[var(--danger-color)] rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-[var(--danger-color)]/20 transition">
                <Trash2 size={20} /> Delete Chat
              </button>
              <button onClick={() => alert("Feature: Block User")} className="w-full py-4 bg-[var(--bg-hover)] text-[var(--text-primary)] rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-[var(--bg-tertiary)] transition">
                <Ban size={20} /> Block User
              </button>
            </div>
          )}
          <button onClick={onClose} className="w-full py-3 bg-[var(--bg-hover)] rounded-xl text-[var(--text-muted)] text-sm font-medium hover:bg-[var(--bg-tertiary)] transition">Close</button>
        </div>
      </div>
    </div>
  );
};

// --- TEST MODE SELECTOR ---
const TestModeSelector = ({ testMode, setTestMode }) => (
  <div className="fixed top-4 left-4 z-[200] glass-card border border-[var(--border-color)] rounded-2xl p-4 shadow-2xl">
    <div className="flex items-center gap-2 mb-3">
      <div className="w-2 h-2 bg-[var(--accent-color)] rounded-full animate-pulse"></div>
      <span className="text-xs font-bold text-[var(--accent-color)] uppercase tracking-wider">Test Mode</span>
    </div>
    <div className="flex flex-col gap-2">
      {['empty-dm', 'empty-group', 'with-messages', 'null-chat'].map(mode => (
        <button key={mode} onClick={() => setTestMode(mode)}
          className={`px-4 py-2 rounded-lg text-xs font-medium transition-all capitalize ${testMode === mode ? 'bg-[var(--accent-color)] text-white' : 'bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}
        >
          {mode.replace('-', ' ')}
        </button>
      ))}
    </div>
  </div>
);

// --- MAIN CHAT MODULE ---

const ChatModule = ({ chat: propChat, currentUser: propCurrentUser, onBack }) => {
  const messagesEndRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioRecorderRef = useRef(null);
  const camTimerRef = useRef(null);
  const longPressTimerRef = useRef(null);
  
  // Store refs for messages to calculate position
  const messageRefs = useRef({});

  // Test mode state
  const [testMode, setTestMode] = useState('empty-dm');
  const [contextMenu, setContextMenu] = useState({ visible: false, messageId: null, x: 0, y: 0 });
  const [replyingTo, setReplyingTo] = useState(null);
  const [messageToForward, setMessageToForward] = useState(null); // For Forward Modal

  const getTestChat = useMemo(() => {
    switch (testMode) {
      case 'empty-dm': return MOCK_CHAT;
      case 'empty-group': return MOCK_GROUP_CHAT;
      case 'with-messages': return { ...MOCK_CHAT, messages: [
        { id: 1, fromSelf: false, type: "text", content: "Hey! Testing the new bubbles?", timestamp: new Date(Date.now() - 60000).toISOString(), status: "seen" },
        { id: 2, fromSelf: true, type: "text", content: "Yes, looks clean with the new variables.", timestamp: new Date(Date.now() - 50000).toISOString(), status: "seen" },
        { id: 3, fromSelf: false, type: "image", content: "https://picsum.photos/300/200", timestamp: new Date(Date.now() - 20000).toISOString(), status: "seen" },
      ]};
      case 'null-chat': return null;
      default: return MOCK_CHAT;
    }
  }, [testMode]);

  const chat = propChat || getTestChat;
  const currentUser = propCurrentUser || MOCK_CURRENT_USER;
  const isGroup = chat?.type === 'group';

  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const [showMediaCamera, setShowMediaCamera] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showPollCreator, setShowPollCreator] = useState(false);
  const [showForwardModal, setShowForwardModal] = useState(false);
  
  const [mediaTab, setMediaTab] = useState("camera");
  const [capturedImage, setCapturedImage] = useState(null);
  
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [activeCall, setActiveCall] = useState(null);

  useEffect(() => setMessages(chat?.messages || []), [chat, testMode]);
  useEffect(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), [messages]);
  
  useEffect(() => {
    let interval;
    if (isRecordingVideo) interval = setInterval(() => setRecordingDuration(p => p + 100), 100);
    return () => clearInterval(interval);
  }, [isRecordingVideo]);

  const hasMediaSupport = () => typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia;

  // --- Handlers ---

  const sendMessage = (type, content, extraData = null) => {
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
    
    setTimeout(() => setMessages(p => p.map(m => m.id === tempMsg.id ? {...m, status: 'seen'} : m)), 2000);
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

  // Call Connection Logic
  const handleStartCall = (type) => {
    setActiveCall({ 
      type, 
      channelName: chat?.id || "test", 
      callingUser: chat?.name || "Test User",
      callingAvatar: chat?.avatar
    });
  };
  
  const handleEndCall = () => setActiveCall(null);
  const handleAcceptCall = () => console.log("Call accepted");

  // --- Context Menu Logic ---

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

  // --- Media Logic ---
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

  // --- RENDER ---

  if (testMode === 'null-chat' && !propChat) {
    return (
      <div className="flex flex-col h-screen h-[100dvh] bg-[var(--bg-primary)] text-[var(--text-primary)] font-sans relative overflow-hidden">
        <TestModeSelector testMode={testMode} setTestMode={setTestMode} />
        <div className="flex flex-col items-center justify-center h-full text-[var(--text-muted)] gap-4">
          <MessageSquare size={64} className="opacity-30" />
          <h2 className="text-xl font-bold text-[var(--text-secondary)]">No Chat Selected</h2>
          <p className="text-sm">Select a chat to start messaging</p>
        </div>
      </div>
    );
  }

  const chatAvatar = chat?.avatar || MOCK_CHAT.avatar;
  const chatName = chat?.name || "Unknown Chat";
  const chatIsOnline = chat?.isOnline ?? false;

  return (
    <div className="flex flex-col h-screen h-[100dvh] w-full bg-[var(--bg-primary)] text-[var(--text-primary)] font-sans relative overflow-hidden">
      
      {!propChat && <TestModeSelector testMode={testMode} setTestMode={setTestMode} />}
      
      {/* Header - Fixed Height for all devices */}
      <header className="h-16 shrink-0 bg-[var(--bg-secondary)] backdrop-blur-md border-b border-[var(--border-color)] flex items-center justify-between px-4 z-30">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {/* Back Button - Visible if prop provided or on mobile logic if desired */}
          {onBack && (
            <button onClick={onBack} className="p-2 -ml-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition shrink-0">
              <ChevronLeft size={28} />
            </button>
          )}
          
          {/* Avatar & Info */}
          <div 
            className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
            onClick={() => setShowSettingsModal(true)}
          >
            <div className="relative shrink-0">
              <img src={chatAvatar} className="w-10 h-10 rounded-full object-cover border-2 border-[var(--bg-hover)]" alt={chatName} />
              {!isGroup && <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[var(--bg-secondary)] ${chatIsOnline ? "bg-[var(--accent-color)]" : "bg-[var(--text-muted)]"}`} />}
              {isGroup && <span className="absolute -bottom-1 -right-1 bg-[var(--bg-hover)] rounded-full p-0.5"><Users size={10} className="text-[var(--text-muted)]"/></span>}
            </div>
            <div className="flex flex-col min-w-0">
              <h2 className="text-base font-bold leading-tight truncate">{chatName}</h2>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                {isGroup ? "Tap for info" : (chatIsOnline ? "Active now" : "Last seen")}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button onClick={() => handleStartCall("audio")} className="p-2.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition"><Phone size={20} /></button>
          <button onClick={() => handleStartCall("video")} className="p-2.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition"><Video size={20} /></button>
          <button onClick={() => setShowSettingsModal(true)} className="p-2.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition"><Info size={20} /></button>
        </div>
      </header>

      {/* Messages Area - Flex grow to fill space, scrollable internally */}
      <div 
        className="flex-1 overflow-y-auto p-4 pb-24 space-y-4 custom-scroll relative bg-[var(--bg-primary)]" 
        onClick={closeContextMenu}
      >
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-[var(--text-muted)] text-sm gap-2">
            <MessageSquare size={48} className="opacity-20" />
            <span className="opacity-50">Say hello!</span>
          </div>
        )}
        
        {messages.map((msg, idx) => {
          const displayContent = msg.content ?? "(empty message)";
          const isEmpty = msg.content === null || msg.content === undefined || msg.content === "";
          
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
                  relative max-w-[85%] sm:max-w-[75%] px-4 py-2 shadow-sm group animate-slide-up break-words
                  ${msg.fromSelf 
                    ? "bg-gradient-to-br from-[var(--accent-color)] to-[var(--accent-hover)] text-white rounded-2xl rounded-tr-sm" 
                    : "bg-[var(--bg-tertiary)] text-[var(--text-primary)] rounded-2xl rounded-tl-sm border border-[var(--border-color)]"
                }
                `}
              >
                {/* Pinned Indicator */}
                {msg.isPinned && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-yellow-500 text-black text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1 z-10">
                    <Pin size={10}/> Pinned
                  </div>
                )}

                {/* Reply Context */}
                {msg.replyTo && (
                  <div className={`text-xs mb-1 pb-1 border-b flex items-center gap-2 opacity-80 ${msg.fromSelf ? 'border-white/10' : 'border-[var(--border-color)]'}`}>
                    <Reply size={10} />
                    <span className="font-bold truncate max-w-[150px]">{msg.replyTo.fromSelf ? 'You' : chatName}</span>
                    <span className="truncate italic opacity-70 max-w-[150px]">{msg.replyTo.content || 'Media'}</span>
                  </div>
                )}

                {msg.type === "text" && (
                  <p className={`text-sm leading-relaxed break-words ${isEmpty ? 'italic opacity-70' : ''}`}>
                    {displayContent}
                  </p>
                )}
                
                {(msg.type === "image" || msg.type === "gif") && msg.content && (
                  <img src={msg.content} className="rounded-xl max-w-full min-w-[150px] mt-1" alt="sent" />
                )}
                
                {msg.type === "video" && msg.content && (
                  <div className="relative rounded-xl overflow-hidden mt-1">
                    <video src={msg.content} controls className="rounded-xl max-w-full min-w-[200px]" />
                  </div>
                )}
                
                {msg.type === "voice" && msg.content && (
                  <div className="bg-black/10 rounded-xl p-2 flex items-center gap-2 mt-1">
                    <audio src={msg.content} controls className="h-8 w-40" />
                  </div>
                )}

                {msg.type === "poll" && msg.poll && <PollView poll={msg.poll} onVote={(optIdx) => handleVote(msg.id, optIdx)} fromSelf={msg.fromSelf} />}

                {/* Meta Data */}
                <div className={`flex items-center justify-end gap-1 mt-1 opacity-70 ${msg.fromSelf ? 'text-white/80' : 'text-[var(--text-muted)]'}`}>
                  <span className="text-[10px]">
                    {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "No time"}
                  </span>
                  {msg.edited && <span className="text-[10px] italic">(edited)</span>}
                  {msg.fromSelf && (
                    <span className="text-[10px] flex items-center">
                      {msg.status === 'seen' ? <CheckCheck size={12} /> : <Check size={12} />}
                    </span>
                  )}
                </div>

                {/* Reactions Display */}
                {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                  <div className="absolute -bottom-2 flex gap-1 right-2">
                    {Object.entries(msg.reactions).map(([emoji, count]) => (
                      <span key={emoji} className="bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-full text-[10px] px-1.5 py-0.5 shadow-sm animate-scale-in">
                        {emoji} {count}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        
        {/* Menu Portal/Render */}
        {contextMenu.visible && (
          <MessageActionMenu
            message={messages.find(m => m.id === contextMenu.messageId)}
            isGroup={isGroup}
            position={{ x: contextMenu.x, y: contextMenu.y }}
            onClose={closeContextMenu}
            onReact={handleReact}
            onDelete={handleDelete}
            onEdit={handleEdit}
            onForward={handleForward}
            onPin={handlePin}
            onReply={handleReply}
          />
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area - Fixed at bottom */}
      <div className="absolute bottom-0 left-0 right-0 bg-[var(--bg-secondary)] border-t border-[var(--border-color)] p-3 z-20 pb-safe shrink-0">
        
        {showEmoji && <SimpleEmojiPicker onSelect={(e) => setNewMessage(p => p + e)} onClose={() => setShowEmoji(false)} />}

        {/* Reply Preview */}
        {replyingTo && (
          <div className="flex items-center justify-between px-3 py-2 mb-2 glass rounded-xl border border-[var(--border-color)]">
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="w-0.5 h-6 bg-[var(--accent-color)] rounded-full"></div>
              <div className="flex flex-col">
                <span className="text-[10px] text-[var(--text-muted)] font-bold uppercase">Replying to {replyingTo.fromSelf ? "Yourself" : chatName}</span>
                <span className="text-xs text-[var(--text-secondary)] truncate">{replyingTo.content || "Media"}</span>
              </div>
            </div>
            <button onClick={() => setReplyingTo(null)} className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"><X size={16}/></button>
          </div>
        )}

        <div className="max-w-4xl mx-auto flex items-end gap-2 bg-[var(--bg-tertiary)] rounded-full px-3 py-2 border border-[var(--border-color)] focus-within:border-[var(--accent-color)]/50 transition-all">
          
          {/* Camera/Gallery Toggle */}
          <button
            onClick={() => { setShowMediaCamera(true); setMediaTab("camera"); startCamera(); }}
            className="p-2.5 rounded-full text-[var(--text-muted)] hover:text-[var(--accent-color)] hover:bg-[var(--bg-hover)] transition shrink-0"
          >
            <Camera size={22} />
          </button>

          {/* Input */}
          <div className="flex-1 bg-transparent flex items-center min-w-0">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage("text", newMessage)}
              placeholder="Message..."
              className="bg-transparent w-full text-[var(--text-primary)] text-base focus:outline-none placeholder-[var(--text-muted)] h-10"
            />
          </div>

          {/* Gif Picker Connection */}
          <button onClick={() => setShowGifPicker(true)} className="text-[var(--text-muted)] hover:text-[var(--accent-color)] p-2 transition hidden sm:block"><Film size={20} /></button>
          
          {/* Gallery Picker Connection */}
          <button 
             onClick={() => { setShowMediaCamera(true); setMediaTab("gallery"); }}
             className="text-[var(--text-muted)] hover:text-[var(--accent-color)] p-2 transition"
          >
            <ImageIcon size={22} />
          </button>

          <button onClick={() => setShowEmoji(!showEmoji)} className="text-[var(--text-muted)] hover:text-yellow-400 p-2 transition"><Smile size={22} /></button>

          {newMessage.trim() ? (
             <button onClick={() => sendMessage("text", newMessage)} className="premium-btn p-2.5 rounded-full shrink-0 transition shadow-lg">
              <Send size={20} className="transform -rotate-45 translate-x-0.5 text-white" />
            </button>
          ) : (
            <button
              onClick={toggleAudioRecording}
              className={`p-2.5 rounded-full shrink-0 transition ${isRecordingAudio ? "bg-[var(--danger-color)] text-white animate-pulse" : "bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"}`}
            >
              <Mic size={22} />
            </button>
          )}
        </div>
      </div>

      {/* --- MODALS --- */}
      
      {/* Gif Picker Modal */}
      {showGifPicker && (
        <div className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-sm animate-fade-in">
          <div className="absolute top-4 right-4 z-10">
            <button onClick={() => setShowGifPicker(false)} className="bg-[var(--bg-tertiary)] p-2 rounded-full text-white border border-[var(--border-color)]"><X size={24}/></button>
          </div>
          <GifPicker onSelect={handleGifSelect} onClose={() => setShowGifPicker(false)} />
        </div>
      )}

      {/* Camera/Gallery Media Modal */}
      {showMediaCamera && (
        <div className="fixed inset-0 z-[60] bg-black flex flex-col">
          <div className="h-16 flex items-center justify-between px-4 bg-[var(--bg-secondary)] z-10 border-b border-[var(--border-color)] shrink-0">
            <button onClick={() => { setShowMediaCamera(false); stopCamera(); }} className="text-[var(--text-primary)] p-2"><X size={24} /></button>
            
            <div className="flex bg-[var(--bg-primary)] rounded-full p-1 border border-[var(--border-color)]">
              {['camera', 'gallery', ...(isGroup ? ['poll'] : [])].map(tab => (
                <button 
                  key={tab}
                  onClick={() => { setMediaTab(tab); if(tab !== 'camera') stopCamera(); }}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize transition ${mediaTab === tab ? "bg-[var(--accent-color)] text-white" : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {mediaTab !== 'poll' ? (
              <button onClick={handleSendMedia} className="text-[var(--accent-color)] font-bold">Send</button>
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
                    className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center active:scale-95 transition bg-transparent"
                  >
                    <div className={`w-14 h-14 rounded-full transition-colors ${isRecordingVideo ? "bg-[var(--danger-color)] scale-90" : "bg-white"}`}></div>
                  </button>
                </div>
              </>
            )}

            {mediaTab === "gallery" && (
              <div className="w-full h-full flex flex-col items-center justify-center p-6">
                <input type="file" accept="image/*,video/*" onChange={handleFilePick} className="hidden" id="media-picker" />
                {!capturedImage ? (
                  <label htmlFor="media-picker" className="flex flex-col items-center cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)] transition">
                    <div className="p-4 bg-[var(--bg-tertiary)] rounded-full mb-4"><ImageIcon size={48}/></div>
                    <span className="font-medium">Tap to select Photo or Video</span>
                  </label>
                ) : (
                  <div className="relative flex flex-col items-center w-full max-w-sm animate-scale-in">
                    <MediaPreview media={{ url: capturedImage, type: 'image' }} />
                    <button onClick={() => setCapturedImage(null)} className="mt-4 px-6 py-2 bg-[var(--bg-hover)] rounded-full text-[var(--text-primary)] text-sm hover:bg-[var(--bg-tertiary)] transition">Retake</button>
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

      {/* Settings Modal */}
      {showSettingsModal && <ChatSettingsModal chat={chat || {}} currentUser={currentUser} onClose={() => setShowSettingsModal(false)} />}
      
      {/* Forward Modal */}
      {showForwardModal && (
        <ForwardModal 
          message={messageToForward} 
          onClose={() => setShowForwardModal(false)} 
          onForward={(selectedIds) => console.log("Forwarded to", selectedIds)} 
        />
      )}

      {/* Call Modal - Connected */}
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
