import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import style from '../styles/global.css';
import {
  Home, PlayCircle, Radio, ShoppingBag, MessageSquare, Bell, User,
  Search, Menu, Mic, Video, MoreHorizontal, TrendingUp, ShieldCheck,
  History, Heart, Clock, Flame,
  Music, Gamepad2, Flag, HelpCircle, ChevronRight, Sparkles, ChevronLeft, ChevronDown, Grid3x3,
  Trophy, Settings, Upload, Star // Added Upload and Star for Shop
} from 'lucide-react';

// --- Helper Components ---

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

const VideoCard = ({ video, onClick }) => {
  const thumbnail = video.thumbnail_url || `https://picsum.photos/seed/${video.id}/640/360`;

  return (
    <div 
      className="group cursor-pointer flex flex-col gap-2.5 w-full"
      onClick={() => onClick(video.id)}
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
            {video.duration_formatted || '10:05'}
          </span>
        )}
      </div>

      <div className="flex gap-3 px-0.5">
        <div className="flex-shrink-0 mt-0.5">
           {video.profile_url ? (
             <img src={video.profile_url} alt={video.username} className="w-9 h-9 rounded-full object-cover ring-1 ring-white/10" />
           ) : (
             <div className="w-9 h-9 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 text-xs font-bold ring-1 ring-white/10">
               {video.username?.[0]?.toUpperCase()}
             </div>
           )}
        </div>
        <div className="flex flex-col flex-1 min-w-0">
          <h3 className="text-white font-semibold text-sm leading-tight line-clamp-2 group-hover:text-emerald-400 transition-colors mb-1">
            {video.title}
          </h3>
          <div className="text-zinc-400 text-xs hover:text-zinc-300 transition-colors flex items-center gap-1">
            <span>{video.username || 'Unknown Channel'}</span>
            {video.verified && <ChevronDown size={10} className="text-zinc-500" />}
          </div>
          <div className="text-zinc-500 text-xs mt-0.5">
            {video.views ? `${video.views} views` : 'No views'} • {video.created_at ? new Date(video.created_at).toLocaleDateString() : 'Just now'}
          </div>
        </div>
        
        <button className="opacity-0 group-hover:opacity-100 h-fit p-1 rounded-full hover:bg-zinc-800 text-zinc-400 transition-all self-start" onClick={(e) => { e.stopPropagation(); }}>
          <MoreHorizontal size={16} />
        </button>
      </div>
    </div>
  );
};

// --- Promoted Banner Component (Banner Ad) ---
const PromotedBanner = () => (
  <div className="w-full h-32 md:h-40 rounded-2xl overflow-hidden relative mb-8 group cursor-pointer border border-white/10 shadow-lg shadow-black/20">
    {/* Background Gradient */}
    <div className="absolute inset-0 bg-gradient-to-r from-indigo-900 via-purple-900 to-pink-900"></div>
    
    {/* Pattern Overlay */}
    <div className="absolute inset-0 opacity-30 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>

    <div className="absolute inset-0 p-6 flex items-center justify-between">
      <div className="z-10 max-w-md">
        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/20 backdrop-blur-md text-[10px] font-bold text-white uppercase tracking-wider mb-2 border border-white/10">
          <Star size={10} fill="white" /> Sponsored
        </div>
        <h2 className="text-xl md:text-2xl font-bold text-white mb-1 drop-shadow-md">Upgrade to MintZa Pro</h2>
        <p className="text-white/80 text-sm line-clamp-1">Get exclusive badges, 4K streaming, and no ads. Try it free for 30 days.</p>
        <button className="mt-3 px-4 py-1.5 bg-white text-black text-xs font-bold rounded-full hover:scale-105 transition-transform">
          Learn More
        </button>
      </div>
      
      {/* Visual Element on the Right */}
      <div className="hidden md:block absolute right-8 top-1/2 -translate-y-1/2">
        <div className="w-24 h-24 bg-white/10 rounded-full backdrop-blur-md flex items-center justify-center border border-white/20 group-hover:scale-110 transition-transform duration-500">
          <Star className="text-yellow-400" size={40} />
        </div>
      </div>
    </div>
  </div>
);

