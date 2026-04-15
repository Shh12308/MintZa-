import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Home, PlayCircle, Radio, ShoppingBag, MessageSquare, Bell, User,
  Search, Menu, Mic, Video, MoreHorizontal, ShieldCheck,
  History, Heart, Clock, Flame, Music, Gamepad2, Flag, HelpCircle,
  ChevronRight, Sparkles, ChevronLeft, ChevronDown, Grid3x3,
  Trophy, Settings, Upload, Star, Camera, X, Users
} from 'lucide-react';

// --- MOCK DATA (Simulating AWS S3 & Backend Response) ---
const MOCK_VIDEOS = [
  { id: 1, title: "Building a YouTube Clone in React", username: "DevMaster", views: "1.2M", created_at: "2 days ago", duration: "12:45", thumbnail_url: "https://picsum.photos/seed/v1/640/360", category: "Tech", is_live: false },
  { id: 2, title: "Lofi Hip Hop Radio - Beats to Relax/Study to", username: "Lofi Girl", views: "25K", created_at: "Live", duration: "LIVE", thumbnail_url: "https://picsum.photos/seed/v2/640/360", category: "Music", is_live: true },
  { id: 3, title: "Top 10 Goals of the Month", username: "Sports Hub", views: "500K", created_at: "5 hours ago", duration: "08:20", thumbnail_url: "https://picsum.photos/seed/v3/640/360", category: "Sports", is_live: false },
  { id: 4, title: "Gaming Setup Tour 2024", username: "Tech reviewer", views: "200K", created_at: "1 day ago", duration: "15:30", thumbnail_url: "https://picsum.photos/seed/v4/640/360", category: "Gaming", is_live: false },
  { id: 5, title: "Learn React in 10 Minutes", username: "Code Fast", views: "50K", created_at: "1 week ago", duration: "10:01", thumbnail_url: "https://picsum.photos/seed/v5/640/360", category: "Education", is_live: false },
  { id: 6, title: "Street Food in Tokyo", username: "Travel Eats", views: "3.4M", created_at: "1 month ago", duration: "22:15", thumbnail_url: "https://picsum.photos/seed/v6/640/360", category: "Vlog", is_live: false },
  { id: 7, title: "MintZa Premium Review", username: "Tech Insider", views: "10K", created_at: "Just now", duration: "05:50", thumbnail_url: "https://picsum.photos/seed/v7/640/360", category: "Tech", is_live: false },
  { id: 8, title: "ASMR Tingle Triggers", username: "Relax Zone", views: "800K", created_at: "3 days ago", duration: "45:00", thumbnail_url: "https://picsum.photos/seed/v8/640/360", category: "Music", is_live: false },
  { id: 9, title: "New Music Video Launch", username: "Pop Star", views: "2M", created_at: "2 days ago", duration: "03:45", thumbnail_url: "https://picsum.photos/seed/v9/640/360", category: "Music", is_live: false },
  { id: 10, title: "How to Cook Steak Perfectly", username: "Chef Mike", views: "1.5M", created_at: "1 year ago", duration: "08:12", thumbnail_url: "https://picsum.photos/seed/v10/640/360", category: "Education", is_live: false },
  { id: 11, title: "Crypto Market Analysis", username: "Finance King", views: "45K", created_at: "6 hours ago", duration: "18:30", thumbnail_url: "https://picsum.photos/seed/v11/640/360", category: "News", is_live: false },
  { id: 12, title: "Funny Cat Compilation 2024", username: "MeowTV", views: "10M", created_at: "5 years ago", duration: "10:00", thumbnail_url: "https://picsum.photos/seed/v12/640/360", category: "Comedy", is_live: false },
];

const MOCK_USERS = [
  { id: 101, username: "DevMaster", handle: "@devmaster", followers: "500K", avatar: "https://picsum.photos/seed/u1/100/100" },
  { id: 102, username: "Lofi Girl", handle: "@lofigirl", followers: "12M", avatar: "https://picsum.photos/seed/u2/100/100" },
  { id: 103, username: "GamerPro", handle: "@gamerpro", followers: "1.2M", avatar: "https://picsum.photos/seed/u3/100/100" },
];

// --- HELPER COMPONENTS ---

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

