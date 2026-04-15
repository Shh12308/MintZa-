import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Home, PlayCircle, Radio, ShoppingBag, MessageSquare, Bell, User,
  Search, Menu, Mic, Video, MoreHorizontal, ShieldCheck,
  History, Heart, Clock, Flame, Music, Gamepad2, Flag, HelpCircle,
  ChevronRight, Sparkles, ChevronLeft, ChevronDown, Grid3x3,
  Trophy, Settings, Upload, Star, Camera, X, Users, 
  Download, EyeOff, Ban 
} from 'lucide-react';

// --- UTILS ---
const formatTimeAgo = (dateString) => {
  if (!dateString) return "Unknown time";
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);
  
  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + " year" + (Math.floor(interval) > 1 ? "s" : "") + " ago";
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + " month" + (Math.floor(interval) > 1 ? "s" : "") + " ago";
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + " day" + (Math.floor(interval) > 1 ? "s" : "") + " ago";
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + " hour" + (Math.floor(interval) > 1 ? "s" : "") + " ago";
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + " minute" + (Math.floor(interval) > 1 ? "s" : "") + " ago";
  return "Just now";
};

// --- MOCK DATA ---
const MOCK_VIDEOS = [
  { 
    id: 1, 
    title: "Building a YouTube Clone in React - Full Tutorial", 
    username: "DevMaster", 
    userId: 101,
    avatar: "https://picsum.photos/seed/devmaster/100/100",
    views: "1.2M", 
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(), 
    duration: "12:45", 
    thumbnail_url: "https://picsum.photos/seed/v1/640/360", 
    category: "Tech", 
    is_live: false 
  },
  { 
    id: 2, 
    title: "Lofi Hip Hop Radio - Beats to Relax/Study to", 
    username: "Lofi Girl", 
    userId: 102,
    avatar: "https://picsum.photos/seed/lofi/100/100",
    views: "25K", 
    created_at: new Date().toISOString(), 
    duration: "LIVE", 
    thumbnail_url: "https://picsum.photos/seed/v2/640/360", 
    category: "Music", 
    is_live: true 
  },
  { 
    id: 3, 
    title: "Top 10 Goals of the Month", 
    username: "Sports Hub", 
    userId: 103,
    avatar: "https://picsum.photos/seed/sport/100/100",
    views: "500K", 
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(), 
    duration: "08:20", 
    thumbnail_url: "https://picsum.photos/seed/v3/640/360", 
    category: "Sports", 
    is_live: false 
  },
  { 
    id: 4, 
    title: "Gaming Setup Tour 2024", 
    username: "Tech reviewer", 
    userId: 104,
    avatar: "https://picsum.photos/seed/tech/100/100",
    views: "200K", 
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30).toISOString(), 
    duration: "15:30", 
    thumbnail_url: "https://picsum.photos/seed/v4/640/360", 
    category: "Gaming", 
    is_live: false 
  },
  { 
    id: 5, 
    title: "Learn React in 10 Minutes", 
    username: "Code Fast", 
    userId: 105,
    avatar: "https://picsum.photos/seed/code/100/100",
    views: "50K", 
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString(), 
    duration: "10:01", 
    thumbnail_url: "https://picsum.photos/seed/v5/640/360", 
    category: "Education", 
    is_live: false 
  },
];

const MOCK_USERS = [
  { id: 101, username: "DevMaster", handle: "@devmaster", followers: "500K", avatar: "https://picsum.photos/seed/devmaster/100/100" },
];

// --- SUB-COMPONENTS ---

const CategoryChip = ({ label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`
      px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap
      ${isActive 
        ? 'bg-white text-black shadow-md' 
        : 'bg-white/5 text-white hover:bg-white/10'
      }
    `}
  >
    {label}
  </button>
);

