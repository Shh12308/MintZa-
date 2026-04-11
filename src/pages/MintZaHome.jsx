import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Home, PlayCircle, Radio, ShoppingBag, MessageSquare, Bell, User,
  Search, Menu, Play, Mic, Video, MoreHorizontal, History, 
  Clock, ThumbsUp, List, ChevronRight, ChevronLeft, TrendingUp, ShieldCheck
} from 'lucide-react';
import { useCallOverlay } from '../hooks/useCallOverlay';
import axios from 'axios';

// --- Sub-Components for cleaner code ---

const CategoryChip = ({ label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
      isActive 
        ? 'bg-black text-white dark:bg-white dark:text-black' 
        : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
    }`}
  >
    {label}
  </button>
);

const VideoCard = ({ video, onClick }) => {
  // Fallback avatar generator if API doesn't provide one
  const avatarUrl = video.channel_avatar_url || `https://ui-avatars.com/api/?name=${video.username}&background=random&color=fff`;
  
  const formatViewCount = (count) => {
    if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M views`;
    if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K views`;
    return `${count} views`;
  };

  const formatTimeAgo = (date) => {
    const d = new Date(date);
    const seconds = Math.floor((new Date().getTime() - d.getTime()) / 1000);
    if (seconds < 3600) return `${Math.floor(seconds/60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds/3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds/86400)}d ago`;
    return `${Math.floor(seconds/2592000)}mo ago`;
  };
  
  const formatDuration = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? h + ':' : ''}${m < 10 ? '0'+m : m}:${s < 10 ? '0'+s : s}`;
  };

  return (
    <div className="flex flex-col gap-2 cursor-pointer group" onClick={() => onClick(video.id)}>
      <div className="relative aspect-video rounded-xl overflow-hidden bg-gray-200">
        <img src={video.thumbnail_url} alt={video.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs font-bold px-1.5 py-0.5 rounded">
          {formatDuration(video.duration)}
        </div>
      </div>
      <div className="flex gap-3 px-1">
        <img src={avatarUrl} alt={video.username} className="w-9 h-9 rounded-full object-cover flex-shrink-0" />
        <div className="flex flex-col">
          <h3 className="font-semibold text-sm line-clamp-2 leading-tight text-gray-900 dark:text-gray-100">{video.title}</h3>
          <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            <p className="hover:text-gray-900 dark:hover:text-gray-200">{video.username}</p>
            <p>{formatViewCount(video.views)} • {formatTimeAgo(video.created_at)}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const ShortsCard = ({ video, onClick }) => {
  return (
    <div className="flex flex-col gap-2 cursor-pointer min-w-[160px] max-w-[160px]" onClick={() => onClick(video.id)}>
      <div className="relative aspect-[9/16] rounded-xl overflow-hidden bg-gray-200 group">
        <img src={video.thumbnail_url} alt={video.title} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/60" />
        <div className="absolute bottom-2 left-2 text-white font-bold text-sm line-clamp-2">
          {video.title}
        </div>
      </div>
    </div>
  );
};

const MintZaHome = () => {
  const navigate = useNavigate();
  const searchInputRef = useRef(null);

  const {
    sidebarOpen, toggleSidebar, activeSection, setActiveSection,
    shorts: initialShorts, unreadNotifications,
    searchTerm, setSearchTerm
  } = useCallOverlay();

  const [shorts, setShorts] = useState([]);
  const [videos, setVideos] = useState([]); // Renamed from trendingVideos to be generic
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState("All");

  // --- Mock Categories ---
  const categories = ["All", "Gaming", "Music", "Live", "Mixes", "Computers", "Programming", "Podcasts", "News", "Sports", "Learning", "Fashion", "Comedy"];

  // --- Fetch APIs ---
  const fetchRecommendedVideos = async (limit = 12) => {
    try {
      const res = await axios.get(`/api/videos/recommended?limit=${limit}`);
      return res.data.videos || [];
    } catch (err) {
      console.error("Failed to fetch videos:", err);
      return [];
    }
  };

  const fetchTrendingVideos = async (period = 'day', limit = 12) => {
    try {
      const res = await axios.get(`/api/videos/trending?period=${period}&limit=${limit}`);
      return res.data.videos || [];
    } catch (err) {
      console.error("Failed to fetch trending:", err);
      return [];
    }
  };

  const fetchVideoById = async (id) => {
    const res = await axios.get(`/api/videos/${id}?includeRecommendations=true`);
    return res.data.video;
  };

  // --- Load initial data ---
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [recs, trending] = await Promise.all([
          fetchRecommendedVideos(12),
          fetchTrendingVideos('day', 8)
        ]);
        
        // Mix them or separate them. Let's put first 4 in Shorts shelf, rest in grid
        // Assuming shorts are vertical or flagged. For now, using the data provided.
        setShorts(recs.slice(0, 6)); // Mocking shorts from recs
        setVideos([...recs.slice(6), ...trending]); // Main grid
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // --- Handle Video Click ---
  const handleVideoClick = async (videoId) => {
    try {
      const video = await fetchVideoById(videoId);
      setSelectedVideo(video);
    } catch (err) {
      console.error("Failed to fetch video:", err);
    }
  };

  // --- Sidebar Navigation Data ---
  const mainNav = [
    { id: 'home', name: 'Home', icon: Home },
    { id: 'shorts', name: 'Shorts', icon: PlayCircle },
    { id: 'subscriptions', name: 'Subscriptions', icon: User }, // Using User as sub placeholder
  ];

  const youNav = [
    { id: 'history', name: 'History', icon: History },
    { id: 'playlists', name: 'Playlists', icon: List },
    { id: 'watch-later', name: 'Watch Later', icon: Clock },
    { id: 'liked', name: 'Liked videos', icon: ThumbsUp },
  ];

  const exploreNav = [
    { id: 'trending', name: 'Trending', icon: TrendingUp },
    { id: 'shopping', name: 'Shopping', icon: ShoppingBag },
    { id: 'music', name: 'Music', icon: Radio },
    { id: 'gaming', name: 'Gaming', icon: Play },
    { id: 'news', name: 'News', icon: Bell },
    { id: 'sports', name: 'Sports', icon: Trophy }, // Need to import Trophy or use Play
    { id: 'learning', name: 'Learning', icon: Lightbulb },
  ];

  return (
    <div className="flex h-screen bg-[#f9f9f9] dark:bg-[#0f0f0f] text-gray-900 dark:text-white overflow-hidden font-sans">
      
      {/* --- Sidebar --- */}
      <div className={`${sidebarOpen ? 'w-60' : 'w-[72px]'} bg-white dark:bg-[#0f0f0f] flex flex-col transition-all duration-200 z-20 border-r border-gray-200 dark:border-gray-800`}>
        {/* Logo & Toggle */}
        <div className="h-14 flex items-center justify-between px-3 lg:px-4 border-b border-transparent">
          <div className={`flex items-center gap-3 ${!sidebarOpen && 'justify-center w-full'}`}>
            <button onClick={toggleSidebar} className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
              <Menu className="w-6 h-6" />
            </button>
            {sidebarOpen && (
              <div className="flex items-center gap-1 cursor-pointer" onClick={() => navigate('/')}>
                <div className="bg-red-600 rounded-lg p-1.5"><Play className="w-5 h-5 text-white fill-white" /></div>
                <span className="font-bold text-xl tracking-tighter">MintZa</span>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Nav */}
        <div className="flex-1 overflow-y-auto py-3 px-2 scrollbar-hide">
          <div className="space-y-1">
            {mainNav.map(item => (
              <button key={item.id} onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center gap-5 px-3 py-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 ${activeSection === item.id ? 'bg-gray-100 dark:bg-gray-800 font-medium' : ''}`}>
                <item.icon className="w-6 h-6 flex-shrink-0" />
                {sidebarOpen && <span className="text-sm">{item.name}</span>}
              </button>
            ))}
          </div>

          {sidebarOpen && (
            <>
              <div className="h-px bg-gray-200 dark:bg-gray-800 my-3 mx-2"></div>
              <div className="space-y-1">
                <h3 className="px-3 text-sm font-medium text-gray-500 mb-2">You</h3>
                {youNav.map(item => (
                  <button key={item.id} className="w-full flex items-center gap-5 px-3 py-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800">
                    <item.icon className="w-6 h-6 flex-shrink-0" />
                    <span className="text-sm">{item.name}</span>
                  </button>
                ))}
              </div>
              
              <div className="h-px bg-gray-200 dark:bg-gray-800 my-3 mx-2"></div>
              <div className="space-y-1">
                <h3 className="px-3 text-sm font-medium text-gray-500 mb-2">Explore</h3>
                {exploreNav.map(item => (
                  <button key={item.id} className="w-full flex items-center gap-5 px-3 py-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800">
                    <item.icon className="w-6 h-6 flex-shrink-0" />
                    <span className="text-sm">{item.name}</span>
                  </button>
                ))}
              </div>
              
              <div className="px-3 py-4 text-xs text-gray-400">
                <p className="mb-2">© 2024 MintZa LLC</p>
                <p>Press</p>
                <p>Copyright</p>
                <p>Contact us</p>
                <p>Creators</p>
                <p>Privacy</p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* --- Main Content --- */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        
        {/* Top Header */}
        <header className="h-14 bg-white dark:bg-[#0f0f0f] flex items-center justify-between px-4 z-10 sticky top-0">
          <div className="flex items-center flex-1">
            <div className="w-full max-w-2xl mx-auto lg:ml-10 flex items-center">
              <div className="flex flex-1 relative">
                <input 
                  ref={searchInputRef} 
                  type="text" 
                  placeholder="Search" 
                  value={searchTerm} 
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full border border-gray-300 dark:border-gray-700 rounded-l-full py-2 px-4 text-sm focus:border-blue-500 focus:outline-none dark:bg-[#121212] dark:text-white shadow-inner"
                />
                <button className="absolute right-0 top-0 h-full border-l border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-[#222222] px-4 rounded-r-full hover:bg-gray-200 dark:hover:bg-[#333333]">
                  <Search className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                </button>
              </div>
              <button className="ml-3 p-2.5 bg-gray-100 dark:bg-[#181818] rounded-full hover:bg-gray-200 dark:hover:bg-[#272727]">
                <Mic className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
              <Video className="w-6 h-6" />
            </button>
            <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full relative">
              <Bell className="w-6 h-6" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1 right-1 bg-red-600 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-[#0f0f0f]"></span>
              )}
            </button>
            <button className="ml-2">
              <img src="/current-user-avatar.png" alt="User" className="w-8 h-8 rounded-full border border-gray-300 dark:border-gray-600" />
            </button>
          </div>
        </header>

        {/* Scrollable Page Content */}
        <div className="flex-1 overflow-y-auto pb-20">
          
          {/* Filter Chips */}
          <div className="sticky top-0 bg-[#f9f9f9] dark:bg-[#0f0f0f] z-10 pt-3 pb-2 px-6 border-b border-gray-200 dark:border-gray-800/50">
            <div className="flex gap-3 overflow-x-auto no-scrollbar mask-fade">
              {categories.map(cat => (
                <CategoryChip 
                  key={cat} 
                  label={cat} 
                  isActive={activeFilter === cat} 
                  onClick={() => setActiveFilter(cat)} 
                />
              ))}
            </div>
          </div>

          {/* Content Container */}
          <div className="p-6 space-y-8">
            
            {/* --- Shorts Shelf --- */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <PlayCircle className="w-6 h-6 text-red-600" fill="currentColor" />
                <h2 className="text-xl font-bold">Shorts</h2>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
                {shorts.map(video => (
                  <ShortsCard key={video.id} video={video} onClick={handleVideoClick} />
                ))}
              </div>
            </div>

            {/* --- Recommended Grid --- */}
            <div>
              {/* Suggested content based on activeFilter (Mock logic) */}
              <h2 className="text-xl font-bold mb-4">
                {activeFilter === 'All' ? 'Recommended' : activeFilter}
              </h2>
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-10">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                    <div key={i} className="animate-pulse">
                      <div className="aspect-video bg-gray-300 dark:bg-gray-800 rounded-xl mb-3"></div>
                      <div className="flex gap-3">
                        <div className="w-9 h-9 bg-gray-300 dark:bg-gray-800 rounded-full"></div>
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-gray-300 dark:bg-gray-800 rounded w-3/4"></div>
                          <div className="h-3 bg-gray-300 dark:bg-gray-800 rounded w-1/2"></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-x-4 gap-y-10">
                  {videos.map(video => (
                    <VideoCard key={video.id} video={video} onClick={handleVideoClick} />
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      </div>

      {/* --- Watch Page Modal (YouTube Watch Page Style) --- */}
      {selectedVideo && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 lg:p-8 overflow-y-auto">
          <div className="bg-white dark:bg-[#0f0f0f] w-full max-w-[1600px] h-full lg:h-auto lg:min-h-[80vh] rounded-lg overflow-hidden flex flex-col lg:flex-row shadow-2xl relative">
            
            {/* Close Button */}
            <button 
              onClick={() => setSelectedVideo(null)} 
              className="absolute top-4 right-4 z-10 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 lg:top-2 lg:right-2"
            >
              <MoreHorizontal className="w-6 h-6" />
            </button>

            {/* Left: Player & Primary Info */}
            <div className="w-full lg:w-[70%] flex flex-col bg-black">
              <div className="w-full aspect-video bg-black flex items-center justify-center">
                <video src={selectedVideo.video_url} controls autoPlay className="w-full h-full" />
              </div>
              
              <div className="p-4 bg-white dark:bg-[#0f0f0f] overflow-y-auto custom-scrollbar">
                <h1 className="text-xl font-bold mb-2 leading-snug">{selectedVideo.title}</h1>
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 dark:border-gray-800 pb-4">
                  {/* Channel Info */}
                  <div className="flex items-center gap-3">
                    <img src={`https://ui-avatars.com/api/?name=${selectedVideo.username}&background=random&color=fff`} className="w-10 h-10 rounded-full" />
                    <div>
                      <h3 className="font-bold text-sm">{selectedVideo.username}</h3>
                      <p className="text-xs text-gray-500">1.2M subscribers</p>
                    </div>
                    <button className="bg-black text-white dark:bg-white dark:text-black px-4 py-2 rounded-full font-medium text-sm ml-2 hover:opacity-80">
                      Subscribe
                    </button>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <button className="flex items-center gap-2 bg-gray-100 dark:bg-[#272727] px-4 py-2 rounded-full hover:bg-gray-200 dark:hover:bg-[#3d3d3d]">
                      <ThumbsUp className="w-5 h-5" /> <span className="text-sm font-medium">{selectedVideo.likes || 0}</span>
                      <div className="w-px h-5 bg-gray-400 mx-1"></div>
                      <ThumbsUp className="w-5 h-5 rotate-180" />
                    </button>
                    <button className="flex items-center gap-2 bg-gray-100 dark:bg-[#272727] px-4 py-2 rounded-full hover:bg-gray-200 dark:hover:bg-[#3d3d3d]">
                      <MessageSquare className="w-5 h-5" /> <span className="text-sm font-medium">Share</span>
                    </button>
                    <button className="bg-gray-100 dark:bg-[#272727] p-2 rounded-full hover:bg-gray-200 dark:hover:bg-[#3d3d3d]">
                      <MoreHorizontal className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Description */}
                <div className="mt-4 bg-gray-100 dark:bg-[#272727] rounded-xl p-3 text-sm hover:bg-gray-200 dark:hover:bg-[#3d3d3d] cursor-pointer">
                  <div className="flex gap-2 font-bold mb-1">
                    <span>{selectedVideo.views || 0} views</span>
                    <span>{new Date(selectedVideo.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="line-clamp-2">
                    {selectedVideo.description || "No description available for this video. Click to see more details."}
                  </p>
                </div>

                {/* Comments Section Stub */}
                <div className="mt-6">
                  <h3 className="font-bold mb-4">245 Comments</h3>
                  <div className="flex gap-3 mb-6">
                    <div className="w-10 h-10 bg-gray-300 rounded-full flex-shrink-0"></div>
                    <input type="text" placeholder="Add a comment..." className="w-full border-b border-gray-300 dark:border-gray-700 bg-transparent focus:outline-none focus:border-black dark:focus:border-white py-1" />
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Recommendations */}
            <div className="w-full lg:w-[30%] bg-white dark:bg-[#0f0f0f] border-l border-gray-200 dark:border-gray-800 p-2 overflow-y-auto custom-scrollbar">
              {/* Re-use videos list for recommendations (mock) */}
              {videos.filter(v => v.id !== selectedVideo.id).map(video => (
                <div key={video.id} className="flex gap-2 mb-3 cursor-pointer" onClick={() => setSelectedVideo(video)}>
                  <div className="relative w-40 flex-shrink-0">
                    <img src={video.thumbnail_url} className="w-full aspect-video rounded-lg object-cover" />
                    <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[10px] px-1 rounded">
                      {Math.floor(video.duration / 60)}:{(video.duration % 60).toString().padStart(2, '0')}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <h4 className="font-medium text-sm line-clamp-2 leading-tight mb-1">{video.title}</h4>
                    <p className="text-xs text-gray-600 dark:text-gray-400">{video.username}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-400">{video.views} views • {Math.floor(Math.random() * 11) + 1} months ago</p>
                  </div>
                </div>
              ))}
            </div>

          </div>
        </div>
      )}
      
      <style jsx global>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .custom-scrollbar::-webkit-scrollbar { width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #717171; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #a0a0a0; }
      `}</style>
    </div>
  );
};

export default MintZaHome;
