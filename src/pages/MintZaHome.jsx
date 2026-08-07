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
import { SearchBar, QuickSearchDropdown } from '../components/UnifiedSearch';

// --- MOCK VIDEOS DATA ---
const MOCK_VIDEOS = [
  { id: 'mock-001', title: 'Building a Full Stack App in 30 Minutes', thumbnail_url: 'https://picsum.photos/seed/fullstack/640/360.jpg', duration: '28:45', is_live: false, username: 'CodeMaster', userId: 'user-mock-1', avatar: 'https://picsum.photos/seed/codemaster/80/80.jpg', views: '142K', created_at: new Date(Date.now() - 2 * 3600000).toISOString() },
  { id: 'mock-002', title: 'Top 10 Hidden Features in React 19', thumbnail_url: 'https://picsum.photos/seed/react19/640/360.jpg', duration: '15:22', is_live: false, username: 'DevInsider', userId: 'user-mock-2', avatar: 'https://picsum.photos/seed/devinsider/80/80.jpg', views: '89K', created_at: new Date(Date.now() - 5 * 3600000).toISOString() },
  { id: 'mock-003', title: 'Lofi Hip Hop Radio 🎵 Beats to Relax/Study To', thumbnail_url: 'https://picsum.photos/seed/lofi/640/360.jpg', duration: '0:00', is_live: true, username: 'LofiGirl', userId: 'user-mock-3', avatar: 'https://picsum.photos/seed/lofigirl/80/80.jpg', views: '24K watching', created_at: new Date(Date.now() - 7200000).toISOString() },
  { id: 'mock-004', title: 'I Survived 100 Days in Hardcore Minecraft', thumbnail_url: 'https://picsum.photos/seed/minecraft/640/360.jpg', duration: '45:10', is_live: false, username: 'GameLegend', userId: 'user-mock-4', avatar: 'https://picsum.photos/seed/gamelegend/80/80.jpg', views: '1.2M', created_at: new Date(Date.now() - 24 * 3600000).toISOString() },
  { id: 'mock-005', title: 'Making Perfect Sushi at Home - Beginner Guide', thumbnail_url: 'https://picsum.photos/seed/sushi/640/360.jpg', duration: '18:33', is_live: false, username: 'ChefKing', userId: 'user-mock-5', avatar: 'https://picsum.photos/seed/chefking/80/80.jpg', views: '567K', created_at: new Date(Date.now() - 48 * 3600000).toISOString() },
  { id: 'mock-006', title: 'Why AI Will Change Everything by 2026', thumbnail_url: 'https://picsum.photos/seed/aifuture/640/360.jpg', duration: '22:17', is_live: false, username: 'TechVision', userId: 'user-mock-6', avatar: 'https://picsum.photos/seed/techvision/80/80.jpg', views: '2.1M', created_at: new Date(Date.now() - 3 * 24 * 3600000).toISOString() },
  { id: 'mock-007', title: 'Morning Yoga Flow for Beginners - 20 Min', thumbnail_url: 'https://picsum.photos/seed/yoga/640/360.jpg', duration: '20:00', is_live: false, username: 'ZenLife', userId: 'user-mock-7', avatar: 'https://picsum.photos/seed/zenlife/80/80.jpg', views: '340K', created_at: new Date(Date.now() - 5 * 24 * 3600000).toISOString() },
  { id: 'mock-008', title: 'Epic Mountain Biking in the Alps - POV 4K', thumbnail_url: 'https://picsum.photos/seed/bikealps/640/360.jpg', duration: '12:48', is_live: false, username: 'ExtremeSports', userId: 'user-mock-8', avatar: 'https://picsum.photos/seed/extremesports/80/80.jpg', views: '789K', created_at: new Date(Date.now() - 7 * 24 * 3600000).toISOString() },
];

const getMockVideosByCategory = (category, page = 1, limit = 10) => {
  let filtered = [...MOCK_VIDEOS];
  if (category !== 'Live' && category !== 'All' && category !== 'Recommended') filtered = filtered.filter(v => !v.is_live);
  const start = (page - 1) * limit;
  const end = start + limit;
  return filtered.slice(start, end);
};

const searchMockVideos = (query) => {
  if (!query) return [];
  const lowerQuery = query.toLowerCase();
  return MOCK_VIDEOS.filter(v => v.title.toLowerCase().includes(lowerQuery) || v.username.toLowerCase().includes(lowerQuery));
};

const MOCK_USERS = [
  { id: 'user-mock-1', username: 'CodeMaster', handle: '@codemaster', avatar: 'https://picsum.photos/seed/codemaster/80/80.jpg' },
  { id: 'user-mock-3', username: 'LofiGirl', handle: '@lofigirl', avatar: 'https://picsum.photos/seed/lofigirl/80/80.jpg' },
];

