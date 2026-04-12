import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, Search, Pin, MoreVertical, X, 
  Image as ImageIcon, Video, Send, ChevronLeft, 
  Bell, BellOff, ArrowDownToLine, Home, User, 
  Film, Check, CheckCheck, Camera, Edit3, UserPlus,
  Users, Clock, Ban, Trash2, ArrowRight, Eye, EyeOff
} from 'lucide-react';
// Assuming index.css handles the Tailwind classes used below.

// --- Mock Data ---

// Users for "Create Chat" (Simulating mutual followers)
const MOCK_FOLLOWING = [
  { id: 101, name: "Sarah Connor", avatar: "https://picsum.photos/seed/sarah/200/200", isFollowing: true, isFollowedBy: true },
  { id: 102, name: "John Wick", avatar: "https://picsum.photos/seed/john/200/200", isFollowing: true, isFollowedBy: true },
  { id: 103, name: "Ellen Ripley", avatar: "https://picsum.photos/seed/ellen/200/200", isFollowing: true, isFollowedBy: false }, // Not mutual
  { id: 104, name: "Marty McFly", avatar: "https://picsum.photos/seed/marty/200/200", isFollowing: true, isFollowedBy: true },
];

// Message Requests
const MOCK_REQUESTS = [
  { 
    id: 201, name: "Tony Stark", avatar: "https://picsum.photos/seed/tony/200/200", 
    message: "Hey, are you coming to the party?", time: "2h" 
  },
  { 
    id: 202, name: "Bruce Wayne", avatar: "https://picsum.photos/seed/bruce/200/200", 
    message: "We need to talk.", time: "1d" 
  }
];

// Main Chats
const INITIAL_CHATS = [
  {
    id: 1,
    name: "Alice Johnson",
    avatar: "https://picsum.photos/seed/alice/200/200",
    type: "dm",
    pinned: true,
    muted: false,
    mutedUntil: null,
    privacyMode: 'show', // 'show' (Instagram) or 'hide' (Snapchat)
    showTyping: true,
    unreadCount: 2,
    isTyping: false,
    lastMessage: {
      id: 101,
      text: "Check out this photo!",
      type: "image",
      url: "https://picsum.photos/seed/img1/400/300",
      timestamp: Date.now() - 300000,
      senderId: 1
    },
    messages: [
      { id: 1, text: "Hey!", type: "text", isMe: false, timestamp: Date.now() - 600000 },
      { id: 2, text: "Hey what's up?", type: "text", isMe: true, timestamp: Date.now() - 590000 },
      { id: 101, text: "Check out this photo!", type: "image", url: "https://picsum.photos/seed/img1/400/300", isMe: false, timestamp: Date.now() - 300000 }
    ]
  },
  {
    id: 2,
    name: "Project Alpha Group",
    avatar: "https://picsum.photos/seed/group/200/200",
    type: "group",
    pinned: false,
    muted: true,
    mutedUntil: null,
    privacyMode: 'hide',
    showTyping: true,
    unreadCount: 0,
    isTyping: true, 
    lastMessage: {
      id: 202,
      text: "Meeting in 5 mins",
      type: "text",
      timestamp: Date.now() - 60000,
      senderId: 99
    },
    messages: [
      { id: 201, text: "Is everyone ready?", type: "text", isMe: false, timestamp: Date.now() - 120000 }
    ]
  },
  {
    id: 3,
    name: "Mom",
    avatar: "https://picsum.photos/seed/mom/200/200",
    type: "dm",
    pinned: false,
    muted: false,
    mutedUntil: null,
    privacyMode: 'show',
    showTyping: true,
    unreadCount: 1,
    isTyping: false,
    lastMessage: {
      id: 303,
      text: "Call me when you can",
      type: "text",
      timestamp: Date.now() - 3600000,
      senderId: 3
    },
    messages: []
  },
  {
    id: 4,
    name: "David Miller",
    avatar: "https://picsum.photos/seed/david/200/200",
    type: "dm",
    pinned: false,
    muted: false,
    mutedUntil: null,
    privacyMode: 'hide',
    showTyping: false,
    unreadCount: 0,
    isTyping: false,
    lastMessage: {
      id: 404,
      text: "Sent a video",
      type: "video",
      url: "https://www.w3schools.com/html/mov_bbb.mp4",
      timestamp: Date.now() - 86400000,
      senderId: 4
    },
    messages: []
  }
];

