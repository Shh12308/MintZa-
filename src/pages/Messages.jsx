import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BACKEND } from "../utils/api";
import {
  MessageSquare, Search, Pin, MoreVertical, X,
  Image as ImageIcon, Video, Send, ChevronLeft,
  Bell, BellOff, ArrowDownToLine, Home, User,
  Film, Check, CheckCheck, Camera, Edit3, UserPlus,
  Users, Clock, Ban, Trash2, ArrowRight, Eye, EyeOff,
  Loader2, Grid3x3, CheckCircle, Circle, AlertTriangle
} from 'lucide-react';

// External / Placeholder Components (Assuming these exist)
import MessageRequestsPage  from '../components/MessageRequest'; 
import ChatModule from '../components/ChatModule'; 

export default function Messages() {
  const navigate = useNavigate();

  // --- STATE ---
  const [chats, setChats] = useState([]);
  // Updated restrictions structure to hold warning count
  const [restrictions, setRestrictions] = useState({}); // { chatId: { suspendedUntil, warningCount } }
  const [view, setView] = useState('list'); // list, create
  const [activeChat, setActiveChat] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Context Menu State
  const [contextMenu, setContextMenu] = useState(null);
  const longPressTimer = useRef(null);

  // --- FETCH CHATS & RESTRICTIONS ---
  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          navigate('/login');
          return;
        }

        // 1. Fetch Restrictions (Timer Logic)
        const resMod = await axios.get(`${BACKEND}/api/chats/restrictions`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (resMod.data?.restrictions) {
          setRestrictions(resMod.data.restrictions);
        }

        // 2. Fetch Chats (Mocking data here, replace with real API call)
        // const resChats = await axios.get(`${BACKEND}/api/chats`, { headers: { 'Authorization': `Bearer ${token}` }});
        // setChats(resChats.data);
        
        // MOCK DATA FOR DEMONSTRATION (Replace this block with API call above)
        setChats([
          { id: "1", name: "Alice Johnson", avatar: "https://i.pravatar.cc/150?u=1", type: 'dm', pinned: true, muted: false, lastMessage: { text: "See you later!", timestamp: Date.now() - 100000 }, isNew: false },
          { id: "2", name: "Project Team", avatar: "https://i.pravatar.cc/150?u=2", type: 'group', pinned: false, muted: true, lastMessage: null, isNew: true }, 
          { id: "3", name: "Bob Smith", avatar: "https://i.pravatar.cc/150?u=3", type: 'dm', pinned: false, muted: false, lastMessage: null, isNew: true },
          { id: "4", name: "Family Group", avatar: "https://i.pravatar.cc/150?u=4", type: 'group', pinned: true, muted: false, lastMessage: { text: "Dinner at 8?", timestamp: Date.now() - 5000000 }, isNew: false },
        ]);

      } catch (err) {
        console.error("Error loading data:", err);
      }
    };

    fetchData();

    // Refresh restrictions every minute to update timers
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);

  }, [navigate]);

  // --- HELPERS ---

  // Check if a specific chat is currently suspended
  const isChatSuspended = (chatId) => {
    const restriction = restrictions[chatId];
    if (!restriction) return false;
    
    const now = new Date();
    const suspendedUntil = new Date(restriction.suspendedUntil);
    return suspendedUntil > now;
  };

  // Get time remaining string
  const getTimeRemaining = (chatId) => {
    const restriction = restrictions[chatId];
    if (!restriction) return null;

    const now = new Date();
    const suspendedUntil = new Date(restriction.suspendedUntil);
    const diff = suspendedUntil - now;

    if (diff <= 0) return "Suspended";

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h`;
    }

    return `${hours}h ${minutes}m ${seconds}s`;
  };

  // --- HANDLERS ---

  const handleChatClick = (chat) => {
    // CHECK SUSPENSION (Prevent entry into ChatModule)
    if (isChatSuspended(chat.id)) {
      const restriction = restrictions[chat.id];
      const warningCount = restriction.warningCount || 0;
      
      let alertMsg = "";
      
      if (warningCount >= 5) {
        alertMsg = "⚠️ ACCOUNT SUSPENDED (10 WEEKS)\n\nYou have reached the maximum number of warnings. Your account is suspended for 10 weeks and under review for a full ban.";
      } else {
        alertMsg = "⚠️ CHAT SUSPENDED (2 WEEKS)\n\nYou have violated community guidelines. You are suspended from this chat for 2 weeks.";
      }

      alert(alertMsg);
      return; // STOP: Do not setActiveChat
    }

    setActiveChat(chat);
  };

  // Context Menu Logic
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
    const chat = chats.find(c => c.id === id);
    if (chat.pinned) {
      setChats(chats.map(c => c.id === id ? { ...c, pinned: false } : c));
    } else {
      const pinnedCount = chats.filter(c => c.pinned).length;
      if (pinnedCount >= 3) {
        alert("You can only pin up to 3 chats.");
        return;
      }
      setChats(chats.map(c => c.id === id ? { ...c, pinned: true } : c));
    }
    closeContextMenu();
  };

  const handleMute = (id, duration) => {
    let mutedUntil = null;
    const now = Date.now();
    if (duration === '5m') mutedUntil = now + (5 * 60 * 1000);
    else if (duration === '1h') mutedUntil = now + (60 * 60 * 1000);
    else if (duration === '6h') mutedUntil = now + (6 * 60 * 60 * 1000);

    setChats(chats.map(c => {
      if (c.id === id) return { ...c, muted: true, mutedUntil: duration === 'forever' ? null : mutedUntil };
      return c;
    }));
    closeContextMenu();
  };

  const deleteChat = (id) => {
    if (window.confirm("Delete this chat?")) {
      setChats(chats.filter(c => c.id !== id));
    }
    closeContextMenu();
  };

  // --- RENDER HELPERS ---

  const filteredChats = chats.filter(chat =>
    chat.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pinnedChats = filteredChats.filter(c => c.pinned);
  const otherChats = filteredChats.filter(c => !c.pinned);

  // Component for single chat item
  const ChatItem = ({ chat, onClick, onLongPressStart, onLongPressEnd }) => {
    const suspended = isChatSuspended(chat.id);
    const timeLeft = getTimeRemaining(chat.id);
    const restriction = restrictions[chat.id] || {};
    const isSevere = restriction.warningCount >= 5;

    return (
      <div
        onClick={() => onClick(chat)}
        onTouchStart={(e) => onLongPressStart(e, chat)}
        onTouchEnd={onLongPressEnd}
        onMouseDown={(e) => onLongPressStart(e, chat)}
        onMouseUp={onLongPressEnd}
        onMouseLeave={onLongPressEnd}
        className={`
          flex items-center gap-3 p-3 rounded-2xl transition-colors cursor-pointer select-none relative group
          ${suspended 
            ? 'bg-gray-900/50 opacity-60 cursor-not-allowed' 
            : 'hover:bg-white/5'
          }
        `}
      >
        {/* Avatar */}
        <div className="relative flex-shrink-0">
          <img src={chat.avatar} className="w-16 h-16 rounded-full object-cover" />
          {/* Muted Icon */}
          {chat.muted && !suspended && (
            <div className="absolute -bottom-1 -right-1 bg-gray-800 p-1 rounded-full border border-white/10">
              <BellOff size={10} className="text-gray-400" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0 py-1">
          <div className="flex justify-between items-baseline mb-0.5">
            <h3 className="font-bold text-white truncate text-base">
              {chat.name}
            </h3>
            <span className="text-xs text-gray-500 font-medium ml-2">
              {chat.lastMessage 
                ? new Date(chat.lastMessage.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                : 'Now'}
            </span>
          </div>

          {/* Message Preview */}
          <p className={`text-sm truncate ${chat.isNew ? 'text-blue-400 font-semibold' : 'text-gray-400'}`}>
            {chat.isNew ? "New Chat" : (
              suspended ? "Suspended" : (chat.lastMessage?.text || "Start a conversation")
            )}
          </p>
        </div>

        {/* Suspension Badge (Right Side) */}
        {suspended && (
          <div className="flex flex-col items-end gap-1">
             <div className={`${isSevere ? "bg-red-900/80 border-red-600" : "bg-red-500/20 border-red-500/50"} border text-red-400 text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1`}>
                <AlertTriangle size={10} />
                {isSevere ? "10 Weeks" : "2 Weeks"}
             </div>
             <div className="text-[10px] text-red-500 font-mono">
               {timeLeft}
             </div>
          </div>
        )}
      </div>
    );
  };

  // --- MAIN RENDER ---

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
          <div className="flex-1 overflow-y-auto px-2 pb-20 custom-scroll">
            {pinnedChats.length > 0 && (
              <div className="mb-2">
                <div className="px-4 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                  <Pin size={10} /> Pinned Chats
                </div>
                {pinnedChats.map(chat => (
                  <ChatItem
                    key={chat.id}
                    chat={chat}
                    onClick={handleChatClick}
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
                   key={chat.id}
                   chat={chat}
                   onClick={handleChatClick}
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
            <button onClick={() => { setView('list'); }} className="p-1"><ChevronLeft size={24} /></button>
            <h1 className="text-xl font-bold">New Message</h1>
            <div className="ml-auto">
              <span className="text-xs text-gray-500">Select a user to message</span>
            </div>
          </div>
          <div className="flex-1 flex items-center justify-center p-6 text-gray-400">
             {/* Placeholder for user selection UI */}
             <UserPlus size={48} className="mb-4 opacity-20" />
             <p>User selection not implemented in this demo.</p>
          </div>
        </div>
      )}

      {/* --- CHAT MODULE CONNECTION --- */}
      {/* Only render ChatModule if NOT suspended */}
      {activeChat && (
        <ChatModule
          chatId={activeChat.id}
          chatName={activeChat.name}
          chatAvatar={activeChat.avatar}
          onClose={() => setActiveChat(null)}
        />
      )}

      {/* --- CONTEXT MENU --- */}
      {contextMenu && (
        <>
          <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm" onClick={closeContextMenu} />
          <div className="fixed z-50 bg-[#1e1e1e] rounded-2xl shadow-2xl w-64 overflow-hidden border border-white/10 animate-in fade-in zoom-in duration-200"
            style={{ top: contextMenu.y, left: contextMenu.x, transform: 'translate(-50%, -100%)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="py-2">
               <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Options</div>

               {/* Pin */}
               <button
                onClick={() => togglePin(contextMenu.chat.id)}
                disabled={!contextMenu.chat.pinned && chats.filter(c => c.pinned).length >= 3}
                className={`w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-white/5 transition-colors ${
                  !contextMenu.chat.pinned && chats.filter(c => c.pinned).length >= 3 ? 'opacity-50 cursor-not-allowed' : 'text-white'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Pin size={18} className={contextMenu.chat.pinned ? "text-blue-500" : "text-gray-400"} />
                  <span>{contextMenu.chat.pinned ? "Unpin Chat" : "Pin Chat"}</span>
                </div>
                {!contextMenu.chat.pinned && chats.filter(c => c.pinned).length >= 3 && <span className="text-[10px] text-gray-500">Max 3</span>}
              </button>

              {/* Mute / Unmute */}
              <button
                onClick={() => handleMute(contextMenu.chat.id, '1h')}
                className="w-full flex items-center justify-between px-4 py-3 text-sm text-white hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {contextMenu.chat.muted ? <BellOff size={18} className="text-blue-500" /> : <Bell size={18} className="text-gray-400" />}
                  <span>{contextMenu.chat.muted ? "Unmute" : "Mute 1h"}</span>
                </div>
                <ArrowRight size={16} className="text-gray-600" />
              </button>

               <div className="h-px bg-white/10 my-1 mx-2"></div>

               {/* Delete */}
               <button
                 onClick={() => deleteChat(contextMenu.chat.id)}
                 className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
               >
                 <Trash2 size={18} />
                 Delete Chat
               </button>
            </div>
          </div>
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

// --- Sub-Component: Nav Button ---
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
