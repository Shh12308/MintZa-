import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Home, PlayCircle, Radio, ShoppingBag, MessageSquare, Bell, User,
  Search, Menu, Mic, Video, MoreHorizontal, TrendingUp, ShieldCheck,
  History, Heart, Clock, Flame,
  Music, Gamepad2, Flag, HelpCircle, ChevronRight, Sparkles, ChevronLeft, ChevronDown, Grid3x3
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
  // Generate a gradient placeholder if no thumbnail
  const thumbnail = video.thumbnail_url || `https://picsum.photos/seed/${video.id}/640/360`;

  return (
    <div 
      className="group cursor-pointer flex flex-col gap-2.5 w-full"
      onClick={() => onClick(video.id)}
    >
      {/* Thumbnail Container - YouTube style rounded corners */}
      <div className="relative aspect-video rounded-xl overflow-hidden bg-zinc-800 border border-transparent group-hover:border-zinc-700 transition-all duration-300 group-hover:shadow-xl group-hover:-translate-y-1">
        <img 
          src={thumbnail} 
          alt={video.title} 
          loading="lazy" 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out" 
        />
        
        {/* Play Overlay - Appears on hover */}
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <div className="bg-black/60 backdrop-blur-sm p-2 rounded-full transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
            <PlayCircle className="text-white fill-white" size={32} />
          </div>
        </div>

        {/* Live Badge */}
        {video.is_live && (
          <div className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1 shadow-sm">
            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span> LIVE
          </div>
        )}
        
        {/* Duration Badge */}
        {!video.is_live && (
          <span className="absolute bottom-2 right-2 bg-black/80 text-white text-[11px] font-medium px-1 py-0.5 rounded backdrop-blur-sm">
            {video.duration_formatted || '10:05'}
          </span>
        )}
      </div>

      {/* Meta Data Layout */}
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
        
        {/* Options Menu (3 dots) */}
        <button className="opacity-0 group-hover:opacity-100 h-fit p-1 rounded-full hover:bg-zinc-800 text-zinc-400 transition-all self-start" onClick={(e) => { e.stopPropagation(); }}>
          <MoreHorizontal size={16} />
        </button>
      </div>
    </div>
  );
};