// --- Helper Components ---

const MediaPreview = ({ type, onClick }) => {
  const isImage = type === 'image';
  return (
    <div 
      onClick={onClick}
      className="flex items-center gap-2 bg-gray-800/50 p-1.5 rounded-lg cursor-pointer hover:bg-gray-800 transition-colors"
    >
      <div className="bg-gray-700 p-1.5 rounded-md">
        {isImage ? <ImageIcon size={14} className="text-blue-400" /> : <Video size={14} className="text-purple-400" />}
      </div>
      <span className="text-xs text-gray-400 font-medium">
        {isImage ? "Photo" : "Video"}
      </span>
    </div>
  );
};

const TypingIndicator = () => (
  <div className="flex items-center gap-1 px-4 py-3 bg-gray-800/30 rounded-2xl rounded-bl-none w-fit mb-4">
    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
  </div>
);

// --- Context Menu Component for Long Press ---
const ChatContextMenu = ({ chat, onClose, position, onPin, onMute, onPrivacy, onBlock, onDelete, onLeave }) => {
  const [subMenu, setSubMenu] = useState(null); // 'mute' | 'privacy'

  if (!chat) return null;

  const handleMute = (duration) => {
    onMute(chat.id, duration);
    setSubMenu(null);
    onClose();
  };

  const handlePrivacyToggle = (mode) => {
    onPrivacy(chat.id, mode);
    setSubMenu(null);
    onClose();
  };

  return (
    <div 
      className="fixed z-50 bg-gray-800 border border-gray-700 rounded-xl shadow-2xl w-64 overflow-hidden animate-fade-in"
      style={{ top: position.y, left: position.x, transform: 'translate(-10%, 0)' }}
      onClick={(e) => e.stopPropagation()}
    >
      {!subMenu ? (
        <>
          <button 
            onClick={() => { onPin(chat.id); onClose(); }}
            className="w-full flex items-center justify-between px-4 py-3.5 text-sm hover:bg-gray-700 text-left text-white border-b border-gray-700/50"
          >
            <span className="flex items-center gap-3">
              <Pin size={16} className={chat.pinned ? "text-blue-500" : "text-gray-400"} />
              {chat.pinned ? "Unpin Chat" : "Pin Chat"}
            </span>
          </button>

          <button 
            onClick={() => setSubMenu('mute')}
            className="w-full flex items-center justify-between px-4 py-3.5 text-sm hover:bg-gray-700 text-left text-white border-b border-gray-700/50"
          >
            <span className="flex items-center gap-3">
              {chat.muted ? <BellOff size={16} className="text-blue-500" /> : <Bell size={16} className="text-gray-400" />}
              {chat.muted ? "Unmute" : "Mute"}
            </span>
            <ArrowRight size={14} className="text-gray-500" />
          </button>

          <button 
            onClick={() => setSubMenu('privacy')}
            className="w-full flex items-center justify-between px-4 py-3.5 text-sm hover:bg-gray-700 text-left text-white border-b border-gray-700/50"
          >
            <span className="flex items-center gap-3">
              {chat.privacyMode === 'show' ? <Eye size={16} className="text-blue-500" /> : <EyeOff size={16} className="text-gray-400" />}
              Notifications
            </span>
            <ArrowRight size={14} className="text-gray-500" />
          </button>

          <div className="h-px bg-gray-700/50 my-1"></div>

          <button 
            onClick={() => { chat.type === 'group' ? onLeave(chat.id) : onBlock(chat.id); onClose(); }}
            className="w-full flex items-center gap-3 px-4 py-3.5 text-sm hover:bg-gray-700 text-left text-red-400"
          >
            {chat.type === 'group' ? <Users size={16} /> : <Ban size={16} />}
            {chat.type === 'group' ? "Leave Group" : "Block User"}
          </button>

          <button 
            onClick={() => { onDelete(chat.id); onClose(); }}
            className="w-full flex items-center gap-3 px-4 py-3.5 text-sm hover:bg-gray-700 text-left text-red-400"
          >
            <Trash2 size={16} />
            Delete Chat
          </button>
        </>
      ) : (
        <>
          <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-700/50 bg-gray-800/50">
            <button onClick={() => setSubMenu(null)}><ChevronLeft size={18} /></button>
            <span className="text-sm font-semibold capitalize">{subMenu} Options</span>
          </div>

          {subMenu === 'mute' && (
            <>
              <button onClick={() => handleMute('1h')} className="w-full text-left px-4 py-3 text-sm hover:bg-gray-700 text-white">Mute for 1 hour</button>
              <button onClick={() => handleMute('6h')} className="w-full text-left px-4 py-3 text-sm hover:bg-gray-700 text-white">Mute for 6 hours</button>
              <button onClick={() => handleMute('forever')} className="w-full text-left px-4 py-3 text-sm hover:bg-gray-700 text-white">Until I turn it back on</button>
            </>
          )}

          {subMenu === 'privacy' && (
            <>
              <button 
                onClick={() => handlePrivacyToggle('show')}
                className="w-full text-left px-4 py-3 text-sm hover:bg-gray-700 text-white flex justify-between items-center"
              >
                <span>Instagram Style</span>
                <span className="text-xs text-gray-500">Show message</span>
              </button>
              <button 
                onClick={() => handlePrivacyToggle('hide')}
                className="w-full text-left px-4 py-3 text-sm hover:bg-gray-700 text-white flex justify-between items-center"
              >
                <span>Snapchat Style</span>
                <span className="text-xs text-gray-500">Hide message</span>
              </button>
              <div className="h-px bg-gray-700/50 my-1"></div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-sm text-gray-300">Show Typing...</span>
                <div 
                  onClick={() => {/* Toggle typing logic would go here */}}
                  className={`w-10 h-6 rounded-full relative cursor-pointer transition-colors ${chat.showTyping ? 'bg-blue-600' : 'bg-gray-600'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${chat.showTyping ? 'left-5' : 'left-1'}`}></div>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};

// --- Main App Component ---

export default function MessageApp() {
  const [chats, setChats] = useState(INITIAL_CHATS);
  const [view, setView] = useState('list'); // 'list', 'requests', 'create', 'modal'
  const [activeChat, setActiveChat] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mediaModal, setMediaModal] = useState(null);
  
  // Context Menu State
  const [contextMenu, setContextMenu] = useState(null); // { chat, x, y } | null
  const longPressTimer = useRef(null);

  // Derived Data
  const filteredChats = chats.filter(chat => 
    chat.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const pinnedChats = filteredChats.filter(c => c.pinned);
  const otherChats = filteredChats.filter(c => !c.pinned);
  const mutualFollowers = MOCK_FOLLOWING.filter(u => u.isFollowing && u.isFollowedBy);

  // --- Actions ---

  const handleLongPressStart = (e, chat) => {
    // Ignore if clicking buttons inside
    if (e.target.closest('button')) return;
    
    longPressTimer.current = setTimeout(() => {
      const touch = e.touches ? e.touches[0] : e;
      setContextMenu({
        chat,
        x: touch.clientX,
        y: touch.clientY
      });
      // Haptic feedback for Capacitor
      if (navigator.vibrate) navigator.vibrate(50);
    }, 500);
  };

  const handleLongPressEnd = () => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
  };

  const closeContextMenu = () => setContextMenu(null);

  const togglePin = (id) => {
    const chat = chats.find(c => c.id === id);
    if (chat.pinned) {
      setChats(chats.map(c => c.id === id ? { ...c, pinned: false } : c));
    } else {
      const pinnedCount = chats.filter(c => c.pinned).length;
      if (pinnedCount >= 3) {
        alert("You can only pin up to 3 chats."); // Simple feedback
        return;
      }
      setChats(chats.map(c => c.id === id ? { ...c, pinned: true } : c));
    }
  };

  const handleMute = (id, duration) => {
    let mutedUntil = null;
    if (duration !== 'forever') {
      const hours = parseInt(duration);
      mutedUntil = Date.now() + (hours * 60 * 60 * 1000);
    }
    setChats(chats.map(c => c.id === id ? { ...c, muted: true, mutedUntil } : c));
  };

  const togglePrivacy = (id, mode) => {
    setChats(chats.map(c => c.id === id ? { ...c, privacyMode: mode } : c));
  };

  const deleteChat = (id) => {
    if (window.confirm("Are you sure you want to delete this chat?")) {
      setChats(chats.filter(c => c.id !== id));
    }
  };

  const blockUser = (id) => {
    if (window.confirm("Block this user?")) {
      setChats(chats.filter(c => c.id !== id));
    }
  };

  const leaveGroup = (id) => {
    if (window.confirm("Leave this group?")) {
      setChats(chats.filter(c => c.id !== id));
    }
  };

  // --- Render Helpers ---

  const formatTime = (timestamp) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    return isToday 
      ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const getLastMessageDisplay = (chat) => {
    if (!chat.lastMessage) return "No messages";
    
    // Privacy Mode: Hide (Snapchat style)
    if (chat.privacyMode === 'hide') {
      return "New Message";
    }

    // Show (Instagram style)
    if (chat.lastMessage.type === 'image') return "Sent a photo";
    if (chat.lastMessage.type === 'video') return "Sent a video";
    return chat.lastMessage.text;
  };

  return (
    <div className="relative h-screen w-full max-w-md mx-auto bg-gray-950 text-white overflow-hidden flex flex-col font-sans">
      
      {/* --- VIEW: MESSAGE LIST --- */}
      {view === 'list' && !activeChat && (
        <>
          {/* Header */}
          <div className="px-4 pt-12 pb-2 bg-gray-950 z-10 sticky top-0 shadow-sm shadow-black/20">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-2xl font-bold tracking-tight">Messages</h1>
              <button 
                onClick={() => setView('create')}
                className="p-2 bg-gray-800 rounded-full hover:bg-gray-700"
              >
                <Edit3 size={20} />
              </button>
            </div>
            
            <div className="flex gap-2 mb-2">
               <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                <input 
                  type="text" 
                  placeholder="Search chats..." 
                  className="w-full bg-gray-900 text-gray-200 pl-10 pr-4 py-2.5 rounded-xl border border-gray-800 focus:border-blue-500 focus:outline-none transition-colors placeholder-gray-600"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            
            {/* Message Requests Link */}
            <button 
              onClick={() => setView('requests')}
              className="w-full flex items-center justify-between bg-gray-900 p-3 rounded-xl border border-gray-800 mb-2 hover:bg-gray-800 transition-colors"
            >
              <div className="flex items-center gap-3">
                <UserPlus size={20} className="text-green-500" />
                <span className="font-semibold">Message Requests</span>
              </div>
              <div className="bg-blue-600 text-xs font-bold px-2 py-0.5 rounded-full">
                {MOCK_REQUESTS.length}
              </div>
            </button>
          </div>

          {/* Chat List */}
          <div className="flex-1 overflow-y-auto px-2 pb-20">
            
            {/* Pinned Section */}
            {pinnedChats.length > 0 && (
              <div className="mb-2">
                <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                  <Pin size={10} /> Pinned
                </div>
                {pinnedChats.map(chat => (
                  <ChatItem 
                    key={chat.id} chat={chat} 
                    onClick={() => setActiveChat(chat)}
                    getLastMessageDisplay={getLastMessageDisplay}
                    formatTime={formatTime}
                    onLongPressStart={handleLongPressStart}
                    onLongPressEnd={handleLongPressEnd}
                  />
                ))}
              </div>
            )}

            {/* Other Chats Section */}
            {otherChats.length > 0 && (
              <div>
                {pinnedChats.length > 0 && <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">Chats</div>}
                {otherChats.map(chat => (
                  <ChatItem 
                    key={chat.id} chat={chat} 
                    onClick={() => setActiveChat(chat)}
                    getLastMessageDisplay={getLastMessageDisplay}
                    formatTime={formatTime}
                    onLongPressStart={handleLongPressStart}
                    onLongPressEnd={handleLongPressEnd}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* --- VIEW: MESSAGE REQUESTS --- */}
      {view === 'requests' && (
        <div className="flex-1 flex flex-col h-full bg-gray-950 animate-slide-up">
          <div className="px-4 pt-12 pb-4 border-b border-gray-800 flex items-center gap-3 bg-gray-950">
            <button onClick={() => setView('list')}><ChevronLeft size={24} /></button>
            <h1 className="text-xl font-bold">Message Requests</h1>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {MOCK_REQUESTS.map(req => (
              <div key={req.id} className="flex items-center gap-3 p-3 bg-gray-900 rounded-xl">
                <img src={req.avatar} className="w-12 h-12 rounded-full" />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center">
                    <h3 className="font-bold truncate">{req.name}</h3>
                    <span className="text-xs text-gray-500">{req.time}</span>
                  </div>
                  <p className="text-sm text-gray-400 truncate">{req.message}</p>
                </div>
                <button className="p-2 bg-gray-800 rounded-full text-blue-500">
                  <MessageSquare size={20} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- VIEW: CREATE CHAT --- */}
      {view === 'create' && (
        <div className="flex-1 flex flex-col h-full bg-gray-950 animate-slide-up">
          <div className="px-4 pt-12 pb-4 border-b border-gray-800 flex items-center gap-3 bg-gray-950">
            <button onClick={() => setView('list')}><ChevronLeft size={24} /></button>
            <h1 className="text-xl font-bold">New Chat</h1>
          </div>
          
          <div className="p-4">
            <input 
              type="text" 
              placeholder="Search people..." 
              className="w-full bg-gray-900 text-white px-4 py-3 rounded-xl border border-gray-800 focus:border-blue-500 outline-none mb-6"
            />

            <div className="flex justify-between items-center mb-4">
              <h2 className="text-sm font-bold text-gray-400 uppercase">Friends</h2>
              <button className="text-blue-500 text-sm font-semibold flex items-center gap-1">
                <Users size={16} /> Create Group
              </button>
            </div>

            <div className="space-y-1">
              {mutualFollowers.map(user => (
                <div key={user.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-900 cursor-pointer">
                  <img src={user.avatar} className="w-12 h-12 rounded-full" />
                  <span className="font-semibold">{user.name}</span>
                </div>
              ))}
              
              {/* Show non-mutual as disabled or separate */}
              {MOCK_FOLLOWING.filter(u => !(u.isFollowing && u.isFollowedBy)).map(user => (
                 <div key={user.id} className="flex items-center gap-3 p-3 rounded-xl opacity-50">
                  <img src={user.avatar} className="w-12 h-12 rounded-full" />
                  <span className="font-semibold">{user.name} <span className="text-xs text-gray-500 font-normal">(Not following back)</span></span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* --- CHAT MODAL (Full Screen Overlay) --- */}
      {activeChat && (
        <div className="fixed inset-0 z-40 bg-gray-950 flex flex-col animate-slide-up">
          {/* Chat Header */}
          <div className="h-16 px-4 flex items-center justify-between border-b border-gray-800 bg-gray-950/95 backdrop-blur z-10">
            <div className="flex items-center gap-3">
              <button onClick={() => setActiveChat(null)} className="p-2 -ml-2 text-gray-400 hover:text-white">
                <ChevronLeft size={24} />
              </button>
              <div className="relative">
                <img src={activeChat.avatar} className="w-9 h-9 rounded-full object-cover" />
                {activeChat.isTyping && activeChat.showTyping && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 border-2 border-gray-950 rounded-full" />
                )}
              </div>
              <div>
                <h2 className="font-bold text-sm leading-tight">{activeChat.name}</h2>
                <p className="text-xs text-gray-400">
                  {activeChat.isTyping && activeChat.showTyping 
                    ? "typing..." 
                    : activeChat.type === 'group' ? "Group Chat" : "Active now"
                  }
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button className="p-2 text-gray-400 hover:text-white"><Video size={20} /></button>
              <button className="p-2 text-gray-400 hover:text-white"><Camera size={20} /></button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-900">
            {activeChat.messages.map((msg) => (
              <MessageBubble 
                key={msg.id} 
                msg={msg} 
                onMediaClick={(url, type) => setMediaModal({ url, type })}
                isMe={msg.isMe}
              />
            ))}
            
            {/* Typing Indicator */}
            {activeChat.isTyping && activeChat.showTyping && (
              <div className="flex justify-start">
                <TypingIndicator />
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="p-3 bg-gray-950 border-t border-gray-800 pb-8">
            <div className="flex items-end gap-2 bg-gray-900 rounded-2xl p-2 border border-gray-800">
              <button className="p-2 text-blue-500 hover:bg-gray-800 rounded-full">
                <Camera size={20} />
              </button>
              <input 
                type="text" 
                placeholder="Message..." 
                className="flex-1 bg-transparent text-white text-sm focus:outline-none py-2"
              />
              <button className="p-2 text-blue-500 hover:bg-gray-800 rounded-full">
                <ImageIcon size={20} />
              </button>
              <button className="p-2 bg-blue-600 hover:bg-blue-700 rounded-full text-white">
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- CONTEXT MENU OVERLAY --- */}
      {contextMenu && (
        <>
          <div className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm" onClick={closeContextMenu} />
          <ChatContextMenu 
            chat={contextMenu.chat} 
            position={{ x: contextMenu.x, y: contextMenu.y }}
            onClose={closeContextMenu}
            onPin={togglePin}
            onMute={handleMute}
            onPrivacy={togglePrivacy}
            onBlock={blockUser}
            onDelete={deleteChat}
            onLeave={leaveGroup}
          />
        </>
      )}

      {/* --- MEDIA VIEWER MODAL --- */}
      {mediaModal && (
        <div 
          className="fixed inset-0 z-50 bg-black flex items-center justify-center"
          onClick={() => setMediaModal(null)}
        >
          <button className="absolute top-4 right-4 p-2 bg-gray-800/50 rounded-full text-white z-10 hover:bg-gray-700">
            <X size={24} />
          </button>
          
          {mediaModal.type === 'image' ? (
            <img src={mediaModal.url} alt="Full view" className="max-w-full max-h-full object-contain" />
          ) : (
            <video src={mediaModal.url} controls autoPlay className="max-w-full max-h-full" />
          )}
        </div>
      )}

      {/* --- BOTTOM NAVIGATION --- */}
      <div className="absolute bottom-0 left-0 right-0 h-16 bg-gray-950/90 backdrop-blur border-t border-gray-800 flex justify-around items-center px-2 z-30">
        <NavButton icon={Home} label="Home" active={view === 'list'} onClick={() => { setView('list'); setActiveChat(null); }} />
        <NavButton icon={User} label="Users" active={false} onClick={() => {}} /> {/* Placeholder */}
        <NavButton icon={MessageSquare} label="Chats" active={view === 'list'} onClick={() => { setView('list'); setActiveChat(null); }} />
        <NavButton icon={Film} label="Shorts" active={false} onClick={() => {}} /> {/* Placeholder */}
      </div>

    </div>
  );
}

// --- Sub-Components ---

const ChatItem = ({ chat, onClick, getLastMessageDisplay, formatTime, onLongPressStart, onLongPressEnd }) => {
  return (
    <div 
      onClick={onClick}
      onTouchStart={(e) => onLongPressStart(e, chat)}
      onTouchEnd={onLongPressEnd}
      onMouseDown={(e) => onLongPressStart(e, chat)}
      onMouseUp={onLongPressEnd}
      onMouseLeave={onLongPressEnd}
      className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-900 transition-colors cursor-pointer active:bg-gray-800 select-none"
    >
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        <img src={chat.avatar} className="w-12 h-12 rounded-full object-cover" />
        {chat.muted && (
          <div className="absolute -bottom-1 -right-1 bg-gray-800 p-0.5 rounded-full border border-gray-900">
            <BellOff size={12} className="text-gray-400" />
          </div>
        )}
      </div>
      
      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-baseline mb-0.5">
          <h3 className="font-semibold text-white truncate flex items-center gap-1">
            {chat.name}
            {chat.pinned && <Pin size={10} className="text-blue-500 fill-current" />}
          </h3>
          <span className="text-xs text-gray-500 font-medium">{formatTime(chat.lastMessage?.timestamp)}</span>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 min-w-0">
            {/* Media Preview */}
            {chat.lastMessage?.type !== 'text' ? (
              <MediaPreview 
                type={chat.lastMessage.type} 
              />
            ) : (
              <p className={`text-sm truncate ${chat.privacyMode === 'hide' ? 'text-gray-500 italic' : 'text-gray-400'}`}>
                {getLastMessageDisplay(chat)}
              </p>
            )}
          </div>
          
          {/* Notification Badge */}
          {chat.unreadCount > 0 && (
            <div className="ml-2 bg-blue-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[1.25rem] text-center">
              {chat.unreadCount}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const MessageBubble = ({ msg, onMediaClick, isMe }) => {
  return (
    <div className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[75%] rounded-2xl px-4 py-2 ${
        isMe 
          ? 'bg-blue-600 text-white rounded-br-sm' 
          : 'bg-gray-800 text-gray-100 rounded-bl-sm'
      }`}>
        {msg.type === 'text' ? (
          <p className="text-sm leading-relaxed">{msg.text}</p>
        ) : (
          <div 
            onClick={() => onMediaClick(msg.url, msg.type)}
            className="cursor-pointer group"
          >
            {msg.type === 'image' ? (
              <img src={msg.url} className="rounded-lg max-w-full mb-1" alt="Sent content" />
            ) : (
              <video src={msg.url} className="rounded-lg max-w-full mb-1" />
            )}
            <div className="flex items-center gap-1 text-xs opacity-70">
              {msg.type === 'image' ? <ImageIcon size={12} /> : <Video size={12} />}
              <span>{msg.type === 'image' ? 'Photo' : 'Video'}</span>
            </div>
          </div>
        )}
        
        <div className="flex items-center justify-end gap-1 mt-1 opacity-70">
          <span className="text-[10px]">
            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          {isMe && <CheckCheck size={12} />}
        </div>
      </div>
    </div>
  );
};

const NavButton = ({ icon: Icon, label, active, onClick }) => (
  <button 
    onClick={onClick}
    className={`flex flex-col items-center justify-center w-16 h-full gap-1 transition-colors ${
      active ? 'text-blue-500' : 'text-gray-500 hover:text-gray-300'
    }`}
  >
    <Icon size={24} strokeWidth={active ? 2.5 : 2} />
    <span className="text-[10px] font-medium">{label}</span>
  </button>
);
