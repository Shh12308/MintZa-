import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BACKEND } from "../utils/api";
import {
  MessageSquare, Search, Pin, X, Image as ImageIcon,
  Bell, ChevronLeft, Edit3, UserPlus, Users, Clock,
  Ban, Trash2, ArrowRight, BellOff, Home, Grid3x3,
  AlertTriangle, Lock, Loader2
} from 'lucide-react';

// Assuming these external components exist in your project structure
import MessageRequestsPage from '../components/MessageRequest'; 
import ChatModule from '../components/ChatModule'; 

export default function Messages() {
  const navigate = useNavigate();

  // --- STATE ---
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Restriction State
  const [restrictions, setRestrictions] = useState({
    isBanned: false,      // Permanent ban
    suspendUntil: null,    // Date string for temp suspension
    warningCount: 0       // Current warning level
  });

  const [view, setView] = useState('list'); // list, create
  const [activeChat, setActiveChat] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Countdown Timer String
  const [timeLeftString, setTimeLeftString] = useState("");

  // Context Menu State
  const [contextMenu, setContextMenu] = useState(null);
  const longPressTimer = useRef(null);

  // --- FETCH DATA & RESTRICTIONS ---
  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem('authToken');
        if (!token) {
          navigate('/login');
          return;
        }

        setLoading(true);

        // 1. Fetch User Restrictions (Ban Status / Suspension Timer)
        const resRestrictions = await axios.get(`${BACKEND}/api/me/restrictions`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const data = resRestrictions.data;
        setRestrictions({
          isBanned: data.isBanned || false,
          suspendUntil: data.suspendUntil || null,
          warningCount: data.warningCount || 0
        });

        // 2. Fetch Real Chats from Backend
        // Assuming your backend returns an array of chat objects
        const resChats = await axios.get(`${BACKEND}/api/chats`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        // Map backend data to frontend structure if necessary
        setChats(resChats.data || []);
        setLoading(false);

      } catch (err) {
        console.error("Error loading data:", err);
        setLoading(false);
        // If 401/403 (Banned), let the overlay handle it or force logout
        if (err.response?.status === 403 || err.response?.status === 401) {
          navigate('/login');
        }
      }
    };

    fetchData();

    // Refresh restrictions/timer every minute
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);

  }, [navigate]);

  // --- TIMER LOGIC ---
  useEffect(() => {
    if (restrictions.isBanned || !restrictions.suspendUntil) return;

    const updateTime = () => {
      const now = new Date();
      const suspendedUntil = new Date(restrictions.suspendUntil);
      const diff = suspendedUntil - now;

      if (diff <= 0) {
        setTimeLeftString("Suspended (Refreshing...)");
        // Trigger a refresh to see if suspension lifted
        setTimeout(() => window.location.reload(), 2000); 
        return;
      }

      // Calculation logic
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      if (days > 0) {
        setTimeLeftString(`${days}d ${hours}h ${minutes}m ${seconds}s`);
      } else {
        setTimeLeftString(`${hours}h ${minutes}m ${seconds}s`);
      }
    };

    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, [restrictions]);

  // --- HANDLERS ---
  const handleChatClick = (chat) => {
    // If user is globally suspended (message ban), prevent click
    if (restrictions.suspendUntil && new Date(restrictions.suspendUntil) > new Date()) {
      return; 
    }
    setActiveChat(chat);
  };

  // Context Menu Logic (Same as before)
  const handleLongPressStart = (e, chat) => {
    if (e.target.closest('button') || restrictions.suspendUntil) return; // No menu if suspended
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
    // Optimistic update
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

  const ChatItem = ({ chat }) => {
    return (
      <div
        onClick={() => handleChatClick(chat)}
        onTouchStart={(e) => handleLongPressStart(e, chat)}
        onTouchEnd={handleLongPressEnd}
        onMouseDown={(e) => handleLongPressStart(e, chat)}
        onMouseUp={handleLongPressEnd}
        onMouseLeave={handleLongPressEnd}
        className="flex items-center gap-3 p-3 rounded-2xl transition-colors cursor-pointer select-none hover:bg-white/5"
      >
        <div className="relative flex-shrink-0">
          <img src={chat.avatar} className="w-16 h-16 rounded-full object-cover bg-gray-800" />
        </div>
        <div className="flex-1 min-w-0 py-1">
          <div className="flex justify-between items-baseline mb-0.5">
            <h3 className="font-bold text-white truncate text-base">{chat.name}</h3>
            <span className="text-xs text-gray-500 font-medium ml-2">
              {chat.lastMessage 
                ? new Date(chat.lastMessage.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                : 'Now'}
            </span>
          </div>
          <p className="text-sm truncate text-gray-400">
            {chat.lastMessage?.text || "Start a conversation"}
          </p>
        </div>
      </div>
    );
  };

  // --- MAIN RENDER ---
  return (
    <div className="relative h-screen w-full max-w-md mx-auto bg-[#09090b] text-white overflow-hidden flex flex-col font-sans">
      
      {/* SUSPENSION OVERLAY (Covers Everything) */}
      {(restrictions.isBanned || (restrictions.suspendUntil && new Date(restrictions.suspendUntil) > new Date())) && (
        <div className="absolute inset-0 z-50 bg-[#000000]/95 backdrop-blur-md flex flex-col items-center justify-center text-center p-6 animate-in fade-in duration-300">
          <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mb-6 border border-red-500/20">
             {restrictions.isBanned ? <Ban size={40} className="text-red-500" /> : <Lock size={40} className="text-orange-500" />}
          </div>

          <h2 className="text-3xl font-bold mb-2">
            {restrictions.isBanned ? "Account Banned" : "Messaging Suspended"}
          </h2>

          <div className="max-w-xs text-gray-400 text-sm mb-8 space-y-2">
            {restrictions.isBanned ? (
              <p>
                Your account has been permanently banned due to repeated violations. 
                This decision is final and affects all devices associated with your account.
              </p>
            ) : (
              <div>
                <p>
                  You have violated our community guidelines. Messaging privileges are temporarily restricted.
                </p>
                <p className="text-gray-500 mt-2 text-xs">
                  Warning Level: <span className="text-orange-400 font-bold">{restrictions.warningCount}/4</span>
                </p>
              </div>
            )}
          </div>

          {/* Countdown Timer */}
          {!restrictions.isBanned && (
            <div className="bg-[#1e1e1e] border border-white/10 rounded-2xl p-6 w-full max-w-xs mb-8">
              <div className="text-xs text-gray-500 uppercase tracking-wider mb-1">Time Remaining</div>
              <div className="text-4xl font-mono font-bold text-white tracking-tight tabular-nums">
                {timeLeftString}
              </div>
              <div className="h-1 w-full bg-gray-800 rounded-full mt-4 overflow-hidden">
                <div className="h-full bg-orange-500 animate-pulse w-full"></div>
              </div>
            </div>
          )}

          <button 
            onClick={() => navigate('/')} 
            className="px-6 py-3 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-colors"
          >
            Return to Home
          </button>
        </div>
      )}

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
            </button>
          </div>

          {/* Chat List */}
          <div className="flex-1 overflow-y-auto px-2 pb-20 custom-scroll">
            {loading ? (
              <div className="flex justify-center pt-20">
                <Loader2 className="animate-spin text-gray-500" />
              </div>
            ) : (
              <>
                {pinnedChats.length > 0 && (
                  <div className="mb-2">
                    <div className="px-4 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                      <Pin size={10} /> Pinned Chats
                    </div>
                    {pinnedChats.map(chat => <ChatItem key={chat.id} chat={chat} />)}
                  </div>
                )}

                <div>
                   {pinnedChats.length > 0 && <div className="px-4 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider">Messages</div>}
                   {otherChats.map(chat => <ChatItem key={chat.id} chat={chat} />)}
                   {otherChats.length === 0 && pinnedChats.length === 0 && (
                     <div className="text-center text-gray-500 mt-20 text-sm">
                       <MessageSquare size={48} className="mx-auto mb-4 opacity-20" />
                       <p>No messages yet</p>
                     </div>
                   )}
                </div>
              </>
            )}
          </div>
        </>
      )}

      {/* --- VIEW: CREATE CHAT --- */}
      {view === 'create' && (
        <div className="flex-1 flex flex-col h-full bg-[#09090b] animate-slide-up">
           <div className="px-4 pt-12 pb-4 border-b border-white/5 flex items-center gap-3 bg-[#09090b]">
            <button onClick={() => { setView('list'); }} className="p-1"><ChevronLeft size={24} /></button>
            <h1 className="text-xl font-bold">New Message</h1>
          </div>
          <div className="flex-1 flex items-center justify-center p-6 text-gray-400">
             <UserPlus size={48} className="mb-4 opacity-20" />
             <p>User selection UI</p>
          </div>
        </div>
      )}

      {/* --- CHAT MODULE CONNECTION --- */}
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
               <button onClick={() => togglePin(contextMenu.chat.id)} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-white hover:bg-white/5 transition-colors">
                 <Pin size={18} className={contextMenu.chat.pinned ? "text-blue-500" : "text-gray-400"} />
                 <span>{contextMenu.chat.pinned ? "Unpin Chat" : "Pin Chat"}</span>
               </button>
               <div className="h-px bg-white/10 my-1 mx-2"></div>
               <button onClick={() => deleteChat(contextMenu.chat.id)} className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-colors">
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

const NavButton = ({ icon: Icon, label, active, onClick }) => (
  <button onClick={onClick} className={`flex flex-col items-center justify-center w-14 h-full gap-1 transition-all duration-200 ${active ? 'text-white' : 'text-gray-500 hover:text-gray-300'}`}>
    <Icon size={24} strokeWidth={active ? 2.5 : 2} className={active ? "drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]" : ""} />
    <span className="text-[10px] font-medium">{label}</span>
  </button>
);