const MintZaHome = () => {
  const navigate = useNavigate();
  
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState("Recommended");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
      if (window.innerWidth < 1024) setSidebarOpen(false);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const getAuthHeader = () => {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // --- NAVIGATION LINKS (Requested) ---
  const mainNav = [
    { name: 'Home', icon: Home, path: '/', filter: 'Recommended' },
    { name: 'Upload Video', icon: Upload, path: '/upload' },
    { name: 'Go Live', icon: Radio, path: '/live/create' },
    { name: 'Profile', icon: User, path: '/profile' },
    { name: 'Messages', icon: MessageSquare, path: '/messages' },
    { name: 'Shop', icon: ShoppingBag, path: '/shop' },
  ];

  // --- CATEGORIES / TOPICS (Moved to Tabs) ---
  const categoryTabs = [
    'All', 'Recommended', 'Gaming', 'Music', 'Live', 'News', 'Sports', 'Podcasts', 'Education', 'Tech'
  ];

  const fetchVideos = useCallback(async (filter, query = "") => {
    setLoading(true);
    setError(null);
    try {
      let url = '';
      const params = {};
      const headers = getAuthHeader();

      // Determine URL based on filter or search
      if (query && query.length > 0) {
        // Unified Search: Search Videos & Users
        url = '/api/search';
        params.q = query;
        params.type = 'all'; // 'all' implies videos + users
      } else {
        switch (filter) {
          case 'Recommended': url = '/api/videos/recommended'; break;
          case 'Live': url = '/api/livestreams/active'; break;
          default: 
            url = '/api/videos/trending'; 
            params.category = filter; 
            break;
        }
      }

      const response = await axios.get(url, { headers, params });
      let dataToSet = [];

      // Handle Responses
      if (filter === 'Live') {
        dataToSet = Array.isArray(response.data.livestreams) ? response.data.livestreams : [];
      } else if (url.includes('/search')) {
        // Assuming API returns { videos: [], users: [] } or similar structure
        // For this UI, we prioritize videos in the grid
        dataToSet = Array.isArray(response.data?.videos) ? response.data.videos : [];
        if (response.data?.users && response.data.users.length > 0) {
           console.log("Found Users:", response.data.users);
           // Logic to display users could go here (e.g., a horizontal scroll above videos)
        }
      } else {
        if (Array.isArray(response.data)) {
          dataToSet = response.data;
        } else if (Array.isArray(response.data?.videos)) {
          dataToSet = response.data.videos;
        } else {
          dataToSet = [];
        }
      }
      setVideos(dataToSet);
    } catch (err) {
      console.error("Failed to fetch videos:", err);
      setError("Failed to load content.");
      setVideos([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVideos(activeFilter, searchTerm);
  }, [activeFilter, searchTerm, fetchVideos]);

  const handleVideoClick = (id) => navigate(`/watch/${id}`);
  const handleSearchChange = (e) => setSearchTerm(e.target.value);
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchVideos('Search', searchTerm);
  };
  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);

  const skeletonArray = Array.from({ length: 12 });

  return (
    <div className="flex h-screen bg-[#0f0f0f] text-white font-sans overflow-hidden selection:bg-emerald-500/30">
      
      {/* --- SIDEBAR (Simplified Links) --- */}
      <aside 
        className={`
          fixed z-40 h-full bg-[#0f0f0f] border-r border-white/5 transition-all duration-300 ease-in-out flex flex-col
          ${sidebarOpen ? 'w-60' : 'w-[72px]'} 
          ${!sidebarOpen ? 'hover:bg-zinc-900/50' : ''}
        `}
      >
        {/* Logo Area */}
        <div className="h-14 flex items-center justify-between px-3 sticky top-0 bg-[#0f0f0f] z-20 border-b border-white/5">
          <button 
            className="p-2 rounded-full hover:bg-zinc-800/80 transition-colors"
            onClick={toggleSidebar}
          >
            {sidebarOpen ? <Menu size={20} /> : <Menu size={20} />}
          </button>
          
          <div 
            className="flex items-center gap-1 cursor-pointer group px-2 py-1 rounded-lg hover:bg-zinc-800/50 transition-colors" 
            onClick={() => navigate('/')}
          >
            <div className="relative">
              <PlayCircle className="text-emerald-500 fill-emerald-500" size={24} />
              <div className="absolute inset-0 text-white opacity-0 group-hover:opacity-100 mix-blend-overlay">
                 <PlayCircle className="fill-white" size={24} />
              </div>
            </div>
            {sidebarOpen && (
              <span className="text-xl font-bold tracking-tighter ml-1 text-white group-hover:text-emerald-400 transition-colors">
                MintZa
              </span>
            )}
          </div>
        </div>

        {/* Navigation Links */}
        <div className="py-3 px-2 space-y-1 overflow-y-auto h-[calc(100%-3.5rem)] scrollbar-hide">
          {mainNav.map((item) => (
            <button
              key={item.name}
              onClick={() => {
                if(item.filter) setActiveFilter(item.filter);
                navigate(item.path);
              }}
              className={`
                w-full flex items-center gap-5 px-3 py-2.5 rounded-lg transition-colors
                ${activeFilter === item.filter 
                  ? 'bg-zinc-800 font-medium text-white' 
                  : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-white'
                }
              `}
            >
              <item.icon size={22} />
              {sidebarOpen && <span className="text-sm">{item.name}</span>}
            </button>
          ))}
        </div>
      </aside>

      {/* --- MAIN CONTENT WRAPPER --- */}
      <main 
        className={`
          flex-1 flex flex-col h-full transition-all duration-300 ease-in-out
          ${sidebarOpen ? 'lg:ml-60' : 'lg:ml-[72px]'}
        `}
      >
        
        {/* --- HEADER & SEARCH --- */}
        <header className="h-14 flex items-center justify-between px-4 sticky top-0 z-30 bg-[#0f0f0f]/95 backdrop-blur-sm border-b border-white/5">
          
          {/* Search Area */}
          <div className="flex items-center gap-4 flex-1 justify-center lg:justify-start">
            <form onSubmit={handleSearchSubmit} className="relative w-full max-w-2xl group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-zinc-400 group-focus-within:text-zinc-200" />
              </div>
              <input
                type="text"
                placeholder="Search videos, users, and creators..."
                value={searchTerm}
                onChange={handleSearchChange}
                className="w-full bg-zinc-900/80 text-sm text-zinc-100 pl-10 pr-12 py-2 rounded-l-full border border-zinc-700/50 focus:border-zinc-500 focus:bg-zinc-900 outline-none transition-all placeholder-zinc-500"
              />
              <button 
                type="submit" // Changed to submit to handle form
                className="absolute right-0 top-0 h-full px-4 bg-zinc-800 border border-l-0 border-zinc-700/50 rounded-r-full hover:bg-zinc-700 text-zinc-400 transition-colors"
                onClick={() => {setSearchTerm(''); fetchVideos('Recommended')}} // Clear on click
              >
                {searchTerm ? <span className="text-xl leading-none">×</span> : <Search size={18} />}
              </button>
            </form>
            
            <button className="p-2.5 bg-zinc-800 rounded-full text-zinc-400 hover:bg-zinc-700 hover:text-zinc-100 transition-colors hidden sm:block">
              <Mic size={20} />
            </button>
          </div>

          {/* User Actions */}
          <div className="flex items-center gap-2 ml-2 sm:ml-4">
            <button className="p-2 rounded-full hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors relative">
              <Bell size={20} />
              <span className="absolute top-1.5 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-[#0f0f0f]"></span>
            </button>
            
            <button 
              onClick={() => navigate('/profile')}
              className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white font-bold text-sm hover:ring-2 hover:ring-emerald-500/50 transition-all"
            >
              U
            </button>
          </div>
        </header>

        {/* --- SCROLLABLE CONTENT --- */}
        <div className="flex-1 overflow-y-auto bg-[#0f0f0f]">
          
          {/* --- STICKY CHIPS (Topics/Categories) --- */}
          <div className="sticky top-0 z-20 bg-[#0f0f0f]/95 backdrop-blur-md border-b border-white/5 px-4 py-3">
            <div className="flex gap-3 overflow-x-auto scrollbar-hide">
              {categoryTabs.map((cat) => (
                <CategoryChip
                  key={cat}
                  label={cat}
                  isActive={activeFilter === cat || (cat === 'All' && activeFilter === 'Recommended')}
                  onClick={() => {
                    setSearchTerm(''); // Clear search when switching tabs
                    setActiveFilter(cat === 'All' ? 'Recommended' : cat);
                  }}
                />
              ))}
            </div>
          </div>

          <div className="p-4 lg:p-6">
            
            {/* --- BANNER ADS (Promoted) --- */}
            {!searchTerm && !loading && (
              <PromotedBanner />
            )}

            {/* --- VIDEO GRID --- */}
            <div className="content-area">
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-y-8 gap-x-4">
                  {skeletonArray.map((_, i) => (
                    <div key={i} className="flex flex-col gap-3">
                      <div className="aspect-video bg-zinc-800 rounded-xl animate-pulse" />
                      <div className="flex gap-3 px-1">
                        <div className="w-9 h-9 rounded-full bg-zinc-800 animate-pulse flex-shrink-0" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-zinc-800 rounded w-3/4 animate-pulse" />
                          <div className="h-3 bg-zinc-800 rounded w-1/2 animate-pulse" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : error ? (
                <div className="bg-red-500/10 border border-red-500/20 text-red-200 p-8 rounded-xl text-center max-w-md mx-auto mt-10">
                  <HelpCircle size={32} className="mx-auto mb-2" />
                  {error}
                  <button onClick={() => fetchVideos(activeFilter)} className="mt-4 text-sm underline">Try Again</button>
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
                      key={video.id || video.streamKey}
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

      {/* Global Styles for Scrollbar */}
      <style jsx global>{`
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        ::-webkit-scrollbar {
          width: 8px;
          height: 8px;
        }
        ::-webkit-scrollbar-track {
          background: #0f0f0f; 
        }
        ::-webkit-scrollbar-thumb {
          background: #27272a; 
          border-radius: 4px;
          border: 2px solid #0f0f0f;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: #3f3f46; 
        }
      `}</style>
    </div>
  );
};

export default MintZaHome;
