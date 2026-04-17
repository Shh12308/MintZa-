import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Home, PlayCircle, Radio, ShoppingBag, MessageSquare, Bell, User,
  Search, Menu, Mic, Video, MoreHorizontal, ShieldCheck,
  History, Heart, Clock, Flame, Music, Gamepad2, Flag, HelpCircle,
  ChevronLeft, Sparkles, ChevronDown, Grid3x3,
  Trophy, Settings, Upload, Star, Users, X,
  Download, EyeOff, Ban, LogOut
} from 'lucide-react';

import './MintZaHome.css';

// --- CONFIGURATION ---
const API_BASE_URL = '/api'; 

// --- SERVICES / API LAYER ---
// (In a real project, move this to services/api.js)
const apiService = {
  getVideos: async (page = 1, category = 'Recommended', query = '') => {
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    else params.append('filter', category);
    params.append('page', page);
    params.append('limit', 10); // Batch size for infinite scroll

    const res = await fetch(`${API_BASE_URL}/videos?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch videos');
    return res.json();
  },

  searchUsers: async (query) => {
    const res = await fetch(`${API_BASE_URL}/search?q=${encodeURIComponent(query)}`);
    if (!res.ok) throw new Error('Search failed');
    return res.json();
  },

  getCurrentUser: async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/users/me`);
      if (!res.ok) return null; // Auth fallback
      return res.json();
    } catch (e) {
      return null; // Auth fallback
    }
  },

  hideVideo: async (videoId) => {
    await fetch(`${API_BASE_URL}/videos/${videoId}/hide`, { method: 'POST' });
  },
  
  blockUser: async (userId) => {
    await fetch(`${API_BASE_URL}/users/${userId}/block`, { method: 'POST' });
  },

  // Mock Prefetch for Route Data
  prefetchVideo: (videoId) => {
    console.log(`[Prefetch] Loading data for /watch/${videoId}`);
    // In React Query: queryClient.prefetchQuery(['video', videoId], fetchFn)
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
  // Random widths to reduce layout shift perception
  const widthTitle = useMemo(() => `${Math.floor(Math.random() * (95 - 70 + 1) + 70)}%`, []);
  const widthMeta = useMemo(() => `${Math.floor(Math.random() * (60 - 30 + 1) + 30)}%`, []);
  
  return (
    <div className="video-card" style={{ pointerEvents: 'none' }}>
      <div className="thumbnail-wrapper skeleton-loading">
        {/* Fixed aspect ratio container to prevent CLS */}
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

  // Handle click outside to close menu
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    };
    if (showMenu) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showMenu]);

  // Preload on Hover
  const handleMouseEnter = () => {
    apiService.prefetchVideo(video.id);
  };

  const handleMenuAction = async (action) => {
    setShowMenu(false);
    
    // --- RACE CONDITION FIX (Optimistic UI) ---
    if (action === 'dont_see' || action === 'block') {
      // 1. Optimistically remove from UI
      onRemoveVideo(video.id);

      try {
        if (action === 'dont_see') {
          await apiService.hideVideo(video.id);
        } else if (action === 'block') {
          await apiService.blockUser(video.userId);
        }
        // Success: UI is already updated
      } catch (error) {
        console.error("Action failed:", error);
        alert("Action failed: Could not connect to server.");
        // In a real app, you would re-fetch or rollback here
      }
    } else if (action === 'download') {
       window.open(video.download_url || video.thumbnail_url, '_blank');
    } else if (action === 'history') {
       await fetch('/api/history', { 
         method: 'POST', 
         body: JSON.stringify({ videoId: video.id }),
         headers: { 'Content-Type': 'application/json' }
       });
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
              <button className="video-menu-item" onClick={(e) => { e.stopPropagation(); handleMenuAction('dont_see'); }}>
                <EyeOff size={14} /> Don't see
              </button>
              <button className="video-menu-item" onClick={(e) => { e.stopPropagation(); handleMenuAction('history'); }}>
                <Clock size={14} /> Add to history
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

  // --- STATE ---
  const [videos, setVideos] = useState([]);
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  
  // Infinite Scroll State
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  
  const [activeFilter, setActiveFilter] = useState("Recommended");
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [isListening, setIsListening] = useState(false);

  // UI State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const observer = useRef();

  // --- DATA FETCHING ---

  // Initial Load
  useEffect(() => {
    const initAuth = async () => {
      const userData = await apiService.getCurrentUser();
      if (userData?.data) setCurrentUser(userData.data);
    };
    initAuth();
    loadVideos(true); // Reset and load first page
  }, []);

  // Debounce Search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500); // 500ms delay
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Effect to trigger search/filter changes
  useEffect(() => {
    // Only refetch if debounced term changes OR if we are resetting filters
    // But avoid initial double fetch with the initAuth effect above if possible.
    // Simplified: We treat search/filter change as a 'reset'.
    loadVideos(true);
  }, [debouncedSearchTerm, activeFilter]);

  const loadVideos = async (reset = false) => {
    if (loading) return;
    
    if (reset) {
      setLoading(true);
      setPage(1);
      setVideos([]);
      setHasMore(true);
    } else {
      setLoading(true); // Set loading true for the spinner at bottom
    }

    try {
      const currentPage = reset ? 1 : page;
      const isSearch = !!debouncedSearchTerm;
      
      let data;
      
      if (isSearch) {
        // Search logic (combines videos/users for simplicity here)
        // Note: Infinite search is complex, usually pagination is separate. 
        // We will just load first page for search in this demo.
        const videosRes = await apiService.getVideos(1, 'Recommended', debouncedSearchTerm);
        const usersRes = await apiService.searchUsers(debouncedSearchTerm);
        
        if (videosRes?.data) setVideos(videosRes.data);
        if (usersRes?.users) setUsers(usersRes.users);
        setHasMore(false); // Search usually doesn't infinite scroll without specific backend support
      } else {
        // Infinite Scroll logic
        data = await apiService.getVideos(currentPage, activeFilter);
        
        if (data?.data?.length > 0) {
          setVideos(prev => reset ? data.data : [...prev, ...data.data]);
          setPage(prev => prev + 1);
        } else {
          setHasMore(false);
        }
      }
    } catch (error) {
      console.error("Fetch error:", error);
      // Auth fallback / generic fallback
      if (!window.location.pathname.includes('/watch')) {
         // Keep existing videos or show empty state
      }
    } finally {
      setLoading(false);
    }
  };

  // --- INFINITE SCROLL OBSERVER ---
  const lastVideoRef = useCallback(node => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();

    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        if (hasMore && !debouncedSearchTerm) {
          loadVideos(false); // Load next page
        }
      }
    });

    if (node) observer.current.observe(node);
  }, [loading, hasMore, debouncedSearchTerm]);

  // --- HANDLERS ---

  const handleRemoveVideo = useCallback((videoId) => {
    setVideos(prev => prev.filter(v => v.id !== videoId));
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
    };
    recognition.onend = () => setIsListening(false);
    recognition.onerror = (e) => {
      if (e.error === "not-allowed") {
        alert("Microphone access denied");
      } else {
        console.error("Voice Search Error:", e);
      }
      setIsListening(false);
    };

    recognition.start();
  };

  const handleFilterClick = (cat) => {
    setActiveFilter(cat);
    setSearchTerm(''); // Clear search on filter click
    setDebouncedSearchTerm('');
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    // Reset will be handled by the useEffect on debounced term
  };

  const handleVideoClick = (video) => {
    // Preload route data logic here in future with React Query
    navigate(`/watch/${video.id}`);
  };

  const handleNavClick = (item) => {
    if (item.filter) setActiveFilter(item.filter);
    navigate(item.path);
    if (isMobileSidebarOpen) setIsMobileSidebarOpen(false);
  };

  // --- NAVIGATION CONFIG ---
  const mainNav = useMemo(() => [
    { name: 'Home', icon: Home, path: '/', filter: 'Recommended' },
    { name: 'Shorts', icon: Flame, path: '/shorts' },
    { name: 'Livestreams', icon: Radio, path: '/lives' },
    { name: 'Music', icon: Music, path: '/music' },
    { name: 'Shop', icon: ShoppingBag, path: '/shop' },
    { name: 'Premium', icon: Sparkles, path: '/premium' },
    { type: 'divider' },
    { name: 'Upload', icon: Upload, path: '/upload' },
    { name: 'Profile', icon: User, path: '/profile' },
    { name: 'Messages', icon: MessageSquare, path: '/messages' },
    { name: 'Notifications', icon: Bell, path: '/notifications' },
  ], []);

  const categoryTabs = useMemo(() => [
    'All', 'Recommended', 'Gaming', 'Music', 'Live', 'News', 'Sports', 'Podcasts', 'Education', 'Tech', 'Shopping'
  ], []);

  const recognitionRef = useRef(null);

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
                  key={item.name} // Key stability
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
              <form onSubmit={(e) => { e.preventDefault(); }} className="search-bar">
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
              {/* Updated Notification Dot */}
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
                  <UserCardItem key={user.id} user={user} onClick={(id) => navigate(`/viewprofile/${id}`)} />
                ))}
              </div>
            </div>
          )}

          {/* PROMOTED BANNER */}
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

          {/* VIDEO GRID / SKELETON */}
          <div className="video-grid">
            {loading && videos.length === 0 ? (
              // Initial Loading Skeletons
              Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={`skel-${i}`} />)
            ) : videos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)]">
                <Video size={48} className="mb-4 opacity-30" />
                <p>No results found for "{debouncedSearchTerm}".</p>
              </div>
            ) : (
              // Video List with Infinite Scroll
              videos.map((video, index) => {
                // Attach ref to the last item if we have more to load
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

          {/* Loading Spinner for Pagination */}
          {loading && videos.length > 0 && (
             <div className="flex justify-center py-4">
               <div className="spinner"></div>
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
