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
    if (signal?.aborted) return { data: [] };

    try {
      const params = new URLSearchParams();
      if (query) params.append('q', query);
      else params.append('filter', category);
      params.append('page', page);
      params.append('limit', 10);

      const res = await fetch(`${BACKEND}/api/videos?${params.toString()}`, { signal });

      if (!res.ok) throw new Error('API Error');
      return res.json();
    } catch (error) {
      if (error.name === 'AbortError' || signal?.aborted || (error instanceof DOMException && error.code === DOMException.ABORT_ERR)) {
        return { data: [] };
      }
      console.error("API Error fetching videos:", error);
      return { data: [] }; // Fail gracefully
    }
  },

  searchUsers: async (query, signal) => {
    if (signal?.aborted) return { users: [] };
    try {
      const res = await fetch(`${BACKEND}/api/search?q=${encodeURIComponent(query)}`, { signal });
      if (!res.ok) throw new Error('Search failed');
      return res.json();
    } catch (e) {
      if (e.name === 'AbortError' || signal?.aborted) return { users: [] };
      console.error("Search Error:", e);
      return { users: [] };
    }
  },

  getCurrentUser: async () => {
  try {
    const res = await fetch(`${BACKEND}/api/users/me`, {
      credentials: 'include'
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Auth failed: ${res.status} ${text}`);
    }

    return await res.json();
  } catch (e) {
    console.error("Auth Error:", e);
    return null;
  }
},

  hideVideo: async (videoId) => {
    try {
      await fetch(`${BACKEND}/api/videos/${videoId}/hide`, { method: 'POST' });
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
    // console.log(`[Prefetch] Loading data for /watch/${videoId}`);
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
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    };
    if (showMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [showMenu]);

  const handleMouseEnter = () => apiService.prefetchVideo(video.id);

  const handleMenuAction = async (action, e) => {
    if(e) e.stopPropagation();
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
    <div 
      className="video-card stagger-item" 
      onClick={(e) => {
        if (e.target.closest('.video-menu-container')) return;
        onClick(video);
      }} 
      onMouseEnter={handleMouseEnter}
    >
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
        {/* Avatar as Button for Accessibility & Clickability */}
        <button 
          className="channel-avatar" 
          onClick={(e) => { e.stopPropagation(); onUserClick(video.userId); }}
          aria-label={`Go to ${video.username}'s profile`}
          type="button"
        >
          <img src={video.avatar} alt={video.username} />
        </button>
        <div className="video-info">
          <h3 className="video-title">{video.title}</h3>
          <div 
            className="channel-name" 
            onClick={(e) => { e.stopPropagation(); onUserClick(video.userId); }}
            style={{ cursor: 'pointer' }}
          >
            <span>{video.username}</span>
          </div>
          <div className="video-stats">{video.views} views • {timeAgo}</div>
        </div>
        <div className="video-menu-container" ref={menuRef} style={{ position: 'relative', alignSelf: 'flex-start', zIndex: 10 }}>
          <button 
            className="icon-btn" 
            onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }} 
            aria-label="Options"
            type="button"
          >
            <MoreHorizontal size={18} />
          </button>
          {showMenu && (
            <div className="video-dropdown-menu">
              <button className="video-menu-item" onClick={(e) => handleMenuAction('dont_see', e)} type="button">
                <EyeOff size={14} /> Don't see
              </button>
              <button className="video-menu-item danger" onClick={(e) => handleMenuAction('block', e)} type="button">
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
  <button 
    className="user-card-item" 
    onClick={() => onClick(user.id)} 
    type="button"
  >
    <div className="channel-avatar user-card-avatar"><img src={user.avatar} alt={user.username} /></div>
    <div className="video-info">
      <h4 className="video-title user-card-title">{user.username}</h4>
      <p className="video-stats user-card-handle">{user.handle}</p>
    </div>
  </button>
);

// --- MAIN COMPONENT ---
const MintZaHome = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // --- STATE ---
  const [videos, setVideos] = useState([]);
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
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
  const searchInputRef = useRef(null); // Added Ref for focus logic
  const abortControllerRef = useRef(null);
  const observer = useRef();
  const isMounted = useRef(true);
  const isLoadingRef = useRef(false);
  const pageRef = useRef(1);

  // --- AUTH ---
  useEffect(() => {
    isMounted.current = true;
    const initAuth = async () => {
      const userData = await apiService.getCurrentUser();
      if (isMounted.current) {
        if (userData?.data) setCurrentUser(userData.data);
        else setCurrentUser(null);
      }
    };
    initAuth();
    return () => { isMounted.current = false; };
  }, []);

  // --- DEBOUNCE ---
  useEffect(() => {
    const handler = setTimeout(() => {
      if (isMounted.current) setDebouncedSearchTerm(searchTerm);
    }, 500);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // --- CORE DATA LOADING ---
  const loadVideos = useCallback(async (reset = false) => {
    if (isLoadingRef.current) return;

    if (reset) {
      pageRef.current = 1;
      setVideos([]);
      setUsers([]);
      setHasMore(true);
    }

    isLoadingRef.current = true;
    setLoading(true);

    if (abortControllerRef.current) {
      try {
        abortControllerRef.current.abort();
      } catch (e) { /* ignore */ }
    }
    abortControllerRef.current = new AbortController();

    const currentPage = pageRef.current;

    try {
      const isSearch = !!debouncedSearchTerm;

      if (isSearch) {
        const [videosRes, usersRes] = await Promise.all([
          apiService.getVideos(1, 'Recommended', debouncedSearchTerm, abortControllerRef.current.signal),
          apiService.searchUsers(debouncedSearchTerm, abortControllerRef.current.signal)
        ]);
        
        if (isMounted.current) {
          if (videosRes?.data) setVideos(videosRes.data);
          if (usersRes?.users) setUsers(usersRes.users);
          setHasMore(false);
        }
      } else {
        const data = await apiService.getVideos(currentPage, activeFilter, '', abortControllerRef.current.signal);
        if (isMounted.current) {
          if (data?.data?.length > 0) {
            setVideos(prev => reset ? data.data : [...prev, ...data.data]);
            pageRef.current = currentPage + 1;
          } else {
            setHasMore(false);
          }
        }
      }
    } catch (error) {
      if (error.name !== 'AbortError' && error.code !== DOMException.ABORT_ERR && isMounted.current) {
        console.error("Fetch error:", error);
      }
    } finally {
      if (isMounted.current) {
        isLoadingRef.current = false;
        setLoading(false);
      }
    }
  }, [debouncedSearchTerm, activeFilter]);

  useEffect(() => {
    loadVideos(true);
  }, [debouncedSearchTerm, activeFilter, loadVideos]);

  // --- INFINITE SCROLL ---
  const lastVideoRef = useCallback(node => {
    if (loading || !hasMore || debouncedSearchTerm) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        loadVideos(false);
      }
    }, { rootMargin: '200px' });
    if (node) observer.current.observe(node);
  }, [loading, hasMore, debouncedSearchTerm, loadVideos]);

  useEffect(() => {
    return () => {
      isMounted.current = false;
      if (abortControllerRef.current) {
        try { abortControllerRef.current.abort(); } catch(e){}
      }
      if (observer.current) observer.current.disconnect();
    };
  }, []);

  // --- HANDLERS ---
  const handleRemoveVideo = useCallback((videoId) => {
    setVideos(prev => prev.filter(v => v.id !== videoId));
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setDebouncedSearchTerm(searchTerm);
  };

  const toggleVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { alert("Voice search not supported in this browser."); return; }
    
    if (isListening) {
      if (window.recognitionInstance) {
        try { window.recognitionInstance.stop(); } catch(e){}
      }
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
    recognition.onend = () => {
  setIsListening(false);
  window.recognitionInstance = null;
};
    
    try {
      recognition.start();
    } catch (e) {
      console.error(e);
      setIsListening(false);
    }
  };

  const handleNavigate = useCallback((path, filter = null) => {
    if (location.pathname === path && location.search === '' && !filter) return;
    
    if (filter) {
      setActiveFilter(filter);
      setSearchTerm('');
      setDebouncedSearchTerm('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    if (location.pathname !== path) {
      navigate(path);
    } else if (filter) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    
    if (isMobileSidebarOpen) setIsMobileSidebarOpen(false);
  }, [navigate, location, isMobileSidebarOpen]);

const handleFilterClick = useCallback((cat) => {
  if (cat === activeFilter) return;

  setActiveFilter(cat);
  setSearchTerm("");
  setDebouncedSearchTerm("");
  pageRef.current = 1;

  window.scrollTo({ top: 0, behavior: "smooth" });
}, [activeFilter]);

  const handleNavClick = useCallback((item) => {
  if (item.filter) {
    setActiveFilter(item.filter);
    setSearchTerm("");
    setDebouncedSearchTerm("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (item.path) {
    navigate(item.path);
  }

  if (isMobileSidebarOpen) setIsMobileSidebarOpen(false);
}, [navigate, isMobileSidebarOpen]);

  const handleVideoClick = useCallback((video) => {
    navigate(`/watch/${video.id}`);
  }, [navigate]);

  const handleUserClick = useCallback((userId) => {
    navigate(`/viewprofile/${userId}`);
  }, [navigate]);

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

  return (
    <div className="app-container">
      {/* Ensure z-index is high enough */}
      <div 
        className={`sidebar-overlay ${isMobileSidebarOpen ? 'visible' : ''}`} 
        onClick={() => setIsMobileSidebarOpen(false)}
        style={{ zIndex: 1000 }} 
      ></div>

      <aside className={`sidebar ${isSidebarCollapsed ? 'collapsed' : ''} ${isMobileSidebarOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header" onClick={() => handleNavClick({ path: '/', filter: 'Recommended' })}>
          <div className="logo">
            <div className="logo-icon"><PlayCircle className="text-current" size={20} /></div>
            <span className="logo-text">MintZa</span>
          </div>
        </div>
        
        <button 
          className="collapse-btn" 
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} 
          type="button"
          aria-label="Toggle Sidebar"
        >
          <ChevronLeft 
            size={14} 
            className={`transition-transform ${isSidebarCollapsed ? 'rotate-180' : ''}`} 
          />
        </button>

        <div className="nav-section">
          <div className="nav-list">
            {mainNav.map((item, idx) => {
              if (item.type === 'divider') return <div key={idx} className="nav-section-title" style={{ marginTop: '12px' }}>Library</div>;
              const isActive = activeFilter === item.filter || (item.name === 'Home' && activeFilter === 'Recommended');
              return (
                <button 
                  key={item.name} 
                  onClick={() => handleNavClick(item)} 
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      handleNavClick(item);
                    }
                  }}
                  className={`nav-item ${isActive ? 'active' : ''}`} 
                  title={item.name} 
                  type="button"
                >
                  <div className="nav-icon"><item.icon size={22} /></div>
                  <span>{item.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      <main className="main-wrapper">
        <header className="top-bar">
          <div className="header-left">
            <button 
              className="menu-toggle" 
              onClick={() => setIsMobileSidebarOpen(true)} 
              aria-label="Menu"
              type="button"
            >
              <Menu size={24} />
            </button>
            <div className="search-container">
              <form onSubmit={handleSearchSubmit} className="search-bar">
                <div className="pl-4 flex items-center pointer-events-none">
                  <Search size={18} className="text-[var(--text-muted)]" />
                </div>
                <input
                  ref={searchInputRef} // Added Ref
                  type="text"
                  placeholder="Search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
                {searchTerm && (
                  <button 
                    type="button"
                    onClick={() => {
                      setSearchTerm('');
                      setDebouncedSearchTerm('');
                      searchInputRef.current?.focus(); // Focus via Ref
                    }} 
                    className="clear-btn" 
                    aria-label="Clear Search"
                  >
                    <X size={18} />
                  </button>
                )}
                <button 
                  type="submit" 
                  className="search-btn" 
                  aria-label="Search"
                >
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
              className="icon-btn" 
              aria-label="Notifications" 
              onClick={() => navigate('/notifications')}
              type="button"
            >
              <Bell size={20} /><span className="notification-count">3</span>
            </button>
            {currentUser ? (
              <button 
                onClick={() => navigate('/profile')} 
                className="user-avatar" 
                title="My Profile" 
                aria-label="My Profile"
                type="button"
              >
                <img src={currentUser.avatar} alt="Profile" />
              </button>
            ) : (
              <button 
                onClick={() => navigate('/login')} 
                className="icon-btn"
                type="button"
              >
                <User size={20} />
              </button>
            )}
          </div>
        </header>

        <div className="categories-bar">
          {categoryTabs.map((cat) => (
            <button
              key={cat}
              onClick={() => handleFilterClick(cat)}
              // Removed disabled={loading} so users can always switch filters
              className={`category-chip ${(activeFilter === cat || (cat === 'All' && activeFilter === 'Recommended')) ? 'active' : ''}`}
              type="button"
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="content-area">
          {users.length > 0 && (
            <div className="mb-6 user-results-section">
              <h3 className="user-results-title">
                <Users size={16} className="text-[var(--accent-color)]" /> Matching Accounts
              </h3>
              <div className="user-results-list">
                {users.map(user => <UserCardItem key={user.id} user={user} onClick={handleUserClick} />)}
              </div>
            </div>
          )}

          {!debouncedSearchTerm && !loading && activeFilter === 'Recommended' && videos.length > 0 && (
            <div className="promoted-banner" onClick={() => navigate('/premium')}>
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
                      <VideoCardItem
                        video={video}
                        onClick={handleVideoClick}
                        onUserClick={handleUserClick}
                        onRemoveVideo={handleRemoveVideo}
                      />
                    </div>
                  );
                }
                return (
                  <VideoCardItem
                    key={video.id}
                    video={video}
                    onClick={handleVideoClick}
                    onUserClick={handleUserClick}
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
            <button
              type="button"
              className={`mobile-nav-item ${activeFilter === 'Recommended' ? 'active' : ''}`} 
              onClick={() => handleNavigate('/', 'Recommended')}
            >
              <Home size={24} /><span>Home</span>
            </button>
            <button
              type="button"
              className={`mobile-nav-item ${activeFilter === 'Shorts' ? 'active' : ''}`} 
              onClick={() => handleNavigate('/', 'Shorts')}
            >
              <Flame size={24} /><span>Shorts</span>
            </button>
            <button
              type="button"
              className="mobile-nav-item mobile-nav-item-upload" 
              onClick={() => navigate('/upload')}
            >
              <div className="upload-btn-floater"><Upload size={24} /></div>
              <span className="upload-label">Upload</span>
            </button>
            <button
              type="button"
              className={`mobile-nav-item ${location.pathname === '/profile' ? 'active' : ''}`} 
              onClick={() => navigate('/profile')}
            >
              <Users size={24} /><span>Profile</span>
            </button>
          </div>
        </nav>
      </main>
    </div>
  );
};

export default MintZaHome;