const UserCard = ({ user, onClick }) => (
  <div 
    className="flex items-center gap-3 p-3 bg-zinc-900/50 rounded-xl border border-white/5 hover:bg-zinc-800 hover:border-zinc-700 transition-all cursor-pointer group w-48 flex-shrink-0"
    onClick={() => onClick(user.id)}
  >
    <img src={user.avatar} alt={user.username} className="w-12 h-12 rounded-full object-cover ring-2 ring-transparent group-hover:ring-emerald-500 transition-all" />
    <div className="overflow-hidden">
      <h4 className="text-white font-medium text-sm truncate group-hover:text-emerald-400 transition-colors">{user.username}</h4>
      <p className="text-zinc-500 text-xs truncate">{user.handle}</p>
    </div>
  </div>
);

// Tighter, YouTube-like Video Card
const VideoCard = ({ video, onClick, onUserClick, onRemoveVideo }) => {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuRef]);

  const handleMenuAction = (action) => {
    setShowMenu(false);
    if (action === 'dont_see') {
      if (onRemoveVideo) onRemoveVideo(video.id);
    } else if (action === 'download') {
      console.log("Downloading video:", video.id);
      alert("Downloading video...");
    } else if (action === 'history') {
      console.log("Added to watch history");
      alert("Added to Watch History");
    } else if (action === 'block') {
      console.log("Blocked user:", video.userId);
      alert(`You have blocked ${video.username}`);
      if (onRemoveVideo) onRemoveVideo(video.id);
    }
  };

  const timeAgo = formatTimeAgo(video.created_at);

  return (
    <div 
      className="group cursor-pointer flex flex-col gap-2 w-full pb-4"
      onClick={() => onClick(video)}
    >
      {/* Thumbnail Section - Strict 16:9 */}
      <div className="relative aspect-video rounded-xl overflow-hidden bg-zinc-800 border border-transparent group-hover:border-zinc-700 transition-all duration-300">
        <img 
          src={video.thumbnail_url} 
          alt={video.title} 
          loading="lazy" 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out" 
        />
        
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <div className="bg-black/60 backdrop-blur-sm p-2 rounded-full transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
            <PlayCircle className="text-white fill-white" size={32} />
          </div>
        </div>

        {video.is_live && (
          <div className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1 shadow-sm">
            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span> LIVE
          </div>
        )}
        
        {!video.is_live && (
          <span className="absolute bottom-2 right-2 bg-black/80 text-white text-[11px] font-medium px-1 py-0.5 rounded backdrop-blur-sm">
            {video.duration}
          </span>
        )}
      </div>

      {/* Meta Data Section - Tighter Spacing */}
      <div className="flex gap-3 px-1">
        {/* Profile Pic - Clickable */}
        <div 
          className="flex-shrink-0 cursor-pointer w-9 h-9"
          onClick={(e) => {
            e.stopPropagation();
            onUserClick(video.userId);
          }}
        >
           <img 
            src={video.avatar || `https://ui-avatars.com/api/?name=${video.username}&background=random`} 
            alt={video.username} 
            className="w-full h-full rounded-full object-cover ring-1 ring-white/10 hover:ring-emerald-500 transition-all" 
          />
        </div>

        {/* Title & Info */}
        <div className="flex flex-col flex-1 min-w-0">
          <h3 className="text-white font-semibold text-sm leading-tight line-clamp-2 group-hover:text-emerald-400 transition-colors mb-1">
            {video.title}
          </h3>
          
          <div 
            className="text-zinc-400 text-xs hover:text-zinc-200 flex items-center gap-1 cursor-pointer w-fit"
            onClick={(e) => {
              e.stopPropagation();
              onUserClick(video.userId);
            }}
          >
            <span>{video.username}</span>
          </div>
          
          <div className="text-zinc-500 text-xs mt-0.5">
            {video.views} views • {timeAgo}
          </div>
        </div>
        
        {/* Options Button */}
        <div className="relative self-start pt-1" ref={menuRef}>
          <button 
            className="opacity-0 group-hover:opacity-100 p-1 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-white transition-all"
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
          >
            <MoreHorizontal size={16} />
          </button>

          {showMenu && (
            <div className="absolute right-0 top-6 w-40 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl py-1 z-50 flex flex-col">
              <button 
                onClick={() => handleMenuAction('dont_see')}
                className="flex items-center gap-2 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-white text-left"
              >
                <EyeOff size={14} /> Don't see
              </button>
              <button 
                onClick={() => handleMenuAction('history')}
                className="flex items-center gap-2 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-white text-left"
              >
                <Clock size={14} /> Add to history
              </button>
               <button 
                onClick={() => handleMenuAction('block')}
                className="flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-zinc-800 hover:text-red-300 text-left border-t border-zinc-800 mt-1 pt-2"
              >
                <Ban size={14} /> Block
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const PromotedBanner = () => (
  <div className="w-full h-32 md:h-40 rounded-xl overflow-hidden relative mb-6 group cursor-pointer border border-white/10 shadow-lg bg-gradient-to-r from-indigo-900 via-purple-900 to-pink-900 flex items-center px-4 md:px-6">
    <div className="z-10 max-w-sm">
      <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/20 backdrop-blur-md text-[10px] font-bold text-white uppercase tracking-wider mb-2 border border-white/10">
        <Star size={10} fill="white" /> Sponsored
      </div>
      <h2 className="text-xl md:text-2xl font-bold text-white mb-1 drop-shadow-md">Upgrade to MintZa Pro</h2>
      <p className="text-white/80 text-sm mb-3 line-clamp-1">Exclusive badges, 4K streaming, and no ads.</p>
      <button className="px-4 py-1.5 bg-white text-black text-xs font-bold rounded-full hover:scale-105 transition-transform">
        Learn More
      </button>
    </div>
  </div>
);

// --- MAIN COMPONENT ---

const MintZaHome = () => {
  const navigate = useNavigate();
  
  // State
  const [videos, setVideos] = useState(MOCK_VIDEOS);
  const [users, setUsers] = useState([]); 
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState("Recommended");
  const [sidebarMode, setSidebarMode] = useState('full'); // 'full' | 'mini' | 'hidden' (mobile)
  const [searchTerm, setSearchTerm] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);

  // Mobile/Desktop Detection
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      // On mobile, default to hidden sidebar
      if (mobile && sidebarMode !== 'hidden') setSidebarMode('hidden');
      // On desktop, default to full sidebar
      if (!mobile && sidebarMode === 'hidden') setSidebarMode('full');
    };
    
    handleResize(); // Init
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [sidebarMode]);

  const mainNav = [
    { name: 'Home', icon: Home, path: '/', filter: 'Recommended' },
    { name: 'Shorts', icon: Flame, path: '/shorts' },
    { name: 'Livestreams', icon: Radio, path: '/live' },
    { name: 'Music', icon: Music, path: '/music' },
    { name: 'Shop', icon: ShoppingBag, path: '/shop' },
    { name: 'Premium', icon: Sparkles, path: '/premium' },
    { type: 'divider' },
    { name: 'Upload', icon: Upload, path: '/upload', highlight: true },
    { name: 'Profile', icon: User, path: '/profile' },
    { name: 'Messages', icon: MessageSquare, path: '/messages' },
    { name: 'Notifications', icon: Bell, path: '/notifications' },
  ];

  const categoryTabs = [
    'All', 'Recommended', 'Gaming', 'Music', 'Live', 'News', 'Sports', 'Podcasts', 'Education', 'Tech', 'Shopping'
  ];

  const handleRemoveVideo = useCallback((videoId) => {
    setVideos(prev => prev.filter(v => v.id !== videoId));
  }, []);

  const performSearch = useCallback(async (query, type = 'text') => {
    setLoading(true);
    setUsers([]);
    await new Promise(r => setTimeout(r, 800));

    if (!query.trim()) {
      setVideos(MOCK_VIDEOS);
      setLoading(false);
      return;
    }

    const lowerQ = query.toLowerCase();
    const filteredVideos = MOCK_VIDEOS.filter(v => 
      v.title.toLowerCase().includes(lowerQ) || 
      v.username.toLowerCase().includes(lowerQ) ||
      v.category.toLowerCase().includes(lowerQ)
    );

    const filteredUsers = MOCK_USERS.filter(u => 
      u.username.toLowerCase().includes(lowerQ) ||
      u.handle.toLowerCase().includes(lowerQ)
    );

    setVideos(filteredVideos);
    setUsers(filteredUsers);
    setLoading(false);
  }, []);

  const toggleVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition not supported in this browser.");
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event) => setSearchTerm(event.results[0][0].transcript);
    recognition.onend = () => {
      setIsListening(false);
      if (searchTerm) performSearch(searchTerm, 'voice');
    };
    recognition.onerror = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  const triggerFileInput = () => fileInputRef.current.click();

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setIsScanning(true);
      setTimeout(() => {
        setIsScanning(false);
        setVideos(MOCK_VIDEOS.slice().sort(() => 0.5 - Math.random())); 
        alert(`Scanned "${file.name}". Found similar videos.`);
      }, 2000);
    }
  };

  const handleSearchChange = (e) => setSearchTerm(e.target.value);
  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    performSearch(searchTerm);
  };

  const handleFilterClick = (cat) => {
    setActiveFilter(cat);
    setSearchTerm('');
    performSearch(''); 
  };

  const handleVideoClick = (video) => navigate(`/watch/${video.id}`);
  const handleUserClick = (userId) => navigate(`/viewprofile/${userId}`);
  
  const handleNavClick = (item) => {
    if(item.filter) setActiveFilter(item.filter);
    navigate(item.path);
    if (isMobile) setSidebarMode('hidden'); // Close mobile sidebar on click
  };

  const toggleSidebar = () => {
    if (isMobile) {
      // Mobile: Toggle between Hidden and Full (Overlay)
      setSidebarMode(prev => prev === 'hidden' ? 'full' : 'hidden');
    } else {
      // Desktop: Toggle between Full and Mini
      setSidebarMode(prev => prev === 'full' ? 'mini' : 'full');
    }
  };

  return (
    <div className="flex h-screen bg-[#0f0f0f] text-white font-sans overflow-hidden selection:bg-emerald-500/30">
      
      {/* --- SIDEBAR OVERLAY BACKDROP (Mobile Only) --- */}
      {isMobile && sidebarMode === 'full' && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm transition-opacity"
          onClick={() => setSidebarMode('hidden')}
        ></div>
      )}

      {/* --- SIDEBAR --- */}
      <aside 
        className={`
          fixed z-50 h-full bg-[#0f0f0f] border-r border-white/5 transition-all duration-300 ease-in-out flex flex-col
          ${isMobile 
            ? (sidebarMode === 'full' ? 'translate-x-0 w-64' : '-translate-x-full w-64') // Mobile: Slide in/out
            : (sidebarMode === 'full' ? 'w-60' : 'w-[72px]') // Desktop: Full/Mini
          }
        `}
      >
        {/* Logo Area */}
        <div className="h-14 flex items-center justify-between px-2 sticky top-0 bg-[#0f0f0f] z-20 border-b border-white/5">
          <button 
            className="p-2 rounded-full hover:bg-zinc-800/80 transition-colors"
            onClick={toggleSidebar}
          >
            <Menu size={20} />
          </button>
          
          {/* Logo only shows on Desktop Full or Mobile Full */}
          {(sidebarMode === 'full' || isMobile) && (
            <div 
              className="flex items-center gap-1 cursor-pointer group px-2 py-1 rounded-lg hover:bg-zinc-800/50 transition-colors flex-1 justify-center" 
              onClick={() => handleNavClick({ path: '/', filter: 'Recommended' })}
            >
              <PlayCircle className="text-emerald-500 fill-emerald-500" size={24} />
              <span className="text-xl font-bold tracking-tighter ml-1 text-white group-hover:text-emerald-400 transition-colors">
                MintZa
              </span>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <div className="py-3 px-2 space-y-1 overflow-y-auto h-[calc(100%-3.5rem)] custom-scroll">
          {mainNav.map((item, idx) => {
            if (item.type === 'divider') {
              // Divider only shows on Full Sidebar
              if (sidebarMode !== 'full' && !isMobile) return null;
              return (
                <div key={idx} className={`my-2 border-t border-white/5 ${sidebarMode === 'full' ? 'mx-2' : 'mx-1'}`}></div>
              );
            }

            return (
              <button
                key={item.name}
                onClick={() => handleNavClick(item)}
                title={item.name}
                className={`
                  w-full flex items-center gap-5 px-3 py-2.5 rounded-lg transition-colors
                  ${activeFilter === item.filter || (item.name === 'Home' && activeFilter === 'Recommended')
                    ? 'bg-zinc-800 font-medium text-white' 
                    : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-white'
                  }
                `}
              >
                <item.icon size={22} className={item.highlight ? "text-emerald-500" : ""} />
                {/* Text only shows on Full Sidebar or Mobile */}
                {(sidebarMode === 'full' || isMobile) && <span className="text-sm">{item.name}</span>}
              </button>
            );
          })}
        </div>
      </aside>

      {/* --- MAIN CONTENT WRAPPER --- */}
      <main 
        className={`
          flex-1 flex flex-col h-full transition-all duration-300 ease-in-out
          ${isMobile ? 'ml-0' : (sidebarMode === 'full' ? 'lg:ml-60' : 'lg:ml-[72px]')} 
        `}
      >
        
        {/* --- HEADER --- */}
        <header className="h-14 flex items-center justify-between px-2 sm:px-4 sticky top-0 z-30 bg-[#0f0f0f]/95 backdrop-blur-sm border-b border-white/5">
          
          {/* Mobile Menu Icon is handled by Sidebar logic, but if sidebar is hidden on mobile we need one */}
          {isMobile && sidebarMode === 'hidden' && (
             <button 
              className="p-2 rounded-full hover:bg-zinc-800/80 transition-colors mr-2"
              onClick={toggleSidebar}
            >
              <Menu size={20} />
            </button>
          )}

          {/* Search Area */}
          <div className="flex items-center gap-2 sm:gap-4 flex-1 justify-end sm:justify-start max-w-3xl mx-auto sm:mx-0">
            <form onSubmit={handleSearchSubmit} className={`relative group flex ${isMobile ? 'flex-1' : 'w-full'}`}>
              {!isMobile && (
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-4 w-4 text-zinc-400 group-focus-within:text-zinc-200" />
                </div>
              )}
              
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={handleSearchChange}
                className={`
                  w-full bg-zinc-900/80 text-sm text-zinc-100 border border-zinc-700/50 focus:border-zinc-500 focus:bg-zinc-900 outline-none transition-all placeholder-zinc-500
                  ${isMobile 
                    ? 'py-2.5 px-4 rounded-full text-center' 
                    : 'pl-10 pr-24 py-2 rounded-l-full'
                  }
                `}
              />
              
              {/* Desktop Search Actions (Mic/Camera inside input) */}
              {!isMobile && (
                <div className="absolute right-0 top-0 h-full flex rounded-r-full overflow-hidden">
                  <button 
                    type="button"
                    onClick={triggerFileInput}
                    className="px-3 bg-zinc-800 border-l border-zinc-700/50 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors hidden sm:flex items-center justify-center"
                    title="Search by image"
                  >
                    {isScanning ? <div className="spinner w-4 h-4 border-2"></div> : <Camera size={18} />}
                  </button>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileUpload}
                  />
                  <button 
                    type="button"
                    onClick={toggleVoiceSearch}
                    className={`px-3 bg-zinc-800 border-l border-zinc-700/50 hover:bg-zinc-700 transition-colors flex items-center justify-center relative
                      ${isListening ? 'bg-red-900/50 text-red-500' : 'text-zinc-400 hover:text-white'}
                    `}
                    title="Search with voice"
                  >
                    {isListening ? (
                      <div className="relative w-4 h-4 flex items-center justify-center">
                        <Mic size={18} />
                        <div className="absolute inset-0 bg-red-500/20 rounded-full listening-animation"></div>
                      </div>
                    ) : (
                      <Mic size={18} />
                    )}
                  </button>
                  <button type="submit" className="px-4 bg-zinc-700 hover:bg-zinc-600 text-white transition-colors">
                    <Search size={18} />
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* User Actions - Simplified on Mobile */}
          <div className="flex items-center gap-1 sm:gap-2 ml-2 sm:ml-4">
            {/* Mic Icon on Mobile (Standalone) */}
            {isMobile && (
                <button 
                    type="button"
                    onClick={toggleVoiceSearch}
                    className="p-2 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-white"
                >
                    <Mic size={20} />
                </button>
            )}

            <button className="hidden sm:flex p-2 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors relative">
              <Bell size={20} />
              <span className="absolute top-1.5 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-[#0f0f0f]"></span>
            </button>
            
            <button 
              onClick={() => navigate('/profile')}
              className="w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-600 to-cyan-600 flex items-center justify-center text-white font-bold text-sm hover:ring-2 hover:ring-emerald-500/50 transition-all"
            >
              U
            </button>
          </div>
        </header>

        {/* --- SCROLLABLE CONTENT --- */}
        <div className="flex-1 overflow-y-auto custom-scroll bg-[#0f0f0f]">
          
          {/* --- STICKY CHIPS --- */}
          <div className="sticky top-0 z-20 bg-[#0f0f0f]/95 backdrop-blur-md border-b border-white/5 px-2 sm:px-4 py-3">
            <div className="flex gap-3 overflow-x-auto scrollbar-hide">
              {categoryTabs.map((cat) => (
                <CategoryChip
                  key={cat}
                  label={cat}
                  isActive={activeFilter === cat || (cat === 'All' && activeFilter === 'Recommended')}
                  onClick={() => handleFilterClick(cat)}
                />
              ))}
            </div>
          </div>

          <div className="p-2 sm:p-4 lg:p-6 pb-20">
            
            {/* --- USER RESULTS --- */}
            {users.length > 0 && (
              <div className="mb-6">
                <h3 className="text-white font-semibold mb-3 flex items-center gap-2 text-sm sm:text-base">
                  <Users size={16} className="text-emerald-500" /> Matching Accounts
                </h3>
                <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
                  {users.map(user => (
                    <UserCard key={user.id} user={user} onClick={handleUserClick} />
                  ))}
                </div>
              </div>
            )}

            {/* --- PROMOTED BANNER --- */}
            {!searchTerm && !loading && activeFilter === 'Recommended' && <PromotedBanner />}

            {/* --- VIDEO GRID --- */}
            <div className="content-area">
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-2 sm:gap-x-4 gap-y-6">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="flex flex-col gap-3 animate-pulse">
                      <div className="aspect-video bg-zinc-800 rounded-xl" />
                      <div className="flex gap-3 px-1">
                        <div className="w-9 h-9 rounded-full bg-zinc-800 flex-shrink-0" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-zinc-800 rounded w-3/4" />
                          <div className="h-3 bg-zinc-800 rounded w-1/2" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : videos.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-zinc-500">
                  <Video size={48} className="mb-4 opacity-30" />
                  <p>No results found for "{searchTerm}".</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-2 sm:gap-x-4 gap-y-6">
                  {videos.map((video) => (
                    <VideoCard
                      key={video.id}
                      video={video}
                      onClick={handleVideoClick}
                      onUserClick={handleUserClick}
                      onRemoveVideo={handleRemoveVideo}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <style>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .custom-scroll::-webkit-scrollbar { width: 8px; height: 8px; }
        .custom-scroll::-webkit-scrollbar-track { background: #0f0f0f; }
        .custom-scroll::-webkit-scrollbar-thumb { background: #27272a; border-radius: 4px; border: 2px solid #0f0f0f; }
        .custom-scroll::-webkit-scrollbar-thumb:hover { background: #3f3f46; }
        .spinner {
            border: 3px solid rgba(255,255,255,0.1);
            border-left-color: #10b981;
            border-radius: 50%;
            width: 24px;
            height: 24px;
            animation: spin 1s linear infinite;
        }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        @keyframes pulse-ring {
            0% { transform: scale(0.8); opacity: 0.5; }
            100% { transform: scale(2); opacity: 0; }
        }
        .listening-animation::before {
            content: '';
            position: absolute;
            left: 0; top: 0; right: 0; bottom: 0;
            border-radius: 50%;
            border: 2px solid #ef4444;
            animation: pulse-ring 1.5s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;
        }
      `}</style>
    </div>
  );
};

export default MintZaHome;
