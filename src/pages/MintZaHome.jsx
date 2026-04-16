import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Home, PlayCircle, Radio, ShoppingBag, MessageSquare, Bell, User,
  Search, Menu, Mic, Video, MoreHorizontal,
  Clock, Flame, Music, Gamepad2,
  ChevronLeft, Sparkles,
  Trophy, Settings, Upload, Star, Users,
  EyeOff, Ban
} from 'lucide-react';
import { BACKEND } from "../utils/api";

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

// --- API WRAPPER ---
const api = {
  getVideos: (filter) => BACKEND.get(`/videos?filter=${filter}`),
  getUser: () => BACKEND.get('/user/me'),
  search: (query) => BACKEND.get(`/search?q=${encodeURIComponent(query)}`),
  filterVideos: (category) => {
    if (category === 'All' || category === 'Recommended') {
      return BACKEND.get('/videos?filter=Recommended');
    }
    return BACKEND.get(`/videos?category=${encodeURIComponent(category)}`);
  },
  hideVideo: (videoId) => BACKEND.post(`/videos/${videoId}/hide`),
  addHistory: (videoId) => BACKEND.post('/history', { videoId }),
  blockUser: (userId) => BACKEND.post(`/users/${userId}/block`),
};

// --- MAIN COMPONENT ---
const MintZaHome = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // State
  const [videos, setVideos] = useState([]);
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("Recommended");
  const [searchTerm, setSearchTerm] = useState("");
  const [isListening, setIsListening] = useState(false);

  // Sidebar States
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const recognitionRef = useRef(null);

  // --- NAVIGATION CONFIG ---
  const mainNav = [
    { name: 'Home', icon: Home, path: '/', filter: 'Recommended', page: 'home' },
    { name: 'Shorts', icon: Flame, path: '/shorts', page: 'shorts' },
    { name: 'Livestreams', icon: Radio, path: '/lives', page: 'lives' },
    { name: 'Music', icon: Music, path: '/music', page: 'music' },
    { name: 'Shop', icon: ShoppingBag, path: '/shop', page: 'shop' },
    { name: 'Premium', icon: Sparkles, path: '/premium', page: 'premium' },
    { type: 'divider' },
    { name: 'Upload', icon: Upload, path: '/upload', page: 'upload' },
    { name: 'Profile', icon: User, path: '/profile', page: 'profile' },
    { name: 'Messages', icon: MessageSquare, path: '/messages', page: 'messages' },
    { name: 'Notifications', icon: Bell, path: '/notifications', page: 'notifications' },
  ];

  const categoryTabs = [
    'All', 'Recommended', 'Gaming', 'Music', 'Live', 'News', 'Sports', 'Podcasts', 'Education', 'Tech', 'Shopping'
  ];

  // --- DETERMINE ACTIVE PAGE FROM URL ---
  const getActivePage = useCallback(() => {
    const path = location.pathname;
    if (path === '/') return 'home';
    if (path === '/shorts') return 'shorts';
    if (path === '/lives') return 'lives';
    if (path === '/music') return 'music';
    if (path === '/shop') return 'shop';
    if (path === '/premium') return 'premium';
    if (path === '/upload') return 'upload';
    if (path === '/profile') return 'profile';
    if (path === '/messages') return 'messages';
    if (path === '/notifications') return 'notifications';
    return 'home';
  }, [location.pathname]);

  const activePage = getActivePage();

  // --- DATA FETCHING & HANDLERS ---

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);

      try {
        const [videosRes, userRes] = await Promise.all([
          api.getVideos("Recommended"),
          api.getUser(),
        ]);

        setVideos(videosRes?.data || []);
        setCurrentUser(userRes?.data || null);
      } catch (error) {
        console.error("Fetch error:", error);
        setVideos([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleRemoveVideo = useCallback((videoId) => {
    setVideos(prev => prev.filter(v => v.id !== videoId));
  }, []);

  // --- SEARCH ---
  const performSearch = async (query) => {
    if (!query.trim()) return;

    setLoading(true);
    setSearchTerm(query);

    try {
      const data = await api.search(query);
      setVideos(data?.data?.videos || data?.videos || []);
      setUsers(data?.data?.users || data?.users || []);
    } catch (error) {
      console.error("Search error:", error);
      setVideos([]);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Your browser does not support Voice Search.");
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
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setSearchTerm(transcript);
      performSearch(transcript);
    };
    recognition.onend = () => setIsListening(false);
    recognition.onerror = (e) => {
      console.error("Voice Search Error:", e);
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleSearchChange = (e) => setSearchTerm(e.target.value);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    performSearch(searchTerm);
  };

  // --- FILTER TABS ---
  const handleFilterClick = async (cat) => {
    setActiveFilter(cat);
    setSearchTerm("");
    setUsers([]);
    setLoading(true);

    try {
      const data = await api.filterVideos(cat);
      setVideos(data?.data || []);
    } catch (error) {
      console.error("Filter error:", error);
      setVideos([]);
    } finally {
      setLoading(false);
    }
  };

  // --- NAVIGATION HANDLERS ---
  const handleVideoClick = (video) => {
    navigate(`/watch/${video.id}`);
  };

  const handleUserClick = (userId) => {
    navigate(`/viewprofile/${userId}`);
  };

  const handleNavClick = (item) => {
    // Close mobile sidebar
    if (isMobileSidebarOpen) {
      setIsMobileSidebarOpen(false);
    }

    // Set filter if applicable (only for Home page)
    if (item.filter) {
      setActiveFilter(item.filter);
      setSearchTerm("");
      setUsers([]);
    }

    // Navigate
    navigate(item.path);
  };

  // Mobile nav handler - resets search/filter when leaving home
  const handleMobileNavClick = (path, page) => {
    if (isMobileSidebarOpen) {
      setIsMobileSidebarOpen(false);
    }

    // Reset search state when navigating away from home
    if (page !== 'home') {
      setSearchTerm("");
      setUsers([]);
    }

    // Reset filter when coming back to home
    if (page === 'home') {
      setActiveFilter('Recommended');
      setSearchTerm("");
      setUsers([]);
    }

    navigate(path);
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
    }, []);

    const handleMenuAction = async (action) => {
      setShowMenu(false);

      try {
        if (action === "dont_see") {
          await api.hideVideo(video.id);
          onRemoveVideo?.(video.id);
        } else if (action === "download") {
          window.open(video.download_url || video.thumbnail_url, "_blank");
        } else if (action === "history") {
          await api.addHistory(video.id);
        } else if (action === "block") {
          await api.blockUser(video.userId);
          onRemoveVideo?.(video.id);
        }
      } catch (error) {
        console.error("Action failed:", error);
        onRemoveVideo?.(video.id);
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
                    e.stopPropagation();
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
    <button
      type="button"
      className="video-card flex-row items-center p-3 gap-3 w-[200px] flex-shrink-0 border border-[var(--border-color)] rounded-lg cursor-pointer hover:bg-[var(--bg-secondary)]"
      onClick={() => onClick(user.id)}
    >
      <div className="channel-avatar w-12 h-12">
        <img src={user.avatar} alt={user.username} />
      </div>
      <div className="video-info">
        <h4 className="video-title text-sm">{user.username}</h4>
        <p className="video-stats text-xs">{user.handle}</p>
      </div>
    </button>
  );

  // --- CHECK IF TAB IS ACTIVE ---
  const isTabActive = (cat) => {
    if (cat === 'All') return activeFilter === 'All' || activeFilter === 'Recommended';
    return activeFilter === cat;
  };

  return (
    <div className="app-container">

      {/* --- SIDEBAR OVERLAY (Mobile) --- */}
      <div
        className={`sidebar-overlay ${isMobileSidebarOpen ? 'visible' : ''}`}
        onClick={() => setIsMobileSidebarOpen(false)}
      />

      {/* --- SIDEBAR --- */}
      <aside className={`sidebar ${isSidebarCollapsed ? 'collapsed' : ''} ${isMobileSidebarOpen ? 'mobile-open' : ''}`}>
        <button
          type="button"
          className="sidebar-header"
          onClick={() => handleNavClick({ path: '/', filter: 'Recommended' })}
        >
          <div className="logo">
            <div className="logo-icon">
              <PlayCircle className="text-[var(--bg-primary)]" size={20} />
            </div>
            {!isSidebarCollapsed && <span className="logo-text">MintZa</span>}
          </div>
        </button>

        <button
          type="button"
          className="collapse-btn"
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          aria-label="Toggle Sidebar"
        >
          <ChevronLeft size={14} className={isSidebarCollapsed ? 'rotate-180' : ''} />
        </button>

        <div className="nav-section">
          <div className="nav-list">
            {mainNav.map((item, idx) => {
              if (item.type === 'divider') return (
                <div key={`divider-${idx}`} className="nav-section-title" style={{ marginTop: '12px' }}>
                  Library
                </div>
              );

              // Check active state using both page and filter
              const isActive = item.page 
                ? activePage === item.page 
                : activeFilter === item.filter;

              return (
                <button
                  type="button"
                  key={item.name}
                  onClick={() => handleNavClick(item)}
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  title={item.name}
                >
                  <div className="nav-icon">
                    <item.icon size={22} className={item.highlight ? "text-[var(--accent-color)]" : ""} />
                  </div>
                  {!isSidebarCollapsed && <span>{item.name}</span>}
                </button>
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
            <button 
              type="button"
              className="menu-toggle" 
              onClick={() => setIsMobileSidebarOpen(true)} 
              aria-label="Menu"
            >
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
            <button 
              type="button"
              className={`icon-btn ${activePage === 'notifications' ? 'active' : ''}`} 
              aria-label="Notifications" 
              onClick={() => navigate('/notifications')}
            >
              <Bell size={20} />
              <span className="notification-dot"></span>
            </button>
            
            <button 
              type="button"
              onClick={() => navigate('/profile')} 
              className={`user-avatar ${activePage === 'profile' ? 'active' : ''}`}
              title="My Profile"
              aria-label="My Profile"
            >
              {currentUser ? (
                <img src={currentUser.avatar} alt="Profile" />
              ) : (
                <User size={20} />
              )}
            </button>
          </div>
        </header>

        {/* --- CATEGORIES BAR --- */}
        <div className="categories-bar">
          {categoryTabs.map((cat) => (
            <button
              type="button"
              key={cat}
              onClick={() => handleFilterClick(cat)}
              className={`category-chip ${isTabActive(cat) ? 'active' : ''}`}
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
            <button
              type="button"
              className="glass-card p-6 mb-8 flex items-center justify-between relative overflow-hidden group cursor-pointer rounded-xl w-full text-left"
              onClick={() => navigate('/premium')}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-900 via-purple-900 to-pink-900 opacity-30" />
              <div className="relative z-10">
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/20 backdrop-blur-md text-[10px] font-bold text-white uppercase tracking-wider mb-2 border border-white/10">
                  <Star size={10} fill="white" /> Sponsored
                </div>
                <h2 className="text-2xl font-bold text-white mb-1 drop-shadow-md">Upgrade to MintZa Pro</h2>
                <p className="text-white/80 text-sm mb-3">Exclusive badges, 4K streaming, and no ads.</p>
              </div>
            </button>
          )}

          {/* VIDEO GRID */}
          {loading ? (
            <div className="video-grid">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex flex-col gap-3">
                  <div className="thumbnail-wrapper skeleton" />
                  <div className="flex gap-3">
                    <div className="channel-avatar skeleton" style={{ width: 40, height: 40 }} />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 skeleton w-3/4" />
                      <div className="h-3 skeleton w-1/2" />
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

          <div className="h-20 sm:h-0" />
        </div>

        {/* --- MOBILE BOTTOM NAV --- */}
        <nav className="mobile-nav">
          <div className="mobile-nav-inner">
            <button
              type="button"
              className={`mobile-nav-item ${activePage === 'home' ? 'active' : ''}`}
              onClick={() => handleMobileNavClick('/', 'home')}
            >
              <Home size={24} />
              <span>Home</span>
            </button>
            
            <button
              type="button"
              className={`mobile-nav-item ${activePage === 'shorts' ? 'active' : ''}`}
              onClick={() => handleMobileNavClick('/shorts', 'shorts')}
            >
              <Flame size={24} />
              <span>Shorts</span>
            </button>

            <button
              type="button"
              className={`mobile-nav-item flex-shrink-0 ${activePage === 'upload' ? 'active' : ''}`}
              onClick={() => handleMobileNavClick('/upload', 'upload')}
              style={{ position: 'relative' }}
            >
              <div className={`rounded-full p-3 absolute -top-6 shadow-[var(--shadow-lg)] border-4 border-[var(--bg-primary)] z-10 ${
                activePage === 'upload' 
                  ? 'bg-[var(--accent-color)] text-[var(--bg-primary)]' 
                  : 'bg-[var(--text-primary)] text-[var(--bg-primary)]'
              }`}>
                <Upload size={24} />
              </div>
              <span className="mt-4 text-xs">Upload</span>
            </button>

            <button
              type="button"
              className={`mobile-nav-item ${activePage === 'profile' ? 'active' : ''}`}
              onClick={() => handleMobileNavClick('/profile', 'profile')}
            >
              <Users size={24} />
              <span>Profile</span>
            </button>
          </div>
        </nav>

      </main>
    </div>
  );
};

export default MintZaHome;