const VideoCard = ({ video, onClick }) => {
  // In a real app, thumbnail_url would be an S3 signed URL
  const thumbnail = video.thumbnail_url || `https://picsum.photos/seed/${video.id}/640/360`;

  return (
    <div 
      className="group cursor-pointer flex flex-col gap-2.5 w-full"
      onClick={() => onClick(video)}
    >
      <div className="relative aspect-video rounded-xl overflow-hidden bg-zinc-800 border border-transparent group-hover:border-zinc-700 transition-all duration-300 group-hover:shadow-xl group-hover:-translate-y-1">
        <img 
          src={thumbnail} 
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
            {video.duration_formatted || video.duration}
          </span>
        )}
      </div>

      <div className="flex gap-3 px-0.5">
        <div className="flex-shrink-0 mt-0.5">
           {/* Placeholder for channel avatar - in real app fetch from S3/DB */}
           <div className="w-9 h-9 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 text-xs font-bold ring-1 ring-white/10">
              {video.username?.[0]?.toUpperCase()}
          </div>
        </div>
        <div className="flex flex-col flex-1 min-w-0">
          <h3 className="text-white font-semibold text-sm leading-tight line-clamp-2 group-hover:text-emerald-400 transition-colors mb-1">
            {video.title}
          </h3>
          <div className="text-zinc-400 text-xs hover:text-zinc-300 transition-colors flex items-center gap-1">
            <span>{video.username || 'Unknown Channel'}</span>
          </div>
          <div className="text-zinc-500 text-xs mt-0.5">
            {video.views} views • {video.created_at}
          </div>
        </div>
        
        <button className="opacity-0 group-hover:opacity-100 h-fit p-1 rounded-full hover:bg-zinc-800 text-zinc-400 transition-all self-start" onClick={(e) => { e.stopPropagation(); }}>
          <MoreHorizontal size={16} />
        </button>
      </div>
    </div>
  );
};

