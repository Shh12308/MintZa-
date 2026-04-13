import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  MessageSquare, Search, Pin, MoreVertical, X, 
  Image as ImageIcon, Video, Send, ChevronLeft, 
  Bell, BellOff, ArrowDownToLine, Home, User, 
  Film, Check, CheckCheck, Camera, Edit3, UserPlus,
  Users, Clock, Ban, Trash2, ArrowRight, Eye, EyeOff,
  Loader2, Grid3x3
} from 'lucide-react';

// --- Helper Components ---

const MediaPreview = ({ type, onClick }) => {
  const isImage = type === 'image';
  return (
    <div 
      onClick={onClick}
      className="flex items-center gap-1.5 bg-white/10 p-1.5 rounded-lg cursor-pointer hover:bg-white/20 transition-colors backdrop-blur-md"
    >
      <div className="bg-white/20 p-1.5 rounded-md">
        {isImage ? <ImageIcon size={14} className="text-white" /> : <Video size={14} className="text-white" />}
      </div>
      <span className="text-xs text-white font-medium">
        {isImage ? "Photo" : "Video"}
      </span>
    </div>
  );
};

const TypingIndicator = () => (
  <div className="flex items-center gap-1 px-4 py-3 bg-white/10 rounded-2xl rounded-bl-none w-fit mb-4 backdrop-blur-sm">
    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
  </div>
);

// --- Context Menu Component (iOS/Insta style) ---
const ChatContextMenu = ({ chat, onClose, position, onPin, onMute, onPrivacy, onBlock, onDelete, onLeave }) => {
  const [subMenu, setSubMenu] = useState(null); 

  if (!chat) return null;

  const handleAction = (action) => {
    action();
    setSubMenu(null);
    onClose();
  };

  return (
    <div 
      className="fixed z-50 bg-[#1e1e1e] rounded-2xl shadow-2xl w-56 overflow-hidden border border-white/10 animate-in fade-in zoom-in duration-200"
      style={{ top: position.y, left: position.x, transform: 'translate(-50%, -100%)' }}
      onClick={(e) => e.stopPropagation()}
    >
      {!subMenu ? (
        <div className="py-2">
           <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Options</div>
           
           <button 
            onClick={() => handleAction(() => onPin(chat.id))}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-white hover:bg-white/5 transition-colors"
          >
            <Pin size={18} className={chat.pinned ? "text-blue-500" : "text-gray-400"} />
            {chat.pinned ? "Unpin Chat" : "Pin Chat"}
          </button>

          <button 
            onClick={() => setSubMenu('privacy')}
            className="w-full flex items-center justify-between px-4 py-3 text-sm text-white hover:bg-white/5 transition-colors"
          >
            <div className="flex items-center gap-3">
              {chat.privacyMode === 'show' ? <Eye size={18} className="text-blue-500" /> : <EyeOff size={18} className="text-gray-400" />}
              Privacy
            </div>
            <ArrowRight size={16} className="text-gray-600" />
          </button>

          <div className="h-px bg-white/10 my-1 mx-2"></div>
          
          <button 
            onClick={() => handleAction(() => chat.type === 'group' ? onLeave(chat.id) : onBlock(chat.id))}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
          >
            {chat.type === 'group' ? <Users size={18} /> : <Ban size={18} />}
            {chat.type === 'group' ? "Leave Group" : "Block User"}
          </button>

          <button 
            onClick={() => handleAction(() => onDelete(chat.id))}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
          >
            <Trash2 size={18} />
            Delete Chat
          </button>
        </div>
      ) : (
        <div className="py-2">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 bg-white/5">
            <button onClick={() => setSubMenu(null)}><ChevronLeft size={18} /></button>
            <span className="text-sm font-semibold text-white">Privacy Mode</span>
          </div>

          <button 
            onClick={() => handleAction(() => onPrivacy(chat.id, 'show'))}
            className="w-full flex flex-col items-start px-4 py-3 hover:bg-white/5 transition-colors"
          >
            <span className="text-sm text-white">Instagram Style</span>
            <span className="text-xs text-gray-500">Show message preview</span>
          </button>
          
          <button 
            onClick={() => handleAction(() => onPrivacy(chat.id, 'hide'))}
            className="w-full flex flex-col items-start px-4 py-3 hover:bg-white/5 transition-colors"
          >
            <span className="text-sm text-white">Snapchat Style</span>
            <span className="text-xs text-gray-500">Hide message (New Snap)</span>
          </button>
        </div>
      )}
    </div>
  );
};

