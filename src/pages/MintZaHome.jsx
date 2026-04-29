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

// --- MOCK DATA (FALLBACK) ---
const MOCK_USER = {
  id: 'u_mock',
  username: 'Demo User',
  handle: '@demouser',
  avatar: 'https://ui-avatars.com/api/?name=Demo+User&background=0D8ABC&color=fff',
  data: { id: 'u_mock', username: 'Demo User', avatar: 'https://ui-avatars.com/api/?name=Demo+User&background=0D8ABC&color=fff' }
};

const generateMockVideos = (count, startId = 1, category = 'Recommended') => {
  const categories = ['Gaming', 'Music', 'Tech', 'Vlog', 'News'];
  const selectedCategory = categories.includes(category) ? category : 'General';
  
  return Array.from({ length: count }).map((_, i) => ({
    id: `mock_${startId + i}`,
    title: `${category === 'Recommended' ? 'Trending' : category} Video: Backend Disconnected (Part ${startId + i})`,
    username: `Mock User ${startId + i}`,
    userId: `u_${startId + i}`,
    avatar: `https://ui-avatars.com/api/?name=User+${startId + i}&background=random`,
    thumbnail_url: `https://picsum.photos/seed/${startId + i}${category}/640/360.jpg`,
    views: `${Math.floor(Math.random() * 100) + 1}K`,
    duration: `${Math.floor(Math.random() * 10) + 2}:${Math.floor(Math.random() * 50) + 10}`,
    created_at: new Date(Date.now() - Math.random() * 10000000000).toISOString(),
    is_live: category === 'Live' ? true : Math.random() > 0.9
  }));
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

      // If caller provided a signal, also listen for it
      if (signal) {
        signal.addEventListener('abort', () => controller.abort());
      }

      const res = await fetch(`${BACKEND}/videos?${params.toString()}`, { 
        signal: controller.signal 
      });
      clearTimeout(timeoutId);

      if (!res.ok) throw new Error('API Error');
      return res.json();
    } catch (error) {
      // FIX: Check for AbortError specifically to prevent logging intentional cancellations
      if (error.name === 'AbortError' || (error instanceof DOMException && error.name === 'AbortError')) {
        throw error; 
      }
      console.warn(`[API Fallback] Backend unavailable for category: ${category}`);
      await new Promise(r => setTimeout(r, 300)); 
      const mockData = generateMockVideos(10, (page - 1) * 10, category);
      const filtered = query 
        ? mockData.filter(v => v.title.toLowerCase().includes(query.toLowerCase())) 
        : mockData;
      return { data: filtered };
    }
  },

  searchUsers: async (query, signal) => {
    try {
      const res = await fetch(`${BACKEND}/search?q=${encodeURIComponent(query)}`, { signal });
      if (!res.ok) throw new Error('Search failed');
      return res.json();
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      console.warn("[API Fallback] Search failed. Returning mock users.");
      return { 
        users: [
          { id: 'u1', username: 'Mock Singer', handle: '@singer', avatar: 'https://ui-avatars.com/api/?name=Singer&background=random' },
          { id: 'u2', username: 'Mock Gamer', handle: '@gamer', avatar: 'https://ui-avatars.com/api/?name=Gamer&background=random' }
        ] 
      };
    }
  },

  getCurrentUser: async () => {
    try {
      const res = await fetch(`${BACKEND}/users/me`);
      if (!res.ok) throw new Error('Not logged in');
      return res.json();
    } catch (e) {
      console.warn("[API Fallback] Auth check failed. Using demo user.");
      return MOCK_USER;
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
    if (showMenu) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showMenu]);

  const handleMouseEnter = () => {
    apiService.prefetchVideo(video.id);
  };

  const handleMenuAction = async (action) => {
    setShowMenu(false);
    
    if (action === 'dont_see' || action === 'block') {
      onRemoveVideo(video.id);
      try {
        if (action === 'dont_see') await apiService.hideVideo(video.id);
        else if (action === 'block') await apiService.blockUser(video.userId);
      } catch (error) {
        console.error("Action failed:", error);
      }
    } else if (action === 'download') {
       window.open(video.thumbnail_url, '_blank'); 
    }
  };

  return (
    <div 
      className="video-card stagger-item" 
      onClick={() => onClick(video)}
      onMouseEnter={handleMouseEnter} 
    >
      <div className="thumbnail-wrapper">
        <img
          src={video.thumbnail_url}
          alt={video.title}
          loading="lazy"
          className="thumbnail-img"
          onError={(e) => { e.target.src = 'https://picsum.photos/seed/error/640/360.jpg'; }}
        />
        <div className="thumbnail-overlay">
          <div className="play-overlay-btn">
            <PlayCircle size={28} />
          </div>
        </div>
        {video.is_live ? (
          <div className="live-badge">
            <span className="live-dot"></span> LIVE
          </div>
        ) : (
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
          <img src={video.avatar} alt={video.username} />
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
    <div className="channel-avatar user-card-avatar">
      <img src={user.avatar} alt={user.username} />
    </div>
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
  
  const pageRef = useRef(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  
  const [activeFilter, setActiveFilter] = useState("Recommended");
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [isListening, setIsListening] = useState(false);

  // UI State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Refs for request cancellation and deduplication
  const abortControllerRef = useRef(null);
  const loadingRef = useRef(false);           
  const fetchIdRef = useRef(0);               
  const observerRef = useRef(null);           
  const isInitialMount = useRef(true);        
  // FIX: Track mounted status to prevent state updates on unmounted component
  const isMounted = useRef(true);

  // --- AUTH ---
  useEffect(() => {
    const initAuth = async () => {
      const userData = await apiService.getCurrentUser();
      if (userData?.data) setCurrentUser(userData.data);
      else setCurrentUser(MOCK_USER.data);
    };
    initAuth();
  }, []);

  // --- DEBOUNCE SEARCH ---
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // ─────────────────────────────────────────────────
  // FIX: Centralised loadVideos with proper cancellation & unmount checks
  // ─────────────────────────────────────────────────
  const loadVideos = useCallback(async (reset = false) => {
    // Synchronous guard
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);

    // Cancel any in-flight request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    // Stamp this request
    const thisFetchId = ++fetchIdRef.current;

    if (reset) {
      pageRef.current = 1;
      setVideos([]);
      setUsers([]);
      setHasMore(true);
    }

    const currentPage = pageRef.current;
    const currentSearch = debouncedSearchTerm;
    const currentFilter = activeFilter;

    try {
      const isSearch = !!currentSearch;

      if (isSearch) {
        const [videosRes, usersRes] = await Promise.all([
          apiService.getVideos(1, 'Recommended', currentSearch, controller.signal),
          apiService.searchUsers(currentSearch, controller.signal)
        ]);

        // Discard if superseded or unmounted
        if (thisFetchId !== fetchIdRef.current || !isMounted.current) return;

        if (videosRes?.data) setVideos(videosRes.data);
        if (usersRes?.users) setUsers(usersRes.users);
        setHasMore(false);
      } else {
        const data = await apiService.getVideos(currentPage, currentFilter, '', controller.signal);

        // Discard if superseded or unmounted
        if (thisFetchId !== fetchIdRef.current || !isMounted.current) return;

        if (data?.data?.length > 0) {
          setVideos(prev => reset ? data.data : [...prev, ...data.data]);
          pageRef.current = currentPage + 1;
        } else {
          setHasMore(false);
        }
      }
    } catch (error) {
      // FIX: Better AbortError detection
      if (error.name === 'AbortError' || (error instanceof DOMException && error.name === 'AbortError')) {
        return; 
      }
      
      // Only log and handle if this is still the active request and component is mounted
      if (thisFetchId === fetchIdRef.current && isMounted.current) {
        console.error("Fetch error:", error);
      }
    } finally {
      // FIX: Check isMounted before updating state
      if (thisFetchId === fetchIdRef.current && isMounted.current) {
        setLoading(false);
      }
      loadingRef.current = false;
    }
  }, [debouncedSearchTerm, activeFilter]);

  // Single effect for data loading
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      loadVideos(true);
    } else {
      loadVideos(true);
    }
  }, [debouncedSearchTerm, activeFilter, loadVideos]);

  // --- INFINITE SCROLL ---
  const lastVideoRef = useCallback(node => {
    if (loadingRef.current) return;
    if (observerRef.current) observerRef.current.disconnect();

    observerRef.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore && !debouncedSearchTerm) {
        loadVideos(false);
      }
    }, { threshold: 0.1 });

    if (node) observerRef.current.observe(node);
  }, [hasMore, debouncedSearchTerm, loadVideos]);

  // Cleanup observer and set unmounted flag
  useEffect(() => {
    return () => {
      isMounted.current = false;
      if (observerRef.current) observerRef.current.disconnect();
      if (abortControllerRef.current) abortControllerRef.current.abort();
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
    if (!SpeechRecognition) {
      alert("Voice search not supported.");
      return;
    }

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

  const handleFilterClick = (cat) => {
    setActiveFilter(cat);
    setSearchTerm(''); 
    setDebouncedSearchTerm('');
    navigate('/');
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setDebouncedSearchTerm('');
  };

  const handleVideoClick = (video) => {
    navigate(`/watch/${video.id}`);
  };

  const handleNavClick = (item) => {
    if (item.filter) {
      setActiveFilter(item.filter);
      setSearchTerm('');
      setDebouncedSearchTerm('');
      navigate('/');
    } else {
      navigate(item.path);
    }
    if (isMobileSidebarOpen) setIsMobileSidebarOpen(false);
  };

  // --- NAVIGATION CONFIG ---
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

  const isMobileNavActive = (path, filter) => {
    if (location.pathname === path) return true;
    if (filter && activeFilter === filter && location.pathname === '/') return true;
    return false;
  };

  return (
    <div className="app-container">

      <div
        className={`sidebar-overlay ${isMobileSidebarOpen ? 'visible' : ''}`}
        onClick={() => setIsMobileSidebarOpen(false)}
      ></div>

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
                    <item.icon size={22} />
                  </div>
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
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
                {searchTerm && (
                  <button 
                    type="button" 
                    onClick={handleClearSearch}
                    className="clear-btn"
                    aria-label="Clear Search"
                  >
                    <X size={18} />
                  </button>
                )}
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
              <span className="notification-count">3</span>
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
              <button onClick={() => navigate('/login')} className="icon-btn">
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
              className={`category-chip ${(activeFilter === cat || (cat === 'All' && activeFilter === 'Recommended')) ? 'active' : ''}`}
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
                {users.map(user => (
                  <UserCardItem key={user.id} user={user} onClick={(id) => navigate(`/viewprofile/${id}`)} />
                ))}
              </div>
            </div>
          )}

          {!debouncedSearchTerm && !loading && activeFilter === 'Recommended' && videos.length > 0 && (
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
                        onUserClick={(id) => navigate(`/viewprofile/${id}`)}
                        onRemoveVideo={handleRemoveVideo}
                      />
                    </div>
                  );
                } else {
                  return (
                    <VideoCardItem
                      key={video.id}
                      video={video}
                      onClick={handleVideoClick}
                      onUserClick={(id) => navigate(`/viewprofile/${id}`)}
                      onRemoveVideo={handleRemoveVideo}
                    />
                  );
                }
              })
            )}
          </div>

          {loading && videos.length > 0 && (
             <div className="flex justify-center py-4">
               <div className="spinner"></div>
             </div>
          )}

          <div className="h-20 sm:h-0"></div>
        </div>

        <nav className="mobile-nav">
          <div className="mobile-nav-inner">
            <div 
              className={`mobile-nav-item ${isMobileNavActive('/', 'Recommended') ? 'active' : ''}`} 
              onClick={() => { navigate('/'); setActiveFilter('Recommended'); }}
            >
              <Home size={24} />
              <span>Home</span>
            </div>
            
            <div 
              className={`mobile-nav-item ${isMobileNavActive('/shorts') ? 'active' : ''}`} 
              onClick={() => { navigate('/'); setActiveFilter('Shorts'); }}
            >
              <Flame size={24} />
              <span>Shorts</span>
            </div>

            <div 
              className="mobile-nav-item mobile-nav-item-upload"
              onClick={() => navigate('/upload')}
            >
              <div className="upload-btn-floater">
                 <Upload size={24} />
              </div>
              <span className="upload-label">Upload</span>
            </div>

            <div 
              className={`mobile-nav-item ${isMobileNavActive('/profile') ? 'active' : ''}`} 
              onClick={() => navigate('/profile')}
            >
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