// --- PROMOTED BANNER ---
const PromotedBanner = () => (
  <div className="w-full h-40 md:h-48 rounded-2xl overflow-hidden relative mb-8 group cursor-pointer border border-white/10 shadow-lg shadow-black/20 bg-gradient-to-r from-indigo-900 via-purple-900 to-pink-900 flex items-center px-6">
    <div className="absolute inset-0 opacity-30 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
    <div className="z-10 max-w-md">
      <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/20 backdrop-blur-md text-[10px] font-bold text-white uppercase tracking-wider mb-2 border border-white/10">
        <Star size={10} fill="white" /> Sponsored
      </div>
      <h2 className="text-2xl font-bold text-white mb-1 drop-shadow-md">Upgrade to MintZa Pro</h2>
      <p className="text-white/80 text-sm mb-3">Exclusive badges, 4K streaming, and no ads.</p>
      <button className="px-4 py-2 bg-white text-black text-xs font-bold rounded-full hover:scale-105 transition-transform">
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
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Refs
  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) setSidebarOpen(false);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // --- NAVIGATION LINKS (Updated Request) ---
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

  // --- BACKEND & SEARCH LOGIC ---

  // Simulates fetching from AWS S3 / API
  const performSearch = useCallback(async (query, type = 'text') => {
    setLoading(true);
    setUsers([]);
    
    // Simulate API latency (replace with actual axios.get)
    await new Promise(r => setTimeout(r, 800));

    if (!query.trim()) {
      setVideos(MOCK_VIDEOS);
      setLoading(false);
      return;
    }

    const lowerQ = query.toLowerCase();

    // Simulated DB filtering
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
    if (type === 'camera') {
      console.log("Scan complete, showing similar videos");
    }
    
    setUsers(filteredUsers);
    setLoading(false);
  }, []);

  // Speech to Text (STT) Logic
  const toggleVoiceSearch = () => {
    // Browser compatibility check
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

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setSearchTerm(transcript);
    };

    recognition.onend = () => {
      setIsListening(false);
      // Requirement: "when users release it automatically clicks search"
      if (searchTerm) {
        performSearch(searchTerm, 'voice');
      }
    };

    recognition.onerror = (event) => {
      console.error(event.error);
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  // Camera / File Search Logic
  const triggerFileInput = () => {
    fileInputRef.current.click();
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setIsScanning(true);
      // Simulate processing logic
      setTimeout(() => {
        setIsScanning(false);
        setVideos(MOCK_VIDEOS.slice().sort(() => 0.5 - Math.random())); 
        alert(`Scanned "${file.name}". Found similar videos based on visual content.`);
      }, 2000);
    }
  };

  // Handlers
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

  const handleVideoClick = (video) => {
    // Connects to /watch component
    console.log(`Navigating to /watch/${video.id} (Source: AWS S3)`);
    navigate(`/watch/${video.id}`); 
  };

  const handleUserClick = (userId) => {
    // Connects to /viewprofile
    console.log(`Navigating to /viewprofile/${userId}`);
    navigate(`/viewprofile/${userId}`);
  };

  const handleNavClick = (item) => {
    if(item.filter) setActiveFilter(item.filter);
    navigate(item.path);
  };

  return (
    <div className="flex h-screen bg-[#0f0f0f] text-white font-sans overflow-hidden selection:bg-emerald-500/30">
      
      {/* --- SIDEBAR --- */}
      <aside 
        className={`
          fixed z-40 h-full bg-[#0f0f0f] border-r border-white/5 transition-all duration-300 ease-in-out flex flex-col
          ${sidebarOpen ? 'w-60' : 'w-[70px]'} 
          ${!sidebarOpen ? 'hover:bg-zinc-900/50' : ''}
        `}
      >
        <div className="h-14 flex items-center justify-between px-2 sticky top-0 bg-[#0f0f0f] z-20 border-b border-white/5">
          <button 
            className="p-2 rounded-full hover:bg-zinc-800/80 transition-colors"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <Menu size={20} /> : <Menu size={20} />}
          </button>
          
          {sidebarOpen && (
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

        <div className="py-3 px-2 space-y-1 overflow-y-auto h-[calc(100%-3.5rem)] custom-scroll">
          {mainNav.map((item, idx) => {
            if (item.type === 'divider') return (
              <div key={idx} className={`my-2 border-t border-white/5 ${sidebarOpen ? 'mx-2' : 'mx-1'}`}></div>
            );

            return (
              <button
                key={item.name}
                onClick={() => handleNavClick(item)}
                className={`
                  w-full flex items-center gap-5 px-3 py-2.5 rounded-lg transition-colors
                  ${activeFilter === item.filter || (item.name === 'Home' && activeFilter === 'Recommended')
                    ? 'bg-zinc-800 font-medium text-white' 
                    : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-white'
                  }
                `}
              >
                <item.icon size={22} className={item.highlight ? "text-emerald-500" : ""} />
                {sidebarOpen && <span className="text-sm">{item.name}</span>}
              </button>
            );
          })}
        </div>
      </aside>

      {/* --- MAIN CONTENT WRAPPER --- */}
      <main 
        className={`
          flex-1 flex flex-col h-full transition-all duration-300 ease-in-out
          ${sidebarOpen ? 'lg:ml-60' : 'lg:ml-[70px]'} 
          ml-0
        `}
      >
        
        {/* --- HEADER & SEARCH --- */}
        <header className="h-14 flex items-center justify-between px-4 sticky top-0 z-30 bg-[#0f0f0f]/95 backdrop-blur-sm border-b border-white/5">
          
          <div className="flex items-center gap-2 sm:gap-4 flex-1 justify-center lg:justify-start max-w-3xl mx-auto lg:mx-0">
            <form onSubmit={handleSearchSubmit} className="relative w-full group flex">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-zinc-400 group-focus-within:text-zinc-200" />
              </div>
              <input
                type="text"
                placeholder="Search videos, users, and creators..."
                value={searchTerm}
                onChange={handleSearchChange}
                className="w-full bg-zinc-900/80 text-sm text-zinc-100 pl-10 pr-24 py-2 rounded-l-full border border-zinc-700/50 focus:border-zinc-500 focus:bg-zinc-900 outline-none transition-all placeholder-zinc-500"
              />
              
              <div className="absolute right-0 top-0 h-full flex rounded-r-full overflow-hidden">
                {/* Camera Button */}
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

                {/* Mic Button */}
                <button 
                  type="button"
                  onClick={toggleVoiceSearch}
                  className={`px-3 bg-zinc-800 border-l border-zinc-700/50 hover:bg-zinc-700 transition-colors hidden sm:flex items-center justify-center relative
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

                <button 
                  type="submit" 
                  className="px-4 bg-zinc-700 hover:bg-zinc-600 text-white transition-colors"
                >
                  <Search size={18} />
                </button>
              </div>
            </form>
          </div>

          <div className="flex items-center gap-2 ml-2 sm:ml-4">
            <button className="p-2 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors relative hidden sm:block">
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
          <div className="sticky top-0 z-20 bg-[#0f0f0f]/95 backdrop-blur-md border-b border-white/5 px-4 py-3">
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

          <div className="p-4 lg:p-6 pb-20">
            
            {/* --- USER RESULTS --- */}
            {users.length > 0 && (
              <div className="mb-8">
                <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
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

            {/* --- VIDEO GRID (Responsive) --- */}
            <div className="content-area">
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-y-8 gap-x-4">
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
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-y-8 gap-x-4">
                  {videos.map((video) => (
                    <VideoCard
                      key={video.id}
                      video={video}
                      onClick={handleVideoClick}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* --- GLOBAL CSS INJECTED FOR COMPONENT --- */}
      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
            display: none;
        }
        .custom-scroll::-webkit-scrollbar {
            width: 8px;
            height: 8px;
        }
        .custom-scroll::-webkit-scrollbar-track {
            background: #0f0f0f; 
        }
        .custom-scroll::-webkit-scrollbar-thumb {
            background: #27272a; 
            border-radius: 4px;
            border: 2px solid #0f0f0f;
        }
        .custom-scroll::-webkit-scrollbar-thumb:hover {
            background: #3f3f46; 
        }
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
