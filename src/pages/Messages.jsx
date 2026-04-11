import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, Search, Pin, MoreVertical, X, 
  Image as ImageIcon, Video, Send, ChevronLeft, 
  Bell, BellOff, ArrowDownToLine, Home, User, 
  Film, Check, CheckCheck, Camera
} from 'lucide-react';
import style from './index.css';

// --- Mock Data ---
const MOCK_CHATS = [
  {
    id: 1,
    name: "Alice Johnson",
    avatar: "https://picsum.photos/seed/alice/200/200",
    type: "dm",
    pinned: true,
    muted: false,
    privacyMode: 'show', // 'show' or 'blur'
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
    privacyMode: 'blur',
    isTyping: true, // Simulating typing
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
    privacyMode: 'show',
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
    privacyMode: 'blur',
    isTyping: false,
    lastMessage: {
      id: 404,
      text: "Sent a video",
      type: "video",
      url: "https://www.w3schools.com/html/mov_bbb.mp4", // Sample video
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

// --- Main App Component ---

export default function MessageApp() {
  const [chats, setChats] = useState(MOCK_CHATS);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeChat, setActiveChat] = useState(null); // Object or null
  const [activeTab, setActiveTab] = useState('messages'); // 'messages', 'shorts', 'profile'
  const [mediaModal, setMediaModal] = useState(null); // { url, type } | null
  const [showChatOptions, setShowChatOptions] = useState(null); // Chat ID
  const [userSettings, setUserSettings] = useState({
    showTyping: true,
    showReadReceipts: true
  });

  // Derive filtered chats
  const filteredChats = chats.filter(chat => 
    chat.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pinnedChats = filteredChats.filter(c => c.pinned);
  const otherChats = filteredChats.filter(c => !c.pinned);

  // Toggle Pin
  const togglePin = (id) => {
    setChats(chats.map(c => 
      c.id === id ? { ...c, pinned: !c.pinned } : c
    ));
    setShowChatOptions(null);
  };

  // Toggle Mute
  const toggleMute = (id) => {
    setChats(chats.map(c => 
      c.id === id ? { ...c, muted: !c.muted } : c
    ));
    setShowChatOptions(null);
  };

  // Toggle Privacy Mode
  const togglePrivacy = (id) => {
    setChats(chats.map(c => 
      c.id === id ? { ...c, privacyMode: c.privacyMode === 'show' ? 'blur' : 'show' } : c
    ));
    setShowChatOptions(null);
  };

  // Helper to format time
  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    return isToday 
      ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  // Helper to get display text for last message
  const getLastMessageDisplay = (chat) => {
    if (!chat.lastMessage) return "No messages";
    
    // If privacy is blur, hide content
    if (chat.privacyMode === 'blur') {
      const senderName = chat.lastMessage.senderId === 'me' ? 'You' : chat.name;
      if (chat.type === 'group') return `${senderName}: New Message`;
      return "New Message";
    }

    // Otherwise show content based on type
    if (chat.lastMessage.type === 'image') return "Sent a photo";
    if (chat.lastMessage.type === 'video') return "Sent a video";
    return chat.lastMessage.text;
  };

  const openChat = (chat) => {
    setActiveChat(chat);
    setShowChatOptions(null);
  };

  const closeChat = () => {
    setActiveChat(null);
  };

  return (
    <div className="relative h-screen w-full max-w-md mx-auto bg-gray-950 text-white overflow-hidden flex flex-col font-sans">
      
      {/* --- MAIN LIST VIEW (Visible when no active chat) --- */}
      {!activeChat && (
        <>
          {/* Header */}
          <div className="px-4 pt-12 pb-4 bg-gray-950 z-10 sticky top-0">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-2xl font-bold tracking-tight">Messages</h1>
              <button className="p-2 bg-gray-800 rounded-full hover:bg-gray-700">
                <Edit2 size={20} />
              </button>
            </div>
            
            {/* Search Bar */}
            <div className="relative">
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

          {/* Chat List */}
          <div className="flex-1 overflow-y-auto px-2 pb-20">
            
            {/* Pinned Section */}
            {pinnedChats.length > 0 && (
              <div className="mb-2">
                <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">Pinned</div>
                {pinnedChats.map(chat => (
                  <ChatItem 
                    key={chat.id} 
                    chat={chat} 
                    onClick={() => openChat(chat)}
                    onOptionsClick={(e) => { e.stopPropagation(); setShowChatOptions(chat.id); }}
                    isActive={showChatOptions === chat.id}
                    onCloseOptions={() => setShowChatOptions(null)}
                    getLastMessageDisplay={getLastMessageDisplay}
                    formatTime={formatTime}
                    onPin={togglePin}
                    onMute={toggleMute}
                    onPrivacy={togglePrivacy}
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
                    key={chat.id} 
                    chat={chat} 
                    onClick={() => openChat(chat)}
                    onOptionsClick={(e) => { e.stopPropagation(); setShowChatOptions(chat.id); }}
                    isActive={showChatOptions === chat.id}
                    onCloseOptions={() => setShowChatOptions(null)}
                    getLastMessageDisplay={getLastMessageDisplay}
                    formatTime={formatTime}
                    onPin={togglePin}
                    onMute={toggleMute}
                    onPrivacy={togglePrivacy}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* --- CHAT MODAL (Full Screen Overlay) --- */}
      {activeChat && (
        <div className="fixed inset-0 z-40 bg-gray-950 flex flex-col animate-slide-up">
          {/* Chat Header */}
          <div className="h-16 px-4 flex items-center justify-between border-b border-gray-800 bg-gray-950/95 backdrop-blur z-10">
            <div className="flex items-center gap-3">
              <button onClick={closeChat} className="p-2 -ml-2 text-gray-400 hover:text-white">
                <ChevronLeft size={24} />
              </button>
              <div className="relative">
                <img src={activeChat.avatar} className="w-9 h-9 rounded-full object-cover" />
                {activeChat.isTyping && userSettings.showTyping && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 border-2 border-gray-950 rounded-full" />
                )}
              </div>
              <div>
                <h2 className="font-bold text-sm leading-tight">{activeChat.name}</h2>
                <p className="text-xs text-gray-400">
                  {activeChat.isTyping && userSettings.showTyping 
                    ? "typing..." 
                    : activeChat.type === 'group' ? "Group Chat" : "Online"
                  }
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button className="p-2 text-gray-400 hover:text-white">
                <Video size={20} />
              </button>
              <button className="p-2 text-gray-400 hover:text-white">
                <Phone size={20} />
              </button>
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
            
            {/* Typing Indicator (Snapchat Style) */}
            {activeChat.isTyping && userSettings.showTyping && (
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
        <NavButton icon={Home} label="Home" active={activeTab === 'home'} onClick={() => setActiveTab('home')} />
        <NavButton icon={User} label="Users" active={activeTab === 'users'} onClick={() => setActiveTab('users')} />
        <NavButton icon={MessageSquare} label="Chats" active={activeTab === 'messages'} onClick={() => setActiveTab('messages')} />
        <NavButton icon={Film} label="Shorts" active={activeTab === 'shorts'} onClick={() => setActiveTab('shorts')} />
      </div>

    </div>
  );
}

// --- Sub-Components ---

const ChatItem = ({ chat, onClick, onOptionsClick, isActive, onCloseOptions, getLastMessageDisplay, formatTime, onPin, onMute, onPrivacy }) => {
  return (
    <div className="relative group">
      <div 
        onClick={onClick}
        className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-900 transition-colors cursor-pointer"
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
            <h3 className="font-semibold text-white truncate">{chat.name}</h3>
            <span className="text-xs text-gray-500 font-medium">{formatTime(chat.lastMessage?.timestamp)}</span>
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 min-w-0">
              {chat.pinned && <Pin size={12} className="text-blue-500 flex-shrink-0" />}
              
              {/* WhatsApp Style Media Preview for List */}
              {chat.lastMessage?.type !== 'text' ? (
                <MediaPreview 
                  type={chat.lastMessage.type} 
                  onClick={(e) => { e.stopPropagation(); /* Optional: Open chat at message */ }} 
                />
              ) : (
                <p className="text-sm text-gray-400 truncate">
                  {getLastMessageDisplay(chat)}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Options Menu */}
      {isActive && (
        <>
          <div className="absolute inset-0 z-10" onClick={onCloseOptions}></div>
          <div className="absolute right-2 top-12 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-20 w-48 overflow-hidden animate-fade-in">
            <button 
              onClick={() => onPin(chat.id)}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-gray-700 text-left text-white"
            >
              <Pin size={16} className={chat.pinned ? "text-blue-500" : "text-gray-400"} />
              {chat.pinned ? "Unpin Chat" : "Pin Chat"}
            </button>
            <button 
              onClick={() => onMute(chat.id)}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-gray-700 text-left text-white"
            >
              {chat.muted ? <Bell size={16} className="text-blue-500" /> : <BellOff size={16} className="text-gray-400" />}
              {chat.muted ? "Unmute Notifications" : "Mute Notifications"}
            </button>
            <div className="h-px bg-gray-700 my-1"></div>
            <button 
              onClick={() => onPrivacy(chat.id)}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-gray-700 text-left text-white"
            >
              <Eye size={16} className={chat.privacyMode === 'show' ? "text-blue-500" : "text-gray-400"} />
              {chat.privacyMode === 'show' ? "Hide Preview" : "Show Preview"}
            </button>
          </div>
        </>
      )}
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

// Dummy component for Edit2 used in header
const Edit2 = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>;
const Phone = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>;
const Eye = (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>;
