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

// --- MAIN COMPONENT ---

const MintZaHome = () => {
  const navigate = useNavigate();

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

  const mainNav = [
    { name: 'Home', icon: Home, path: '/', filter: 'Recommended' },
    { name: 'Shorts', icon: Flame, path: '/shorts' },
    { name: 'Livestreams', icon: Radio, path: '/lives' },
    { name: 'Music', icon: Music, path: '/music' },
    { name: 'Shop', icon: ShoppingBag, path: '/shop' },
    { name: 'Premium', icon: Sparkles, path: '/premium' },
    { type: 'divider' },
    // Fixed path from /uploadv to /upload for consistency
    { name: 'Upload', icon: Upload, path: '/upload' },
    { name: 'Profile', icon: User, path: '/profile' },
    { name: 'Messages', icon: MessageSquare, path: '/messages' },
    { name: 'Notifications', icon: Bell, path: '/notifications' },
  ];

  const categoryTabs = [
    'All', 'Recommended', 'Gaming', 'Music', 'Live', 'News', 'Sports', 'Podcasts', 'Education', 'Tech', 'Shopping'
  ];

  // --- DATA FETCHING & HANDLERS ---

  // Initial Data Load
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Real Production API Calls
        const [videosRes, userRes] = await Promise.all([
          fetch('/api/videos?filter=Recommended').then(res => {
            if (!res.ok) throw new Error("Videos API failed");
            return res.json();
          }),
          fetch('/api/users/me').then(res => {
            if (!res.ok) throw new Error("User API failed");
            return res.json();
          })
        ]);

        if (videosRes?.data) setVideos(videosRes.data);
        if (userRes?.data) setCurrentUser(userRes.data);
      } catch (error) {
        console.error("Fetch error:", error);
        if (!window.location.pathname.includes('/watch')) {
             console.error("Connection Error: Could not load videos.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleRemoveVideo = useCallback((videoId) => {
    setVideos(prev => prev.filter(v => v.id !== videoId));
    console.log("Video removed locally:", videoId);
  }, []);

  // Real Search Implementation
  const performSearch = useCallback(async (query) => {
    if (!query.trim()) return;
    
    setLoading(true);
    setUsers([]);
    
    try {
      console.log(`Searching for: ${query}`);
      const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      
      if (!res.ok) throw new Error("Search failed");
      
      const data = await res.json();
      
      if (data.videos) setVideos(data.videos);
      if (data.users) setUsers(data.users);
    } catch (error) {
      console.error("Search error:", error);
      alert("Search failed. API might be down.");
    } finally {
      setLoading(false);
    }
  }, []);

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

  const handleFilterClick = (cat) => {
    console.log(`Filter clicked: ${cat}`);
    setActiveFilter(cat);
    setSearchTerm('');
    
    setLoading(true);
    fetch(`/api/videos?category=${cat}`)
      .then(res => {
        if(!res.ok) throw new Error("Filter failed");
        return res.json();
      })
      .then(data => {
        if (data.data) setVideos(data.data);
      })
      .catch(err => {
        console.error(err);
      })
      .finally(() => setLoading(false));
  };

  const handleVideoClick = (video) => {
    console.log(`Navigating to Watch: ${video.id}`);
    navigate(`/watch/${video.id}`);
  }

  const handleUserClick = (userId) => {
    console.log(`Navigating to Profile: ${userId}`);
    navigate(`/viewprofile/${userId}`);
  }

  const handleNavClick = (item) => {
    console.log(`Navigating to: ${item.path}`);
    if (item.filter) setActiveFilter(item.filter);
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

    const handleMenuAction = async (action) => {
      setShowMenu(false);
      console.log(`Menu action: ${action} on video ${video.id}`);
      
      try {
        if (action === 'dont_see') {
          await fetch(`/api/videos/${video.id}/hide`, { method: 'POST' });
          if (onRemoveVideo) onRemoveVideo(video.id);
        } else if (action === 'download') {
          window.open(video.download_url || video.thumbnail_url, '_blank');
        } else if (action === 'history') {
          await fetch(`/api/history`, { 
            method: 'POST', 
            body: JSON.stringify({ videoId: video.id }),
            headers: { 'Content-Type': 'application/json' }
          });
        } else if (action === 'block') {
          await fetch(`/api/users/${video.userId}/block`, { method: 'POST' });
          if (onRemoveVideo) onRemoveVideo(video.id);
        }
      } catch (error) {
        console.error("Action failed:", error);
        alert("Action failed: Could not connect to server.");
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

          <div 
            className="video-menu-container" 
            ref={menuRef}
            style={{ position: 'relative', alignSelf: 'flex-start' }}
          >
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
              <div className="video-dropdown-menu">
                <button
                  className="video-menu-item"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMenuAction('dont_see');
                  }}
                >
                  <EyeOff size={14} /> Don't see
                </button>
                <button
                  className="video-menu-item"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMenuAction('history');
                  }}
                >
                  <Clock size={14} /> Add to history
                </button>
                <button
                  className="video-menu-item danger"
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
      className="user-card-item"
      onClick={() => onClick(user.id)}
    >
      <div className="channel-avatar user-card-avatar">
        <img src={user.avatar} alt={user.username} />
      </div>
      <div className="video-info">
        <h4 className="video-title user-card-title">{user.username}</h4>
        <p className="video-stats user-card-handle">{user.handle}</p>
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
            <button className="icon-btn" aria-label="Notifications" onClick={() => navigate('/notifications')}>
              <Bell size={20} />
              <span className="notification-dot"></span>
            </button>
            
            {currentUser ? (
              <button 
                onClick={() => navigate('/profile')} 
                className="user-avatar"
                title="My Profile"
                aria-label="My Profile"
              >
                <img src={currentUser.avatar} alt="Profile" />
              </button>
            ) : (
              <button 
                onClick={() => navigate('/login')} 
                className="icon-btn"
              >
                <User size={20} />
              </button>
            )}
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
            <div className="mb-6 user-results-section">
              <h3 className="user-results-title">
                <Users size={16} className="text-[var(--accent-color)]" /> Matching Accounts
              </h3>
              <div className="user-results-list">
                {users.map(user => (
                  <UserCardItem key={user.id} user={user} onClick={handleUserClick} />
                ))}
              </div>
            </div>
          )}

          {/* PROMOTED BANNER */}
          {!searchTerm && !loading && activeFilter === 'Recommended' && (
            <div 
              className="promoted-banner"
              onClick={() => navigate('/premium')}
            >
              <div className="promoted-banner-bg"></div>
              <div className="promoted-banner-content">
                <div className="promoted-badge">
                  <Star size={10} fill="white" /> Sponsored
                </div>
                <h2 className="promoted-title">Upgrade to MintZa Pro</h2>
                <p className="promoted-desc">Exclusive badges, 4K streaming, and no ads.</p>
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
            <div className={`mobile-nav-item ${activeFilter === 'Recommended' ? 'active' : ''}`} onClick={() => navigate('/')}>
              <Home size={24} />
              <span>Home</span>
            </div>
            
            <div className="mobile-nav-item" onClick={() => navigate('/shorts')}>
              <Flame size={24} />
              <span>Shorts</span>
            </div>

            {/* Fixed: Moved onClick to parent wrapper so text is clickable */}
            <div 
              className="mobile-nav-item mobile-nav-item-upload"
              onClick={() => navigate('/upload')}
            >
              <div className="upload-btn-floater">
                 <Upload size={24} />
              </div>
              <span className="upload-label">Upload</span>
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