const searchMockUsers = (query) => {
  if (!query) return [];
  const lowerQuery = query.toLowerCase();
  return MOCK_USERS.filter(u => u.username.toLowerCase().includes(lowerQuery) || u.handle.toLowerCase().includes(lowerQuery));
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
const USE_MOCK_DATA = true; 

const apiService = {
  getVideos: async (page = 1, category = 'Recommended', query = '', signal) => {
    if (signal?.aborted) return { data: [] };
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 500));
      if (query) return { data: searchMockVideos(query) };
      return { data: getMockVideosByCategory(category, page, 10) };
    }
    try {
      const params = new URLSearchParams();
      if (query) params.append('q', query); else params.append('filter', category);
      params.append('page', page); params.append('limit', 10);
      const res = await fetch(`${BACKEND}/api/videos?${params.toString()}`, { signal });
      if (!res.ok) throw new Error('API Error');
      return res.json();
    } catch (error) {
      if (error.name === 'AbortError' || signal?.aborted) return { data: [] };
      console.error("API Error fetching videos:", error);
      if (query) return { data: searchMockVideos(query) };
      return { data: getMockVideosByCategory(category, page, 10) };
    }
  },
  searchUsers: async (query, signal) => {
    if (signal?.aborted) return { users: [] };
    if (USE_MOCK_DATA) {
      await new Promise(resolve => setTimeout(resolve, 200));
      return { users: searchMockUsers(query) };
    }
    try {
      const res = await fetch(`${BACKEND}/api/search?q=${encodeURIComponent(query)}`, { signal });
      if (!res.ok) throw new Error('Search failed');
      return res.json();
    } catch (e) {
      if (e.name === 'AbortError') return { users: [] };
      return { users: searchMockUsers(query) };
    }
  },
  getCurrentUser: async () => {
    try {
      const token = getToken();
      if (!token) return null;
      const res = await fetch(`${BACKEND}/api/users/me`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (!res.ok) return null;
      return res.json();
    } catch (e) { return null; }
  },
  hideVideo: async (videoId) => {
    try {
      const token = getToken(); if (!token) return;
      await fetch(`${BACKEND}/api/videos/${videoId}/hide`, { method: 'POST', headers: { 'Authorization': `Bearer ${token}` } });
    } catch (e) { console.error("Hide error:", e); }
  },
  blockUser: async (userId) => {
    try {
      const token = getToken(); if (!token) return;
      await fetch(`${BACKEND}/users/${userId}/block`, { method: 'POST', headers: { 'Authorization': `Bearer ${token}` } });
    } catch (e) { console.error("Block error:", e); }
  },
  getNotifications: async () => {
    try {
      const token = getToken();
      if (!token) return { notifications: [], unreadCount: 0 };
      const res = await fetch(`${BACKEND}/api/notifications?limit=20`, { headers: { 'Authorization': `Bearer ${token}` } });
      if (!res.ok) return { notifications: [], unreadCount: 0 };
      return res.json();
    } catch (e) { return { notifications: [], unreadCount: 0 }; }
  },
  markNotificationRead: async (id) => {
    try {
      const token = getToken(); if (!token) return;
      await fetch(`${BACKEND}/api/notifications/${id}/read`, { method: 'PUT', headers: { 'Authorization': `Bearer ${token}` } });
    } catch (e) { console.error("MARK READ ERROR:", e); }
  },
  deleteNotification: async (id) => {
    try {
      const token = getToken(); if (!token) return;
      await fetch(`${BACKEND}/api/notifications/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
    } catch (e) { console.error("DELETE ERROR:", e); }
  },
  markNotificationsRead: async () => {
    try {
      const token = getToken(); if (!token) return;
      await fetch(`${BACKEND}/api/notifications/read-all`, { method: 'POST', headers: { 'Authorization': `Bearer ${token}` } });
    } catch (e) { console.error("Mark read error:", e); }
  }
};

// --- SUB-COMPONENTS ---
const SkeletonCard = React.memo(() => {
  const widthTitle = useMemo(() => `${Math.floor(Math.random() * (95 - 70 + 1) + 70)}%`, []);
  const widthMeta = useMemo(() => `${Math.floor(Math.random() * (60 - 30 + 1) + 30)}%`, []);
  return (
    <div className="video-card" style={{ pointerEvents: 'none' }}>
      <div className="thumbnail-wrapper skeleton-loading"><div className="skeleton-block skeleton-img"></div></div>
      <div className="video-meta">
        <div className="channel-avatar skeleton-avatar"><div className="skeleton-block skeleton-circle"></div></div>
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
        <div className="thumbnail-overlay"><div className="play-overlay-btn"><PlayCircle size={28} /></div></div>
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
const NotificationDropdown = ({ notifications, onNavigate, onViewAll }) => {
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
          onClick={async () => { await apiService.markNotificationsRead(); onViewAll(); }} 
          className="text-xs text-[var(--accent-color)] hover:text-[var(--accent-light)]"
        >
          Mark all read
        </button>
      </div>
      <div className="overflow-y-auto flex-1">
        {notifications.slice(0, 5).map((notif) => (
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
        <button onClick={onViewAll} className="w-full py-2 text-xs font-medium text-[var(--accent-color)] hover:bg-[var(--bg-hover)] rounded-lg transition-colors">
          View All Notifications
        </button>
      </div>
    </div>
  );
};

// --- NOTIFICATIONS SLIDE UP PANEL ---
const NotificationsSlideUpPanel = ({ open, onClose }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedLogin, setSelectedLogin] = useState(null);
  const [selectedUpdate, setSelectedUpdate] = useState(null);
  const [selectedWarning, setSelectedWarning] = useState(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiService.getNotifications();
      setNotifications(Array.isArray(data?.notifications) ? data.notifications : []);
    } catch (e) {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      fetchAll();
      const interval = setInterval(fetchAll, 10000);
      return () => clearInterval(interval);
    }
  }, [open, fetchAll]);

  const markAsRead = async (id) => {
    try {
      await apiService.markNotificationRead(id);
      setNotifications((prev = []) => prev.map((p) => (p.id === id ? { ...p, read: true } : p)));
    } catch (e) { console.error(e); }
  };

  const deleteNotification = async (id) => {
    try {
      await apiService.deleteNotification(id);
      setNotifications((prev = []) => prev.filter((p) => p.id !== id));
    } catch (e) { console.error(e); }
  };

  const formatTime = (t) => {
    if (!t) return "";
    const diff = Date.now() - new Date(t).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (minutes < 60) return `${minutes}m`;
    if (hours < 24) return `${hours}h`;
    return `${days}d`;
  };

  return (
    <div className={`fixed inset-0 z-[2000] transition-opacity duration-300 ${open ? 'opacity-100 visible' : 'opacity-0 invisible'}`}>
      {/* Overlay */}
      <div className="absolute inset-0 bg-black/70" onClick={onClose}></div>
      
      {/* Slide-up Container */}
      <div className={`absolute bottom-0 left-0 right-0 max-h-[90vh] bg-[var(--bg-primary)] rounded-t-3xl border-t border-[var(--border-color)] shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${open ? 'translate-y-0' : 'translate-y-full'}`}>
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--border-color)] sticky top-0 bg-[var(--bg-primary)] z-10 rounded-t-3xl">
          <div className="flex flex-col items-center absolute top-2 left-1/2 -translate-x-1/2">
            <div className="w-10 h-1 bg-gray-600 rounded-full"></div>
          </div>
          <h2 className="text-lg font-bold text-[var(--text-primary)] mt-3">Notifications</h2>
          <button onClick={onClose} className="icon-btn mt-3"><X size={20} /></button>
        </div>

        {/* Feed */}
        <div className="overflow-y-auto p-4 space-y-3 flex-1">
          {loading ? (
            <div className="flex justify-center items-center h-40">
              <div className="spinner"></div>
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-[var(--text-muted)] text-center mt-20 text-sm">
              No notifications
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 rounded-xl flex items-start gap-3 cursor-pointer transition-colors ${n.read ? "bg-[var(--bg-secondary)]" : "bg-[var(--bg-hover)]"}`}
                onClick={() => {
                  if (!n.read) markAsRead(n.id);
                  if (n.type === "Login") setSelectedLogin(n);
                  if (n.type === "App Update") setSelectedUpdate(n);
                  if (n.type === "Warning") setSelectedWarning(n);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  if (window.confirm("Delete notification?")) deleteNotification(n.id);
                }}
              >
                <div className="text-xl">
                  {n.type === "Login" && "🔐"}
                  {n.type === "Warning" && "⚠️"}
                  {n.type === "App Update" && "📢"}
                  {!["Login", "Warning", "App Update"].includes(n.type) && "🔔"}
                </div>

                <div className="flex-1">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {n.type === "Login" && "New login detected"}
                    {n.type === "Warning" && `⚠️ Warning: ${n.reason}`}
                    {n.type === "App Update" && `Update available — v${n.version}`}
                    {!["Login", "Warning", "App Update"].includes(n.type) && n.text}
                  </div>

                  <div className="text-xs text-[var(--text-muted)] mt-1">
                    {n.type === "Login" && `${n.device} • ${n.browser} • ${n.location || n.ip}`}
                    {n.type === "Warning" && `${n.actionType} — ${n.issuedBy || "System"}`}
                    {n.type === "App Update" && n.summary}
                    {!["Login", "Warning", "App Update"].includes(n.type) && formatTimeAgo(n.time)}
                  </div>
                </div>

                <div className="text-xs text-[var(--text-dim)]">
                  {formatTime(n.time)}
                </div>
              </div>
            ))
          )}
        </div>

        {/* LOGIN MODAL */}
        {selectedLogin && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[3000] p-4" onClick={() => setSelectedLogin(null)}>
            <div className="bg-[var(--bg-secondary)] p-6 w-full max-w-sm rounded-xl relative border border-[var(--border-color)]" onClick={e => e.stopPropagation()}>
              <button className="absolute right-3 top-2 text-[var(--text-muted)] hover:text-white" onClick={() => setSelectedLogin(null)}>✕</button>
              <h3 className="text-lg font-bold mb-3 text-[var(--text-primary)]">Login Details</h3>
              <div className="space-y-1 text-sm text-[var(--text-secondary)]">
                <div><b>IP:</b> {selectedLogin.ip}</div>
                <div><b>Time:</b> {new Date(selectedLogin.time).toLocaleString()}</div>
                <div><b>Device:</b> {selectedLogin.device}</div>
                <div><b>Browser:</b> {selectedLogin.browser}</div>
                <div><b>Location:</b> {selectedLogin.location || "Unknown"}</div>
              </div>
              <button onClick={() => setSelectedLogin(null)} className="bg-red-600 hover:bg-red-700 text-white w-full mt-4 py-2 rounded-lg transition-colors">
                Close
              </button>
            </div>
          </div>
        )}

        {/* WARNING MODAL */}
        {selectedWarning && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[3000] p-4" onClick={() => setSelectedWarning(null)}>
            <div className="bg-[var(--bg-secondary)] p-6 w-full max-w-sm rounded-xl relative border border-[var(--border-color)]" onClick={e => e.stopPropagation()}>
              <button className="absolute right-3 top-2 text-[var(--text-muted)] hover:text-white" onClick={() => setSelectedWarning(null)}>✕</button>
              <h3 className="text-lg font-bold mb-3 text-[var(--text-primary)]">⚠️ Warning Details</h3>
              <div className="space-y-2 text-sm text-[var(--text-secondary)]">
                <div><b>Reason:</b> {selectedWarning.reason}</div>
                <div><b>Issued:</b> {new Date(selectedWarning.time).toLocaleString()}</div>
                <div><b>Category:</b> {selectedWarning.actionType}</div>
                <div><b>Moderator:</b> {selectedWarning.issuedBy || "System"}</div>
              </div>
              <button onClick={() => setSelectedWarning(null)} className="bg-yellow-600 hover:bg-yellow-700 text-white w-full mt-4 py-2 rounded-lg transition-colors">
                Acknowledge
              </button>
            </div>
          </div>
        )}

        {/* UPDATE MODAL */}
        {selectedUpdate && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[3000] p-4" onClick={() => setSelectedUpdate(null)}>
            <div className="bg-[var(--bg-secondary)] p-6 w-full max-w-sm rounded-xl relative border border-[var(--border-color)]" onClick={e => e.stopPropagation()}>
              <button className="absolute right-3 top-2 text-[var(--text-muted)] hover:text-white" onClick={() => setSelectedUpdate(null)}>✕</button>
              <h3 className="text-lg font-bold mb-3 text-[var(--text-primary)]">Update — v{selectedUpdate.version}</h3>
              <pre className="text-sm whitespace-pre-wrap text-[var(--text-muted)] bg-[var(--bg-primary)] p-3 rounded-lg max-h-60 overflow-y-auto">
                {selectedUpdate.changelog}
              </pre>
              <button onClick={() => setSelectedUpdate(null)} className="bg-gray-700 hover:bg-gray-600 text-white w-full mt-4 py-2 rounded-lg transition-colors">
                Close
              </button>
            </div>
          </div>
        )}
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

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showNotifPanel, setShowNotifPanel] = useState(false); // <-- New State for Slide Up
  const notifRef = useRef(null);

  const [activeFilter, setActiveFilter] = useState("Recommended");
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [isListening, setIsListening] = useState(false);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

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
            <QuickSearchDropdown>
              <SearchBar placeholder="Search" variant="default" />
            </QuickSearchDropdown>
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
                <NotificationDropdown 
                  notifications={notifications} 
                  onNavigate={handleNavigate} 
                  onViewAll={() => {
                    setShowNotifMenu(false);
                    setShowNotifPanel(true); // Trigger slide up
                  }}
                />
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

      {/* Render Slide Up Notifications Panel */}
      <NotificationsSlideUpPanel 
        open={showNotifPanel} 
        onClose={() => setShowNotifPanel(false)} 
      />
    </div>
  );
};

export default MintZaHome;
