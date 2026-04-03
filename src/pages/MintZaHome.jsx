// MintZaHome.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Home, PlayCircle, Radio, ShoppingBag, MessageSquare, Bell, User,
  Search, Menu, Play
} from 'lucide-react';
import { useCallOverlay } from '../hooks/useCallOverlay';
import axios from 'axios';

const MintZaHome = () => {
  const navigate = useNavigate();
  const searchInputRef = useRef(null);

  const {
    sidebarOpen, toggleSidebar, activeSection, setActiveSection,
    shorts: initialShorts, unreadNotifications,
    searchTerm, setSearchTerm
  } = useCallOverlay();

  const [shorts, setShorts] = useState([]);
  const [trendingVideos, setTrendingVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [loading, setLoading] = useState(false);

  // --- Fetch APIs ---
  const fetchRecommendedVideos = async (limit = 12) => {
    const res = await axios.get(`/api/videos/recommended?limit=${limit}`);
    return res.data.videos;
  };

  const fetchTrendingVideos = async (period = 'day', limit = 12) => {
    const res = await axios.get(`/api/videos/trending?period=${period}&limit=${limit}`);
    return res.data.videos;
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
        const recs = await fetchRecommendedVideos(12);
        setShorts(recs);

        const trending = await fetchTrendingVideos('day', 8);
        setTrendingVideos(trending);
      } catch (err) {
        console.error("Failed to fetch videos:", err);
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

  // --- Helper Functions ---
  const formatDuration = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h > 0 ? h + ':' : ''}${m < 10 ? '0'+m : m}:${s < 10 ? '0'+s : s}`;
  };

  const formatViewCount = (count) => {
    if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
    if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`;
    return count.toString();
  };

  const formatTimeAgo = (date) => {
    const d = new Date(date);
    const seconds = Math.floor((new Date().getTime() - d.getTime()) / 1000);
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds/60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds/3600)}h ago`;
    if (seconds < 2592000) return `${Math.floor(seconds/86400)}d ago`;
    if (seconds < 31536000) return `${Math.floor(seconds/2592000)}mo ago`;
    return `${Math.floor(seconds/31536000)}y ago`;
  };

  // --- Categories ---
  const categories = [
    { id: 'home', name: 'Home', icon: Home },
    { id: 'shorts', name: 'Shorts', icon: PlayCircle },
    { id: 'livestreams', name: 'Livestreams', icon: Radio },
    { id: 'shop', name: 'Shop', icon: ShoppingBag },
    { id: 'messages', name: 'Messages', icon: MessageSquare },
    { id: 'notifications', name: 'Notifications', icon: Bell, badge: unreadNotifications },
    { id: 'profile', name: 'Profile', icon: User },
  ];

  return (
    <div className="flex h-screen bg-gray-100 text-black overflow-hidden">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-gray-900 text-white flex flex-col transition-all duration-300`}>
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <div className={`flex items-center gap-3 ${!sidebarOpen && 'justify-center'}`}>
            <div className="bg-red-600 rounded-lg p-1"><Play className="w-6 h-6 text-white" /></div>
            {sidebarOpen && <span className="font-bold text-xl">StreamHub</span>}
          </div>
          <button onClick={toggleSidebar} className="p-1 rounded hover:bg-gray-800">
            <Menu className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-2">
          {categories.map(cat => (
            <button key={cat.id} onClick={() => setActiveSection(cat.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 hover:bg-gray-800 relative ${activeSection === cat.id ? 'bg-gray-800' : ''}`}>
              <cat.icon className="w-5 h-5" />
              {sidebarOpen && <span>{cat.name}</span>}
              {cat.badge && cat.badge > 0 && (
                <span className="absolute right-3 bg-red-600 text-white text-xs rounded-full px-2 py-0.5">{cat.badge > 99 ? '99+' : cat.badge}</span>
              )}
            </button>
          ))}
        </div>

        <div className="border-t border-gray-800 p-4 flex items-center gap-3">
          <img src="/current-user-avatar.png" alt="User" className="w-8 h-8 rounded-full" />
          {sidebarOpen && <div className="flex-1"><p className="font-medium text-sm">John Doe</p><p className="text-xs text-gray-400">@johndoe</p></div>}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white shadow-sm z-10">
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-4 flex-1">
              <div className="relative flex-1 max-w-2xl">
                <input ref={searchInputRef} type="text" placeholder="Search..."
                  value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                  className="w-full border border-gray-300 rounded-l-full py-2 px-4 pr-10 focus:border-blue-500 focus:outline-none"
                />
                <button className="absolute right-0 top-0 h-full bg-gray-100 border border-l-0 border-gray-300 rounded-r-full px-3 hover:bg-gray-200"><Search className="w-5 h-5" /></button>
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4">
          {activeSection === 'home' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {shorts.map(video => (
                <div key={video.id} className="bg-white rounded-lg overflow-hidden shadow hover:shadow-lg cursor-pointer" onClick={() => handleVideoClick(video.id)}>
                  <div className="relative aspect-video bg-gray-200">
                    <img src={video.thumbnail_url} alt={video.title} className="w-full h-full object-cover" />
                    <div className="absolute bottom-2 right-2 bg-black bg-opacity-70 text-white text-xs px-1 rounded">{formatDuration(video.duration)}</div>
                  </div>
                  <div className="p-3">
                    <h3 className="font-medium line-clamp-2 text-sm mb-1">{video.title}</h3>
                    <div className="flex items-center text-xs text-gray-600">
                      <span>{video.username}</span><span className="mx-1">•</span>
                      <span>{formatViewCount(video.views)} views</span><span className="mx-1">•</span>
                      <span>{formatTimeAgo(video.created_at)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedVideo && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center">
          <div className="bg-gray-900 p-4 rounded-lg w-[80%] max-w-4xl">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-white text-xl">{selectedVideo.title}</h2>
              <button onClick={() => setSelectedVideo(null)} className="text-white">X</button>
            </div>
            <video src={selectedVideo.video_url} controls autoPlay className="w-full h-[500px]" />
            <p className="text-gray-300 mt-2">{selectedVideo.description}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default MintZaHome;
