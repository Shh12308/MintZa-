import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Home, PlayCircle, Radio, ShoppingBag, MessageSquare, Bell, User,
  Search, Menu, Mic, Video, MoreHorizontal, TrendingUp, ShieldCheck,
  History, Heart, Clock, Flame,
  Music, Gamepad2, Flag, HelpCircle, ChevronRight, Sparkles
} from 'lucide-react';
import style from './index.css';

const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const CategoryChip = ({ label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`
      px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-300 whitespace-nowrap
      ${isActive 
        ? 'bg-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.4)] scale-105' 
        : 'bg-zinc-800/50 text-zinc-400 hover:bg-zinc-700 hover:text-white border border-white/5'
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
      className="group cursor-pointer flex flex-col gap-3"
      onClick={() => onClick(video.id)}
    >
      {/* Thumbnail Container */}
      <div className="relative aspect-video rounded-2xl overflow-hidden bg-zinc-900 shadow-lg border border-white/5 group-hover:border-emerald-500/30 transition-all duration-300">
        <img 
          src={thumbnail} 
          alt={video.title} 
          loading="lazy" 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
        />
        
        {/* Overlay on Hover */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <div className="bg-emerald-500/90 p-3 rounded-full shadow-lg transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
            <PlayCircle className="text-white fill-white" size={32} />
          </div>
        </div>

        {/* Badges */}
        {video.is_live && (
          <div className="absolute top-2 left-2 bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded-md flex items-center gap-1 shadow-md">
            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span> LIVE
          </div>
        )}
        <span className="absolute bottom-2 right-2 bg-black/80 text-white text-xs font-medium px-1.5 py-0.5 rounded-md backdrop-blur-sm">
          {video.duration_formatted || '10:05'}
        </span>
      </div>

      {/* Meta Data */}
      <div className="flex gap-3 px-1">
        <div className="flex-shrink-0">
           {video.profile_url ? (
             <img src={video.profile_url} alt={video.username} className="w-9 h-9 rounded-full object-cover border border-white/10" />
           ) : (
             <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-white text-xs font-bold">
               {video.username?.[0]?.toUpperCase()}
             </div>
           )}
        </div>
        <div className="flex flex-col">
          <h3 className="text-white font-semibold text-sm leading-snug line-clamp-2 group-hover:text-emerald-400 transition-colors">
            {video.title}
          </h3>
          <div className="text-zinc-400 text-xs mt-1 hover:text-zinc-300 transition-colors">
            {video.username || 'Unknown Channel'}
          </div>
          <div className="text-zinc-500 text-xs mt-0.5">
            {video.views || 0} views • {video.created_at ? new Date(video.created_at).toLocaleDateString() : 'Just now'}
          </div>
        </div>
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
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const mainNav = [
    { name: 'Home', icon: Home, path: '/', filter: 'Recommended' },
    { name: 'Shorts', icon: Flame, path: '/shorts', filter: 'Shorts' },
    { name: 'Subscriptions', icon: Heart, path: '/feed', filter: 'Subscriptions' },
  ];

  const exploreNav = [
    { name: 'Trending', icon: TrendingUp, path: '/trending', filter: 'Trending' },
    { name: 'Livestreams', icon: Radio, path: '/live', filter: 'Live' },
    { name: 'Music', icon: Music, path: '/music', filter: 'Music' },
    { name: 'Gaming', icon: Gamepad2, path: '/gaming', filter: 'Gaming' },
    { name: 'History', icon: History, path: '/history', filter: 'History' },
    { name: 'Watch Later', icon: Clock, path: '/watch-later', filter: 'WatchLater' },
  ];

  const libraryNav = [
    { name: 'Library', icon: Video, path: '/library' },
    { name: 'Your Videos', icon: Video, path: '/studio' },
  ];

  const settingsNav = [
    { name: 'Settings', icon: ShieldCheck, path: '/settings' },
    { name: 'Help', icon: HelpCircle, path: '/help' },
  ];

  const fetchVideos = useCallback(async (filter, query = "") => {
    setLoading(true);
    setError(null);
    try {
      let url = '';
      const params = {};
      const headers = getAuthHeader();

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

  return (
    <div className="flex h-screen bg-[#09090b] text-zinc-100 font-sans overflow-hidden selection:bg-emerald-500 selection:text-white">
      
      {/* --- SIDEBAR --- */}
      <aside className={`
        fixed z-30 h-full transition-all duration-300 ease-in-out
        ${sidebarOpen ? 'w-64 translate-x-0' : 'w-20 -translate-x-2 lg:translate-x-0'}
        bg-zinc-900/60 backdrop-blur-xl border-r border-white/5 flex flex-col
      `}>
        {/* Logo Area */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/5">
          <div 
            className="flex items-center gap-2 cursor-pointer group" 
            onClick={() => navigate('/')}
          >
            <div className="relative p-1.5 bg-gradient-to-tr from-emerald-500 to-teal-400 rounded-lg shadow-lg shadow-emerald-500/20 group-hover:shadow-emerald-500/40 transition-shadow">
              <PlayCircle className="text-white fill-white" size={20} />
            </div>
            {sidebarOpen && (
              <span className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-zinc-400">
                MintZa
              </span>
            )}
          </div>
          <button className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition-colors lg:hidden">
            <Menu size={20} onClick={toggleSidebar} />
          </button>
        </div>

        {/* Scrollable Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6 custom-scrollbar">
          
          {/* Main */}
          <div className="space-y-1">
            {mainNav.map((item) => (
              <button
                key={item.name}
                onClick={() => {
                  setActiveFilter(item.filter);
                  if(item.path !== '/') navigate(item.path);
                }}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200
                  ${activeFilter === item.filter 
                    ? 'bg-emerald-500/10 text-emerald-400 font-medium' 
                    : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                  }
                `}
              >
                <item.icon size={22} strokeWidth={activeFilter === item.filter ? 2.5 : 2} />
                {sidebarOpen && <span className="text-sm">{item.name}</span>}
              </button>
            ))}
          </div>

          {/* Explore */}
          {sidebarOpen && (
            <div>
              <h3 className="px-3 text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Explore</h3>
              <div className="space-y-1">
                {exploreNav.map((item) => (
                  <button
                    key={item.name}
                    onClick={() => {
                      setActiveFilter(item.filter);
                      navigate(item.path);
                    }}
                    className={`
                      w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200
                      ${activeFilter === item.filter 
                        ? 'bg-emerald-500/10 text-emerald-400 font-medium' 
                        : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                      }
                    `}
                  >
                    <item.icon size={20} />
                    <span className="text-sm">{item.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Library & Settings */}
          <div className="space-y-1">
             {libraryNav.map((item) => (
              <button
                key={item.name}
                onClick={() => navigate(item.path)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-zinc-400 hover:bg-white/5 hover:text-white transition-colors"
              >
                <item.icon size={20} />
                {sidebarOpen && <span className="text-sm">{item.name}</span>}
              </button>
            ))}
            <div className="pt-4 mt-4 border-t border-white/5">
              {settingsNav.map((item) => (
                <button
                  key={item.name}
                  onClick={() => navigate(item.path)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-zinc-400 hover:bg-white/5 hover:text-white transition-colors"
                >
                  <item.icon size={20} />
                  {sidebarOpen && <span className="text-sm">{item.name}</span>}
                </button>
              ))}
            </div>
          </div>
        </nav>
      </aside>

      {/* --- MAIN CONTENT WRAPPER --- */}
      <main className={`flex-1 flex flex-col h-full transition-all duration-300 ${sidebarOpen ? 'lg:ml-64' : 'lg:ml-20'}`}>
        
        {/* --- HEADER --- */}
        <header className="h-16 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-20 bg-[#09090b]/80 backdrop-blur-md border-b border-white/5">
          
          <div className="flex items-center gap-4 flex-1">
            <button className="p-2 rounded-full hover:bg-white/10 text-zinc-400 lg:hidden" onClick={toggleSidebar}>
              <Menu size={24} />
            </button>
            
            <div className="relative w-full max-w-xl group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-4 w-4 text-zinc-500 group-focus-within:text-emerald-500 transition-colors" />
              </div>
              <input
                type="text"
                placeholder="Search videos, creators..."
                value={searchTerm}
                onChange={handleSearchChange}
                onKeyDown={(e) => e.key === 'Enter' && fetchVideos('Search', searchTerm)}
                className="w-full bg-zinc-900/50 text-sm text-white pl-10 pr-4 py-2.5 rounded-full border border-white/10 focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/20 focus:bg-zinc-900 outline-none transition-all placeholder-zinc-600"
              />
              {searchTerm && (
                 <button onClick={() => {setSearchTerm(''); fetchVideos('Recommended')}} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white">
                    ✕
                 </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 lg:gap-3 ml-4">
            <button 
              onClick={() => navigate('/upload')}
              className="hidden sm:flex items-center gap-2 bg-white text-black px-4 py-2 rounded-full text-sm font-bold hover:bg-zinc-200 transition-colors"
            >
              <Video size={18} />
              <span>Create</span>
            </button>
            
            <button className="p-2.5 rounded-full bg-zinc-900 hover:bg-zinc-800 text-white border border-white/10 transition-colors relative">
              <Bell size={20} />
              <span className="absolute top-1.5 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-[#09090b]"></span>
            </button>
            
            <button 
              onClick={() => navigate('/profile')}
              className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-600 flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-emerald-500/20 hover:scale-105 transition-transform"
            >
              U
            </button>
          </div>
        </header>

        {/* --- SCROLLABLE CONTENT AREA --- */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden bg-gradient-to-br from-[#09090b] via-[#0c0c0e] to-[#09090b]">
          <div className="p-4 lg:p-6 space-y-8">
            
            {/* --- HERO / FEATURED SECTION (To look less like YouTube) --- */}
            {!searchTerm && activeFilter === 'Recommended' && (
              <div className="relative w-full h-48 md:h-64 rounded-3xl overflow-hidden group cursor-pointer shadow-2xl shadow-emerald-900/20 border border-white/5">
                 {/* Abstract Background Placeholder */}
                 <div className="absolute inset-0 bg-gradient-to-r from-emerald-900 via-teal-900 to-zinc-900 opacity-80"></div>
                 <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                 
                 <div className="absolute inset-0 p-6 md:p-10 flex flex-col justify-center items-start z-10">
                   <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold uppercase tracking-wider mb-4 backdrop-blur-sm">
                     <Sparkles size={12} /> Featured Creator
                   </div>
                   <h2 className="text-2xl md:text-4xl font-bold text-white mb-2 max-w-lg leading-tight">
                     Discover the future of streaming with MintZa Live
                   </h2>
                   <p className="text-zinc-300 max-w-md mb-6 text-sm md:text-base line-clamp-2">
                     Join top creators in high-fidelity audio and video. Experience the new standard of content consumption today.
                   </p>
                   <button className="bg-white text-black px-6 py-2.5 rounded-full font-bold hover:scale-105 transition-transform flex items-center gap-2">
                     Watch Live <ChevronRight size={16} />
                   </button>
                 </div>
              </div>
            )}

            {/* --- CATEGORY CHIPS --- */}
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {['Recommended', 'Trending', 'Music', 'Gaming', 'Live', 'Sports', 'AI', 'Podcasts', 'News', 'Cooking'].map((cat) => (
                <CategoryChip
                  key={cat}
                  label={cat}
                  isActive={activeFilter === cat}
                  onClick={() => setActiveFilter(cat)}
                />
              ))}
            </div>

            {/* --- VIDEO GRID --- */}
            <div className="content-area">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-20 text-zinc-500 gap-4">
                  <div className="w-10 h-10 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin"></div>
                  <p>Curating content for you...</p>
                </div>
              ) : error ? (
                <div className="bg-red-500/10 border border-red-500/20 text-red-200 p-4 rounded-xl text-center">
                  {error}
                </div>
              ) : videos.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-zinc-500">
                  <Video size={48} className="mb-4 opacity-50" />
                  <p>No videos found in this dimension.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-x-6 gap-y-10">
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

      {/* Custom Scrollbar Styles */}
      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(255, 255, 255, 0.1);
          border-radius: 20px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: rgba(255, 255, 255, 0.2);
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
};

export default MintZaHome;
