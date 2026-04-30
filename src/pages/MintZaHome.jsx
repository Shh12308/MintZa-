import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Home, PlayCircle, Radio, ShoppingBag, MessageSquare, Bell, User,
  Search, Menu, Mic, Video, MoreHorizontal, ShieldCheck,
  History, Heart, Clock, Flame, Music, Gamepad2, Flag, HelpCircle,
  ChevronLeft, Sparkles, ChevronDown, Grid3x3,
  Trophy, Settings, Upload, Star, Users, X,
  Download, EyeOff, Ban, LogOut
} from 'lucide-react';
import { BACKEND } from '../utils/api';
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

// --- SERVICES / API LAYER ---
const apiService = {
  getVideos: async (page = 1, category = 'Recommended', query = '', signal) => {
    try {
      const params = new URLSearchParams();
      if (query) params.append('q', query);
      else params.append('filter', category);
      params.append('page', page);
      params.append('limit', 10);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      let abortListener;
      if (signal) {
        abortListener = () => controller.abort();
        signal.addEventListener('abort', abortListener);
      }

      const res = await fetch(`${BACKEND}/videos?${params.toString()}`, { signal: controller.signal });
      
      clearTimeout(timeoutId);
      if (signal && abortListener) signal.removeEventListener('abort', abortListener);

      if (!res.ok) throw new Error('API Error');
      return res.json();
    } catch (error) {
      if (error instanceof DOMException) {
        return { data: [] };
      }
      console.error("API Error fetching videos:", error);
      return { data: [] };
    }
  },

  searchUsers: async (query, signal) => {
    try {
      const res = await fetch(`${BACKEND}/search?q=${encodeURIComponent(query)}`, { signal });
      if (!res.ok) throw new Error('Search failed');
      return res.json();
    } catch (e) {
      if (e instanceof DOMException) return { users: [] };
      console.error("Search Error:", e);
      return { users: [] };
    }
  },

  getCurrentUser: async () => {
    try {
      const res = await fetch(`${BACKEND}/users/me`);
      if (!res.ok) throw new Error('Not logged in');
      return res.json();
    } catch (e) {
      console.error("Auth Error:", e);
      return null;
    }
  },

  hideVideo: async (videoId) => {
    try {
      await fetch(`${BACKEND}/videos/${videoId}/hide`, { method: 'POST' });
    } catch (e) {
      console.log("UI Action: Video hidden (mock).");
    }
  },
  
  blockUser: async (userId) => {
    try {
      await fetch(`${BACKEND}/users/${userId}/block`, { method: 'POST' });
    } catch (e) {
      console.log("UI Action: User blocked (mock).");
    }
  },

  prefetchVideo: (videoId) => {
    console.log(`[Prefetch] Loading data for /watch/${videoId}`);
  }
};

// --- SUB-COMPONENTS ---
const SkeletonCard = React.memo(() => {
  const widthTitle = useMemo(() => `${Math.floor(Math.random() * (95 - 70 + 1) + 70)}%`, []);
  const widthMeta = useMemo(() => `${Math.floor(Math.random() * (60 - 30 + 1) + 30)}%`, []);
  return (
    <div className="video-card" style={{ pointerEvents: 'none' }}>
      <div className="thumbnail-wrapper skeleton-loading">
        <div className="skeleton-block skeleton-img"></div>
      </div>
      <div className="video-meta">
        <div className="channel-avatar skeleton-avatar">
           <div className="skeleton-block skeleton-circle"></div>
        </div>
        <div className="video-info">
          <div className="skeleton-block skeleton-title" style={{ width: widthTitle }}></div>
          <div className="skeleton-block skeleton-text" style={{ width: widthMeta }}></div>
          <div className="skeleton-block skeleton-text" style={{ width: '40%' }}></div>
        </div>
      </div>
    </div>
  );
});

