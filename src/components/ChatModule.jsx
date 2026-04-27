import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  X, Phone, Video, Send, Mic, Camera, Smile, Image as ImageIcon,
  Info, VideoOff, MicOff, MessageSquare, Film, Check, CheckCheck,
  UserPlus, LogOut, Ban, Trash2, BarChart2, Plus, CircleDot, Users,
  Search, CornerUpLeft, Share, Pin, MoreHorizontal, Edit2, Reply
} from "lucide-react";

// Import your external components (Assuming these exist as per your original code)
import { callHandler } from "../services/callHandler";
import CallModal from "./CallModal"; 
import { MediaPreview } from "./GalleryPicker";
import GifPicker from "./GifPicker";

// --- TEST MOCK DATA ---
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
    { id: "user-3", name: "Charlie", avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=charlie" },
  ],
  messages: []
};

// --- SUB-COMPONENTS ---

const SimpleEmojiPicker = ({ onSelect, onClose }) => {
  const emojis = ['😀','😂','😍','🥰','😎','🤔','👍','👎','🔥','❤️','🎉','✨','💯','👀','🙏','💪','😭','😡','🤯','🥳','😴','🤒','🤢','👻','💩','🤖','👽','🎃'];
  return (
    <div className="absolute bottom-24 left-4 bg-gray-800 p-4 rounded-2xl shadow-2xl border border-gray-700 grid grid-cols-6 gap-2 z-50 fade-in w-72">
      {emojis.map((e, i) => (
        <button key={i} onClick={() => { onSelect(e); onClose(); }} className="text-2xl hover:bg-gray-700 rounded p-1 transition">{e}</button>
      ))}
    </div>
  );
};

const TypingIndicator = () => (
  <div className="flex justify-start px-4 pb-2">
    <div className="bg-gray-800 rounded-2xl px-4 py-3 flex items-center gap-1">
      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></span>
      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
    </div>
  </div>
);

const ActiveUserBubble = ({ users }) => {
  if (!users || users.length === 0) return null;
  return (
    <div className="absolute bottom-28 right-4 z-20 flex flex-col items-center space-y-2 animate-fade-in">
      {users.slice(0, 3).map((user, i) => (
        <div key={user.id} className="relative" style={{ zIndex: 10 - i }}>
          <img 
            src={user.avatar} 
            className="w-12 h-12 rounded-full border-2 border-green-500 shadow-xl object-cover"
            title={`${user.name} is viewing`}
          />
          <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-900"></span>
        </div>
      ))}
    </div>
  );
};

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
    <div className="p-6 bg-gray-900 rounded-xl max-w-md w-full mx-auto text-white border border-gray-800 shadow-2xl">
      <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
        <BarChart2 className="text-blue-500" /> Create Poll
      </h3>
      <input 
        value={question} 
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Ask a question..."
        maxLength={150}
        className="w-full bg-gray-800 rounded-xl p-4 mb-4 border border-gray-700 focus:border-blue-500 outline-none transition text-white"
      />
      
      <div className="space-y-3 mb-6">
        {options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2">
            <CircleDot size={18} className="text-gray-500" />
            <input 
              value={opt}
              onChange={(e) => handleOptionChange(e.target.value, i)}
              placeholder={`Option ${i + 1}`}
              maxLength={150}
              className="flex-1 bg-gray-800 rounded-lg p-3 text-sm border border-gray-700 focus:border-blue-500 outline-none text-white"
            />
            {options.length > 2 && (
              <button onClick={() => setOptions(options.filter((_, idx) => idx !== i))} className="text-red-400 p-2 hover:bg-red-900/30 rounded-full transition">
                <X size={16} />
              </button>
            )}
          </div>
        ))}
      </div>

      <button onClick={addOption} className="text-blue-400 text-sm flex items-center gap-2 mb-6 hover:text-blue-300 transition">
        <Plus size={18} /> Add Option
      </button>

      <div className="flex gap-2 mb-8 flex-wrap">
        {durations.map(d => (
          <button 
            key={d.value}
            onClick={() => setDuration(d.value)}
            className={`px-4 py-2 rounded-full text-xs font-bold border transition-all duration-200 ${duration === d.value ? 'bg-blue-600 border-blue-600 scale-105' : 'border-gray-600 text-gray-400 hover:border-gray-400'}`}
          >
            {d.label}
          </button>
        ))}
      </div>

      <div className="flex gap-3">
        <button onClick={onClose} className="flex-1 py-3 bg-gray-800 rounded-xl hover:bg-gray-700 transition font-semibold">Cancel</button>
        <button onClick={handleSend} className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold shadow-lg shadow-blue-600/30 transition">Send Poll</button>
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
            <button 
              key={i} 
              onClick={() => !fromSelf && onVote(i)}
              className={`relative w-full text-left bg-gray-900/40 rounded-xl p-3 overflow-hidden border border-gray-700/50 group transition-all hover:bg-gray-800 ${!fromSelf ? 'cursor-pointer' : 'cursor-default'}`}
            >
              <div className="absolute inset-0 bg-blue-600/20 transition-all duration-500" style={{ width: `${percentage}%` }}></div>
              <div className="relative flex justify-between z-10 text-xs font-medium">
                <span>{opt}</span>
                <span>{percentage}%</span>
              </div>
            </button>
          );
        })}
      </div>
      <p className="text-[10px] text-gray-500 mt-3 flex items-center gap-1">
        <BarChart2 size={12} /> {poll.totalVotes} votes • Ends in {poll.duration}
      </p>
    </div>
  );
};

