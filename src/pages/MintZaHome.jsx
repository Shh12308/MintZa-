import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Home, PlayCircle, Radio, ShoppingBag, MessageSquare, Bell, User,
  Search, Menu, Mic, Video, MoreHorizontal, ShieldCheck,
  History, Heart, Clock, Flame, Music, Gamepad2, Flag, HelpCircle,
  ChevronLeft, Sparkles, ChevronDown, Grid3x3,
  Trophy, Settings, Upload, Star, Users, X, UserPlus,
  Download, EyeOff, Ban, LogOut, AtSign
} from 'lucide-react';
import { BACKEND } from '../utils/api';

// --- MOCK VIDEOS DATA ---
const MOCK_VIDEOS = [
  {
    id: 'mock-001',
    title: 'Building a Full Stack App in 30 Minutes',
    thumbnail_url: 'https://picsum.photos/seed/fullstack/640/360.jpg',
    duration: '28:45',
    is_live: false,
    username: 'CodeMaster',
    userId: 'user-mock-1',
    avatar: 'https://picsum.photos/seed/codemaster/80/80.jpg',
    views: '142K',
    created_at: new Date(Date.now() - 2 * 3600000).toISOString()
  },
  {
    id: 'mock-002',
    title: 'Top 10 Hidden Features in React 19',
    thumbnail_url: 'https://picsum.photos/seed/react19/640/360.jpg',
    duration: '15:22',
    is_live: false,
    username: 'DevInsider',
    userId: 'user-mock-2',
    avatar: 'https://picsum.photos/seed/devinsider/80/80.jpg',
    views: '89K',
    created_at: new Date(Date.now() - 5 * 3600000).toISOString()
  },
  {
    id: 'mock-003',
    title: 'Lofi Hip Hop Radio 🎵 Beats to Relax/Study To',
    thumbnail_url: 'https://picsum.photos/seed/lofi/640/360.jpg',
    duration: '0:00',
    is_live: true,
    username: 'LofiGirl',
    userId: 'user-mock-3',
    avatar: 'https://picsum.photos/seed/lofigirl/80/80.jpg',
    views: '24K watching',
    created_at: new Date(Date.now() - 7200000).toISOString()
  },
  {
    id: 'mock-004',
    title: 'I Survived 100 Days in Hardcore Minecraft',
    thumbnail_url: 'https://picsum.photos/seed/minecraft/640/360.jpg',
    duration: '45:10',
    is_live: false,
    username: 'GameLegend',
    userId: 'user-mock-4',
    avatar: 'https://picsum.photos/seed/gamelegend/80/80.jpg',
    views: '1.2M',
    created_at: new Date(Date.now() - 24 * 3600000).toISOString()
  },
  {
    id: 'mock-005',
    title: 'Making Perfect Sushi at Home - Beginner Guide',
    thumbnail_url: 'https://picsum.photos/seed/sushi/640/360.jpg',
    duration: '18:33',
    is_live: false,
    username: 'ChefKing',
    userId: 'user-mock-5',
    avatar: 'https://picsum.photos/seed/chefking/80/80.jpg',
    views: '567K',
    created_at: new Date(Date.now() - 48 * 3600000).toISOString()
  },
  {
    id: 'mock-006',
    title: 'Why AI Will Change Everything by 2026',
    thumbnail_url: 'https://picsum.photos/seed/aifuture/640/360.jpg',
    duration: '22:17',
    is_live: false,
    username: 'TechVision',
    userId: 'user-mock-6',
    avatar: 'https://picsum.photos/seed/techvision/80/80.jpg',
    views: '2.1M',
    created_at: new Date(Date.now() - 3 * 24 * 3600000).toISOString()
  },
  {
    id: 'mock-007',
    title: 'Morning Yoga Flow for Beginners - 20 Min',
    thumbnail_url: 'https://picsum.photos/seed/yoga/640/360.jpg',
    duration: '20:00',
    is_live: false,
    username: 'ZenLife',
    userId: 'user-mock-7',
    avatar: 'https://picsum.photos/seed/zenlife/80/80.jpg',
    views: '340K',
    created_at: new Date(Date.now() - 5 * 24 * 3600000).toISOString()
  },
  {
    id: 'mock-008',
    title: 'Epic Mountain Biking in the Alps - POV 4K',
    thumbnail_url: 'https://picsum.photos/seed/bikealps/640/360.jpg',
    duration: '12:48',
    is_live: false,
    username: 'ExtremeSports',
    userId: 'user-mock-8',
    avatar: 'https://picsum.photos/seed/extremesports/80/80.jpg',
    views: '789K',
    created_at: new Date(Date.now() - 7 * 24 * 3600000).toISOString()
  },
  {
    id: 'mock-009',
    title: 'How to Start a Podcast in 2025 - Complete Guide',
    thumbnail_url: 'https://picsum.photos/seed/podcast/640/360.jpg',
    duration: '35:21',
    is_live: false,
    username: 'PodcastPro',
    userId: 'user-mock-9',
    avatar: 'https://picsum.photos/seed/podcastpro/80/80.jpg',
    views: '125K',
    created_at: new Date(Date.now() - 10 * 24 * 3600000).toISOString()
  },
  {
    id: 'mock-010',
    title: 'Street Food Tour in Tokyo 🇯🇵 Night Edition',
    thumbnail_url: 'https://picsum.photos/seed/tokyofood/640/360.jpg',
    duration: '27:55',
    is_live: false,
    username: 'FoodExplorer',
    userId: 'user-mock-10',
    avatar: 'https://picsum.photos/seed/foodexplorer/80/80.jpg',
    views: '3.4M',
    created_at: new Date(Date.now() - 14 * 24 * 3600000).toISOString()
  },
  {
    id: 'mock-011',
    title: 'CSS Animations You Didn\'t Know Were Possible',
    thumbnail_url: 'https://picsum.photos/seed/cssanim/640/360.jpg',
    duration: '19:42',
    is_live: false,
    username: 'CSSWizard',
    userId: 'user-mock-11',
    avatar: 'https://picsum.photos/seed/csswizard/80/80.jpg',
    views: '98K',
    created_at: new Date(Date.now() - 1 * 3600000).toISOString()
  },
  {
    id: 'mock-012',
    title: 'Chill Electronic Music Mix - Deep House 2025',
    thumbnail_url: 'https://picsum.photos/seed/deephouse/640/360.jpg',
    duration: '1:02:30',
    is_live: false,
    username: 'MusicVibes',
    userId: 'user-mock-12',
    avatar: 'https://picsum.photos/seed/musicvibes/80/80.jpg',
    views: '456K',
    created_at: new Date(Date.now() - 6 * 24 * 3600000).toISOString()
  },
  {
    id: 'mock-013',
    title: 'Day in My Life as a Software Engineer in NYC',
    thumbnail_url: 'https://picsum.photos/seed/nycdev/640/360.jpg',
    duration: '14:18',
    is_live: false,
    username: 'TechLifestyle',
    userId: 'user-mock-13',
    avatar: 'https://picsum.photos/seed/techlifestyle/80/80.jpg',
    views: '672K',
    created_at: new Date(Date.now() - 4 * 24 * 3600000).toISOString()
  },
  {
    id: 'mock-014',
    title: 'GTA 6 - Everything We Know So Far',
    thumbnail_url: 'https://picsum.photos/seed/gta6/640/360.jpg',
    duration: '31:05',
    is_live: false,
    username: 'GamingNews',
    userId: 'user-mock-14',
    avatar: 'https://picsum.photos/seed/gamingnews/80/80.jpg',
    views: '5.7M',
    created_at: new Date(Date.now() - 2 * 24 * 3600000).toISOString()
  },
  {
    id: 'mock-015',
    title: '5-Minute Morning Routine That Changed My Life',
    thumbnail_url: 'https://picsum.photos/seed/morning/640/360.jpg',
    duration: '5:42',
    is_live: false,
    username: 'SelfImprove',
    userId: 'user-mock-15',
    avatar: 'https://picsum.photos/seed/selfimprove/80/80.jpg',
    views: '2.8M',
    created_at: new Date(Date.now() - 8 * 24 * 3600000).toISOString()
  },
  {
    id: 'mock-016',
    title: 'Live Coding: Building a Chat App with WebSockets',
    thumbnail_url: 'https://picsum.photos/seed/websocket/640/360.jpg',
    duration: '0:00',
    is_live: true,
    username: 'CodeLive',
    userId: 'user-mock-16',
    avatar: 'https://picsum.photos/seed/codelive/80/80.jpg',
    views: '1.2K watching',
    created_at: new Date(Date.now() - 1800000).toISOString()
  },
  {
    id: 'mock-017',
    title: 'Drone Footage: Iceland from Above - 8K',
    thumbnail_url: 'https://picsum.photos/seed/iceland/640/360.jpg',
    duration: '8:15',
    is_live: false,
    username: 'DroneWorld',
    userId: 'user-mock-17',
    avatar: 'https://picsum.photos/seed/droneworld/80/80.jpg',
    views: '1.9M',
    created_at: new Date(Date.now() - 12 * 24 * 3600000).toISOString()
  },
  {
    id: 'mock-018',
    title: 'Understanding Quantum Computing in 10 Minutes',
    thumbnail_url: 'https://picsum.photos/seed/quantum/640/360.jpg',
    duration: '10:33',
    is_live: false,
    username: 'ScienceExplained',
    userId: 'user-mock-18',
    avatar: 'https://picsum.photos/seed/scienceexplained/80/80.jpg',
    views: '4.2M',
    created_at: new Date(Date.now() - 20 * 24 * 3600000).toISOString()
  },
  {
    id: 'mock-019',
    title: 'Minimalist Apartment Tour - $800/Month in Berlin',
    thumbnail_url: 'https://picsum.photos/seed/apartment/640/360.jpg',
    duration: '16:28',
    is_live: false,
    username: 'LivingAbroad',
    userId: 'user-mock-19',
    avatar: 'https://picsum.photos/seed/livingabroad/80/80.jpg',
    views: '890K',
    created_at: new Date(Date.now() - 9 * 24 * 3600000).toISOString()
  },
  {
    id: 'mock-020',
    title: 'Ultimate Guide to Portrait Photography',
    thumbnail_url: 'https://picsum.photos/seed/portrait/640/360.jpg',
    duration: '42:11',
    is_live: false,
    username: 'PhotoPro',
    userId: 'user-mock-20',
    avatar: 'https://picsum.photos/seed/photopro/80/80.jpg',
    views: '234K',
    created_at: new Date(Date.now() - 15 * 24 * 3600000).toISOString()
  }
];