const VideoCardItem = React.memo(({ video, onClick, onUserClick, onRemoveVideo }) => {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);
  const timeAgo = formatTimeAgo(video.created_at);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setShowMenu(false);
    };
    if (showMenu) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showMenu]);

  const handleMouseEnter = () => apiService.prefetchVideo(video.id);

  const handleMenuAction = async (action) => {
    setShowMenu(false);
    if (action === 'dont_see' || action === 'block') {
      onRemoveVideo(video.id);
      try {
        if (action === 'dont_see') await apiService.hideVideo(video.id);
        else if (action === 'block') await apiService.blockUser(video.userId);
      } catch (error) { console.error("Action failed:", error); }
    } else if (action === 'download') {
       window.open(video.thumbnail_url, '_blank'); 
    }
  };

  return (
    <div className="video-card stagger-item" onClick={() => onClick(video)} onMouseEnter={handleMouseEnter}>
      <div className="thumbnail-wrapper">
        <img src={video.thumbnail_url} alt={video.title} loading="lazy" className="thumbnail-img" onError={(e) => { e.target.src = 'https://picsum.photos/seed/error/640/360.jpg'; }} />
        <div className="thumbnail-overlay">
          <div className="play-overlay-btn"><PlayCircle size={28} /></div>
        </div>
        {video.is_live ? (
          <div className="live-badge"><span className="live-dot"></span> LIVE</div>
        ) : (
          <span className="duration-badge">{video.duration}</span>
        )}
      </div>
      <div className="video-meta">
        <div className="channel-avatar" onClick={(e) => { e.stopPropagation(); onUserClick(video.userId); }}>
          <img src={video.avatar} alt={video.username} />
        </div>
        <div className="video-info">
          <h3 className="video-title">{video.title}</h3>
          <div className="channel-name" onClick={(e) => { e.stopPropagation(); onUserClick(video.userId); }}>
            <span>{video.username}</span>
          </div>
          <div className="video-stats">{video.views} views • {timeAgo}</div>
        </div>
        <div className="video-menu-container" ref={menuRef} style={{ position: 'relative', alignSelf: 'flex-start' }}>
          <button className="icon-btn" onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }} aria-label="Options">
            <MoreHorizontal size={18} />
          </button>
          {showMenu && (
            <div className="video-dropdown-menu">
              <button className="video-menu-item" onClick={(e) => { e.stopPropagation(); handleMenuAction('dont_see'); }}>
                <EyeOff size={14} /> Don't see
              </button>
              <button className="video-menu-item danger" onClick={(e) => { e.stopPropagation(); handleMenuAction('block'); }}>
                <Ban size={14} /> Block
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

const UserCardItem = ({ user, onClick }) => (
  <div className="user-card-item" onClick={() => onClick(user.id)}>
    <div className="channel-avatar user-card-avatar"><img src={user.avatar} alt={user.username} /></div>
    <div className="video-info">
      <h4 className="video-title user-card-title">{user.username}</h4>
      <p className="video-stats user-card-handle">{user.handle}</p>
    </div>
  </div>
);

// --- MAIN COMPONENT ---
const MintZaHome = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // --- STATE ---
  const [videos, setVideos] = useState([]);
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  
  // Content State
  const [activeFilter, setActiveFilter] = useState("Recommended");
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [isListening, setIsListening] = useState(false);

  // UI State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Refs
  const abortControllerRef = useRef(null);
  const observer = useRef();
  const isMounted = useRef(true);
  
  // FIX 1: Use a ref for loading status to break the dependency cycle
  const isLoadingRef = useRef(false);
  const navigationRafRef = useRef(null);

  // --- AUTH ---
  useEffect(() => {
    const initAuth = async () => {
      const userData = await apiService.getCurrentUser();
      if (userData?.data) setCurrentUser(userData.data);
      else setCurrentUser(null);
    };
    initAuth();
  }, []);

  // --- DEBOUNCE ---
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearchTerm(searchTerm), 500);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // --- CORE DATA LOADING ---
  const loadVideos = useCallback(async (reset = false) => {
    // FIX 1: Check ref instead of state to prevent cyclic dependency issues
    if (isLoadingRef.current) return;
    
    if (reset) {
      setPage(1);
      setVideos([]);
      setUsers([]);
      setHasMore(true);
    }

    isLoadingRef.current = true;
    setLoading(true);

    // Abort previous request
    if (abortControllerRef.current) abortControllerRef.current.abort();
    abortControllerRef.current = new AbortController();

    try {
      const isSearch = !!debouncedSearchTerm;
      let data;
      
      if (isSearch) {
        const [videosRes, usersRes] = await Promise.all([
          apiService.getVideos(1, 'Recommended', debouncedSearchTerm, abortControllerRef.current.signal),
          apiService.searchUsers(debouncedSearchTerm, abortControllerRef.current.signal)
        ]);
        if (videosRes?.data) setVideos(videosRes.data);
        if (usersRes?.users) setUsers(usersRes.users);
        setHasMore(false);
      } else {
        data = await apiService.getVideos(page, activeFilter, '', abortControllerRef.current.signal);
        if (data?.data?.length > 0) {
          setVideos(prev => reset ? data.data : [...prev, ...data.data]);
          setPage(prev => prev + 1);
        } else {
          setHasMore(false);
        }
      }
    } catch (error) {
      if (error instanceof DOMException) {
        return; 
      }
      
      if (isMounted.current) {
        console.error("Fetch error:", error);
      }
    } finally {
      if (isMounted.current) {
        isLoadingRef.current = false;
        setLoading(false);
      }
    }
    // FIX 1: Removed 'loading' from dependencies. Added 'isLoadingRef' implies reading ref, not triggering change.
  }, [page, debouncedSearchTerm, activeFilter]);

  // Effect to trigger data load when filters change
  useEffect(() => {
    loadVideos(true);
  }, [debouncedSearchTerm, activeFilter, loadVideos]);

  // --- INFINITE SCROLL ---
  const lastVideoRef = useCallback(node => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore && !debouncedSearchTerm) {
        loadVideos(false);
      }
    });
    if (node) observer.current.observe(node);
  }, [loading, hasMore, debouncedSearchTerm, loadVideos]);

  useEffect(() => {
    return () => {
      isMounted.current = false;
      if (abortControllerRef.current) abortControllerRef.current.abort();
      if (observer.current) observer.current.disconnect();
      if (navigationRafRef.current) cancelAnimationFrame(navigationRafRef.current);
    };
  }, []);

  // --- HANDLERS ---
  const handleRemoveVideo = useCallback((videoId) => {
    setVideos(prev => prev.filter(v => v.id !== videoId));
  }, []);

  // Search Submit Handler
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setDebouncedSearchTerm(searchTerm);
  };

  // Voice Search Handler
  const toggleVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { alert("Voice search not supported."); return; }
    if (isListening) {
      if (window.recognitionInstance) window.recognitionInstance.stop();
      setIsListening(false);
      return;
    }
    const recognition = new SpeechRecognition();
    window.recognitionInstance = recognition;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setSearchTerm(transcript);
      setDebouncedSearchTerm(transcript);
    };
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.start();
  };

  // --- SAFE NAVIGATION HELPER ---
  const safeNavigate = useCallback((path) => {
    // FIX 2: Improved navigation logic to prevent race conditions
    if (location.pathname === path && !location.search && !location.hash) {
      return;
    }

    // Cancel any pending navigation animation frame to prevent stacking
    if (navigationRafRef.current) {
      cancelAnimationFrame(navigationRafRef.current);
    }

    navigationRafRef.current = window.requestAnimationFrame(() => {
      try {
        navigate(path);
      } catch (err) {
        // Silently ignore DOMExceptions caused by rapid history changes
        if (err instanceof DOMException) return;
        console.error("Navigation error:", err);
      }
    });
  }, [navigate, location]);

  // Tab/Category Click Handler
  const handleFilterClick = (cat) => {
    setActiveFilter(cat);
    setSearchTerm(''); 
    setDebouncedSearchTerm('');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Use safeNavigate
    if (location.pathname !== '/') {
      safeNavigate('/');
    }
  };

  // Navigation Click Handler (Sidebar + Mobile)
  const handleNavClick = (item) => {
    // Close mobile sidebar if open
    if (isMobileSidebarOpen) setIsMobileSidebarOpen(false);

    const targetPath = item.path || '/'; 

    // Update State for filters
    if (item.filter) {
      setActiveFilter(item.filter);
      setSearchTerm('');
      setDebouncedSearchTerm('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Use safeNavigate
    if (location.pathname !== targetPath) {
      safeNavigate(targetPath);
    }
  };

  // --- CONFIG ---
  const mainNav = useMemo(() => [
    { name: 'Home', icon: Home, path: '/', filter: 'Recommended' },
    { name: 'Shorts', icon: Flame, path: '/shorts', filter: 'Shorts' },
    { name: 'Livestreams', icon: Radio, path: '/lives', filter: 'Live' },
    { name: 'Music', icon: Music, path: '/music', filter: 'Music' },
    { type: 'divider' },
    { name: 'Library', icon: History, path: '/library' },
    { name: 'History', icon: Clock, path: '/history' },
  ], []);

  const categoryTabs = useMemo(() => [
    'All', 'Recommended', 'Gaming', 'Music', 'Live', 'News', 'Sports', 'Podcasts', 'Education', 'Tech', 'Shopping'
  ], []);

  const isMobileNavActive = (filter) => activeFilter === filter;

  return (
    <div className="app-container">
      <div className={`sidebar-overlay ${isMobileSidebarOpen ? 'visible' : ''}`} onClick={() => setIsMobileSidebarOpen(false)}></div>

      <aside className={`sidebar ${isSidebarCollapsed ? 'collapsed' : ''} ${isMobileSidebarOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header" onClick={() => handleNavClick({ path: '/', filter: 'Recommended' })}>
          <div className="logo">
            <div className="logo-icon"><PlayCircle className="text-[var(--bg-primary)]" size={20} /></div>
            <span className="logo-text">MintZa</span>
          </div>
        </div>
        <button className="collapse-btn" onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} aria-label="Toggle Sidebar">
          <ChevronLeft size={14} />
        </button>
        <div className="nav-section">
          <div className="nav-list">
            {mainNav.map((item, idx) => {
              if (item.type === 'divider') return <div key={idx} className="nav-section-title" style={{ marginTop: '12px' }}>Library</div>;
              const isActive = activeFilter === item.filter || (item.name === 'Home' && activeFilter === 'Recommended');
              return (
                <div key={item.name} onClick={() => handleNavClick(item)} className={`nav-item ${isActive ? 'active' : ''}`} title={item.name} role="button">
                  <div className="nav-icon"><item.icon size={22} /></div>
                  <span>{item.name}</span>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      <main className="main-wrapper">
        <header className="top-bar">
          <div className="header-left">
            <button className="menu-toggle" onClick={() => setIsMobileSidebarOpen(true)} aria-label="Menu"><Menu size={24} /></button>
            <div className="search-container">
              <form onSubmit={handleSearchSubmit} className="search-bar">
                <div className="pl-4 flex items-center pointer-events-none"><Search size={18} className="text-[var(--text-muted)]" /></div>
                <input
                  type="text"
                  placeholder="Search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
                {searchTerm && (
                  <button type="button" onClick={() => { setSearchTerm(''); setDebouncedSearchTerm(''); }} className="clear-btn" aria-label="Clear Search">
                    <X size={18} />
                  </button>
                )}
                <button type="submit" className="search-btn" aria-label="Search"><Search size={18} /></button>
              </form>
              <button type="button" onClick={toggleVoiceSearch} className={`mic-btn ${isListening ? 'listening' : ''}`} aria-label="Voice Search">
                <Mic size={20} />
              </button>
            </div>
          </div>
          <div className="header-right">
            <button className="icon-btn" aria-label="Notifications" onClick={() => safeNavigate('/notifications')}>
              <Bell size={20} /><span className="notification-count">3</span>
            </button>
            {currentUser ? (
              <button onClick={() => safeNavigate('/profile')} className="user-avatar" title="My Profile" aria-label="My Profile">
                <img src={currentUser.avatar} alt="Profile" />
              </button>
            ) : (
              <button onClick={() => safeNavigate('/login')} className="icon-btn"><User size={20} /></button>
            )}
          </div>
        </header>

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

        <div className="content-area">
          {users.length > 0 && (
            <div className="mb-6 user-results-section">
              <h3 className="user-results-title"><Users size={16} className="text-[var(--accent-color)]" /> Matching Accounts</h3>
              <div className="user-results-list">
                {users.map(user => <UserCardItem key={user.id} user={user} onClick={(id) => safeNavigate(`/viewprofile/${id}`)} />)}
              </div>
            </div>
          )}

          {!debouncedSearchTerm && !loading && activeFilter === 'Recommended' && videos.length > 0 && (
            <div className="promoted-banner" onClick={() => safeNavigate('/premium')}>
              <div className="promoted-banner-bg"></div>
              <div className="promoted-banner-content">
                <div className="promoted-badge"><Star size={10} fill="white" /> Sponsored</div>
                <h2 className="promoted-title">Upgrade to MintZa Pro</h2>
                <p className="promoted-desc">Exclusive badges, 4K streaming, and no ads.</p>
              </div>
            </div>
          )}

          <div className="video-grid">
            {loading && videos.length === 0 ? (
              Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={`skel-${i}`} />)
            ) : videos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)]">
                <Video size={48} className="mb-4 opacity-30" />
                <p>No results found for "{debouncedSearchTerm}".</p>
              </div>
            ) : (
              videos.map((video, index) => {
                if (videos.length === index + 1) {
                  return (
                    <div ref={lastVideoRef} key={video.id} style={{ width: '100%' }}>
                      <VideoCardItem video={video} onClick={handleVideoClick => safeNavigate(`/watch/${handleVideoClick.id}`)} onUserClick={(id) => safeNavigate(`/viewprofile/${id}`)} onRemoveVideo={handleRemoveVideo} />
                    </div>
                  );
                }
                return (
                  <VideoCardItem
                    key={video.id}
                    video={video}
                    onClick={(v) => safeNavigate(`/watch/${v.id}`)}
                    onUserClick={(id) => safeNavigate(`/viewprofile/${id}`)}
                    onRemoveVideo={handleRemoveVideo}
                  />
                );
              })
            )}
          </div>
          {loading && videos.length > 0 && <div className="flex justify-center py-4"><div className="spinner"></div></div>}
          <div className="h-20 sm:h-0"></div>
        </div>

        <nav className="mobile-nav">
          <div className="mobile-nav-inner">
            <div className={`mobile-nav-item ${isMobileNavActive('Recommended') ? 'active' : ''}`} onClick={() => { safeNavigate('/'); setActiveFilter('Recommended'); }}>
              <Home size={24} /><span>Home</span>
            </div>
            <div className={`mobile-nav-item ${isMobileNavActive('Shorts') ? 'active' : ''}`} onClick={() => { safeNavigate('/'); setActiveFilter('Shorts'); }}>
              <Flame size={24} /><span>Shorts</span>
            </div>
            <div className="mobile-nav-item mobile-nav-item-upload" onClick={() => safeNavigate('/upload')}>
              <div className="upload-btn-floater"><Upload size={24} /></div>
              <span className="upload-label">Upload</span>
            </div>
            <div className={`mobile-nav-item ${isMobileNavActive('Profile') ? 'active' : ''}`} onClick={() => safeNavigate('/profile')}>
              <Users size={24} /><span>Profile</span>
            </div>
          </div>
        </nav>
      </main>
    </div>
  );
};

export default MintZaHome;