// --- NEW: Message Action Menu Component ---

const MessageActionMenu = ({ message, currentUser, isGroup, onClose, position, onReact, onDelete, onEdit, onForward, onPin, onReply }) => {
  const isOwn = message.fromSelf;
  
  // Menu items configuration
  const quickReactions = ['❤️', '👍', '😂', '😮', '😢', '😡'];

  const handleAction = (action) => {
    onClose();
    action();
  };

  return (
    <div 
      className="fixed z-50 bg-[#27272a] rounded-xl shadow-2xl border border-gray-700 p-2 w-64 animate-fade-in-up"
      style={{ top: position.y, left: position.x, transform: 'translate(-50%, -100%)', marginTop: '-10px' }}
    >
      {/* Quick Reactions Row */}
      <div className="flex justify-between border-b border-gray-700 pb-2 mb-2">
        {quickReactions.map((emoji) => (
          <button 
            key={emoji} 
            onClick={() => onReact(emoji)}
            className="text-2xl hover:scale-125 transition p-1"
          >
            {emoji}
          </button>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col gap-1">
        {/* Reply - Available for everyone */}
        <button 
          onClick={() => handleAction(onReply)}
          className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-700 text-white text-sm font-medium transition"
        >
          <Reply size={18} className="text-blue-400" /> Reply
        </button>

        {/* Pin/Unpin - Only for Group Chats (usually admins, but allowing user here as requested) */}
        {isGroup && (
          <button 
            onClick={() => handleAction(onPin)}
            className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-700 text-white text-sm font-medium transition"
          >
            <Pin size={18} className="text-yellow-400" /> {message.isPinned ? 'Unpin' : 'Pin'}
          </button>
        )}

        {/* Forward - Available for everyone */}
        <button 
          onClick={() => handleAction(onForward)}
          className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-700 text-white text-sm font-medium transition"
        >
          <Share size={18} className="text-green-400" /> Forward
        </button>

        {/* Edit & Delete - Only for Own Messages */}
        {isOwn && (
          <>
            <button 
              onClick={() => handleAction(onEdit)}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-700 text-white text-sm font-medium transition"
            >
              <Edit2 size={18} className="text-purple-400" /> Edit
            </button>
            <button 
              onClick={() => handleAction(onDelete)}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-red-900/30 text-red-400 text-sm font-medium transition"
            >
              <Trash2 size={18} /> Delete
            </button>
          </>
        )}
      </div>
    </div>
  );
};

const ChatSettingsModal = ({ chat, onClose, currentUser }) => {
  const isGroup = chat?.type === 'group';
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
      onClose();
    }
  };

  const handleBlockSelected = () => {
    if (selectedUsers.length === 0) return;
    if (window.confirm(`Block ${selectedUsers.length} user(s)?`)) {
      console.log("Blocking users:", selectedUsers);
      setSelectedUsers([]);
      onClose();
    }
  };

  const handleDeleteChat = () => {
    if (window.confirm("Delete this chat for you? This cannot be undone.")) {
      console.log("Deleting chat...");
      onClose();
    }
  };

  const participants = chat?.participants || [];
  const chatAvatar = chat?.avatar || MOCK_CHAT.avatar;
  const chatName = chat?.name || "Unknown Chat";

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-gray-900 rounded-3xl w-full max-w-md text-white overflow-hidden shadow-2xl border border-gray-800 relative">
        {/* Header */}
        <div className="relative h-32 bg-gradient-to-b from-blue-600/30 to-gray-900 flex items-center justify-center">
          <img src={chatAvatar} className="w-24 h-24 rounded-full border-4 border-gray-900 absolute -bottom-12 shadow-2xl object-cover" />
        </div>
        <div className="pt-16 pb-6 text-center border-b border-gray-800">
          <h2 className="text-2xl font-bold">{chatName}</h2>
          <p className="text-xs text-gray-400 mt-1">
            {isGroup ? `${participants.length} members` : 'Private Chat'}
          </p>
        </div>

        <div className="p-6 space-y-4 max-h-[50vh] overflow-y-auto custom-scroll">
          {isGroup ? (
            <>
              {/* Participants List for Group */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Participants</h3>
                {participants.map(p => (
                  <div 
                    key={p.id} 
                    onClick={() => p.id !== currentUser?.id && toggleUserSelect(p.id)}
                    className={`flex items-center justify-between p-3 rounded-xl transition cursor-pointer ${selectedUsers.includes(p.id) ? 'bg-red-500/20 border border-red-500/30' : 'hover:bg-gray-800 border border-transparent'}`}
                  >
                    <div className="flex items-center gap-3">
                      <img src={p.avatar} className="w-10 h-10 rounded-full object-cover" />
                      <span className="text-sm font-medium">{p.name}</span>
                    </div>
                    {selectedUsers.includes(p.id) && <Ban size={18} className="text-red-400" />}
                  </div>
                ))}
                {participants.length === 0 && (
                  <p className="text-sm text-gray-500 text-center py-4">No participants</p>
                )}
              </div>

              {selectedUsers.length > 0 && (
                <button onClick={handleBlockSelected} className="w-full py-3 bg-red-600/20 text-red-400 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-red-600/30 transition">
                  <Ban size={18} /> Block Selected ({selectedUsers.length})
                </button>
              )}

              <button onClick={handleLeaveGroup} className="w-full py-3 bg-gray-800 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-gray-700 transition">
                <LogOut size={18} /> Leave Group
              </button>
            </>
          ) : (
            <>
              {/* DM Options */}
              <button onClick={handleDeleteChat} className="w-full py-4 bg-red-600/10 border border-red-600/30 text-red-400 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-red-600/20 transition mb-3">
                <Trash2 size={20} /> Delete Chat
              </button>
              <button onClick={() => { alert("User Blocked"); onClose(); }} className="w-full py-4 bg-gray-800 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-gray-700 transition">
                <Ban size={20} /> Block User
              </button>
            </>
          )}
          
          <button onClick={onClose} className="w-full py-3 bg-gray-800/50 rounded-xl text-gray-300 text-sm font-medium hover:bg-gray-800 transition">Close</button>
        </div>
      </div>
    </div>
  );
};

// --- TEST MODE SELECTOR ---
const TestModeSelector = ({ testMode, setTestMode }) => (
  <div className="fixed top-4 left-4 z-[200] bg-gray-900/95 backdrop-blur-md border border-gray-700 rounded-2xl p-4 shadow-2xl">
    <div className="flex items-center gap-2 mb-3">
      <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></div>
      <span className="text-xs font-bold text-yellow-400 uppercase tracking-wider">Test Mode</span>
    </div>
    <div className="flex flex-col gap-2">
      <button
        onClick={() => setTestMode('empty-dm')}
        className={`px-4 py-2 rounded-lg text-xs font-medium transition-all ${testMode === 'empty-dm' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'}`}
      >
        Empty DM
      </button>
      <button
        onClick={() => setTestMode('empty-group')}
        className={`px-4 py-2 rounded-lg text-xs font-medium transition-all ${testMode === 'empty-group' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'}`}
      >
        Empty Group
      </button>
      <button
        onClick={() => setTestMode('with-messages')}
        className={`px-4 py-2 rounded-lg text-xs font-medium transition-all ${testMode === 'with-messages' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'}`}
      >
        With Messages
      </button>
      <button
        onClick={() => setTestMode('null-chat')}
        className={`px-4 py-2 rounded-lg text-xs font-medium transition-all ${testMode === 'null-chat' ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'}`}
      >
        Null Chat
      </button>
    </div>
  </div>
);

// --- 2. MAIN CHAT COMPONENT ---

const ChatModule = ({ chat: propChat, currentUser: propCurrentUser }) => {
  const messagesEndRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioRecorderRef = useRef(null);
  const camTimerRef = useRef(null);
  const longPressTimerRef = useRef(null);

  // Test mode state
  const [testMode, setTestMode] = useState('empty-dm');

  // Message Actions State
  const [contextMenu, setContextMenu] = useState({ visible: false, messageId: null, x: 0, y: 0 });
  const [replyingTo, setReplyingTo] = useState(null);

  // Get test chat based on mode
  const getTestChat = useMemo(() => {
    switch (testMode) {
      case 'empty-dm':
        return MOCK_CHAT;
      case 'empty-group':
        return MOCK_GROUP_CHAT;
      case 'with-messages':
        return {
          ...MOCK_CHAT,
          messages: [
            { id: 1, fromSelf: false, type: "text", content: "Hey! How are you?", timestamp: new Date(Date.now() - 60000).toISOString(), status: "seen" },
            { id: 2, fromSelf: true, type: "text", content: "I'm good! Just testing the chat.", timestamp: new Date(Date.now() - 50000).toISOString(), status: "seen" },
            { id: 3, fromSelf: false, type: "text", content: "Nice, everything looks good! 👍", timestamp: new Date(Date.now() - 40000).toISOString(), status: "seen" },
            { id: 4, fromSelf: true, type: "text", content: "Testing empty message:", timestamp: new Date(Date.now() - 30000).toISOString(), status: "sent" },
            { id: 5, fromSelf: false, type: "text", content: "", timestamp: new Date(Date.now() - 25000).toISOString(), status: "seen" },
            { id: 6, fromSelf: true, type: "image", content: "https://picsum.photos/300/200", timestamp: new Date(Date.now() - 20000).toISOString(), status: "delivered" },
            { id: 7, fromSelf: false, type: "gif", content: "https://media.tenor.com/xyz.gif", timestamp: new Date(Date.now() - 15000).toISOString(), status: "seen" },
            { id: 8, fromSelf: true, type: "poll", content: "New Poll", poll: { question: "Best framework?", options: ["React", "Vue", "Angular"], duration: "24h", voters: {}, totalVotes: 0 }, timestamp: new Date(Date.now() - 10000).toISOString(), status: "sent" },
            { id: 9, fromSelf: false, type: "text", content: null, timestamp: new Date(Date.now() - 5000).toISOString(), status: "seen" },
            { id: 10, fromSelf: true, type: "text", content: undefined, timestamp: new Date().toISOString(), status: "sent" },
          ]
        };
      case 'null-chat':
        return null;
      default:
        return MOCK_CHAT;
    }
  }, [testMode]);

  // Use prop chat if provided, otherwise use test chat
  const chat = propChat || getTestChat;
  const currentUser = propCurrentUser || MOCK_CURRENT_USER;

  const isGroup = chat?.type === 'group';

  // State
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  
  // Modals
  const [showGifPicker, setShowGifPicker] = useState(false);
  const [showMediaModal, setShowMediaModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showPollCreator, setShowPollCreator] = useState(false);
  const [showForwardModal, setShowForwardModal] = useState(false); // Mock Forward State
  
  // Media Specifics
  const [mediaTab, setMediaTab] = useState("camera");
  const [capturedImage, setCapturedImage] = useState(null);
  
  // Recording States
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);

  // Call Modal State
  const [activeCall, setActiveCall] = useState(null);

  // Interaction State
  const [isTyping, setIsTyping] = useState(false);
  const [viewingUsers, setViewingUsers] = useState([]);

  // Sync messages when chat prop changes
  useEffect(() => {
    setMessages(chat?.messages || []);
  }, [chat, testMode]);

  // Scroll to bottom on messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Media Support Check
  const hasMediaSupport = () => typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia;
  
  useEffect(() => {
    let interval;
    if (isRecordingVideo) interval = setInterval(() => setRecordingDuration((p) => p + 100), 100);
    return () => clearInterval(interval);
  }, [isRecordingVideo]);

  // --- Handlers ---

  const sendMessage = (type, content, extraData = null) => {
    // Allow sending even with empty content for testing
    const tempMsg = {
      id: Date.now(),
      fromSelf: true,
      type,
      content: content || "", // Default to empty string instead of blocking
      timestamp: new Date().toISOString(),
      status: "sent", 
      ...extraData
    };

    // If replying, attach reply metadata
    if (replyingTo) {
      tempMsg.replyTo = replyingTo;
      setReplyingTo(null);
    }

    setMessages((prev) => [...prev, tempMsg]);
    
    setCapturedImage(null);
    setNewMessage("");
    setShowMediaModal(false);
    setShowGifPicker(false);
    setShowPollCreator(false);
    
    // Simulate "Seen"
    setTimeout(() => {
      setMessages(prev => prev.map(m => m.id === tempMsg.id ? {...m, status: 'seen'} : m));
    }, 2000);
  };

  const handleGifSelect = (gif) => {
    const url = gif?.media?.[0]?.tinygif?.url || gif?.media?.[0]?.gif?.url || gif?.url || "";
    sendMessage("gif", url);
  };

  const handleCreatePoll = (pollData) => {
    sendMessage("poll", "New Poll", { poll: pollData });
  };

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
    console.log("Starting call:", type);
    setActiveCall({ type, channelName: chat?.id || "test-channel", callingUser: chat?.name || "Test User" });
  };

  const handleEndCall = () => {
    console.log("Ending call");
    setActiveCall(null);
  };

  // --- Message Action Handlers ---

  const openContextMenu = (e, messageId) => {
    e.preventDefault();
    // Close existing
    if (contextMenu.visible && contextMenu.messageId === messageId) {
      setContextMenu({ visible: false, messageId: null, x: 0, y: 0 });
      return;
    }
    
    const x = e.clientX || e.touches?.[0]?.clientX || window.innerWidth / 2;
    const y = e.clientY || e.touches?.[0]?.clientY || window.innerHeight / 2;

    setContextMenu({ visible: true, messageId, x, y });
  };

  const closeContextMenu = () => {
    setContextMenu({ visible: false, messageId: null, x: 0, y: 0 });
  };

  const handleReact = (emoji) => {
    setMessages(prev => prev.map(msg => {
      if (msg.id === contextMenu.messageId) {
        const reactions = msg.reactions || {};
        // Simple toggle logic: if user has reacted with this emoji, remove it, else add it
        // For simplicity in this demo, just incrementing count (would need complex user map for full functionality)
        const count = reactions[emoji] || 0;
        reactions[emoji] = count + 1;
        return { ...msg, reactions };
      }
      return msg;
    }));
    closeContextMenu();
  };

  const handleDelete = () => {
    if (window.confirm("Delete this message?")) {
      setMessages(prev => prev.filter(msg => msg.id !== contextMenu.messageId));
    }
    closeContextMenu();
  };

  const handleEdit = () => {
    const msg = messages.find(m => m.id === contextMenu.messageId);
    if (!msg) return;
    const newContent = prompt("Edit message:", msg.content);
    if (newContent !== null) {
      setMessages(prev => prev.map(m => m.id === contextMenu.messageId ? { ...m, content: newContent, edited: true } : m));
    }
    closeContextMenu();
  };

  const handleForward = () => {
    // Here you would open the Forward Component
    console.log("Forwarding message:", contextMenu.messageId);
    setShowForwardModal(true); 
    closeContextMenu();
  };

  const handlePin = () => {
    setMessages(prev => prev.map(msg => {
      if (msg.id === contextMenu.messageId) {
        return { ...msg, isPinned: !msg.isPinned };
      }
      return msg;
    }));
    closeContextMenu();
  };

  const handleReply = () => {
    const msg = messages.find(m => m.id === contextMenu.messageId);
    if (msg) {
      setReplyingTo(msg);
    }
    closeContextMenu();
  };

  const handlePressStart = (e, msgId) => {
    longPressTimerRef.current = setTimeout(() => {
      const x = e.touches?.[0]?.clientX || window.innerWidth / 2;
      const y = e.touches?.[0]?.clientY || window.innerHeight / 2;
      setContextMenu({ visible: true, messageId: msgId, x, y });
    }, 500); // 500ms long press
  };

  const handlePressEnd = () => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
  };

  // --- Media Handlers ---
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
    const file = e.target.files?.[0];
    if (!file) return;
    setCapturedImage(URL.createObjectURL(file));
  };

  const handleSendMedia = () => {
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

  // Render null chat state
  if (testMode === 'null-chat' && !propChat) {
    return (
      <div className="flex flex-col h-screen bg-[#0f0f0f] text-white font-sans relative overflow-hidden">
        <TestModeSelector testMode={testMode} setTestMode={setTestMode} />
        <div className="flex flex-col items-center justify-center h-full text-gray-500 gap-4">
          <MessageSquare size={64} className="opacity-30" />
          <h2 className="text-xl font-bold text-gray-400">No Chat Selected</h2>
          <p className="text-sm text-gray-600">Select a chat to start messaging</p>
          <p className="text-xs text-gray-700 mt-4">Current test mode: null-chat</p>
        </div>
      </div>
    );
  }

  const chatAvatar = chat?.avatar || MOCK_CHAT.avatar;
  const chatName = chat?.name || "Unknown Chat";
  const chatIsOnline = chat?.isOnline ?? false;

  return (
    <div className="flex flex-col h-screen bg-[#0f0f0f] text-white font-sans relative overflow-hidden">
      
      {/* Test Mode Selector */}
      {!propChat && <TestModeSelector testMode={testMode} setTestMode={setTestMode} />}
      
      {/* --- HEADER --- */}
      <header className="h-16 bg-[#18181b] backdrop-blur-md border-b border-white/5 flex items-center justify-between px-4 shrink-0 z-30">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => setShowSettingsModal(true)}>
          <button className="md:hidden p-2 -ml-2 text-gray-400 hover:text-white">
            <X size={24} />
          </button>
          <div className="relative">
            <img src={chatAvatar} className="w-10 h-10 rounded-full object-cover border-2 border-gray-700" alt={chatName} />
            {!isGroup && <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[#18181b] ${chatIsOnline ? "bg-green-500" : "bg-gray-500"}`} />}
            {isGroup && <span className="absolute -bottom-1 -right-1 bg-gray-700 rounded-full p-0.5"><Users size={10} className="text-gray-300"/></span>}
          </div>
          <div>
            <h2 className="text-base font-bold text-white leading-tight">{chatName}</h2>
            <p className="text-[11px] text-gray-400">
              {isTyping ? "typing..." : (isGroup ? "Tap for info" : (chatIsOnline ? "Active now" : "Last seen"))}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => handleStartCall("audio")} className="p-2.5 rounded-full text-gray-400 hover:text-white hover:bg-white/5 transition"><Phone size={20} /></button>
          <button onClick={() => handleStartCall("video")} className="p-2.5 rounded-full text-gray-400 hover:text-white hover:bg-white/5 transition"><Video size={20} /></button>
          <button onClick={() => setShowSettingsModal(true)} className="p-2.5 rounded-full text-gray-400 hover:text-white hover:bg-white/5 transition"><Info size={20} /></button>
        </div>
      </header>

      {/* --- MESSAGES AREA --- */}
      <div className="flex-1 overflow-y-auto p-4 pb-24 space-y-4 custom-scroll relative bg-[#0f0f0f]" onClick={closeContextMenu}>
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-gray-600 text-sm gap-2">
            <MessageSquare size={48} className="opacity-20" />
            <span className="opacity-50">Say hello!</span>
            <span className="text-xs text-gray-700 mt-2">Test Mode: {testMode}</span>
          </div>
        )}
        
        {isTyping && <TypingIndicator />}

        {messages.map((msg, idx) => {
          // Handle messages with null/undefined content
          const displayContent = msg.content ?? "(empty message)";
          const isEmpty = msg.content === null || msg.content === undefined || msg.content === "";
          
          return (
            <div 
              key={msg.id || idx} 
              className={`flex ${msg.fromSelf ? "justify-end" : "justify-start"} group`}
            >
              <div 
                className={`max-w-[75%] p-3 rounded-2xl shadow-sm relative transition-colors duration-200 ${msg.fromSelf ? "bg-[#10b981] text-white rounded-br-md" : "bg-[#27272a] text-white rounded-bl-md"}`}
                // Event Handlers for Menu
                onContextMenu={(e) => openContextMenu(e, msg.id)}
                onTouchStart={(e) => handlePressStart(e, msg.id)}
                onTouchEnd={handlePressEnd}
              >
                {/* Pinned Indicator */}
                {msg.isPinned && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-yellow-500 text-black text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                    <Pin size={10}/> Pinned
                  </div>
                )}

                {/* Reply Context */}
                {msg.replyTo && (
                  <div className={`text-xs mb-1 pb-1 border-b border-black/10 flex items-center gap-2 opacity-80 ${msg.fromSelf ? 'border-green-400/30' : 'border-white/10'}`}>
                    <Reply size={10} />
                    <span className="font-bold truncate max-w-[150px]">{msg.replyTo.fromSelf ? 'You' : 'Them'}</span>
                    <span className="truncate italic opacity-70 max-w-[150px]">{msg.replyTo.content || 'Media'}</span>
                  </div>
                )}

                {msg.type === "text" && (
                  <p className={`text-sm leading-relaxed break-words ${isEmpty ? 'italic text-gray-400' : ''}`}>
                    {displayContent}
                  </p>
                )}
                
                {(msg.type === "image" || msg.type === "gif") && (
                  msg.content ? (
                    <img src={msg.content} className="rounded-lg max-w-full min-w-[150px]" alt="sent" />
                  ) : (
                    <div className="w-[150px] h-[100px] bg-gray-800 rounded-lg flex items-center justify-center text-gray-500 text-xs">
                      No image
                    </div>
                  )
                )}
                
                {msg.type === "video" && (
                  msg.content ? (
                    <div className="relative rounded-lg overflow-hidden">
                      <video src={msg.content} controls className="rounded-lg max-w-full min-w-[200px]" />
                    </div>
                  ) : (
                    <div className="w-[200px] h-[120px] bg-gray-800 rounded-lg flex items-center justify-center text-gray-500 text-xs">
                      No video
                    </div>
                  )
                )}
                
                {msg.type === "voice" && (
                  msg.content ? (
                    <div className="bg-black/20 rounded-lg p-2 flex items-center gap-2">
                      <audio src={msg.content} controls className="h-8 w-40" />
                    </div>
                  ) : (
                    <div className="w-[150px] h-[40px] bg-gray-800 rounded-lg flex items-center justify-center text-gray-500 text-xs">
                      No audio
                    </div>
                  )
                )}

                {msg.type === "poll" && msg.poll && <PollView poll={msg.poll} onVote={(optIdx) => handleVote(msg.id, optIdx)} fromSelf={msg.fromSelf} />}
                {msg.type === "poll" && !msg.poll && (
                  <div className="min-w-[200px] p-4 bg-gray-800/50 rounded-lg text-gray-500 text-xs text-center">
                    Poll data missing
                  </div>
                )}

                <div className="flex items-center justify-end gap-1 mt-1 opacity-70">
                  <span className="text-[10px]">
                    {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "No time"}
                  </span>
                  {msg.edited && <span className="text-[10px] italic">(edited)</span>}
                  {msg.fromSelf && (
                    <span className="text-[10px] flex items-center">
                      {msg.status === 'seen' 
                        ? <CheckCheck size={12} className="text-blue-200" /> 
                        : msg.status === 'delivered'
                        ? <CheckCheck size={12} className="text-white/70" />
                        : <Check size={12} className="text-white/50" />
                      }
                    </span>
                  )}
                </div>
                
                {/* Reactions Display */}
                {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                  <div className="absolute -bottom-2 flex gap-1">
                    {Object.entries(msg.reactions).map(([emoji, count]) => (
                      <span key={emoji} className="bg-[#18181b] border border-gray-600 rounded-full text-[10px] px-1.5 py-0.5 shadow-md">
                        {emoji} {count}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
        
        <ActiveUserBubble users={viewingUsers} />

        {/* Context Menu Popover */}
        {contextMenu.visible && (
          <MessageActionMenu
            message={messages.find(m => m.id === contextMenu.messageId)}
            currentUser={currentUser}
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
      </div>

      {/* --- INPUT AREA --- */}
      <div className="absolute bottom-0 left-0 right-0 bg-[#18181b] border-t border-white/5 p-2 sm:p-3 z-20 pb-safe">
        
        {showEmoji && <SimpleEmojiPicker onSelect={(e) => setNewMessage(p => p + e)} onClose={() => setShowEmoji(false)} />}

        {/* Reply Preview Bar */}
        {replyingTo && (
          <div className="flex items-center justify-between px-2 py-1 mb-1 bg-gray-800/50 rounded-lg border border-gray-700">
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="w-0.5 h-6 bg-blue-500 rounded-full"></div>
              <div className="flex flex-col">
                <span className="text-[10px] text-gray-400 font-bold uppercase">Replying to {replyingTo.fromSelf ? "Yourself" : chatName}</span>
                <span className="text-xs text-gray-300 truncate">{replyingTo.content || "Media"}</span>
              </div>
            </div>
            <button onClick={() => setReplyingTo(null)} className="text-gray-400 hover:text-white"><X size={16}/></button>
          </div>
        )}

        <div className="max-w-4xl mx-auto flex items-end gap-2 bg-[#27272a] rounded-full px-2 py-2 sm:px-4 sm:py-2 border border-white/5 focus-within:border-blue-500/50 transition-all">
          
          <button
            onClick={() => { setShowMediaModal(true); setMediaTab("camera"); startCamera(); }}
            className="p-2 sm:p-3 rounded-full text-gray-400 hover:text-blue-400 hover:bg-white/10 transition shrink-0"
          >
            <Camera size={22} />
          </button>

          <div className="flex-1 bg-transparent flex items-center">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage("text", newMessage)}
              placeholder="Message..."
              className="bg-transparent w-full text-white text-sm sm:text-base focus:outline-none placeholder-gray-500 h-10"
            />
          </div>

          <button onClick={() => setShowGifPicker(true)} className="text-gray-400 hover:text-purple-400 p-2 transition hidden sm:block"><Film size={20} /></button>
          <button onClick={() => setShowEmoji(!showEmoji)} className="text-gray-400 hover:text-yellow-400 p-2 transition"><Smile size={22} /></button>

          {newMessage.trim() ? (
             <button
              onClick={() => sendMessage("text", newMessage)}
              className="p-2 sm:p-3 rounded-full bg-blue-600 text-white hover:bg-blue-500 shrink-0 transition shadow-lg shadow-blue-600/20"
            >
              <Send size={20} className="transform -rotate-45 translate-x-0.5" />
            </button>
          ) : (
            <button
              onClick={toggleAudioRecording}
              className={`p-2 sm:p-3 rounded-full shrink-0 transition ${isRecordingAudio ? "bg-red-500 text-white animate-pulse" : "bg-gray-800 text-gray-400 hover:text-white"}`}
            >
              <Mic size={22} />
            </button>
          )}
        </div>
      </div>

      {/* --- GIF PICKER MODAL --- */}
      {showGifPicker && <div className="fixed inset-0 z-[60]"><GifPicker onSelect={handleGifSelect} onClose={() => setShowGifPicker(false)} /></div>}

      {/* --- MEDIA MODAL --- */}
      {showMediaModal && (
        <div className="fixed inset-0 bg-black z-[60] flex flex-col">
          <div className="h-16 flex items-center justify-between px-4 bg-gray-900 z-10 border-b border-gray-800">
            <button onClick={() => { setShowMediaModal(false); stopCamera(); }} className="text-white p-2"><X size={24} /></button>
            
            <div className="flex bg-gray-800 rounded-full p-1">
              {['camera', 'gallery', ...(isGroup ? ['poll'] : [])].map(tab => (
                <button 
                  key={tab}
                  onClick={() => { setMediaTab(tab); if(tab !== 'camera') stopCamera(); }}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize transition ${mediaTab === tab ? "bg-blue-600 text-white" : "text-gray-400 hover:text-white"}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {mediaTab !== 'poll' ? (
              <button onClick={handleSendMedia} className="text-blue-400 font-bold">Send</button>
            ) : (
              <div />
            )}
          </div>

          <div className="flex-1 relative bg-black flex items-center justify-center">
            {mediaTab === "camera" && (
              <>
                {!capturedImage ? (
                  <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                ) : (
                  <img src={capturedImage} className="max-w-full max-h-full" alt="Preview" />
                )}
                <div className="absolute bottom-8 left-0 right-0 flex justify-center z-20">
                  <button
                    onMouseDown={() => camTimerRef.current = handleCameraPressStart()}
                    onMouseUp={() => handleCameraPressEnd(camTimerRef.current)}
                    onTouchStart={() => camTimerRef.current = handleCameraPressStart()}
                    onTouchEnd={() => handleCameraPressEnd(camTimerRef.current)}
                    className="w-16 h-16 rounded-full border-4 border-white flex items-center justify-center active:scale-95 transition bg-transparent"
                  >
                    <div className={`w-14 h-14 rounded-full transition-colors ${isRecordingVideo ? "bg-red-500 scale-90" : "bg-white"}`}></div>
                  </button>
                </div>
              </>
            )}

            {mediaTab === "gallery" && (
              <div className="w-full h-full flex flex-col items-center justify-center p-6">
                <input type="file" accept="image/*,video/*" onChange={handleFilePick} className="hidden" id="media-picker" />
                {!capturedImage ? (
                  <label htmlFor="media-picker" className="flex flex-col items-center cursor-pointer text-gray-400 hover:text-white transition">
                    <ImageIcon size={64} />
                    <span className="mt-4 font-medium">Tap to select Photo or Video</span>
                  </label>
                ) : (
                  <div className="relative flex flex-col items-center w-full max-w-sm">
                    <MediaPreview media={{ url: capturedImage, type: 'image' }} />
                    <button onClick={() => setCapturedImage(null)} className="mt-4 px-6 py-2 bg-gray-800 rounded-full text-white text-sm hover:bg-gray-700 transition">Retake</button>
                  </div>
                )}
              </div>
            )}

            {mediaTab === "poll" && (
              <div className="w-full h-full flex items-center justify-center p-4">
                <PollCreator onSend={handleCreatePoll} onClose={() => setShowMediaModal(false)} groupId={chat?.id} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- SETTINGS MODAL --- */}
      {showSettingsModal && (
        <ChatSettingsModal 
          chat={chat || {}} 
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

      {/* --- FORWARD MODAL (Mock) --- */}
      {showForwardModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4">
          <div className="bg-gray-900 p-6 rounded-xl text-center">
            <h3 className="text-xl font-bold mb-4">Forward Message</h3>
            <p className="text-gray-400 mb-6">This would open the Forward component list.</p>
            <button onClick={() => setShowForwardModal(false)} className="px-6 py-2 bg-blue-600 rounded-lg text-white">Close</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatModule;