// --- Main App Component ---

export default function MessageApp() {
  const navigate = useNavigate();
  
  // State
  const [chats, setChats] = useState([]);
  const [requests, setRequests] = useState([]);
  const [users, setUsers] = useState([]); // For Create Chat
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('list'); 
  const [activeChat, setActiveChat] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [mediaModal, setMediaModal] = useState(null);
  
  // Context Menu State
  const [contextMenu, setContextMenu] = useState(null);
  const longPressTimer = useRef(null);

  // --- API FETCHING ---

  // Fetch Chats
  useEffect(() => {
    const fetchChats = async () => {
      try {
        const response = await axios.get('/api/chats');
        const data = Array.isArray(response.data) ? response.data : [];
        setChats(data); 
      } catch (error) {
        console.error("Failed to fetch chats", error);
        setChats([]); 
      } finally {
        setLoading(false);
      }
    };
    fetchChats();
  }, []);

  // Fetch Requests
  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const response = await axios.get('/api/messages/requests');
        setRequests(Array.isArray(response.data) ? response.data : []);
      } catch (error) {
        setRequests([]);
      }
    };
    fetchRequests();
  }, []);

  // Fetch Users
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await axios.get('/api/users/following');
        setUsers(Array.isArray(response.data) ? response.data : []);
      } catch (error) {
        setUsers([]);
      }
    };
    if (view === 'create') {
      fetchUsers();
    }
  }, [view]);

  // Derived Data
  const filteredChats = chats.filter(chat => 
    chat.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const pinnedChats = filteredChats.filter(c => c.pinned);
  const otherChats = filteredChats.filter(c => !c.pinned);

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

  const togglePin = (id) => {
    const newChats = chats.map(c => c.id === id ? { ...c, pinned: !c.pinned } : c);
    newChats.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
    setChats(newChats);
    axios.patch(`/api/chats/${id}/pin`).catch(err => console.error(err));
  };

  const handleMute = (id, duration) => {
    let mutedUntil = null;
    if (duration !== 'forever') {
      const hours = parseInt(duration);
      mutedUntil = Date.now() + (hours * 60 * 60 * 1000);
    }
    setChats(chats.map(c => c.id === id ? { ...c, muted: true, mutedUntil } : c));
    axios.post(`/api/chats/${id}/mute`, { duration }).catch(err => console.error(err));
  };

  const togglePrivacy = (id, mode) => {
    setChats(chats.map(c => c.id === id ? { ...c, privacyMode: mode } : c));
  };

  const deleteChat = (id) => {
    if (window.confirm("Are you sure you want to delete this chat?")) {
      setChats(chats.filter(c => c.id !== id));
      axios.delete(`/api/chats/${id}`).catch(err => console.error(err));
    }
  };

  const blockUser = (id) => {
    if (window.confirm("Block this user?")) {
      setChats(chats.filter(c => c.id !== id));
      axios.post(`/api/users/${id}/block`).catch(err => console.error(err));
    }
  };

  const leaveGroup = (id) => {
    if (window.confirm("Leave this group?")) {
      setChats(chats.filter(c => c.id !== id));
      axios.post(`/api/groups/${id}/leave`).catch(err => console.error(err));
    }
  };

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
    if (!chat.lastMessage) return "Start a conversation";
    if (chat.privacyMode === 'hide') return "🔒 New Message"; // Snapchat Style
    if (chat.lastMessage.type === 'image') return "📷 Photo";
    if (chat.lastMessage.type === 'video') return "🎥 Video";
    return chat.lastMessage.text;
  };

  return (
    <div className="relative h-screen w-full max-w-md mx-auto bg-[#09090b] text-white overflow-hidden flex flex-col font-sans">
      
      {/* --- VIEW: MESSAGE LIST --- */}
      {view === 'list' && !activeChat && (
        <>
          {/* Header */}
          <div className="px-4 pt-12 pb-2 bg-[#09090b] z-10 sticky top-0 border-b border-white/5">
            <div className="flex items-center justify-between mb-2">
              <h1 className="text-3xl font-bold tracking-tight">Chats</h1>
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setView('create')}
                  className="p-2 hover:bg-white/10 rounded-full transition-colors"
                >
                  <Edit3 size={22} />
                </button>
              </div>
            </div>
            
            {/* Search Bar (Instagram Style) */}
            <div className="mb-2">
               <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
                <input 
                  type="text" 
                  placeholder="Search" 
                  className="w-full bg-[#1e1e1e] text-gray-200 pl-10 pr-4 py-2.5 rounded-xl border border-transparent focus:border-blue-500/50 focus:outline-none transition-colors placeholder-gray-600"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            
            {/* Message Requests Link */}
            <button 
              onClick={() => navigate('/message-requests')}
              className="w-full flex items-center justify-between bg-[#1e1e1e] p-3 rounded-2xl mb-3 hover:bg-[#252525] transition-colors border border-white/5"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-600/20 text-blue-500 flex items-center justify-center">
                  <UserPlus size={20} />
                </div>
                <span className="font-semibold">Requests</span>
              </div>
              {requests.length > 0 && (
                <div className="bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                  {requests.length}
                </div>
              )}
            </button>
          </div>

          {/* Chat List */}
          <div className="flex-1 overflow-y-auto px-2 pb-20">
            {loading ? (
              <div className="flex justify-center py-10 text-gray-500">
                <Loader2 className="animate-spin" />
              </div>
            ) : (
              <>
                {/* Pinned Section */}
                {pinnedChats.length > 0 && (
                  <div className="mb-4">
                    <div className="px-4 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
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
                {otherChats.length > 0 ? (
                  <div>
                    {pinnedChats.length > 0 && <div className="px-4 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider">Messages</div>}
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
                ) : !loading && (
                  <div className="text-center text-gray-500 mt-20 text-sm flex flex-col items-center">
                    <MessageSquare size={48} className="mb-4 opacity-20" />
                    <p>No messages yet</p>
                    <p className="text-xs mt-1">Say hello to your friends!</p>
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}

      {/* --- VIEW: CREATE CHAT --- */}
      {view === 'create' && (
        <div className="flex-1 flex flex-col h-full bg-[#09090b] animate-slide-up">
          <div className="px-4 pt-12 pb-4 border-b border-white/5 flex items-center gap-3 bg-[#09090b]">
            <button onClick={() => setView('list')} className="p-1"><ChevronLeft size={24} /></button>
            <h1 className="text-xl font-bold">New Message</h1>
          </div>
          
          <div className="p-4">
            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input 
                type="text" 
                placeholder="Search people..." 
                className="w-full bg-[#1e1e1e] text-white pl-10 pr-4 py-3 rounded-2xl border border-transparent focus:border-blue-500/50 outline-none"
              />
            </div>

            <div className="flex justify-between items-center mb-4 px-2">
              <h2 className="text-sm font-bold text-gray-400 uppercase">Suggested</h2>
            </div>

            <div className="grid grid-cols-4 gap-4 mb-6">
               {/* Grid style for quick add */}
               {[1,2,3,4].map(i => (
                 <div key={i} className="flex flex-col items-center gap-2 cursor-pointer group">
                   <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-blue-500 to-purple-500 p-[2px]">
                     <div className="w-full h-full bg-[#09090b] rounded-full flex items-center justify-center">
                        <span className="text-xl font-bold">U{i}</span>
                     </div>
                   </div>
                   <span className="text-xs text-gray-300 truncate w-full text-center">User {i}</span>
                 </div>
               ))}
            </div>

            <div className="space-y-1">
              {users.map(user => (
                <div key={user.id} className="flex items-center gap-3 p-3 rounded-2xl hover:bg-[#1e1e1e] cursor-pointer transition-colors">
                  <img src={user.avatar} className="w-12 h-12 rounded-full bg-gray-800" />
                  <span className="font-semibold">{user.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* --- CHAT VIEW (Instagram Gradient Style) --- */}
      {activeChat && (
        <div className="fixed inset-0 z-40 bg-[#09090b] flex flex-col animate-slide-up">
          {/* Chat Header */}
          <div className="h-16 px-4 flex items-center justify-between bg-gradient-to-r from-[#0f172a] to-[#1e1b4b] border-b border-white/10 z-10">
            <div className="flex items-center gap-3">
              <button onClick={() => setActiveChat(null)} className="p-2 text-white/80 hover:text-white">
                <ChevronLeft size={24} />
              </button>
              <div className="relative">
                <img src={activeChat.avatar} className="w-9 h-9 rounded-full object-cover border border-white/20" />
                {activeChat.isTyping && activeChat.showTyping && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 border-2 border-[#0f172a] rounded-full" />
                )}
              </div>
              <div>
                <h2 className="font-bold text-sm leading-tight text-white">{activeChat.name}</h2>
                <p className="text-[10px] text-blue-300 font-medium">
                  {activeChat.isTyping && activeChat.showTyping 
                    ? "typing..." 
                    : activeChat.type === 'group' ? "Group Chat" : "Active now"
                  }
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button className="p-2 text-white/80 hover:text-white"><Video size={20} /></button>
              <button className="p-2 text-white/80 hover:text-white"><Camera size={20} /></button>
              <button className="p-2 text-white/80 hover:text-white"><MoreVertical size={20} /></button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#09090b]">
            <div className="text-center my-4">
              <span className="text-xs font-bold text-gray-600 bg-[#1e1e1e] px-3 py-1 rounded-full">Today</span>
            </div>

            {activeChat.messages && activeChat.messages.length > 0 ? (
               activeChat.messages.map((msg) => (
                <MessageBubble 
                  key={msg.id} 
                  msg={msg} 
                  onMediaClick={(url, type) => setMediaModal({ url, type })}
                  isMe={msg.isMe}
                />
              ))
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-gray-600 text-xs mt-10">
                <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mb-2">
                  <MessageSquare size={20} />
                </div>
                <p>Start of conversation</p>
              </div>
            )}
            
            {activeChat.isTyping && activeChat.showTyping && (
              <div className="flex justify-start">
                <TypingIndicator />
              </div>
            )}
          </div>

          {/* Input Area (Instagram Pill Style) */}
          <div className="p-3 bg-[#09090b] border-t border-white/5 pb-8">
            <div className="flex items-end gap-2 bg-[#1e1e1e] rounded-3xl p-2 border border-white/10">
              <button className="p-2 text-white/60 hover:text-white transition-colors">
                <Camera size={22} />
              </button>
              <input 
                type="text" 
                placeholder="Message..." 
                className="flex-1 bg-transparent text-white text-sm focus:outline-none py-2.5 px-1"
              />
              <button className="p-2 text-white/60 hover:text-white transition-colors">
                <ImageIcon size={22} />
              </button>
              <button className="p-2 bg-blue-600 hover:bg-blue-500 rounded-full text-white shadow-lg shadow-blue-600/30 transition-transform active:scale-95">
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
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
          <button className="absolute top-4 right-4 p-2 bg-white/10 rounded-full text-white z-10 hover:bg-white/20">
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
      <div className="absolute bottom-0 left-0 right-0 h-16 bg-[#09090b]/90 backdrop-blur-lg border-t border-white/5 flex justify-around items-center px-2 z-30">
        <NavButton icon={Home} label="Home" active={false} onClick={() => navigate('/')} />
        <NavButton icon={Search} label="Search" active={false} onClick={() => {}} /> 
        <NavButton icon={MessageSquare} label="Chats" active={view === 'list'} onClick={() => { setView('list'); setActiveChat(null); }} />
        <NavButton icon={Grid3x3} label="Reels" active={false} onClick={() => {}} /> 
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 border-2 border-[#09090b] -mt-6 cursor-pointer" onClick={() => navigate('/profile')}></div>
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
      className="flex items-center gap-3 p-3 rounded-2xl hover:bg-[#1e1e1e] transition-colors cursor-pointer active:bg-[#252525] select-none group"
    >
      <div className="relative flex-shrink-0">
        <img src={chat.avatar} className="w-16 h-16 rounded-full object-cover border border-transparent group-hover:border-white/10 transition-all" />
        {/* Instagram Story Ring Effect (if active) */}
        {chat.isActive && (
           <div className="absolute inset-0 w-16 h-16 rounded-full border-2 border-blue-500 p-[2px]">
             <div className="w-full h-full rounded-full border-2 border-[#09090b]"></div>
           </div>
        )}
        {chat.muted && (
          <div className="absolute -bottom-1 -right-1 bg-[#1e1e1e] p-1 rounded-full border border-white/10">
            <BellOff size={12} className="text-gray-400" />
          </div>
        )}
      </div>
      
      <div className="flex-1 min-w-0 py-1">
        <div className="flex justify-between items-baseline mb-0.5">
          <h3 className="font-bold text-white truncate text-base">
            {chat.name}
          </h3>
          <span className="text-xs text-gray-500 font-medium ml-2">{formatTime(chat.lastMessage?.timestamp)}</span>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 min-w-0">
            {chat.lastMessage?.type !== 'text' ? (
              <MediaPreview type={chat.lastMessage.type} />
            ) : (
              <p className={`text-sm truncate ${chat.privacyMode === 'hide' ? 'text-blue-400 font-medium italic' : 'text-gray-400'}`}>
                {getLastMessageDisplay(chat)}
              </p>
            )}
          </div>
          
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
      <div className={`max-w-[75%] rounded-2xl px-4 py-2 shadow-sm ${
        isMe 
          ? 'bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-tr-sm' 
          : 'bg-[#1e1e1e] text-white rounded-tl-sm border border-white/5'
      }`}>
        {msg.type === 'text' ? (
          <p className="text-sm leading-relaxed">{msg.text}</p>
        ) : (
          <div 
            onClick={() => onMediaClick(msg.url, msg.type)}
            className="cursor-pointer group"
          >
            {msg.type === 'image' ? (
              <img src={msg.url} className="rounded-xl max-w-full mb-1" alt="Sent content" />
            ) : (
              <video src={msg.url} className="rounded-xl max-w-full mb-1" />
            )}
            <div className="flex items-center gap-1 text-xs opacity-70">
              {msg.type === 'image' ? <ImageIcon size={12} /> : <Video size={12} />}
              <span>{msg.type === 'image' ? 'Photo' : 'Video'}</span>
            </div>
          </div>
        )}
        
        <div className={`flex items-center justify-end gap-1 mt-1 opacity-70 ${isMe ? 'text-blue-100' : 'text-gray-500'}`}>
          <span className="text-[10px]">
            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          {isMe && <CheckCheck size={12} className={msg.read ? "text-blue-200" : ""} />}
        </div>
      </div>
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