// Mock videos filtered by category
const getMockVideosByCategory = (category, page = 1, limit = 10) => {
  let filtered = [...MOCK_VIDEOS];
  
  // Filter out live videos for non-live categories
  if (category !== 'Live' && category !== 'All' && category !== 'Recommended') {
    filtered = filtered.filter(v => !v.is_live);
  }
  
  // Category-specific filtering
  switch (category) {
    case 'Gaming':
      filtered = filtered.filter(v => 
        v.id === 'mock-004' || v.id === 'mock-014' || v.id === 'mock-016'
      );
      break;
    case 'Music':
      filtered = filtered.filter(v => 
        v.id === 'mock-003' || v.id === 'mock-012'
      );
      break;
    case 'Live':
      filtered = filtered.filter(v => v.is_live);
      break;
    case 'Tech':
      filtered = filtered.filter(v => 
        v.id === 'mock-001' || v.id === 'mock-002' || v.id === 'mock-006' || 
        v.id === 'mock-011' || v.id === 'mock-013' || v.id === 'mock-016'
      );
      break;
    case 'Education':
      filtered = filtered.filter(v => 
        v.id === 'mock-001' || v.id === 'mock-002' || v.id === 'mock-009' || 
        v.id === 'mock-011' || v.id === 'mock-018'
      );
      break;
    case 'Sports':
      filtered = filtered.filter(v => 
        v.id === 'mock-008' || v.id === 'mock-015'
      );
      break;
    case 'News':
      filtered = filtered.filter(v => 
        v.id === 'mock-006' || v.id === 'mock-014'
      );
      break;
    case 'Shopping':
      filtered = filtered.filter(v => 
        v.id === 'mock-005' || v.id === 'mock-010' || v.id === 'mock-019'
      );
      break;
    case 'Podcasts':
      filtered = filtered.filter(v => 
        v.id === 'mock-009' || v.id === 'mock-015'
      );
      break;
    case 'Shorts':
      // Simulate shorts with short duration videos
      filtered = filtered.filter(v => {
        const parts = v.duration.split(':');
        const totalSeconds = parts.length === 3 
          ? parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseInt(parts[2])
          : parseInt(parts[0]) * 60 + parseInt(parts[1]);
        return totalSeconds <= 60 && !v.is_live;
      }).map(v => ({ ...v, duration: '0:' + v.duration.split(':')[1] }));
      if (filtered.length === 0) {
        // Add some mock shorts
        filtered = [
          { ...MOCK_VIDEOS[14], id: 'short-001', title: 'Quick Life Hack #1', duration: '0:45' },
          { ...MOCK_VIDEOS[7], id: 'short-002', title: 'Insane Bike Trick', duration: '0:30' },
          { ...MOCK_VIDEOS[4], id: 'short-003', title: '60 Second Sushi Roll', duration: '0:58' },
        ];
      }
      break;
    default: // 'All', 'Recommended'
      break;
  }
  
  // Pagination
  const start = (page - 1) * limit;
  const end = start + limit;
  return filtered.slice(start, end);
};

