import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Home, PlayCircle, Radio, ShoppingBag, MessageSquare, Bell, User,
  Search, Menu, Mic, Video, MoreHorizontal, ShieldCheck,
  History, Heart, Clock, Flame, Music, Gamepad2, Flag, HelpCircle,
  ChevronLeft, Sparkles, ChevronDown, Grid3x3,
  Trophy, Settings, Upload, Star, Camera, Users,
  Download, EyeOff, Ban, LogOut
} from 'lucide-react';

// --- STYLES (Injected to fix Scroll and Buttons) ---
const styles = `
  :root {
    --bg-primary: #0f0f0f;
    --bg-secondary: #1e1e1e;
    --bg-hover: #272727;
    --text-primary: #ffffff;
    --text-secondary: #aaaaaa;
    --text-muted: #717171;
    --border-color: #303030;
    --accent-color: #3ea6ff;
    --danger-color: #ff0000;
    --glass-bg: rgba(30, 30, 30, 0.95);
    --header-height: 56px;
  }

  body { margin: 0; background-color: var(--bg-primary); color: var(--text-primary); font-family: 'Roboto', sans-serif; overflow: hidden; }

  /* LAYOUT FIX: Flex container for full height */
  .app-container { display: flex; height: 100vh; width: 100vw; overflow: hidden; }

  /* SIDEBAR */
  .sidebar {
    width: 240px;
    background: var(--bg-primary);
    height: 100%;
    display: flex;
    flex-direction: column;
    border-right: 1px solid var(--border-color);
    transition: width 0.2s ease;
    position: relative;
    flex-shrink: 0;
    z-index: 20;
    overflow-y: auto; /* Allow sidebar internal scroll */
  }
  .sidebar.collapsed { width: 72px; }
  .sidebar.collapsed .logo-text, 
  .sidebar.collapsed .nav-item span,
  .sidebar.collapsed .nav-section-title { display: none; }
  .sidebar.collapsed .nav-item { justify-content: center; padding-left: 0; padding-right: 0; }
  .sidebar.collapsed .collapse-btn { transform: rotate(180deg); }
  .sidebar.collapsed .sidebar-header { padding: 12px 0; }
  
  .sidebar-header { padding: 12px 16px; display: flex; align-items: center; gap: 12px; margin-bottom: 12px; cursor: pointer; }
  .logo { display: flex; align-items: center; gap: 8px; font-weight: bold; font-size: 18px; letter-spacing: -0.5px; }
  .logo-icon { background: var(--text-primary); color: var(--bg-primary); border-radius: 6px; padding: 4px; }
  
  .collapse-btn { position: absolute; bottom: 20px; right: 16px; background: var(--bg-secondary); border-radius: 50%; padding: 4px; cursor: pointer; transition: 0.2s; border: 1px solid var(--border-color); }
  .collapse-btn:hover { background: var(--bg-hover); }

  .nav-section { padding: 0 12px; margin-bottom: 12px; }
  .nav-section-title { padding: 8px 12px; font-size: 16px; font-weight: 500; color: var(--text-primary); }
  .nav-list { display: flex; flex-direction: column; gap: 4px; }
  
  .nav-item {
    display: flex;
    align-items: center;
    padding: 10px 12px;
    border-radius: 10px;
    cursor: pointer;
    color: var(--text-primary);
    text-decoration: none;
    gap: 20px;
    transition: 0.2s;
    font-size: 14px;
  }
  .nav-item:hover { background: var(--bg-hover); }
  .nav-item.active { background: var(--bg-hover); font-weight: 600; }
  .nav-item.active .nav-icon { color: var(--text-primary); }
  .nav-icon { display: flex; align-items: center; color: var(--text-primary); min-width: 24px; }

  /* MAIN WRAPPER */
  .main-wrapper { flex: 1; display: flex; flex-direction: column; height: 100%; overflow: hidden; position: relative; width: 100%; }

  /* HEADER */
  .top-bar {
    height: var(--header-height);
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 16px;
    background: var(--bg-primary);
    z-index: 10;
  }
  .header-left, .header-right { display: flex; align-items: center; gap: 12px; }
  
  .menu-toggle { display: none; padding: 8px; border-radius: 50%; cursor: pointer; }
  .menu-toggle:hover { background: var(--bg-hover); }
  @media (max-width: 768px) { .menu-toggle { display: flex; } }

  .search-container { display: flex; align-items: center; }
  
  .search-bar {
    display: flex;
    align-items: center;
    border: 1px solid var(--border-color);
    border-radius: 40px;
    overflow: hidden;
    background: var(--bg-primary);
    margin-right: 8px;
  }
  .search-bar:focus-within { border-color: #1c62b9; margin-left: 0; }
  .search-input {
    border: none;
    background: transparent;
    color: var(--text-primary);
    padding: 8px 12px;
    width: 400px;
    font-size: 16px;
    outline: none;
  }
  .search-btn {
    background: var(--bg-hover);
    border: none;
    padding: 8px 16px;
    border-left: 1px solid var(--border-color);
    cursor: pointer;
    color: var(--text-secondary);
  }
  .search-btn:hover { color: var(--text-primary); }

  .mic-btn {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: var(--bg-secondary);
    border: none;
    color: var(--text-primary);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: 0.2s;
  }
  .mic-btn:hover { background: var(--bg-hover); }

  /* BUTTONS GENERAL */
  button { color: inherit; font-family: inherit; }
  .icon-btn {
    width: 36px; height: 36px;
    border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    background: transparent; border: none; cursor: pointer;
    color: var(--text-primary); transition: background 0.2s;
  }
  .icon-btn:hover { background: var(--bg-hover); }
  
  .user-avatar {
    width: 32px; height: 32px;
    border-radius: 50%;
    background: purple;
    color: white;
    display: flex; align-items: center; justify-content: center;
    font-size: 14px; font-weight: bold; cursor: pointer;
  }
  .notification-dot {
    position: absolute; top: 6px; right: 6px;
    width: 8px; height: 8px; background: var(--danger-color);
    border-radius: 50%; border: 2px solid var(--bg-primary);
  }

  /* CATEGORIES BAR */
  .categories-bar {
    display: flex;
    gap: 12px;
    padding: 12px 24px;
    overflow-x: auto;
    border-bottom: 1px solid var(--border-color);
    background: var(--bg-primary);
    flex-shrink: 0; /* Prevent shrinking */
    scrollbar-width: none; /* Firefox */
  }
  .categories-bar::-webkit-scrollbar { display: none; } /* Chrome/Safari */
  
  .category-chip {
    background: var(--bg-hover);
    border: none;
    padding: 6px 12px;
    border-radius: 8px;
    color: var(--text-primary);
    font-size: 14px;
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
    transition: 0.2s;
  }
  .category-chip:hover { background: #3f3f3f; }
  .category-chip.active { background: var(--text-primary); color: var(--bg-primary); }

  /* CONTENT AREA - SCROLL FIX */
  .content-area {
    flex: 1; /* Take remaining height */
    overflow-y: auto; /* Scroll vertically */
    padding: 24px;
    background: var(--bg-primary);
    position: relative;
  }

  .video-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 20px 16px;
  }

  /* VIDEO CARD */
  .video-card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    cursor: pointer;
    group: 'card';
  }
  .thumbnail-wrapper {
    position: relative;
    width: 100%;
    padding-top: 56.25%; /* 16:9 Aspect Ratio */
    border-radius: 12px;
    overflow: hidden;
    background: var(--bg-secondary);
  }
  .thumbnail-img {
    position: absolute;
    top: 0; left: 0;
    width: 100%; height: 100%;
    object-fit: cover;
    transition: transform 0.3s;
  }
  .video-card:hover .thumbnail-img { transform: scale(1.05); }
  .thumbnail-overlay {
    position: absolute; inset: 0;
    background: rgba(0,0,0,0.1);
    opacity: 0; transition: 0.2s;
    display: flex; align-items: center; justify-content: center;
  }
  .video-card:hover .thumbnail-overlay { opacity: 1; }
  .play-overlay-btn { background: rgba(0,0,0,0.6); border-radius: 50%; padding: 8px; backdrop-filter: blur(4px); }

  .duration-badge, .live-badge {
    position: absolute;
    bottom: 8px; right: 8px;
    background: rgba(0,0,0,0.8);
    color: white;
    font-size: 12px;
    font-weight: 500;
    padding: 2px 4px;
    border-radius: 4px;
  }
  .live-badge { background: var(--danger-color); display: flex; align-items: center; gap: 4px; }
  .live-dot { width: 6px; height: 6px; background: white; border-radius: 50%; animation: pulse 2s infinite; }

  .video-meta { display: flex; gap: 12px; align-items: flex-start; }
  .channel-avatar {
    width: 36px; height: 36px;
    border-radius: 50%;
    overflow: hidden;
    flex-shrink: 0;
    background: #333;
    cursor: pointer;
  }
  .channel-avatar img { width: 100%; height: 100%; object-fit: cover; }
  
  .video-info { flex: 1; }
  .video-title {
    font-size: 16px;
    font-weight: 600;
    line-height: 1.4;
    margin: 0 0 4px 0;
    color: var(--text-primary);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .channel-name {
    font-size: 14px;
    color: var(--text-secondary);
    display: flex; align-items: center; gap: 4px;
    cursor: pointer;
  }
  .channel-name:hover { color: var(--text-primary); }
  .video-stats { font-size: 14px; color: var(--text-secondary); }

  .glass-card {
    background: var(--bg-secondary);
    border: 1px solid var(--border-color);
    box-shadow: 0 4px 12px rgba(0,0,0,0.4);
  }

  /* MOBILE NAV */
  .mobile-nav {
    display: none;
    position: fixed;
    bottom: 0; left: 0; width: 100%;
    background: var(--bg-primary);
    border-top: 1px solid var(--border-color);
    z-index: 50;
    padding-bottom: env(safe-area-inset-bottom);
  }
  .mobile-nav-inner { display: flex; justify-content: space-around; align-items: center; padding: 8px 0; }
  .mobile-nav-item { display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 10px; color: var(--text-secondary); cursor: pointer; }
  .mobile-nav-item.active { color: var(--text-primary); }
  
  .sidebar-overlay {
    position: fixed; inset: 0;
    background: rgba(0,0,0,0.5); z-index: 15;
    display: none;
  }
  .sidebar-overlay.visible { display: block; }

  @media (max-width: 768px) {
    .sidebar { position: fixed; left: -240px; height: 100%; transition: 0.3s; }
    .sidebar.mobile-open { left: 0; box-shadow: 10px 0 20px rgba(0,0,0,0.5); }
    .mobile-nav { display: block; }
    .content-area { padding-bottom: 70px; padding-left: 16px; padding-right: 16px; }
    .search-input { width: 100%; }
    .search-bar { width: 100%; }
    .header-left .search-container { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 90%; }
    .header-left .menu-toggle { position: relative; z-index: 30; }
    .header-right { margin-left: auto; }
  }
  
  @keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.5; } 100% { opacity: 1; } }
  .skeleton { background: linear-gradient(90deg, var(--bg-secondary) 25%, var(--bg-hover) 50%, var(--bg-secondary) 75%); background-size: 200% 100%; animation: loading 1.5s infinite; border-radius: 4px; }
  @keyframes loading { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
`;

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
  const [isScanning, setIsScanning] = useState(false);

  // Sidebar States
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);

  const mainNav = [
    { name: 'Home', icon: Home, path: '/', filter: 'Recommended' },
    { name: 'Shorts', icon: Flame, path: '/shorts' },
    { name: 'Livestreams', icon: Radio, path: '/live' },
    { name: 'Music', icon: Music, path: '/music' },
    { name: 'Shop', icon: ShoppingBag, path: '/shop' },
    { name: 'Premium', icon: Sparkles, path: '/premium' },
    { type: 'divider' },
    { name: 'Upload', icon: Upload, path: '/upload' },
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

    // API Log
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

  const triggerFileInput = () => fileInputRef.current.click();

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setIsScanning(true);
      console.log(`[Backend] POST /api/search-by-image uploading ${file.name}`);
      setTimeout(() => {
        setIsScanning(false);
        setVideos(MOCK_VIDEOS.slice().sort(() => 0.5 - Math.random()));
      }, 2000);
    }
  };

  const handleSearchChange = (e) => setSearchTerm(e.target.value);
  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    performSearch(searchTerm);
  };

  const handleFilterClick = (cat) => {
    setActiveFilter(cat);
    setSearchTerm('');
    performSearch('');
  };

  const handleVideoClick = (video) => {
    console.log(`[Backend] GET /api/videos/${video.id}`);
    navigate(`/watch/${video.id}`);
  }
  const handleUserClick = (userId) => {
    console.log(`[Backend] GET /api/users/${userId}`);
    navigate(`/viewprofile/${userId}`);
  }

  const handleNavClick = (item) => {
    if (item.filter) setActiveFilter(item.filter);

    // Connect to backend URL implicitly via navigation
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
      // Backend Connection Logs instead of Alerts
      if (action === 'dont_see') {
        console.log(`[Backend] POST /api/videos/${video.id}/hide`);
        if (onRemoveVideo) onRemoveVideo(video.id);
      } else if (action === 'download') {
        console.log(`[Backend] POST /api/videos/${video.id}/download`);
        // Simulate download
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
              className="icon-btn" // Using global class
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(!showMenu);
              }}
            >
              <MoreHorizontal size={18} />
            </button>

            {showMenu && (
              <div className="glass-card absolute right-0 top-8 w-40 py-1 z-[50] flex flex-col shadow-lg border border-[var(--border-color)] rounded-lg">
                <button
                  onClick={() => handleMenuAction('dont_see')}
                  className="flex items-center gap-2 px-3 py-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] text-left"
                >
                  <EyeOff size={14} /> Don't see
                </button>
                <button
                  onClick={() => handleMenuAction('history')}
                  className="flex items-center gap-2 px-3 py-2 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] text-left"
                >
                  <Clock size={14} /> Add to history
                </button>
                <button
                  onClick={() => handleMenuAction('block')}
                  className="flex items-center gap-2 px-3 py-2 text-xs text-[var(--danger-color)] hover:bg-[var(--bg-hover)] text-left border-t border-[var(--border-color)] mt-1 pt-2"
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
    <>
      <style>{styles}</style>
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
              <button className="menu-toggle" onClick={() => setIsMobileSidebarOpen(true)}>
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
                  <button type="submit" className="search-btn">
                    <Search size={18} />
                  </button>
                </form>

                {/* Mic & Camera */}
                <button
                  type="button"
                  onClick={triggerFileInput}
                  className="mic-btn"
                >
                  {isScanning ? <div className="spinner w-4 h-4 border-2 border-t-transparent border-white rounded-full animate-spin"></div> : <Camera size={20} />}
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileUpload}
                />
                <button
                  type="button"
                  onClick={toggleVoiceSearch}
                  className={`mic-btn ${isListening ? 'text-[var(--danger-color)] border-[var(--danger-color)]' : ''}`}
                >
                  <Mic size={20} />
                </button>
              </div>
            </div>

            <div className="header-right">
              {/* Mobile Search Icon */}
              <button className="icon-btn sm:hidden">
                <Search size={20} />
              </button>
              <button className="icon-btn">
                <Bell size={20} />
                <span className="notification-dot"></span>
              </button>
              <button
                onClick={() => handleUserClick('current')}
                className="user-avatar"
              >
                U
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
              <div className="glass-card p-6 mb-8 flex items-center justify-between relative overflow-hidden group cursor-pointer rounded-xl">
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
              <div className="mobile-nav-item active">
                <Home size={24} />
                <span>Home</span>
              </div>
              <div className="mobile-nav-item">
                <Flame size={24} />
                <span>Shorts</span>
              </div>
              {/* Floating Upload Button */}
              <div
                className="mobile-nav-item flex-shrink-0"
                onClick={() => handleNavClick({ path: '/upload' })}
                style={{ position: 'relative' }}
              >
                <div className="bg-[var(--text-primary)] text-[var(--bg-primary)] rounded-full p-3 absolute -top-6 shadow-[var(--shadow-lg)] border-4 border-[var(--bg-primary)] z-10">
                  <Upload size={24} />
                </div>
                <span className="mt-4 text-xs">Upload</span>
              </div>
              <div className="mobile-nav-item">
                <Users size={24} />
                <span>Profile</span>
              </div>
              <div className="mobile-nav-item">
                <Bell size={24} />
                <span>Inbox</span>
              </div>
            </div>
          </nav>

        </main>
      </div>
    </>
  );
};

export default MintZaHome;
