import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  Home, PlayCircle, Radio, ShoppingBag, MessageSquare, Bell, User,
  Search, Menu, Mic, Video, MoreHorizontal, TrendingUp, ShieldCheck,
  History, Heart, Clock, Flame,
  Music,      
  Gamepad2,   
  Flag,       
  HelpCircle  
} from 'lucide-react';

const getAuthHeader = () => {
  const token = localStorage.getItem('token'); 
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const CategoryChip = ({ label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`category-chip ${isActive ? 'active' : ''}`}
  >
    {label}
  </button>
);

const VideoCard = ({ video, onClick }) => {
  const thumbnail = video.thumbnail_url || `https://picsum.photos/seed/${video.id}/640/360`;
  
  return (
    <div className="video-card" onClick={() => onClick(video.id)}>
      <div className="thumbnail-wrapper">
        <img src={thumbnail} alt={video.title} loading="lazy" />
        {video.is_live && (
          <div className="live-badge">
            <span className="live-dot"></span> LIVE
          </div>
        )}
        <span className="duration-badge">{video.duration_formatted || '10:05'}</span>
      </div>
      <div className="video-meta">
        <div className="channel-avatar">
           {video.profile_url ? (
             <img src={video.profile_url} alt={video.username} />
           ) : (
             <div className="avatar-placeholder">{video.username?.[0]?.toUpperCase()}</div>
           )}
        </div>
        <div className="video-info">
          <h3 className="video-title">{video.title}</h3>
          <div className="channel-name">{video.username || 'Unknown Channel'}</div>
          <div className="video-stats">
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
    { name: 'Shorts', icon: PlayCircle, path: '/shorts', filter: 'Shorts' },
    { name: 'Subscriptions', icon: User, path: '/feed', filter: 'Subscriptions' },
  ];

  const exploreNav = [
    { name: 'Trending', icon: TrendingUp, path: '/trending', filter: 'Trending' },
    { name: 'Livestreams', icon: Radio, path: '/live', filter: 'Live' },
    { name: 'Music', icon: Music, path: '/music', filter: 'Music' },
    { name: 'Gaming', icon: Gamepad2, path: '/gaming', filter: 'Gaming' },
    { name: 'History', icon: History, path: '/history', filter: 'History' },
    { name: 'Watch Later', icon: Clock, path: '/watch-later', filter: 'WatchLater' },
    { name: 'Liked Videos', icon: Heart, path: '/liked', filter: 'Liked' },
  ];

  const libraryNav = [
    { name: 'Library', icon: Video, path: '/library' },
    { name: 'History', icon: History, path: '/history' },
    { name: 'Your Videos', icon: Video, path: '/studio' },
    { name: 'Watch Later', icon: Clock, path: '/playlist?list=WL' },
    { name: 'Liked Videos', icon: Heart, path: '/playlist?list=LL' },
  ];

  const settingsNav = [
    { name: 'Settings', icon: ShieldCheck, path: '/settings' },
    { name: 'Report History', icon: Flag, path: '/reporthistory' },
    { name: 'Help', icon: HelpCircle, path: '/help' },
    { name: 'Send Feedback', icon: MessageSquare, path: '/feedback' },
  ];

  // --- FIXED DATA FETCHING LOGIC ---
  const fetchVideos = useCallback(async (filter, query = "") => {
    setLoading(true);
    setError(null);
    try {
      let url = '';
      const params = {};
      const headers = getAuthHeader();

      switch (filter) {
        case 'Recommended':
          url = '/api/videos/recommended';
          break;
        case 'Trending':
          url = '/api/videos/trending';
          break;
        case 'Live':
          url = '/api/livestreams/active';
          break;
        case 'Gaming':
          url = '/api/videos/trending';
          params.category = 'Gaming';
          break;
        case 'Music':
          url = '/api/videos/trending';
          params.category = 'Music';
          break;
        case 'Shorts':
           url = '/api/videos/trending'; 
           break;
        default:
          url = '/api/search';
          params.q = query || filter;
          params.type = 'videos';
      }

      const response = await axios.get(url, { headers, params });
      
      let dataToSet = [];

      if (filter === 'Live') {
        // Ensure livestreams is an array
        dataToSet = Array.isArray(response.data.livestreams) 
          ? response.data.livestreams 
          : [];
      } else if (url.includes('/search')) {
        // Ensure results.videos is an array
        dataToSet = Array.isArray(response.data?.results?.videos) 
          ? response.data.results.videos 
          : [];
      } else {
        // FIX: Handle cases where API returns array directly or wrapped in an object
        // If response.data is an array, use it. Otherwise look for .videos property.
        if (Array.isArray(response.data)) {
          dataToSet = response.data;
        } else if (Array.isArray(response.data?.videos)) {
          dataToSet = response.data.videos;
        } else {
          // Fallback for other structures or if the API returns a success object without a list
          console.warn("Unexpected API response structure:", response.data);
          dataToSet = [];
        }
      }

      setVideos(dataToSet);

    } catch (err) {
      console.error("Failed to fetch videos:", err);
      setError("Failed to load content. Please try again.");
      setVideos([]); // Ensure we reset to empty array on error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVideos(activeFilter, searchTerm);
  }, [activeFilter, searchTerm, fetchVideos]);

  const handleVideoClick = (id) => {
    navigate(`/watch/${id}`);
  };

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="app-container">
      {/* SIDEBAR */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : 'collapsed'}`}>
        <div className="sidebar-header">
          <div className="logo" onClick={() => navigate('/')}>
            <PlayCircle className="logo-icon" fill="white" color="#ff0000" />
            <span className="logo-text">MintZa</span>
          </div>
          <button className="icon-btn" onClick={toggleSidebar}>
            <Menu size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {/* Main Section */}
          <div className="nav-section">
            {mainNav.map((item) => (
              <button
                key={item.name}
                onClick={() => {
                  setActiveFilter(item.filter);
                  if(item.path !== '/') navigate(item.path);
                }}
                className={`nav-item ${activeFilter === item.filter ? 'active' : ''}`}
              >
                <item.icon size={24} />
                {sidebarOpen && <span>{item.name}</span>}
              </button>
            ))}
          </div>

          {/* Explore Section */}
          <div className="nav-section">
            <h3 className="nav-section-title">Explore</h3>
            {exploreNav.map((item) => (
              <button
                key={item.name}
                onClick={() => {
                  setActiveFilter(item.filter);
                  navigate(item.path);
                }}
                className={`nav-item ${activeFilter === item.filter ? 'active' : ''}`}
              >
                <item.icon size={24} />
                {sidebarOpen && <span>{item.name}</span>}
              </button>
            ))}
          </div>

          {/* Library Section */}
          <div className="nav-section">
            <h3 className="nav-section-title">Library</h3>
            {libraryNav.map((item) => (
              <button
                key={item.name}
                onClick={() => navigate(item.path)}
                className="nav-item"
              >
                <item.icon size={24} />
                {sidebarOpen && <span>{item.name}</span>}
              </button>
            ))}
          </div>

           {/* Settings Section */}
           <div className="nav-section">
            <h3 className="nav-section-title">Settings</h3>
             {settingsNav.map((item) => (
              <button
                key={item.name}
                onClick={() => navigate(item.path)}
                className="nav-item"
              >
                <item.icon size={24} />
                {sidebarOpen && <span>{item.name}</span>}
              </button>
            ))}
          </div>
        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">
        {/* HEADER */}
        <header className="top-bar">
          <div className="header-left">
            <button className="icon-btn mobile-only" onClick={toggleSidebar}>
              <Menu size={24} />
            </button>
            <div className="search-container">
              <div className="search-bar">
                <input
                  type="text"
                  placeholder="Search"
                  value={searchTerm}
                  onChange={handleSearchChange}
                  className="search-input"
                />
                <button className="search-btn" onClick={() => fetchVideos('Search', searchTerm)}>
                  <Search size={20} />
                </button>
              </div>
              <button className="mic-btn">
                <Mic size={20} />
              </button>
            </div>
          </div>

          <div className="header-right">
            <button className="icon-btn" onClick={() => navigate('/upload')}>
              <Video size={24} />
              <span className="tooltip">Create</span>
            </button>
            <button className="icon-btn" onClick={() => navigate('/notifications')}>
              <Bell size={24} />
            </button>
            <button className="icon-btn" onClick={() => navigate('/messages')}>
              <MessageSquare size={24} />
            </button>
            <div className="user-menu" onClick={() => navigate('/profile')}>
               <User size={24} />
            </div>
          </div>
        </header>

        {/* CATEGORY CHIPS */}
        <div className="categories-bar">
          {['Recommended', 'Trending', 'Music', 'Gaming', 'Live', 'Sports', 'AI', 'Podcasts', 'News', 'Cooking'].map((cat) => (
            <CategoryChip
              key={cat}
              label={cat}
              isActive={activeFilter === cat}
              onClick={() => setActiveFilter(cat)}
            />
          ))}
        </div>

        {/* VIDEO GRID */}
        <div className="content-area">
          {loading ? (
            <div className="loading-state">Loading content...</div>
          ) : error ? (
            <div className="error-state">{error}</div>
          ) : videos.length === 0 ? (
            <div className="empty-state">No videos found.</div>
          ) : (
            <div className="video-grid">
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
      </main>
    </div>
  );
};

export default MintZaHome;
