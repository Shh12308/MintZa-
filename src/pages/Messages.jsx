import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  MessageSquare, Search, Pin, MoreVertical, X, 
  Image as ImageIcon, Video, Send, ChevronLeft, 
  Bell, BellOff, ArrowDownToLine, Home, User, 
  Film, Check, CheckCheck, Camera, Edit3, UserPlus,
  Users, Clock, Ban, Trash2, ArrowRight, Eye, EyeOff,
  Loader2, Grid3x3, CheckCircle, Circle
} from 'lucide-react';

// --- External / Placeholder Components ---

// 1. Message Requests Component
export const MessageRequests = () => {
  const navigate = useNavigate();
  return (
    <div className="h-screen w-full max-w-md mx-auto bg-[#09090b] text-white p-4 pt-12">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-full">
          <ChevronLeft size={24} />
        </button>
        <h1 className="text-2xl font-bold">Message Requests</h1>
      </div>
      <div className="text-center text-gray-500 mt-10">
        <UserPlus size={48} className="mx-auto mb-4 opacity-20" />
        <p>No new requests</p>
      </div>
    </div>
  );
};

// 2. ChatModule Component (Connected for each chat)
export const ChatModule = ({ chat, onClose }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');

  // Mock fetching messages for the specific chat
  useEffect(() => {
    // In a real app, fetch based on chat.id
    setMessages([
      { id: 1, text: "Hey there!", isMe: false, timestamp: Date.now() - 100000 },
      { id: 2, text: "Hi, how are you?", isMe: true, timestamp: Date.now() },
    ]);
  }, [chat.id]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    const newMsg = { id: Date.now(), text: input, isMe: true, timestamp: Date.now() };
    setMessages([...messages, newMsg]);
    setInput('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#09090b] flex flex-col animate-slide-up">
      {/* Header */}
      <div className="h-16 px-4 flex items-center justify-between bg-[#09090b]/95 backdrop-blur border-b border-white/5">
        <div className="flex items-center gap-3">
          <button onClick={onClose} className="p-2 text-white/80 hover:text-white">
            <ChevronLeft size={24} />
          </button>
          <img src={chat.avatar} className="w-9 h-9 rounded-full object-cover" />
          <div>
            <h2 className="font-bold text-sm leading-tight">{chat.name}</h2>
            <p className="text-[10px] text-gray-400">
              {chat.type === 'group' ? 'Group Chat' : 'Active now'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="p-2 text-white/60 hover:text-white"><Video size={20} /></button>
          <button className="p-2 text-white/60 hover:text-white"><Camera size={20} /></button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.isMe ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[75%] rounded-2xl px-4 py-2 ${
              msg.isMe 
                ? 'bg-blue-600 text-white rounded-tr-sm' 
                : 'bg-[#1e1e1e] text-white rounded-tl-sm'
            }`}>
              <p className="text-sm">{msg.text}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Input */}
      <div className="p-3 bg-[#09090b] border-t border-white/5 pb-8">
        <form onSubmit={handleSend} className="flex items-end gap-2 bg-[#1e1e1e] rounded-3xl p-2 border border-white/10">
          <button type="button" className="p-2 text-white/60"><ImageIcon size={22} /></button>
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Message..." 
            className="flex-1 bg-transparent text-white text-sm focus:outline-none py-2.5"
          />
          <button type="submit" className="p-2 bg-blue-600 rounded-full text-white">
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
};

// --- Main App Component ---

export default function MessageApp() {
  const navigate = useNavigate();
  
  // State
  const [chats, setChats] = useState([
    // Mock Data to demonstrate DM vs Group
    { id: 1, name: "Alice Johnson", avatar: "https://i.pravatar.cc/150?u=1", type: 'dm', pinned: true, muted: false, privacyMode: 'show', lastMessage: { text: "See you later!", timestamp: Date.now() - 100000 }, isNew: false },
    { id: 2, name: "Project Team", avatar: "https://i.pravatar.cc/150?u=2", type: 'group', pinned: false, muted: true, mutedUntil: Date.now() + 3600000, privacyMode: 'hide', lastMessage: null, isNew: true }, 
    { id: 3, name: "Bob Smith", avatar: "https://i.pravatar.cc/150?u=3", type: 'dm', pinned: false, muted: false, privacyMode: 'show', lastMessage: null, isNew: true },
    { id: 4, name: "Family Group", avatar: "https://i.pravatar.cc/150?u=4", type: 'group', pinned: true, muted: false, privacyMode: 'show', lastMessage: { text: "Dinner at 8?", timestamp: Date.now() - 5000000 }, isNew: false },
  ]);
  
  const [users, setUsers] = useState([
    { id: 101, name: "David Wilson", avatar: "https://i.pravatar.cc/150?u=5" },
    { id: 102, name: "Eva Green", avatar: "https://i.pravatar.cc/150?u=6" },
    { id: 103, name: "Frank Wright", avatar: "https://i.pravatar.cc/150?u=7" },
    { id: 104, name: "Grace Lee", avatar: "https://i.pravatar.cc/150?u=8" },
  ]);

  const [view, setView] = useState('list'); // list, create
  const [activeChat, setActiveChat] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Create Chat Selection State
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');

  // Context Menu State
  const [contextMenu, setContextMenu] = useState(null); // { chat, x, y }
  const longPressTimer = useRef(null);

  // --- ACTIONS ---

  const handleLongPressStart = (e, chat) => {
    if (e.target.closest('button')) return;
    longPressTimer.current = setTimeout(() => {
      const touch = e.touches ? e.touches[0] : e;
      setContextMenu({ chat, x: touch.clientX, y: touch.clientY });
      if (navigator.vibrate) navigator.vibrate(50);
    }, 500);
  };

  const handleLongPressEnd = () => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
  };

  const closeContextMenu = () => setContextMenu(null);

  // PIN LOGIC (Max 3)
  const togglePin = (id) => {
    const chat = chats.find(c => c.id === id);
    if (chat.pinned) {
      // Unpin
      setChats(chats.map(c => c.id === id ? { ...c, pinned: false } : c));
    } else {
      // Pin, check limit
      const pinnedCount = chats.filter(c => c.pinned).length;
      if (pinnedCount >= 3) {
        alert("You can only pin up to 3 chats.");
        return;
      }
      setChats(chats.map(c => c.id === id ? { ...c, pinned: true } : c));
    }
    closeContextMenu();
  };

  // MUTE LOGIC
  const handleMute = (id, duration) => {
    let mutedUntil = null;
    const now = Date.now();
    
    if (duration === '5m') mutedUntil = now + (5 * 60 * 1000);
    else if (duration === '1h') mutedUntil = now + (60 * 60 * 1000);
    else if (duration === '6h') mutedUntil = now + (6 * 60 * 60 * 1000);
    // 'forever' implies muted flag stays true, but no expiration date logic needed for simple state

    setChats(chats.map(c => {
      if (c.id === id) {
        return { 
          ...c, 
          muted: true, 
          mutedUntil: duration === 'forever' ? null : mutedUntil 
        };
      }
      return c;
    }));
    closeContextMenu();
  };

  const handleUnmute = (id) => {
    setChats(chats.map(c => c.id === id ? { ...c, muted: false, mutedUntil: null } : c));
    closeContextMenu();
  };

  // PRIVACY LOGIC
  const togglePrivacy = (id, mode) => {
    setChats(chats.map(c => c.id === id ? { ...c, privacyMode: mode } : c));
    closeContextMenu();
  };

  // DELETE / BLOCK
  const deleteChat = (id) => {
    if (window.confirm("Delete this chat?")) {
      setChats(chats.filter(c => c.id !== id));
      // API call: axios.delete(`/api/chats/${id}`)
    }
    closeContextMenu();
  };

  const blockUser = (id) => {
    if (window.confirm("Block this user?")) {
      setChats(chats.filter(c => c.id !== id));
      // API call
    }
    closeContextMenu();
  };

  // CREATE CHAT LOGIC
  const toggleUserSelection = (user) => {
    if (selectedUsers.find(u => u.id === user.id)) {
      setSelectedUsers(selectedUsers.filter(u => u.id !== user.id));
    } else {
      setSelectedUsers([...selectedUsers, user]);
    }
  };

  const startNewChat = () => {
    if (selectedUsers.length === 0) return;
    
    let newChat;
    if (selectedUsers.length === 1) {
      // Create DM
      const user = selectedUsers[0];
      newChat = {
        id: Date.now(),
        name: user.name,
        avatar: user.avatar,
        type: 'dm',
        pinned: false,
        muted: false,
        privacyMode: 'show',
        lastMessage: null,
        isNew: true
      };
    } else {
      // Create Group
      newChat = {
        id: Date.now(),
        name: `${selectedUsers[0].name} & ${selectedUsers.length - 1} others`,
        avatar: "https://i.pravatar.cc/150?u=99", // Generic group avatar
        type: 'group',
        pinned: false,
        muted: false,
        privacyMode: 'show',
        lastMessage: null,
        isNew: true
      };
    }

    setChats([newChat, ...chats]);
    setSelectedUsers([]);
    setView('list');
    setActiveChat(newChat); // Open immediately
  };

  // --- RENDER HELPERS ---

  const filteredChats = chats.filter(chat => 
    chat.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const pinnedChats = filteredChats.filter(c => c.pinned);
  const otherChats = filteredChats.filter(c => !c.pinned);
  
  // Filter users for create screen
  const filteredUsers = users.filter(u => u.name.toLowerCase().includes(userSearch.toLowerCase()));

  return (
    <div className="relative h-screen w-full max-w-md mx-auto bg-[#09090b] text-white overflow-hidden flex flex-col font-sans">
      
      {/* --- VIEW: MESSAGE LIST --- */}
      {view === 'list' && !activeChat && (
        <>
          {/* Header */}
          <div className="px-4 pt-12 pb-2 bg-[#09090b] z-10 sticky top-0 border-b border-white/5">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-3xl font-bold tracking-tight">Chats</h1>
              <button onClick={() => setView('create')} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <Edit3 size={22} />
              </button>
            </div>
            
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input 
                type="text" 
                placeholder="Search" 
                className="w-full bg-[#1e1e1e] text-gray-200 pl-10 pr-4 py-2.5 rounded-xl border border-transparent focus:border-blue-500/50 focus:outline-none transition-colors placeholder-gray-600"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            {/* Message Requests Link */}
            <button 
              onClick={() => navigate('/messagerequests')}
              className="w-full flex items-center justify-between bg-[#1e1e1e] p-3 rounded-2xl mb-2 hover:bg-[#252525] transition-colors border border-white/5"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-600/20 text-blue-500 flex items-center justify-center">
                  <UserPlus size={20} />
                </div>
                <span className="font-semibold text-left">Requests</span>
              </div>
              <div className="bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                2
              </div>
            </button>
          </div>

          {/* Chat List */}
          <div className="flex-1 overflow-y-auto px-2 pb-20">
            {pinnedChats.length > 0 && (
              <div className="mb-2">
                <div className="px-4 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                  <Pin size={10} /> Pinned Chats
                </div>
                {pinnedChats.map(chat => (
                  <ChatItem 
                    key={chat.id} chat={chat} 
                    onClick={() => setActiveChat(chat)}
                    onLongPressStart={handleLongPressStart}
                    onLongPressEnd={handleLongPressEnd}
                  />
                ))}
              </div>
            )}

            <div className="mb-2">
               {pinnedChats.length > 0 && <div className="px-4 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider">Messages</div>}
               {otherChats.map(chat => (
                 <ChatItem 
                   key={chat.id} chat={chat} 
                   onClick={() => setActiveChat(chat)}
                   onLongPressStart={handleLongPressStart}
                   onLongPressEnd={handleLongPressEnd}
                 />
               ))}
               {otherChats.length === 0 && pinnedChats.length === 0 && (
                 <div className="text-center text-gray-500 mt-20 text-sm">
                   <MessageSquare size={48} className="mx-auto mb-4 opacity-20" />
                   <p>No messages yet</p>
                 </div>
               )}
            </div>
          </div>
        </>
      )}

      {/* --- VIEW: CREATE CHAT --- */}
      {view === 'create' && (
        <div className="flex-1 flex flex-col h-full bg-[#09090b] animate-slide-up">
          <div className="px-4 pt-12 pb-4 border-b border-white/5 flex items-center gap-3 bg-[#09090b]">
            <button onClick={() => { setView('list'); setSelectedUsers([]); }} className="p-1"><ChevronLeft size={24} /></button>
            <h1 className="text-xl font-bold">New Message</h1>
            <div className="ml-auto">
              <span className="text-xs text-gray-500">{selectedUsers.length} selected</span>
            </div>
          </div>
          
          <div className="p-4">
            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input 
                type="text" 
                placeholder="Search people..." 
                className="w-full bg-[#1e1e1e] text-white pl-10 pr-4 py-3 rounded-2xl border border-transparent focus:border-blue-500/50 outline-none"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              {filteredUsers.map(user => {
                const isSelected = selectedUsers.find(u => u.id === user.id);
                return (
                  <div 
                    key={user.id} 
                    onClick={() => toggleUserSelection(user)}
                    className="flex items-center justify-between p-3 rounded-2xl hover:bg-[#1e1e1e] cursor-pointer transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <img src={user.avatar} className="w-12 h-12 rounded-full bg-gray-800" />
                      <span className="font-semibold">{user.name}</span>
                    </div>
                    <div className="text-blue-500">
                      {isSelected ? <CheckCircle size={24} /> : <Circle size={24} className="text-gray-600 group-hover:text-gray-400" />}
                    </div>
                  </div>
                );
              })}
            </div>
            
            {selectedUsers.length > 0 && (
              <div className="fixed bottom-20 left-0 right-0 p-4 max-w-md mx-auto">
                <button 
                  onClick={startNewChat}
                  className="w-full bg-blue-600 text-white font-bold py-3.5 rounded-2xl shadow-lg shadow-blue-600/20 active:scale-95 transition-transform"
                >
                  {selectedUsers.length === 1 ? 'Send Message' : `Create Group (${selectedUsers.length})`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- CHAT MODULE CONNECTION --- */}
      {activeChat && (
        <ChatModule 
          chat={activeChat} 
          onClose={() => setActiveChat(null)} 
        />
      )}

      {/* --- CONTEXT MENU --- */}
      {contextMenu && (
        <>
          <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm" onClick={closeContextMenu} />
          <ChatContextMenu 
            chat={contextMenu.chat} 
            position={{ x: contextMenu.x, y: contextMenu.y }}
            onClose={closeContextMenu}
            onPin={togglePin}
            onMute={handleMute}
            onUnmute={handleUnmute}
            onPrivacy={togglePrivacy}
            onBlock={blockUser}
            onDelete={deleteChat}
            isMaxPinned={chats.filter(c => c.pinned).length >= 3}
          />
        </>
      )}

      {/* --- BOTTOM NAVIGATION --- */}
      <div className="absolute bottom-0 left-0 right-0 h-16 bg-[#09090b]/90 backdrop-blur-lg border-t border-white/5 flex justify-around items-center px-2 z-30">
        <NavButton icon={Home} label="Home" active={false} onClick={() => navigate('/')} />
        <NavButton icon={Search} label="Search" active={false} onClick={() => {}} /> 
        <NavButton icon={MessageSquare} label="Chats" active={view === 'list' && !activeChat} onClick={() => { setView('list'); setActiveChat(null); }} />
        <NavButton icon={Grid3x3} label="Reels" active={false} onClick={() => {}} /> 
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 border-2 border-[#09090b] -mt-6 cursor-pointer" onClick={() => navigate('/profile')}></div>
      </div>
    </div>
  );
}

// --- Sub-Components ---

const ChatItem = ({ chat, onClick, onLongPressStart, onLongPressEnd }) => {
  const getMessagePreview = () => {
    // "Each chat shows 'New Chat'" if it's new
    if (chat.isNew) return "New Chat";

    // Privacy Mode Logic
    if (chat.privacyMode === 'hide') {
      // "hide message to say 'user sent message'"
      return `${chat.type === 'group' ? 'Group' : 'User'} sent message`;
    } else {
      // "show message to say 'user hi how are you?'"
      if (chat.lastMessage?.type === 'image') return "📷 Photo";
      if (chat.lastMessage?.type === 'video') return "🎥 Video";
      return chat.lastMessage?.text || "Start a conversation";
    }
  };

  return (
    <div 
      onClick={onClick}
      onTouchStart={(e) => onLongPressStart(e, chat)}
      onTouchEnd={onLongPressEnd}
      onMouseDown={(e) => onLongPressStart(e, chat)}
      onMouseUp={onLongPressEnd}
      onMouseLeave={onLongPressEnd}
      className="flex items-center gap-3 p-3 rounded-2xl hover:bg-[#1e1e1e] transition-colors cursor-pointer active:bg-[#252525] select-none group"
    >
      <div className="relative flex-shrink-0">
        <img src={chat.avatar} className="w-16 h-16 rounded-full object-cover" />
        {chat.type === 'group' && (
          <div className="absolute -bottom-1 -right-1 bg-[#1e1e1e] p-1 rounded-full border border-white/10">
            <Users size={12} className="text-blue-400" />
          </div>
        )}
        {chat.muted && (
          <div className="absolute -top-1 -right-1 bg-gray-800 p-1 rounded-full border border-white/10">
            <BellOff size={10} className="text-gray-400" />
          </div>
        )}
      </div>
      
      <div className="flex-1 min-w-0 py-1">
        <div className="flex justify-between items-baseline mb-0.5">
          <h3 className="font-bold text-white truncate text-base">
            {chat.name}
          </h3>
          <span className="text-xs text-gray-500 font-medium ml-2">
            {chat.isNew ? 'Now' : (chat.lastMessage ? new Date(chat.lastMessage.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '')}
          </span>
        </div>
        
        <div className="flex items-center justify-between">
          <p className={`text-sm truncate ${chat.isNew ? 'text-blue-400 font-semibold' : 'text-gray-400'}`}>
            {getMessagePreview()}
          </p>
        </div>
      </div>
    </div>
  );
};

const ChatContextMenu = ({ chat, position, onClose, onPin, onMute, onUnmute, onPrivacy, onBlock, onDelete, isMaxPinned }) => {
  const [subMenu, setSubMenu] = useState(null); // 'mute', 'privacy'

  const handleAction = (fn) => {
    fn();
    setSubMenu(null);
    onClose();
  };

  return (
    <div 
      className="fixed z-50 bg-[#1e1e1e] rounded-2xl shadow-2xl w-64 overflow-hidden border border-white/10 animate-in fade-in zoom-in duration-200"
      style={{ top: position.y, left: position.x, transform: 'translate(-50%, -100%)' }}
      onClick={(e) => e.stopPropagation()}
    >
      {!subMenu ? (
        <div className="py-2">
           <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Options</div>
           
           <button 
            onClick={() => handleAction(() => onPin(chat.id))}
            disabled={!chat.pinned && isMaxPinned}
            className={`w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-white/5 transition-colors ${!chat.pinned && isMaxPinned ? 'opacity-50 cursor-not-allowed' : 'text-white'}`}
          >
            <div className="flex items-center gap-3">
              <Pin size={18} className={chat.pinned ? "text-blue-500" : "text-gray-400"} />
              <span>{chat.pinned ? "Unpin Chat" : "Pin Chat"}</span>
            </div>
            {!chat.pinned && isMaxPinned && <span className="text-[10px] text-gray-500">Max 3</span>}
          </button>

          <button 
            onClick={() => setSubMenu('privacy')}
            className="w-full flex items-center justify-between px-4 py-3 text-sm text-white hover:bg-white/5 transition-colors"
          >
            <div className="flex items-center gap-3">
              {chat.privacyMode === 'show' ? <Eye size={18} className="text-blue-500" /> : <EyeOff size={18} className="text-gray-400" />}
              <span>Privacy</span>
            </div>
            <ArrowRight size={16} className="text-gray-600" />
          </button>

          <button 
            onClick={() => setSubMenu('mute')}
            className="w-full flex items-center justify-between px-4 py-3 text-sm text-white hover:bg-white/5 transition-colors"
          >
            <div className="flex items-center gap-3">
              {chat.muted ? <BellOff size={18} className="text-blue-500" /> : <Bell size={18} className="text-gray-400"} />
              <span>{chat.muted ? "Unmute" : "Mute"}</span>
            </div>
            <ArrowRight size={16} className="text-gray-600" />
          </button>

          <div className="h-px bg-white/10 my-1 mx-2"></div>
          
          <button 
            onClick={() => handleAction(() => onDelete(chat.id))}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <Trash2 size={18} />
            Delete Chat
          </button>
          
          <button 
            onClick={() => handleAction(() => onBlock(chat.id))}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <Ban size={18} />
            Block User
          </button>
        </div>
      ) : subMenu === 'mute' ? (
        <div className="py-2">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 bg-white/5">
            <button onClick={() => setSubMenu(null)}><ChevronLeft size={18} /></button>
            <span className="text-sm font-semibold text-white">Mute Notifications</span>
          </div>
          
          {chat.muted && (
             <button onClick={() => handleAction(() => onUnmute(chat.id))} className="w-full text-left px-4 py-3 text-sm text-green-400 hover:bg-white/5">
               Unmute Chat
             </button>
          )}

          {!chat.muted && (
             <>
              <button onClick={() => handleAction(() => onMute(chat.id, '5m'))} className="w-full text-left px-4 py-3 text-sm hover:bg-white/5 flex items-center gap-2">
                <Clock size={14} className="text-gray-400"/> 5 minutes
              </button>
              <button onClick={() => handleAction(() => onMute(chat.id, '1h'))} className="w-full text-left px-4 py-3 text-sm hover:bg-white/5 flex items-center gap-2">
                <Clock size={14} className="text-gray-400"/> 1 hour
              </button>
              <button onClick={() => handleAction(() => onMute(chat.id, '6h'))} className="w-full text-left px-4 py-3 text-sm hover:bg-white/5 flex items-center gap-2">
                <Clock size={14} className="text-gray-400"/> 6 hours
              </button>
              <button onClick={() => handleAction(() => onMute(chat.id, 'forever'))} className="w-full text-left px-4 py-3 text-sm hover:bg-white/5 flex items-center gap-2">
                <BellOff size={14} className="text-gray-400"/> Until I turn it off
              </button>
             </>
          )}
        </div>
      ) : subMenu === 'privacy' ? (
        <div className="py-2">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 bg-white/5">
            <button onClick={() => setSubMenu(null)}><ChevronLeft size={18} /></button>
            <span className="text-sm font-semibold text-white">Message Preview</span>
          </div>

          <button 
            onClick={() => handleAction(() => onPrivacy(chat.id, 'show'))}
            className={`w-full text-left px-4 py-3 text-sm hover:bg-white/5 flex flex-col gap-1 ${chat.privacyMode === 'show' ? 'bg-white/5' : ''}`}
          >
            <span className="font-medium text-white">Show Message</span>
            <span className="text-xs text-gray-500">e.g. "User: Hi how are you?"</span>
          </button>
          
          <button 
            onClick={() => handleAction(() => onPrivacy(chat.id, 'hide'))}
            className={`w-full text-left px-4 py-3 text-sm hover:bg-white/5 flex flex-col gap-1 ${chat.privacyMode === 'hide' ? 'bg-white/5' : ''}`}
          >
            <span className="font-medium text-white">Hide Message</span>
            <span className="text-xs text-gray-500">e.g. "User sent message"</span>
          </button>
        </div>
      ) : null}
    </div>
  );
};

const NavButton = ({ icon: Icon, label, active, onClick }) => (
  <button 
    onClick={onClick}
    className={`flex flex-col items-center justify-center w-14 h-full gap-1 transition-all duration-200 ${
      active ? 'text-white' : 'text-gray-500 hover:text-gray-300'
    }`}
  >
    <Icon size={24} strokeWidth={active ? 2.5 : 2} className={active ? "drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]" : ""} />
    <span className="text-[10px] font-medium">{label}</span>
  </button>
);