// Search mock videos
const searchMockVideos = (query) => {
  if (!query) return [];
  const lowerQuery = query.toLowerCase();
  return MOCK_VIDEOS.filter(v => 
    v.title.toLowerCase().includes(lowerQuery) || 
    v.username.toLowerCase().includes(lowerQuery)
  );
};

// Mock users for search
const MOCK_USERS = [
  { id: 'user-mock-1', username: 'CodeMaster', handle: '@codemaster', avatar: 'https://picsum.photos/seed/codemaster/80/80.jpg' },
  { id: 'user-mock-3', username: 'LofiGirl', handle: '@lofigirl', avatar: 'https://picsum.photos/seed/lofigirl/80/80.jpg' },
  { id: 'user-mock-4', username: 'GameLegend', handle: '@gamelegend', avatar: 'https://picsum.photos/seed/gamelegend/80/80.jpg' },
  { id: 'user-mock-6', username: 'TechVision', handle: '@techvision', avatar: 'https://picsum.photos/seed/techvision/80/80.jpg' },
  { id: 'user-mock-10', username: 'FoodExplorer', handle: '@foodexplorer', avatar: 'https://picsum.photos/seed/foodexplorer/80/80.jpg' },
  { id: 'user-mock-14', username: 'GamingNews', handle: '@gamingnews', avatar: 'https://picsum.photos/seed/gamingnews/80/80.jpg' },
];