const MintZaHome = () => {
  const navigate = useNavigate();
  
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState("Recommended");
  const [sidebarOpen, setSidebarOpen] = useState(true); // Default open for desktop
  const [searchTerm, setSearchTerm] = useState("");
  const [isMobile, setIsMobile] = useState(false);

  // Check screen size for responsiveness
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

  const mainNav = [
    { name: 'Home', icon: Home, path: '/', filter: 'Recommended' },
    { name: 'Shorts', icon: Flame, path: '/shorts', filter: 'Shorts' },
    { name: 'Subscriptions', icon: Heart, path: '/feed', filter: 'Subscriptions' },
  ];

  const youNav = [
    { name: 'History', icon: History, path: '/history', filter: 'History' },
    { name: 'Your Videos', icon: Video, path: '/studio' },
    { name: 'Watch Later', icon: Clock, path: '/watch-later' },
    { name: 'Liked Videos', icon: Heart, path: '/liked' },
  ];

  const exploreNav = [
    { name: 'Trending', icon: TrendingUp, path: '/trending', filter: 'Trending' },
    { name: 'Music', icon: Music, path: '/music', filter: 'Music' },
    { name: 'Gaming', icon: Gamepad2, path: '/gaming', filter: 'Gaming' },
    { name: 'News', icon: Flag, path: '/news', filter: 'News' },
    { name: 'Sports', icon: Trophy, path: '/sports', filter: 'Sports' }, // Added Trophy icon
  ];

  const fetchVideos = useCallback(async (filter, query = "") => {
    setLoading(true);
    setError(null);
    try {
      let url = '';
      const params = {};
      const headers = getAuthHeader();

      // Mocking API logic based on your previous code
      switch (filter) {
        case 'Recommended': url = '/api/videos/recommended'; break;
        case 'Trending': url = '/api/videos/trending'; break;
        case 'Live': url = '/api/livestreams/active'; break;
        case 'Gaming': 
        case 'Music': 
          url = '/api/videos/trending'; 
          params.category = filter; 
          break;
        case 'Shorts': url = '/api/videos/trending'; break;
        default: 
          url = '/api/search';
          params.q = query || filter;
          params.type = 'videos';
      }

      // Simulate network delay for smoothness
      // await new Promise(r => setTimeout(r, 800));

      const response = await axios.get(url, { headers, params });
      let dataToSet = [];

      if (filter === 'Live') {
        dataToSet = Array.isArray(response.data.livestreams) ? response.data.livestreams : [];
      } else if (url.includes('/search')) {
        dataToSet = Array.isArray(response.data?.results?.videos) ? response.data.results.videos : [];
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
  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);

  // Generate placeholder data for skeleton loading visual
  const skeletonArray = Array.from({ length: 12 });

  return (
    <div className="flex h-screen bg-[#0f0f0f] text-white font-sans overflow-hidden selection:bg-emerald-500/30">
      
      {/* --- SIDEBAR (YouTube Style) --- */}
      <aside 
        className={`
          fixed z-40 h-full bg-[#0f0f0f] border-r border-white/5 transition-all duration-300 ease-in-out
          ${sidebarOpen ? 'w-60' : 'w-[72px]'} 
          ${!sidebarOpen ? 'hover:bg-zinc-900/50' : ''}
        `}
      >
        {/* Top Section: Logo & Toggle */}
        <div className="h-14 flex items-center justify-between px-3 sticky top-0 bg-[#0f0f0f] z-20">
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

        {/* Navigation Items */}
        <div className="py-3 px-2 space-y-1 overflow-y-auto h-[calc(100%-3.5rem)] scrollbar-hide">
          
          {/* Main Nav */}
          <div className="space-y-0.5 pb-3 border-b border-white/5">
            {mainNav.map((item) => (
              <button
                key={item.name}
                onClick={() => {
                  setActiveFilter(item.filter);
                  if(item.path !== '/') navigate(item.path);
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

          {/* You Section */}
          {sidebarOpen && (
            <div className="pt-3 pb-3 border-b border-white/5">
              <div className="px-3 mb-2 flex items-center justify-between">
                <h3 className="text-sm font-medium text-zinc-400">You</h3>
                <ChevronRight size={14} className="text-zinc-500" />
              </div>
              <div className="space-y-0.5">
                {youNav.map((item) => (
                  <button
                    key={item.name}
                    onClick={() => navigate(item.path)}
                    className="w-full flex items-center gap-5 px-3 py-2 rounded-lg text-zinc-400 hover:bg-zinc-800/60 hover:text-white transition-colors"
                  >
                    <item.icon size={22} />
                    <span className="text-sm">{item.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Explore Section */}
          <div className="pt-3">
            {sidebarOpen && <h3 className="px-3 mb-2 text-sm font-medium text-zinc-400">Explore</h3>}
            <div className="space-y-0.5">
              {exploreNav.map((item) => (
                <button
                  key={item.name}
                  onClick={() => {
                    setActiveFilter(item.filter);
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
          </div>

           {/* Settings at bottom */}
           <div className="pt-4 mt-4 border-t border-white/5">
              <button className="w-full flex items-center gap-5 px-3 py-2.5 rounded-lg text-zinc-400 hover:bg-zinc-800/60 hover:text-white transition-colors">
                <Settings size={22} /> {/* Assuming Settings is imported or use ShieldCheck */}
                <ShieldCheck size={22} />
                {sidebarOpen && <span className="text-sm">Settings</span>}
              </button>
              <button className="w-full flex items-center gap-5 px-3 py-2.5 rounded-lg text-zinc-400 hover:bg-zinc-800/60 hover:text-white transition-colors">
                <HelpCircle size={22} />
                {sidebarOpen && <span className="text-sm">Help</span>}
              </button>
           </div>
        </div>
      </aside>

      {/* --- MAIN CONTENT WRAPPER --- */}
      <main 
        className={`
          flex-1 flex flex-col h-full transition-all duration-300 ease-in-out
          ${sidebarOpen ? 'lg:ml-60' : 'lg:ml-[72px]'}
        `}
      >
        
        {/* --- HEADER --- */}
        <header className="h-14 flex items-center justify-between px-4 sticky top-0 z-30 bg-[#0f0f0f]/95 backdrop-blur-sm">
          
          {/* Search Area */}
          <div className="flex items-center gap-4 flex-1 justify-center lg:justify-start">
            <div className="relative w-full max-w-2xl group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-zinc-400 group-focus-within:text-zinc-200" />
              </div>
              <input
                type="text"
                placeholder="Search"
                value={searchTerm}
                onChange={handleSearchChange}
                onKeyDown={(e) => e.key === 'Enter' && fetchVideos('Search', searchTerm)}
                className="w-full bg-zinc-900/80 text-sm text-zinc-100 pl-10 pr-12 py-2 rounded-l-full border border-zinc-700/50 focus:border-zinc-500 focus:bg-zinc-900 outline-none transition-all placeholder-zinc-500"
              />
              <button 
                className="absolute right-0 top-0 h-full px-4 bg-zinc-800 border border-l-0 border-zinc-700/50 rounded-r-full hover:bg-zinc-700 text-zinc-400 transition-colors"
                onClick={() => {setSearchTerm(''); fetchVideos('Recommended')}}
              >
                
              </button>
            </div>
            {searchTerm ? (
  <>
    <span className="text-xl leading-none">×</span>
    <Search size={18} />
  </>
) : (
  <Search size={18} />
)}
            <button className="p-2.5 bg-zinc-800 rounded-full text-zinc-400 hover:bg-zinc-700 hover:text-zinc-100 transition-colors hidden sm:block">
              <Mic size={20} />
            </button>
          </div>

          {/* User Actions */}
          <div className="flex items-center gap-2 ml-2 sm:ml-4">
            <button 
              onClick={() => navigate('/upload')}
              className="hidden sm:flex items-center gap-2 bg-zinc-800/50 hover:bg-zinc-800 text-white px-3 py-1.5 rounded-full text-sm font-medium transition-all border border-white/5"
            >
              <Video size={18} />
              <span className="hidden lg:inline">Create</span>
            </button>
            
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
          
          {/* --- STICKY CHIPS --- */}
          <div className="sticky top-0 z-20 bg-[#0f0f0f]/95 backdrop-blur-md border-b border-white/5 px-4 py-3">
            <div className="flex gap-3 overflow-x-auto scrollbar-hide">
              {['All', 'Recommended', 'Trending', 'Music', 'Gaming', 'Live', 'News', 'Sports', 'Podcasts', 'Cooking'].map((cat) => (
                <CategoryChip
                  key={cat}
                  label={cat}
                  isActive={activeFilter === cat || (cat === 'All' && activeFilter === 'Recommended')}
                  onClick={() => setActiveFilter(cat === 'All' ? 'Recommended' : cat)}
                />
              ))}
            </div>
          </div>

          <div className="p-4 lg:p-6">
            
            {/* --- HERO / FEATURED SECTION --- */}
            {!searchTerm && activeFilter === 'Recommended' && !loading && videos.length > 0 && (
              <div className="relative w-full h-56 md:h-72 rounded-2xl overflow-hidden mb-8 group cursor-pointer">
                {/* Dynamic Gradient Background */}
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-900 via-zinc-900 to-black opacity-90"></div>
                {/* Pattern Overlay */}
                <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/diagmonds-light.png')]"></div>
                
                <div className="absolute inset-0 p-6 md:p-12 flex flex-col justify-center max-w-2xl z-10">
                  <div className="inline-flex items-center gap-2 px-2 py-1 rounded bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold uppercase tracking-widest mb-3 w-fit">
                    <Sparkles size={10} /> Featured Live
                  </div>
                  <h2 className="text-2xl md:text-5xl font-extrabold text-white mb-3 leading-tight drop-shadow-lg">
                    {videos[0]?.title || "MintZa Premium Event"}
                  </h2>
                  <p className="text-zinc-300 text-sm md:text-base mb-6 max-w-xl line-clamp-2 drop-shadow-md">
                    {videos[0]?.username || "Top Creator"} is streaming right now. Join the community for exclusive content and real-time interaction.
                  </p>
                  <div className="flex gap-3">
                    <button className="bg-white text-black px-6 py-2.5 rounded-full font-bold text-sm hover:bg-zinc-200 transition-transform flex items-center gap-2 shadow-lg shadow-white/10 group-hover:scale-105">
                      <PlayCircle size={16} className="fill-black" /> Watch Now
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* --- VIDEO GRID --- */}
            <div className="content-area">
              {loading ? (
                // Skeleton Loader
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
                  <p>No videos found.</p>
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
