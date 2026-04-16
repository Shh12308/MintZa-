import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Home, PlayCircle, Radio, ShoppingBag, MessageSquare, Bell, User,
  Search, Menu, Mic, Video, MoreHorizontal, ShieldCheck,
  History, Heart, Clock, Flame, Music, Gamepad2, Flag, HelpCircle,
  ChevronLeft, Sparkles, ChevronDown, Grid3x3,
  Trophy, Settings, Upload, Star, Users,
  Download, EyeOff, Ban, LogOut
} from 'lucide-react';

// Import the separated CSS file
import './MintZaHome.css';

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
    title: "Building a YouTube Clone in React - Full Tutorial 2024",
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
];

const MOCK_USERS = [
  { id: 101, username: "DevMaster", handle: "@devmaster", followers: "500K", avatar: "https://picsum.photos/seed/devmaster/100/100" },
];

// CURRENT USER MOCK
const CURRENT_USER = {
  id: 999,
  username: "MyProfile",
  avatar: "https://picsum.photos/seed/me/100/100"
};

// --- MAIN COMPONENT ---

const MintZaHome = () => {
  const navigate = useNavigate();

  // State
  const [videos, setVideos] = useState(MOCK_VIDEOS);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState("Recommended");
  const [searchTerm, setSearchTerm] = useState("");
  const [isListening, setIsListening] = useState(false);

  // Sidebar States
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const recognitionRef = useRef(null);

  const mainNav = [
    { name: 'Home', icon: Home, path: '/', filter: 'Recommended' },
    { name: 'Shorts', icon: Flame, path: '/shorts' },
    { name: 'Livestreams', icon: Radio, path: '/lives' },
    { name: 'Music', icon: Music, path: '/music' },
    { name: 'Shop', icon: ShoppingBag, path: '/shop' },
    { name: 'Premium', icon: Sparkles, path: '/premium' },
    { type: 'divider' },
    { name: 'Upload', icon: Upload, path: '/uploadv' },
    { name: 'Profile', icon: User, path: '/profile' },
    { name: 'Messages', icon: MessageSquare, path: '/messages' },
    { name: 'Notifications', icon: Bell, path: '/notifications' },
  ];

  const categoryTabs = [
    'All', 'Recommended', 'Gaming', 'Music', 'Live', 'News', 'Sports', 'Podcasts', 'Education', 'Tech', 'Shopping'
  ];

  // --- Handlers ---

  const handleRemoveVideo = useCallback((videoId) => {
    setVideos(prev => prev.filter(v => v.id !== videoId));
  }, []);

  // Simulate Backend API Calls
  const performSearch = useCallback(async (query, type = 'text') => {
    setLoading(true);
    setUsers([]);
    console.log(`[Backend] GET /api/search?q=${query}&type=${type}`);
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
      console.log("Browser does not support Speech Recognition");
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
    recognition.onerror = (e) => {
      console.error("[Backend] Voice Search Error:", e);
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleSearchChange = (e) => setSearchTerm(e.target.value);
  const handleSearchSubmit = (e) => {
    e?.preventDefault(); // FIX: Prevent page reload
    performSearch(searchTerm);
  };

  const handleFilterClick = (cat) => {
    setActiveFilter(cat);
    setSearchTerm('');
    performSearch('');
  };

  // Navigation Handlers
  const handleVideoClick = (video) => {
    console.log(`[Navigation] Routing to /watch/${video.id}`);
    navigate(`/watch/${video.id}`);
  }

  const handleUserClick = (userId) => {
    console.log(`[Navigation] Routing to /viewprofile/${userId}`);
    navigate(`/viewprofile/${userId}`);
  }

  const handleNavClick = (item) => {
    if (item.filter) setActiveFilter(item.filter);
    console.log(`[Navigation] Routing to ${item.path}`);
    navigate(item.path);

    if (isMobileSidebarOpen) setIsMobileSidebarOpen(false);
  };

  // --- SUB-COMPONENTS ---

  const VideoCardItem = ({ video, onClick, onUserClick, onRemoveVideo }) => {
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
        console.log(`[Backend] POST /api/videos/${video.id}/hide`);
        if (onRemoveVideo) onRemoveVideo(video.id);
      } else if (action === 'download') {
        console.log(`[Backend] POST /api/videos/${video.id}/download`);
        const link = document.createElement('a');
        link.href = video.thumbnail_url;
        link.download = `video_${video.id}.jpg`;
        link.click();
      } else if (action === 'history') {
        console.log(`[Backend] POST /api/videos/${video.id}/history`);
      } else if (action === 'block') {
        console.log(`[Backend] POST /api/users/${video.userId}/block`);
        if (onRemoveVideo) onRemoveVideo(video.id);
      }
    };

    const timeAgo = formatTimeAgo(video.created_at);

    return (
      <div className="video-card stagger-item" onClick={() => onClick(video)}>
        <div className="thumbnail-wrapper">
          <img
            src={video.thumbnail_url}
            alt={video.title}
            loading="lazy"
            className="thumbnail-img"
          />
          <div className="thumbnail-overlay">
            <div className="play-overlay-btn">
              <PlayCircle size={28} />
            </div>
          </div>
          {video.is_live && (
            <div className="live-badge">
              <span className="live-dot"></span> LIVE
            </div>
          )}
          {!video.is_live && (
            <span className="duration-badge">{video.duration}</span>
          )}
        </div>

        <div className="video-meta">
          {/* Avatar click navigates to /viewprofile - Stop propagation to avoid video click */}
          <div
            className="channel-avatar"
            onClick={(e) => {
              e.stopPropagation();
              onUserClick(video.userId);
            }}
          >
            <img src={video.avatar || `https://ui-avatars.com/api/?name=${video.username}&background=random`} alt={video.username} />
          </div>

          <div className="video-info">
            <h3 className="video-title">{video.title}</h3>
            
            {/* Username click navigates to /viewprofile - Stop propagation to avoid video click */}
            <div
              className="channel-name"
              onClick={(e) => {
                e.stopPropagation();
                onUserClick(video.userId);
              }}
            >
              <span>{video.username}</span>
            </div>
            <div className="video-stats">
              {video.views} views • {timeAgo}
            </div>
          </div>

          {/* Video Menu Toggle - Stop propagation to avoid video click */}
          <div className="relative self-start" ref={menuRef}>
            <button
              className="icon-btn"
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(!showMenu);
              }}
              aria-label="Options"
            >
              <MoreHorizontal size={18} />
            </button>

            {showMenu && (
              <div className="glass-card absolute right-0 top-8 w-48 py-1 z-[100] flex flex-col shadow-lg border border-[var(--border-color)]">
                <button
                  onClick={(e) => {
                    e.stopPropagation(); // Crucial: Prevent menu item click from bubbling to card
                    handleMenuAction('dont_see');
                  }}
                >
                  <EyeOff size={14} /> Don't see
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMenuAction('history');
                  }}
                >
                  <Clock size={14} /> Add to history
                </button>
                <button
                  className="danger"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMenuAction('block');
                  }}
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

  const UserCardItem = ({ user, onClick }) => (
    <div
      className="video-card flex-row items-center p-3 gap-3 w-[200px] flex-shrink-0 border border-[var(--border-color)] rounded-lg"
      onClick={() => onClick(user.id)}
    >
      <div className="channel-avatar w-12 h-12">
        <img src={user.avatar} alt={user.username} />
      </div>
      <div className="video-info">
        <h4 className="video-title text-sm">{user.username}</h4>
        <p className="video-stats text-xs">{user.handle}</p>
      </div>
    </div>
  );

  return (
    <div className="app-container">

      {/* --- SIDEBAR OVERLAY (Mobile) --- */}
      <div
        className={`sidebar-overlay ${isMobileSidebarOpen ? 'visible' : ''}`}
        onClick={() => setIsMobileSidebarOpen(false)}
      ></div>

      {/* --- SIDEBAR --- */}
      <aside
        className={`sidebar ${isSidebarCollapsed ? 'collapsed' : ''} ${isMobileSidebarOpen ? 'mobile-open' : ''}`}
      >
        <div className="sidebar-header" onClick={() => handleNavClick({ path: '/', filter: 'Recommended' })}>
          <div className="logo">
            <div className="logo-icon">
              <PlayCircle className="text-[var(--bg-primary)]" size={20} />
            </div>
            <span className="logo-text">MintZa</span>
          </div>
        </div>

        <button
          className="collapse-btn"
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          aria-label="Toggle Sidebar"
        >
          <ChevronLeft size={14} />
        </button>

        <div className="nav-section">
          <div className="nav-list">
            {mainNav.map((item, idx) => {
              if (item.type === 'divider') return (
                <div key={idx} className="nav-section-title" style={{ marginTop: '12px' }}>Library</div>
              );

              const isActive = activeFilter === item.filter || (item.name === 'Home' && activeFilter === 'Recommended');

              return (
                <div
                  key={item.name}
                  onClick={() => handleNavClick(item)}
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  title={item.name}
                  role="button"
                >
                  <div className="nav-icon">
                    <item.icon size={22} className={item.highlight ? "text-[var(--accent-color)]" : ""} />
                  </div>
                  <span>{item.name}</span>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* --- MAIN CONTENT --- */}
      <main className="main-wrapper">

        {/* --- TOP BAR --- */}
        <header className="top-bar">
          <div className="header-left">
            <button className="menu-toggle" onClick={() => setIsMobileSidebarOpen(true)} aria-label="Menu">
              <Menu size={24} />
            </button>

            <div className="search-container">
              <form onSubmit={handleSearchSubmit} className="search-bar">
                <div className="pl-4 flex items-center pointer-events-none">
                  <Search size={18} className="text-[var(--text-muted)]" />
                </div>
                <input
                  type="text"
                  placeholder="Search"
                  value={searchTerm}
                  onChange={handleSearchChange}
                  className="search-input"
                />
                <button type="submit" className="search-btn" aria-label="Search">
                  <Search size={18} />
                </button>
              </form>

              <button
                type="button"
                onClick={toggleVoiceSearch}
                className={`mic-btn ${isListening ? 'listening' : ''}`}
                aria-label="Voice Search"
              >
                <Mic size={20} />
              </button>
            </div>
          </div>

          <div className="header-right">
            <button className="icon-btn" aria-label="Notifications">
              <Bell size={20} />
              <span className="notification-dot"></span>
            </button>
            
            {/* Profile Avatar Button - Links to /profile */}
            <button 
              onClick={() => navigate('/profile')} 
              className="user-avatar"
              title="My Profile"
              aria-label="My Profile"
            >
              <img src={CURRENT_USER.avatar} alt="Profile" />
            </button>
          </div>
        </header>

        {/* --- CATEGORIES BAR --- */}
        <div className="categories-bar">
          {categoryTabs.map((cat) => (
            <button
              key={cat}
              onClick={() => handleFilterClick(cat)}
              className={`category-chip ${(activeFilter === cat || (cat === 'All' && activeFilter === 'Recommended')) ? 'active' : ''}`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* --- CONTENT AREA --- */}
        <div className="content-area">

          {/* USER RESULTS */}
          {users.length > 0 && (
            <div className="mb-6">
              <h3 className="text-[var(--text-primary)] font-semibold mb-3 flex items-center gap-2 text-sm sm:text-base">
                <Users size={16} className="text-[var(--accent-color)]" /> Matching Accounts
              </h3>
              <div className="flex gap-4 overflow-x-auto no-scrollbar pb-4">
                {users.map(user => (
                  <UserCardItem key={user.id} user={user} onClick={handleUserClick} />
                ))}
              </div>
            </div>
          )}

          {/* PROMOTED BANNER */}
          {!searchTerm && !loading && activeFilter === 'Recommended' && (
            <div 
              className="glass-card p-6 mb-8 flex items-center justify-between relative overflow-hidden group cursor-pointer rounded-xl"
              onClick={() => console.log("Promoted Banner Clicked")}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-900 via-purple-900 to-pink-900 opacity-30"></div>
              <div className="relative z-10">
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/20 backdrop-blur-md text-[10px] font-bold text-white uppercase tracking-wider mb-2 border border-white/10">
                  <Star size={10} fill="white" /> Sponsored
                </div>
                <h2 className="text-2xl font-bold text-white mb-1 drop-shadow-md">Upgrade to MintZa Pro</h2>
                <p className="text-white/80 text-sm mb-3">Exclusive badges, 4K streaming, and no ads.</p>
              </div>
            </div>
          )}

          {/* VIDEO GRID */}
          {loading ? (
            <div className="video-grid">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex flex-col gap-3">
                  <div className="thumbnail-wrapper skeleton"></div>
                  <div className="flex gap-3">
                    <div className="channel-avatar skeleton" style={{ width: 40, height: 40 }}></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 skeleton w-3/4"></div>
                      <div className="h-3 skeleton w-1/2"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : videos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)]">
              <Video size={48} className="mb-4 opacity-30" />
              <p>No results found for "{searchTerm}".</p>
            </div>
          ) : (
            <div className="video-grid">
              {videos.map((video) => (
                <VideoCardItem
                  key={video.id}
                  video={video}
                  onClick={handleVideoClick}
                  onUserClick={handleUserClick}
                  onRemoveVideo={handleRemoveVideo}
                />
              ))}
            </div>
          )}

          <div className="h-20 sm:h-0"></div>
        </div>

        {/* --- MOBILE BOTTOM NAV --- */}
        <nav className="mobile-nav">
          <div className="mobile-nav-inner">
            <div className="mobile-nav-item active" onClick={() => navigate('/')}>
              <Home size={24} />
              <span>Home</span>
            </div>
            
            <div className="mobile-nav-item" onClick={() => navigate('/shorts')}>
              <Flame size={24} />
              <span>Shorts</span>
            </div>

            {/* Floating Upload Button */}
            <div 
              className="mobile-nav-item flex-shrink-0"
              onClick={() => navigate('/upload')}
              style={{ position: 'relative' }}
            >
              <div className="bg-[var(--text-primary)] text-[var(--bg-primary)] rounded-full p-3 absolute -top-6 shadow-[var(--shadow-lg)] border-4 border-[var(--bg-primary)] z-10">
                 <Upload size={24} />
              </div>
              <span className="mt-4 text-xs">Upload</span>
            </div>

            <div className="mobile-nav-item" onClick={() => navigate('/profile')}>
              <Users size={24} />
              <span>Profile</span>
            </div>
          </div>
        </nav>

      </main>
    </div>
  );
};

export default MintZaHome;