const searchMockUsers = (query) => {
  if (!query) return [];
  const lowerQuery = query.toLowerCase();
  return MOCK_USERS.filter(u => 
    u.username.toLowerCase().includes(lowerQuery) || 
    u.handle.toLowerCase().includes(lowerQuery)
  );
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

const getNotifIcon = (type) => {
  switch(type) {
    case 'like': return <Heart size={16} className="text-[var(--danger-color)]" fill="currentColor" />;
    case 'comment': return <MessageSquare size={16} className="text-[var(--accent-color)]" />;
    case 'follow': return <UserPlus size={16} className="text-[var(--accent-color)]" />;
    case 'mention': return <AtSign size={16} className="text-[var(--warning-color)]" />;
    default: return <Bell size={16} className="text-[var(--text-muted)]" />;
  }
};

// --- SERVICES / API LAYER ---
const getToken = () => localStorage.getItem('mintza_token');

// Flag to use mock data
const USE_MOCK_DATA = true; // Set to false to use real API

const apiService = {
  getVideos: async (page = 1, category = 'Recommended', query = '', signal) => {
    if (signal?.aborted) return { data: [] };
    
    // Use mock data
    if (USE_MOCK_DATA) {
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 500));
      
      if (query) {
        const results = searchMockVideos(query);
        return { data: results };
      }
      
      const results = getMockVideosByCategory(category, page, 10);
      return { data: results };
    }
    
    // Real API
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
      if (error.name === 'AbortError' || signal?.aborted) return { data: [] };
      console.error("API Error fetching videos:", error);
      // Fallback to mock on API error
      if (query) {
        return { data: searchMockVideos(query) };
      }
      return { data: getMockVideosByCategory(category, page, 10) };
    }
  },

  searchUsers: async (query, signal) => {
    if (signal?.aborted) return { users: [] };
    
    // Use mock data
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 200));
      return { users: searchMockUsers(query) };
    }
    
    // Real API
    try {
      const res = await fetch(`${BACKEND}/api/search?q=${encodeURIComponent(query)}`, { signal });
      if (!res.ok) throw new Error('Search failed');
      return res.json();
    } catch (e) {
      if (e.name === 'AbortError') return { users: [] };
      // Fallback to mock
      return { users: searchMockUsers(query) };
    }
  },

  getCurrentUser: async () => {
    try {
      const token = getToken();
      if (!token) return null;
      const res = await fetch(`${BACKEND}/api/users/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) return null;
      return res.json();
    } catch (e) { return null; }
  },

  hideVideo: async (videoId) => {
    try {
      const token = getToken();
      if (!token) return;
      await fetch(`${BACKEND}/api/videos/${videoId}/hide`, { 
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } catch (e) { console.error("Hide error:", e); }
  },

  blockUser: async (userId) => {
    try {
      const token = getToken();
      if (!token) return;
      await fetch(`${BACKEND}/users/${userId}/block`, { 
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } catch (e) { console.error("Block error:", e); }
  },

  getNotifications: async () => {
    try {
      const token = getToken();
      if (!token) return { notifications: [], unreadCount: 0 };
      const res = await fetch(`${BACKEND}/api/notifications?limit=10`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) return { notifications: [], unreadCount: 0 };
      return res.json();
    } catch (e) { return { notifications: [], unreadCount: 0 }; }
  },

  markNotificationsRead: async () => {
    try {
      const token = getToken();
      if (!token) return;
      await fetch(`${BACKEND}/api/notifications/read-all`, { 
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } catch (e) { console.error("Mark read error:", e); }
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
    if (showMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [showMenu]);

  const handleMenuAction = async (action, e) => {
    if(e) { e.stopPropagation(); e.preventDefault(); }
    setShowMenu(false);
    if (action === 'dont_see' || action === 'block') {
      onRemoveVideo(video.id);
      try {
        if (action === 'dont_see') await apiService.hideVideo(video.id);
        else if (action === 'block') await apiService.blockUser(video.userId);
      } catch (error) { console.error("Action failed:", error); }
    }
  };

  return (
    <div className="video-card stagger-item" onClick={() => onClick(video)} >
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
        <button className="channel-avatar" onClick={(e) => { e.stopPropagation(); onUserClick(video.userId); }} type="button">
          <img src={video.avatar} alt={video.username} />
        </button>
        <div className="video-info">
          <h3 className="video-title">{video.title}</h3>
          <div className="channel-name" onClick={(e) => { e.stopPropagation(); onUserClick(video.userId); }}>
            <span>{video.username}</span>
          </div>
          <div className="video-stats">{video.views} views • {timeAgo}</div>
        </div>
        <div className="video-menu-container" ref={menuRef}>
          <button className="icon-btn" onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }} type="button">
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
  <button className="user-card-item" onClick={() => onClick(user.id)} type="button">
    <div className="channel-avatar user-card-avatar"><img src={user.avatar} alt={user.username} /></div>
    <div className="video-info">
      <h4 className="video-title user-card-title">{user.username}</h4>
      <p className="video-stats user-card-handle">{user.handle}</p>
    </div>
  </button>
);

// --- NOTIFICATION DROPDOWN ---
const NotificationDropdown = ({ notifications, onNavigate }) => {
  if (notifications.length === 0) {
    return (
      <div className="glass-card p-8 text-center absolute right-0 top-12 w-80 z-50">
        <Bell size={32} className="text-[var(--text-dim)] mx-auto mb-2" />
        <p className="text-[var(--text-muted)]">No new notifications</p>
      </div>
    );
  }

  return (
    <div className="glass-card p-0 absolute right-0 top-12 w-80 max-h-[500px] overflow-hidden z-50 flex flex-col shadow-2xl border-[var(--border-color)]">
      <div className="px-4 py-3 border-b border-[var(--border-color)] flex justify-between items-center bg-[var(--bg-tertiary)]">
        <span className="font-semibold text-sm">Notifications</span>
        <button 
          onClick={async () => {
            await apiService.markNotificationsRead();
            onNavigate('/notifications'); 
          }} 
          className="text-xs text-[var(--accent-color)] hover:text-[var(--accent-light)]"
        >
          Mark all read
        </button>
      </div>
      <div className="overflow-y-auto flex-1">
        {notifications.map((notif) => (
          <div 
            key={notif.id} 
            className="settings-row border-0 border-b border-[var(--border-color)] hover:bg-[var(--bg-hover)] px-4 py-3"
            onClick={() => onNavigate(notif.link || `/watch/${notif.videoId}`)}
          >
            <div className="settings-row-left gap-3">
              <div className="w-10 h-10 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center shrink-0 overflow-hidden">
                {notif.avatar ? (
                  <img src={notif.avatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  getNotifIcon(notif.type)
                )}
              </div>
              <div className="settings-row-text">
                <span className="text-xs text-[var(--text-secondary)] font-medium mb-0.5">
                  <span className="font-bold text-[var(--text-primary)]">{notif.user}</span> {notif.text}
                </span>
                <span className="settings-row-sublabel text-[10px]">
                  {formatTimeAgo(notif.time)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="p-2 border-t border-[var(--border-color)] bg-[var(--bg-secondary)]">
        <button onClick={() => onNavigate('/notifications')} className="w-full py-2 text-xs font-medium text-[var(--accent-color)] hover:bg-[var(--bg-hover)] rounded-lg transition-colors">
          View All Notifications
        </button>
      </div>
    </div>
  );
};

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

  // Notification State
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const notifRef = useRef(null);

  // Content State
  const [activeFilter, setActiveFilter] = useState("Recommended");
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [isListening, setIsListening] = useState(false);

  // UI State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Refs
  const searchInputRef = useRef(null);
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
        if (userData?.user) setCurrentUser(userData.user); 
        else if (userData?.data) setCurrentUser(userData.data);
        else setCurrentUser(null);
      }
    };
    initAuth();
    return () => { isMounted.current = false; };
  }, []);

  // --- NOTIFICATIONS LOGIC ---
  useEffect(() => {
    const fetchNotifs = async () => {
      const data = await apiService.getNotifications();
      if (isMounted.current && data?.notifications) {
        setNotifications(data.notifications);
        setUnreadCount(data.unreadCount || 0);
      }
    };
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 30000);
    return () => clearInterval(interval);
  }, []);

  // Close Notification Menu on Outside Click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifMenu(false);
      }
    };
    if (showNotifMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [showNotifMenu]);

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

    if (abortControllerRef.current) abortControllerRef.current.abort();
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
            // For mock data, limit pages
            if (USE_MOCK_DATA && currentPage >= 2) {
              setHasMore(false);
            }
          } else {
            setHasMore(false);
          }
        }
      }
    } catch (error) {
      if (error.name !== 'AbortError') console.error("Fetch error:", error);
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
      if (entries[0].isIntersecting) loadVideos(false);
    }, { rootMargin: '200px' });
    if (node) observer.current.observe(node);
  }, [loading, hasMore, debouncedSearchTerm, loadVideos]);

  useEffect(() => {
    return () => { if (observer.current) observer.current.disconnect(); };
  }, []);

  // --- HANDLERS ---
  const handleNavigate = useCallback((path, filter = null) => {
    if (filter) {
      setActiveFilter(filter);
      setSearchTerm('');
      setDebouncedSearchTerm('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (path) navigate(path);
    if (isMobileSidebarOpen) setIsMobileSidebarOpen(false);
    if (showNotifMenu) setShowNotifMenu(false);
  }, [navigate, isMobileSidebarOpen, showNotifMenu]);

  const handleRemoveVideo = useCallback((videoId) => {
    setVideos(prev => prev.filter(v => v.id !== videoId));
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setDebouncedSearchTerm(searchTerm);
  };

  const toggleVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) { alert("Voice search not supported."); return; }
    if (isListening) { if (window.recognitionInstance) window.recognitionInstance.stop(); return; }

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
    try { recognition.start(); } catch (e) { console.error(e); setIsListening(false); }
  };

  const handleVideoClick = useCallback((video) => { navigate(`/watch/${video.id}`); }, [navigate]);
  const handleUserClick = useCallback((userId) => { navigate(`/viewprofile/${userId}`); }, [navigate]);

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
      <div 
        className={`sidebar-overlay ${isMobileSidebarOpen ? 'visible' : ''}`} 
        onClick={() => setIsMobileSidebarOpen(false)}
        style={{ zIndex: 1000, pointerEvents: isMobileSidebarOpen ? 'auto' : 'none' }} 
      ></div>

      <aside className={`sidebar ${isSidebarCollapsed ? 'collapsed' : ''} ${isMobileSidebarOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header" onClick={() => handleNavigate('/', 'Recommended')} style={{cursor: 'pointer'}}>
          <div className="logo">
            <div className="logo-icon"><PlayCircle className="text-current" size={20} /></div>
            <span className="logo-text">MintZa</span>
          </div>
        </div>
        <button className="collapse-btn" onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} type="button">
          <ChevronLeft size={14} className={`transition-transform ${isSidebarCollapsed ? 'rotate-180' : ''}`} />
        </button>

        <div className="nav-section">
          <div className="nav-list">
            {mainNav.map((item, idx) => {
              if (item.type === 'divider') return <div key={idx} className="nav-section-title" style={{ marginTop: '12px' }}>Library</div>;
              const isActive = activeFilter === item.filter || (item.name === 'Home' && activeFilter === 'Recommended');
              return (
                <button key={item.name} onClick={() => handleNavigate(item.path, item.filter)} className={`nav-item ${isActive ? 'active' : ''}`} type="button">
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
            <button className="menu-toggle" onClick={() => setIsMobileSidebarOpen(true)} type="button">
              <Menu size={24} />
            </button>
            <div className="search-container">
              <form onSubmit={handleSearchSubmit} className="search-bar">
                <div className="pl-4 flex items-center pointer-events-none">
                  <Search size={18} className="text-[var(--text-muted)]" />
                </div>
                <input ref={searchInputRef} type="text" placeholder="Search" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="search-input" />
                {searchTerm && (
                  <button type="button" onClick={() => { setSearchTerm(''); setDebouncedSearchTerm(''); }} className="clear-btn" >
                    <X size={18} />
                  </button>
                )}
                <button type="submit" className="search-btn"><Search size={18} /></button>
              </form>
              <button type="button" onClick={toggleVoiceSearch} className={`mic-btn ${isListening ? 'listening' : ''}`} >
                <Mic size={20} />
              </button>
            </div>
          </div>
          <div className="header-right">
            <div className="relative" ref={notifRef}>
              <button className="icon-btn relative" onClick={() => setShowNotifMenu(!showNotifMenu)} type="button">
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="notification-dot">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {showNotifMenu && (
                <NotificationDropdown notifications={notifications} onNavigate={handleNavigate} />
              )}
            </div>

            {currentUser ? (
              <button onClick={() => handleNavigate('/profile')} className="user-avatar" type="button">
                <img src={currentUser.profile_url || currentUser.avatar} alt="Profile" />
              </button>
            ) : (
              <button onClick={() => handleNavigate('/login')} className="icon-btn" type="button">
                <User size={20} />
              </button>
            )}
          </div>
        </header>

        <div className="categories-bar">
          {categoryTabs.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setActiveFilter(cat);
                setSearchTerm("");
                setDebouncedSearchTerm("");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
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
            <div className="promoted-banner" onClick={() => navigate('/premium')} style={{cursor: 'pointer'}}>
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
                      <VideoCardItem video={video} onClick={handleVideoClick} onUserClick={handleUserClick} onRemoveVideo={handleRemoveVideo} />
                    </div>
                  );
                }
                return (
                  <VideoCardItem key={video.id} video={video} onClick={handleVideoClick} onUserClick={handleUserClick} onRemoveVideo={handleRemoveVideo} />
                );
              })
            )}
          </div>
          {loading && videos.length > 0 && <div className="flex justify-center py-4"><div className="spinner"></div></div>}
          <div className="h-20 sm:h-0"></div>
        </div>

        <nav className="mobile-nav">
          <div className="mobile-nav-inner">
            <button type="button" className={`mobile-nav-item ${activeFilter === 'Recommended' ? 'active' : ''}`} onClick={() => handleNavigate('/', 'Recommended')}>
              <Home size={24} /><span>Home</span>
            </button>
            <button type="button" className={`mobile-nav-item ${activeFilter === 'Shorts' ? 'active' : ''}`} onClick={() => handleNavigate('/shorts', 'Shorts')}>
              <Flame size={24} /><span>Shorts</span>
            </button>
            <button type="button" className="mobile-nav-item mobile-nav-item-upload" onClick={() => navigate('/uploadv')}>
              <div className="upload-btn-floater"><Upload size={24} /></div>
              <span className="upload-label">Upload</span>
            </button>
            <button type="button" className={`mobile-nav-item ${location.pathname === '/profile' ? 'active' : ''}`} onClick={() => navigate('/profile')}>
              <User size={24} /><span>Profile</span>
            </button>
          </div>
        </nav>
      </main>
    </div>
  );
};

export default MintZaHome;
