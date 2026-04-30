import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { 
  History, Heart, Music, Clock, PlayCircle, Flame, 
  Trash2, Home, Radio, MessageSquare, Bell, 
  Search, Menu, ChevronLeft, Settings, Video, MoreHorizontal 
} from 'lucide-react';
import { BACKEND } from '../utils/api';

// --- SKELETON LOADER ---
const LibraryCardSkeleton = () => (
  <div className="flex flex-col gap-3 cursor-default animate-pulse">
    <div className="aspect-video w-full bg-[#18181b] rounded-xl relative"></div>
    <div className="flex gap-3">
      <div className="w-10 h-10 rounded-full bg-[#18181b] flex-shrink-0"></div>
      <div className="flex flex-col gap-2 flex-1">
        <div className="h-4 bg-[#18181b] rounded w-3/4"></div>
        <div className="h-3 bg-[#26262c] rounded w-1/2"></div>
        <div className="h-3 bg-[#26262c] rounded w-1/3"></div>
      </div>
    </div>
  </div>
);

// --- LIBRARY ITEM CARD ---
const LibraryCard = ({ item, type }) => {
  // Determine Aspect Ratio based on if it's a Short or Video
  const isShort = item.type === 'short';
  const aspectClass = isShort ? 'aspect-[9/16]' : 'aspect-video';
  
  // Select Icon based on type
  const TypeIcon = type === 'music' ? Music : (isShort ? Flame : PlayCircle);

  return (
    <div className="group flex flex-col gap-3">
      {/* Thumbnail */}
      <Link to={`/watch/${item.id}`} className={`relative w-full rounded-xl overflow-hidden bg-[#18181b] border border-transparent group-hover:border-[#9146FF] transition-all duration-200 ${aspectClass}`}>
        <img
          src={item.thumbnail}
          alt={item.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        
        {/* Type Overlay Icon */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity">
           <TypeIcon size={32} className="text-white drop-shadow-md" />
        </div>

        {/* Duration Badge */}
        <span className="absolute bottom-2 right-2 bg-black/80 text-white text-xs font-bold px-1.5 py-0.5 rounded">
          {item.duration}
        </span>
      </Link>

      {/* Meta Info */}
      <div className="flex gap-3 px-1">
        <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 bg-[#18181b] border border-[#26262c]">
           <img 
            src={item.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix"} 
            alt={item.creator_name} 
            className="w-full h-full object-cover"
          />
        </div>
        
        <div className="flex flex-col min-w-0 flex-1">
          <Link to={`/watch/${item.id}`} className="font-semibold text-[#efeff1] text-sm leading-tight truncate hover:text-[#bf94ff] transition-colors">
            {item.title}
          </Link>
          <p className="text-[#adadb8] text-xs mt-0.5 truncate">
            {item.creator_name}
          </p>
          
          {/* Contextual Info */}
          <div className="flex items-center gap-2 mt-1">
             {type === 'history' && (
               <span className="text-[#adadb8] text-[10px] flex items-center gap-1">
                 <Clock size={10} /> Watched {item.watched_at || "Recently"}
               </span>
             )}
             {type === 'music' && (
               <span className="text-[#adadb8] text-[10px] font-semibold bg-[#26262c] px-1.5 py-0.5 rounded">
                 {item.album || "Single"}
               </span>
             )}
             {type === 'liked' && (
                <Heart size={12} className="text-[#9146FF] fill-[#9146FF]" />
             )}
          </div>
        </div>

        {/* Remove Option (Visual Only) */}
        <button className="self-center text-[#adadb8] hover:text-white p-1 rounded hover:bg-[#26262c] opacity-0 group-hover:opacity-100 transition-opacity">
           <MoreHorizontal size={16} />
        </button>
      </div>
    </div>
  );
};

export default function Library() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('history'); // history, liked, music
  const [error, setError] = useState(null);
  
  // Sidebar State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // --- DATA FETCHING ---
  const fetchLibraryData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Determine Endpoint based on Tab
      let endpoint = `${BACKEND}/users/me/history`;
      if (activeTab === 'liked') endpoint = `${BACKEND}/users/me/liked`;
      if (activeTab === 'music') endpoint = `${BACKEND}/users/me/music`;

      const res = await fetch(endpoint);
      
      if (!res.ok) throw new Error("Failed to fetch library data");
      
      const json = await res.json();
      // Adjust based on your API response structure
      setData(json.data || json || []);
      
    } catch (err) {
      console.error("Library Error:", err);
      if (err instanceof DOMException) return;
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLibraryData();
  }, [activeTab]);

  // Tab Configuration
  const tabs = [
    { id: 'history', label: 'History', icon: History },
    { id: 'liked', label: 'Liked Videos', icon: Heart },
    { id: 'music', label: 'Music', icon: Music },
  ];

  const mainNav = [
    { name: 'Home', icon: Home, path: '/' },
    { name: 'Livestreams', icon: Radio, path: '/lives' },
    { name: 'Shorts', icon: Flame, path: '/shorts' },
    { name: 'Messages', icon: MessageSquare, path: '/messages' },
    { type: 'divider' },
    { name: 'Notifications', icon: Bell, path: '/notifications' },
    { name: 'Library', icon: Clock, path: '/library' }, // Active here
  ];

  return (
    <div className="bg-[#0e0e10] min-h-screen text-[#efeff1] font-sans flex">
      
      {/* SIDEBAR OVERLAY (Mobile) */}
      <div 
        className={`fixed inset-0 bg-black/50 z-50 transition-opacity md:hidden ${isMobileSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`} 
        onClick={() => setIsMobileSidebarOpen(false)}
      ></div>

      {/* SIDEBAR */}
      <aside 
        className={`
          fixed md:sticky top-0 h-screen bg-[#0e0e10] border-r border-[#1f1f23] z-50 transition-all duration-300
          ${isSidebarCollapsed ? 'w-[70px]' : 'w-[240px]'} 
          ${isMobileSidebarOpen ? 'left-0' : '-left-[240px]'} md:left-0
          flex flex-col
        `}
      >
        <div className="p-4 h-16 flex items-center justify-between border-b border-[#1f1f23]">
          {!isSidebarCollapsed && (
            <div className="flex items-center gap-2 overflow-hidden whitespace-nowrap">
              <Radio className="text-[#9146FF]" size={24} fill="#9146FF" />
              <span className="font-bold text-xl tracking-tight">MintZa</span>
            </div>
          )}
          {isSidebarCollapsed && <Radio className="text-[#9146FF] mx-auto" size={24} fill="#9146FF" />}
          <button 
            onClick={() => {
               if(window.innerWidth < 768) setIsMobileSidebarOpen(false);
               else setIsSidebarCollapsed(!isSidebarCollapsed);
            }}
            className="hidden md:block text-[#adadb8] hover:text-white p-1 rounded hover:bg-[#26262c]"
          >
            <ChevronLeft size={20} className={isSidebarCollapsed ? "rotate-180" : ""} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {mainNav.map((item, idx) => {
            if (item.type === 'divider') return (
              <div key={idx} className="my-2 border-t border-[#1f1f23] mx-1"></div>
            );
            const isActive = window.location.pathname === item.path;
            return (
              <Link
                key={item.name}
                to={item.path}
                onClick={() => window.innerWidth < 768 && setIsMobileSidebarOpen(false)}
                className={`
                  flex items-center gap-4 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                  ${isActive ? 'bg-[#26262c] text-[#9146FF]' : 'text-[#adadb8] hover:bg-[#1f1f23] hover:text-white'}
                `}
              >
                <item.icon size={22} />
                {!isSidebarCollapsed && <span>{item.name}</span>}
              </Link>
            );
          })}
        </div>

        <div className="p-3 border-t border-[#1f1f23]">
          <Link 
            to="/settings" 
            className={`
              flex items-center gap-4 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
              ${isSidebarCollapsed ? 'justify-center' : ''}
              text-[#adadb8] hover:bg-[#1f1f23] hover:text-white
            `}
          >
            <Settings size={22} />
            {!isSidebarCollapsed && <span>Settings</span>}
          </Link>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex flex-col min-w-0">
        
        {/* TOP HEADER */}
        <header className="h-16 bg-[#0e0e10] border-b border-[#1f1f23] flex items-center justify-between px-4 md:px-6 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsMobileSidebarOpen(true)} 
              className="md:hidden text-[#efeff1] p-1"
            >
              <Menu size={24} />
            </button>
            <h1 className="text-xl font-bold">Library</h1>
          </div>

          <div className="flex items-center gap-4">
             <Link to="/search" className="p-2 rounded-full hover:bg-[#26262c] text-[#efeff1]">
                <Search size={20} />
             </Link>
             <Link to="/profile" className="w-8 h-8 rounded-full bg-[#26262c] overflow-hidden border border-[#1f1f23]">
              <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" alt="Profile" className="w-full h-full" />
            </Link>
          </div>
        </header>

        {/* LIBRARY TABS */}
        <div className="border-b border-[#1f1f23] bg-[#0e0e10] sticky top-16 z-20">
          <div className="px-4 md:px-6 overflow-x-auto hide-scrollbar">
            <div className="flex gap-6 py-3">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 font-semibold text-sm border-b-2 pb-1 transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? "text-[#9146FF] border-[#9146FF]"
                      : "text-[#adadb8] border-transparent hover:text-[#efeff1]"
                  }`}
                >
                  <tab.icon size={16} />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* CONTENT GRID */}
        <div className="flex-1 px-4 md:px-6 py-6 overflow-y-auto">
          
          {/* Header Action (e.g. Clear History) */}
          {activeTab === 'history' && !loading && data.length > 0 && (
             <div className="flex justify-end mb-4">
               <button className="text-[#adadb8] hover:text-red-500 text-xs font-semibold flex items-center gap-1 px-3 py-1 rounded hover:bg-[#1f1f23] transition-colors">
                 <Trash2 size={14} /> Clear all history
               </button>
             </div>
          )}

          {error && (
            <div className="bg-[#1f1f23] border border-red-900 text-red-500 p-4 rounded-lg text-center mb-6">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-8">
            {loading ? (
              Array.from({ length: 10 }).map((_, i) => <LibraryCardSkeleton key={i} />)
            ) : data.length === 0 ? (
              <div className="col-span-full flex flex-col items-center justify-center py-20 text-[#adadb8]">
                <div className={`w-16 h-16 rounded-full bg-[#18181b] flex items-center justify-center mb-4`}>
                   {tabs.find(t => t.id === activeTab)?.icon && 
                     <tabs.find(t => t.id === activeTab).icon size={32} className="text-[#adadb8]" />
                   }
                </div>
                <p className="text-lg font-semibold">No {tabs.find(t => t.id === activeTab)?.label.toLowerCase()} yet</p>
                <p className="text-sm mt-2">Start watching to populate this list</p>
              </div>
            ) : (
              data.map((item) => (
                <LibraryCard key={item.id} item={item} type={activeTab} />
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
