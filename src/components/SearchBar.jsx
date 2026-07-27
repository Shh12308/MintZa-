// ============================================================
// GlobalSearch.jsx — Drop-in search bar + live dropdown
// Usage: <GlobalSearch mode="inline" /> or <GlobalSearch mode="fullpage" />
// ============================================================
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate, createSearchParams } from 'react-router-dom';
import {
  Search, X, Mic, ArrowLeft, Video, User, Flame, Music2,
  Clock, TrendingUp, Loader2, History, Sparkles, Filter,
  SlidersHorizontal, Check
} from 'lucide-react';
import { BACKEND } from '../utils/api';

// ─── Helpers ───
const getAuthHeaders = () => {
  const t = localStorage.getItem('mintza_token');
  return { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) };
};

const formatCount = (n) => {
  if (!n) return '0';
  if (typeof n === 'string') return n;
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return n.toString();
};

const timeAgo = (d) => {
  if (!d) return '';
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 2592000) return `${Math.floor(s / 86400)}d ago`;
  return `${Math.floor(s / 2592000)}mo ago`;
};

const RECENT_KEY = 'mintza_search_recent';

const getRecent = () => {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch { return []; }
};
const addRecent = (q) => {
  if (!q || q.length < 2) return;
  const r = getRecent().filter(x => x !== q);
  r.unshift(q);
  localStorage.setItem(RECENT_KEY, JSON.stringify(r.slice(0, 12)));
};
const clearRecent = () => localStorage.setItem(RECENT_KEY, '[]');

// ─── Mock Data Fallback ───
const MOCK_SEARCH_VIDEOS = [
  { id: 'sv-1', title: 'Building a Full Stack App in 30 Minutes', thumbnail_url: 'https://picsum.photos/seed/sv1/640/360.jpg', duration: '28:45', is_live: false, username: 'CodeMaster', user_id: 'u-mock-1', avatar: 'https://picsum.photos/seed/cm/80/80.jpg', views: 142000, created_at: new Date(Date.now() - 7200000).toISOString(), type: 'video' },
  { id: 'sv-2', title: 'Lofi Hip Hop Radio 🎵 Beats to Relax', thumbnail_url: 'https://picsum.photos/seed/sv2/640/360.jpg', duration: '0:00', is_live: true, username: 'LofiGirl', user_id: 'u-mock-3', avatar: 'https://picsum.photos/seed/lg/80/80.jpg', views: 24000, created_at: new Date(Date.now() - 3600000).toISOString(), type: 'video' },
  { id: 'sv-3', title: 'I Survived 100 Days in Hardcore Minecraft', thumbnail_url: 'https://picsum.photos/seed/sv3/640/360.jpg', duration: '45:10', is_live: false, username: 'GameLegend', user_id: 'u-mock-4', avatar: 'https://picsum.photos/seed/gl/80/80.jpg', views: 1200000, created_at: new Date(Date.now() - 86400000).toISOString(), type: 'video' },
  { id: 'sv-4', title: 'Chill Electronic Music Mix - Deep House 2025', thumbnail_url: 'https://picsum.photos/seed/sv4/640/360.jpg', duration: '1:02:30', is_live: false, username: 'MusicVibes', user_id: 'u-mock-12', avatar: 'https://picsum.photos/seed/mv/80/80.jpg', views: 456000, created_at: new Date(Date.now() - 518400000).toISOString(), type: 'music' },
  { id: 'sv-5', title: 'Quick Life Hack #1', thumbnail_url: 'https://picsum.photos/seed/sv5/360/640.jpg', duration: '0:45', is_live: false, username: 'sarah.creates', user_id: 'u-mock-20', avatar: 'https://picsum.photos/seed/sc/80/80.jpg', views: 89000, created_at: new Date(Date.now() - 3600000).toISOString(), type: 'short' },
  { id: 'sv-6', title: 'Insane Bike Trick', thumbnail_url: 'https://picsum.photos/seed/sv6/360/640.jpg', duration: '0:30', is_live: false, username: 'alex.explores', user_id: 'u-mock-21', avatar: 'https://picsum.photos/seed/ae/80/80.jpg', views: 234000, created_at: new Date(Date.now() - 7200000).toISOString(), type: 'short' },
  { id: 'sv-7', title: '60 Second Sushi Roll', thumbnail_url: 'https://picsum.photos/seed/sv7/360/640.jpg', duration: '0:58', is_live: false, username: 'marcus.cooks', user_id: 'u-mock-22', avatar: 'https://picsum.photos/seed/mc/80/80.jpg', views: 127000, created_at: new Date(Date.now() - 14400000).toISOString(), type: 'short' },
  { id: 'sv-8', title: 'Morning Yoga Flow for Beginners', thumbnail_url: 'https://picsum.photos/seed/sv8/640/360.jpg', duration: '20:00', is_live: false, username: 'ZenLife', user_id: 'u-mock-7', avatar: 'https://picsum.photos/seed/zl/80/80.jpg', views: 340000, created_at: new Date(Date.now() - 432000000).toISOString(), type: 'video' },
  { id: 'sv-9', title: 'Why AI Will Change Everything by 2026', thumbnail_url: 'https://picsum.photos/seed/sv9/640/360.jpg', duration: '22:17', is_live: false, username: 'TechVision', user_id: 'u-mock-6', avatar: 'https://picsum.photos/seed/tv/80/80.jpg', views: 2100000, created_at: new Date(Date.now() - 259200000).toISOString(), type: 'video' },
  { id: 'sv-10', title: 'Ambient Piano - Study & Sleep', thumbnail_url: 'https://picsum.photos/seed/sv10/640/360.jpg', duration: '3:15:00', is_live: false, username: 'CalmSounds', user_id: 'u-mock-30', avatar: 'https://picsum.photos/seed/cs/80/80.jpg', views: 890000, created_at: new Date(Date.now() - 172800000).toISOString(), type: 'music' },
];

const MOCK_SEARCH_USERS = [
  { id: 'u-mock-1', username: 'CodeMaster', handle: '@codemaster', avatar: 'https://picsum.photos/seed/cm/80/80.jpg', subscribers: 245000, bio: 'Full-stack dev tutorials' },
  { id: 'u-mock-3', username: 'LofiGirl', handle: '@lofigirl', avatar: 'https://picsum.photos/seed/lg/80/80.jpg', subscribers: 12000000, bio: 'Beats to relax/study to' },
  { id: 'u-mock-4', username: 'GameLegend', handle: '@gamelegend', avatar: 'https://picsum.photos/seed/gl/80/80.jpg', subscribers: 3400000, bio: 'Gaming content creator' },
  { id: 'u-mock-6', username: 'TechVision', handle: '@techvision', avatar: 'https://picsum.photos/seed/tv/80/80.jpg', subscribers: 5600000, bio: 'Future tech explained' },
  { id: 'u-mock-12', username: 'MusicVibes', handle: '@musicvibes', avatar: 'https://picsum.photos/seed/mv/80/80.jpg', subscribers: 890000, bio: 'Electronic & chill music' },
];

const filterMock = (items, query) => {
  if (!query) return [];
  const q = query.toLowerCase();
  return items.filter(v =>
    (v.title || v.username || '').toLowerCase().includes(q) ||
    (v.handle || '').toLowerCase().includes(q)
  );
};

// ─── API Layer ───
const searchAPI = {
  search: async (query, signal) => {
    if (!query || query.length < 1) return { videos: [], users: [] };
    try {
      const res = await fetch(`${BACKEND}/api/search?q=${encodeURIComponent(query)}`, {
        headers: getAuthHeaders(), credentials: 'include', signal
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      return {
        videos: (data.videos || []).map(v => ({ ...v, type: v.is_short ? 'short' : v.category === 'Music' ? 'music' : 'video' })),
        users: data.users || []
      };
    } catch {
      if (signal?.aborted) return { videos: [], users: [] };
      return { videos: filterMock(MOCK_SEARCH_VIDEOS, query), users: filterMock(MOCK_SEARCH_USERS, query) };
    }
  },
  suggestions: async (query, signal) => {
    if (!query || query.length < 1) return [];
    try {
      const res = await fetch(`${BACKEND}/api/search/suggestions?q=${encodeURIComponent(query)}`, { signal });
      if (!res.ok) throw new Error();
      return (await res.json()).suggestions || [];
    } catch {
      if (signal?.aborted) return [];
      const q = query.toLowerCase();
      const all = [...MOCK_SEARCH_VIDEOS.map(v => v.title), ...MOCK_SEARCH_USERS.map(u => u.username)];
      return [...new Set(all.filter(s => s.toLowerCase().includes(q)))].slice(0, 6);
    }
  }
};

// ─── Filter Tabs Config ───
const FILTER_TABS = [
  { key: 'all', label: 'All', icon: Filter },
  { key: 'video', label: 'Videos', icon: Video },
  { key: 'short', label: 'Shorts', icon: Flame },
  { key: 'music', label: 'Music', icon: Music2 },
  { key: 'user', label: 'Users', icon: User },
];

// ─── Sub-components ───

// Recent Searches Display
function RecentSearches({ onSelect, onClear }) {
  const recent = useMemo(() => getRecent(), []);
  if (recent.length === 0) return null;
  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-sm font-medium text-[#aaa]">Recent</span>
        <button onClick={onClear} className="text-xs text-[#3ea6ff] hover:text-[#65b8ff] font-medium transition">Clear all</button>
      </div>
      <div className="flex flex-wrap gap-2">
        {recent.map(q => (
          <button key={q} onClick={() => onSelect(q)}
            className="flex items-center gap-2 px-3 py-1.5 bg-[#272727] hover:bg-[#3a3a3a] rounded-full text-sm text-[#e1e1e1] transition-colors">
            <History className="w-3.5 h-3.5 text-[#717171]" />
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}

// Trending Suggestions (shown when no query)
function TrendingPills({ onSelect }) {
  const trending = useMemo(() => ['React 19', 'AI tools 2025', 'Minecraft', 'Lofi beats', 'Cooking hacks', 'GTA 6'], []);
  return (
    <div className="mb-2">
      <div className="flex items-center gap-1.5 mb-2.5">
        <TrendingUp className="w-4 h-4 text-[#3ea6ff]" />
        <span className="text-sm font-medium text-[#aaa]">Trending</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {trending.map(t => (
          <button key={t} onClick={() => onSelect(t)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#272727] hover:bg-[#3a3a3a] rounded-full text-sm text-[#e1e1e1] transition-colors">
            <Sparkles className="w-3 h-3 text-[#3ea6ff]" />
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}

// Autocomplete Suggestions
function Suggestions({ items, onSelect, highlighted, setHighlighted }) {
  if (items.length === 0) return null;
  return (
    <div className="border-t border-[#303030] mt-2 pt-2">
      {items.map((s, i) => (
        <button key={s} onClick={() => onSelect(s)}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors text-left ${
            i === highlighted ? 'bg-[#3a3a3a] text-white' : 'text-[#e1e1e1] hover:bg-[#272727]'
          }`}>
          <Search className="w-4 h-4 text-[#717171] flex-shrink-0" />
          <span className="truncate">{s}</span>
        </button>
      ))}
    </div>
  );
}

// Dropdown Result Card — Video/Short/Music
function DropdownVideoCard({ video, onClick }) {
  const isShort = video.type === 'short';
  const isMusic = video.type === 'music';
  return (
    <button onClick={() => onClick(video)}
      className="w-full flex gap-3 p-2 rounded-xl hover:bg-[#272727] transition-colors text-left group">
      <div className={`relative flex-shrink-0 rounded-lg overflow-hidden bg-[#1a1a1a] ${isShort ? 'w-[72px] h-[128px]' : 'w-[160px] h-[90px]'}`}>
        <img src={video.thumbnail_url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" loading="lazy" />
        {video.is_live ? (
          <span className="absolute bottom-1 left-1 bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">LIVE</span>
        ) : (
          <span className="absolute bottom-1 right-1 bg-black/80 text-white text-[10px] px-1 py-0.5 rounded font-medium">{video.duration}</span>
        )}
        {isShort && <span className="absolute top-1 left-1 bg-[#3ea6ff] text-black text-[9px] font-bold px-1.5 py-0.5 rounded">SHORT</span>}
        {isMusic && <span className="absolute top-1 left-1 bg-[#ff0000] text-white text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5"><Music2 className="w-2.5 h-2.5" /> MUSIC</span>}
      </div>
      <div className="flex-1 min-w-0 py-0.5">
        <h4 className="text-[13px] font-medium leading-snug line-clamp-2 text-[#e1e1e1] group-hover:text-white transition-colors">{video.title}</h4>
        <p className="text-[11px] text-[#aaa] mt-1">{video.username}</p>
        <p className="text-[11px] text-[#717171]">{formatCount(video.views)} views · {timeAgo(video.created_at)}</p>
      </div>
    </button>
  );
}

// Dropdown Result Card — User
function DropdownUserCard({ user, onClick }) {
  return (
    <button onClick={() => onClick(user)}
      className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-[#272727] transition-colors text-left group">
      <img src={user.avatar} alt="" className="w-10 h-10 rounded-full object-cover flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <h4 className="text-[13px] font-medium text-[#e1e1e1] group-hover:text-white transition-colors">{user.username}</h4>
        <p className="text-[11px] text-[#717171]">{user.handle}</p>
        {user.subscribers != null && <p className="text-[11px] text-[#717171]">{formatCount(user.subscribers)} subscribers</p>}
      </div>
      <User className="w-4 h-4 text-[#717171] flex-shrink-0" />
    </button>
  );
}

// ─── FULL PAGE RESULT CARDS ───

function FullVideoCard({ video, onClick }) {
  const isShort = video.type === 'short';
  const isMusic = video.type === 'music';
  return (
    <div onClick={() => onClick(video)}
      className="flex gap-3 cursor-pointer group rounded-xl p-1.5 -m-1.5 hover:bg-[#272727] transition-colors">
      <div className={`relative flex-shrink-0 rounded-xl overflow-hidden bg-[#1a1a1a] ${isShort ? 'w-[120px] h-[213px]' : 'w-[240px] h-[135px]'}`}>
        <img src={video.thumbnail_url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" loading="lazy" />
        {video.is_live ? (
          <span className="absolute bottom-1.5 left-1.5 bg-red-600 text-white text-[11px] font-bold px-2 py-0.5 rounded">LIVE</span>
        ) : (
          <span className="absolute bottom-1.5 right-1.5 bg-black/80 text-white text-[11px] px-1.5 py-0.5 rounded font-medium">{video.duration}</span>
        )}
        {isShort && <span className="absolute top-1.5 left-1.5 bg-[#3ea6ff] text-black text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-0.5"><Flame className="w-3 h-3" /> SHORT</span>}
        {isMusic && <span className="absolute top-1.5 left-1.5 bg-[#ff0000] text-white text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-0.5"><Music2 className="w-3 h-3" /> MUSIC</span>}
      </div>
      <div className="flex-1 min-w-0 py-0.5">
        <h3 className="text-[15px] font-medium leading-snug line-clamp-2 mb-1.5 text-[#e1e1e1] group-hover:text-white transition-colors">{video.title}</h3>
        <div className="flex items-center gap-2 mb-1">
          <img src={video.avatar} alt="" className="w-6 h-6 rounded-full object-cover" />
          <span className="text-[13px] text-[#aaa] hover:text-white transition-colors">{video.username}</span>
        </div>
        <p className="text-[13px] text-[#717171]">{formatCount(video.views)} views · {timeAgo(video.created_at)}</p>
        {video.description && <p className="text-[12px] text-[#717171] mt-1.5 line-clamp-2 hidden sm:block">{video.description}</p>}
      </div>
    </div>
  );
}

function FullUserCard({ user, onClick }) {
  return (
    <div onClick={() => onClick(user)}
      className="flex items-center gap-4 cursor-pointer group p-3 -m-3 rounded-xl hover:bg-[#272727] transition-colors">
      <img src={user.avatar} alt="" className="w-14 h-14 rounded-full object-cover flex-shrink-0 group-hover:scale-105 transition-transform" />
      <div className="flex-1 min-w-0">
        <h3 className="text-[15px] font-medium text-[#e1e1e1] group-hover:text-white transition-colors">{user.username}</h3>
        <p className="text-[13px] text-[#717171]">{user.handle}</p>
        {user.subscribers != null && <p className="text-[13px] text-[#717171] mt-0.5">{formatCount(user.subscribers)} subscribers</p>}
        {user.bio && <p className="text-[12px] text-[#717171] mt-1 line-clamp-1 hidden sm:block">{user.bio}</p>}
      </div>
      <User className="w-5 h-5 text-[#717171] flex-shrink-0" />
    </div>
  );
}

// Skeleton Loaders
function FullVideoSkeleton() {
  return (
    <div className="flex gap-3 animate-pulse">
      <div className="w-[240px] h-[135px] bg-[#272727] rounded-xl flex-shrink-0" />
      <div className="flex-1 py-0.5">
        <div className="h-4 bg-[#272727] rounded w-3/4 mb-2" />
        <div className="h-3 bg-[#272727] rounded w-1/2 mb-1.5" />
        <div className="h-3 bg-[#272727] rounded w-1/3" />
      </div>
    </div>
  );
}

function FullUserSkeleton() {
  return (
    <div className="flex items-center gap-4 animate-pulse">
      <div className="w-14 h-14 bg-[#272727] rounded-full flex-shrink-0" />
      <div className="flex-1">
        <div className="h-4 bg-[#272727] rounded w-1/3 mb-2" />
        <div className="h-3 bg-[#272727] rounded w-1/4" />
      </div>
    </div>
  );
}

// ─── EMPTY STATE ───
function EmptyState({ query, filter }) {
  const messages = {
    all: `No results for "${query}"`,
    video: `No videos found for "${query}"`,
    short: `No shorts found for "${query}"`,
    music: `No music found for "${query}"`,
    user: `No users found for "${query}"`,
  };
  return (
    <div className="flex flex-col items-center justify-center py-20 text-[#717171]">
      <Search className="w-16 h-16 mb-4 opacity-20" />
      <p className="text-lg font-medium mb-1">{messages[filter] || messages.all}</p>
      <p className="text-sm">Try different keywords or check your spelling</p>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════
// MAIN EXPORTED COMPONENTS
// ═══════════════════════════════════════════════════════════

// ─── 1. INLINE SEARCH BAR (for headers) ───
export function SearchBar({ className = '', variant = 'default' }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [recent, setRecent] = useState(getRecent());
  const [highlighted, setHighlighted] = useState(-1);
  const [isListening, setIsListening] = useState(false);

  const inputRef = useRef(null);
  const wrapperRef = useRef(null);
  const abortRef = useRef(null);
  const debounceRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const fn = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setShowDropdown(false);
        setHighlighted(-1);
      }
    };
    document.addEventListener('mousedown', fn);
    document.addEventListener('touchstart', fn);
    return () => { document.removeEventListener('mousedown', fn); document.removeEventListener('touchstart', fn); };
  }, []);

  // Fetch suggestions
  useEffect(() => {
    if (abortRef.current) abortRef.current.abort();
    if (!query || query.length < 1) { setSuggestions([]); return; }
    abortRef.current = new AbortController();
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      const res = await searchAPI.suggestions(query, abortRef.current.signal);
      if (!abortRef.current.signal.aborted) setSuggestions(res);
    }, 250);
    return () => { clearTimeout(debounceRef.current); };
  }, [query]);

  const handleSelect = (text) => {
    setQuery(text);
    setShowDropdown(false);
    setHighlighted(-1);
    addRecent(text);
    setRecent(getRecent());
    navigate({ pathname: '/search', search: `?${createSearchParams({ q: text })}` });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    handleSelect(query.trim());
  };

  const handleKeyDown = (e) => {
    const items = suggestions.length > 0 ? suggestions : recent;
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlighted(h => Math.min(h + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlighted(h => Math.max(h - 1, -1)); }
    else if (e.key === 'Enter' && highlighted >= 0 && items[highlighted]) { e.preventDefault(); handleSelect(items[highlighted]); }
    else if (e.key === 'Escape') { setShowDropdown(false); setHighlighted(-1); inputRef.current?.blur(); }
  };

  const toggleVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    if (isListening) { window._srInstance?.stop(); return; }
    const r = new SR();
    window._srInstance = r;
    r.continuous = false; r.interimResults = false; r.lang = 'en-US';
    r.onstart = () => setIsListening(true);
    r.onresult = (ev) => { const t = ev.results[0][0].transcript; setQuery(t); handleSelect(t); };
    r.onend = () => setIsListening(false);
    r.onerror = () => setIsListening(false);
    try { r.start(); } catch { setIsListening(false); }
  };

  const showCompact = variant === 'compact';

  return (
    <div ref={wrapperRef} className={`relative flex items-center ${className}`}>
      <form onSubmit={handleSubmit} className="flex items-center flex-1">
        <div className={`flex items-center bg-[#121212] border border-[#303030] rounded-full overflow-hidden transition-colors focus-within:border-[#3ea6ff] ${showCompact ? 'h-9' : 'h-10'}`}>
          {!showCompact && (
            <div className="pl-4 pointer-events-none">
              <Search className="w-4 h-4 text-[#717171]" />
            </div>
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setShowDropdown(true); }}
            onFocus={() => setShowDropdown(true)}
            onKeyDown={handleKeyDown}
            placeholder="Search"
            className={`bg-transparent outline-none text-[#e1e1e1] placeholder-[#717171] ${showCompact ? 'px-3 text-sm w-44' : 'px-4 text-sm w-40 sm:w-56 md:w-64'}`}
            autoComplete="off"
          />
          {query && (
            <button type="button" onClick={() => { setQuery(''); setSuggestions([]); inputRef.current?.focus(); }}
              className="p-2 hover:bg-[#272727] transition-colors">
              <X className="w-4 h-4 text-[#717171]" />
            </button>
          )}
          <button type="submit"
            className={`${showCompact ? 'p-1.5 mr-0.5' : 'px-4 py-2 ml-1'} border-l border-[#303030] hover:bg-[#272727] transition-colors`}>
            <Search className="w-4 h-4 text-[#717171]" />
          </button>
        </div>
      </form>
      <button type="button" onClick={toggleVoice}
        className={`ml-2 flex items-center justify-center rounded-full transition-all ${
          isListening ? 'bg-red-600 text-white animate-pulse' : 'bg-[#181818] hover:bg-[#272727] text-[#e1e1e1]'
        } ${showCompact ? 'w-9 h-9' : 'w-10 h-10'}`}>
        <Mic className={showCompact ? 'w-4 h-4' : 'w-5 h-5'} />
      </button>

      {/* ─── Dropdown ─── */}
      {showDropdown && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#212121] rounded-2xl shadow-2xl border border-[#303030] z-[200] overflow-hidden animate-[fadeIn_0.15s_ease] max-h-[70vh] overflow-y-auto custom-scrollbar"
          style={{ width: showCompact ? '320px' : 'min(480px, calc(100vw - 32px))', marginLeft: showCompact ? 'auto' : '0' }}>
          <div className="p-4">
            {query.length < 1 ? (
              <>
                <RecentSearches onSelect={handleSelect} onClear={() => { clearRecent(); setRecent([]); }} />
                <TrendingPills onSelect={handleSelect} />
              </>
            ) : suggestions.length > 0 ? (
              <Suggestions items={suggestions} onSelect={handleSelect} highlighted={highlighted} setHighlighted={setHighlighted} />
            ) : (
              <div className="py-6 text-center text-[#717171] text-sm">
                <Search className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p>Type to search...</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── 2. FULL SEARCH RESULTS PAGE ───
export function SearchResultsPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [videos, setVideos] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const abortRef = useRef(null);
  const inputRef = useRef(null);

  // Read query from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q') || '';
    setQuery(q);
    if (q) performSearch(q);
    else setInitialLoad(false);
  }, []);

  // Re-search when filter changes (if we already have query)
  useEffect(() => {
    if (query && !initialLoad) performSearch(query);
  }, [activeFilter]);

  const performSearch = async (q) => {
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();
    setLoading(true);
    addRecent(q);
    try {
      const data = await searchAPI.search(q, abortRef.current.signal);
      if (!abortRef.current.signal.aborted) {
        setVideos(data.videos || []);
        setUsers(data.users || []);
      }
    } catch { /* empty */ }
    finally { if (!abortRef.current.signal.aborted) { setLoading(false); setInitialLoad(false); } }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate({ pathname: '/search', search: `?${createSearchParams({ q: query.trim() })}` }, { replace: true });
    performSearch(query.trim());
    setActiveFilter('all');
  };

  const handleVideoClick = (video) => {
    if (video.type === 'short') navigate(`/shorts?from=search&id=${video.id}`);
    else navigate(`/watch/${video.id}`);
  };

  const handleUserClick = (user) => navigate(`/viewprofile/${user.id}`);

  // Filter results
  const filteredVideos = useMemo(() => {
    if (activeFilter === 'all') return videos;
    return videos.filter(v => v.type === activeFilter);
  }, [videos, activeFilter]);

  const hasResults = filteredVideos.length > 0 || (activeFilter !== 'user' && activeFilter !== 'all' ? false : users.length > 0 && activeFilter === 'user');
  const showUsers = activeFilter === 'all' || activeFilter === 'user';
  const showVideos = activeFilter === 'all' || activeFilter !== 'user';

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-[#e1e1e1]">
      {/* Header with search */}
      <header className="sticky top-0 bg-[#0f0f0f] z-50 px-4 py-3 border-b border-[#272727]">
        <div className="max-w-[1200px] mx-auto flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-[#272727] rounded-full transition flex-shrink-0">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <form onSubmit={handleSubmit} className="flex items-center flex-1 max-w-2xl">
            <div className="flex items-center bg-[#121212] border border-[#303030] rounded-full overflow-hidden focus-within:border-[#3ea6ff] transition-colors flex-1 h-10">
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search"
                className="flex-1 bg-transparent outline-none text-sm text-[#e1e1e1] placeholder-[#717171] px-4"
                autoFocus
              />
              {query && (
                <button type="button" onClick={() => { setQuery(''); inputRef.current?.focus(); }}
                  className="p-2 hover:bg-[#272727] transition-colors">
                  <X className="w-4 h-4 text-[#717171]" />
                </button>
              )}
              <button type="submit" className="px-5 py-2.5 border-l border-[#303030] hover:bg-[#272727] transition-colors">
                <Search className="w-4 h-4 text-[#717171]" />
              </button>
            </div>
          </form>
          <button className="p-2 hover:bg-[#272727] rounded-full transition flex-shrink-0">
            <SlidersHorizontal className="w-5 h-5 text-[#aaa]" />
          </button>
        </div>
      </header>

      <div className="max-w-[1200px] mx-auto px-4 pt-4">
        {/* Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-4 no-scrollbar">
          {FILTER_TABS.map(tab => {
            const count = tab.key === 'user' ? users.length
              : tab.key === 'all' ? videos.length + users.length
              : videos.filter(v => v.type === tab.key).length;
            return (
              <button key={tab.key} onClick={() => setActiveFilter(tab.key)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all flex-shrink-0 ${
                  activeFilter === tab.key
                    ? 'bg-white text-[#0f0f0f]'
                    : 'bg-[#272727] text-[#e1e1e1] hover:bg-[#3a3a3a]'
                }`}>
                <tab.icon className="w-4 h-4" />
                {tab.label}
                {count > 0 && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                    activeFilter === tab.key ? 'bg-black/10 text-[#0f0f0f]' : 'bg-[#404040] text-[#aaa]'
                  }`}>{count}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Results */}
        {loading && initialLoad ? (
          <div className="space-y-6 pb-10">
            <div className="space-y-4">{Array.from({ length: 4 }).map((_, i) => <FullVideoSkeleton key={i} />)}</div>
          </div>
        ) : !loading && filteredVideos.length === 0 && (!showUsers || users.length === 0) ? (
          <EmptyState query={query} filter={activeFilter} />
        ) : (
          <div className="pb-20 space-y-6">
            {/* Users Section */}
            {showUsers && users.length > 0 && (activeFilter === 'all' || activeFilter === 'user') && (
              <div>
                {activeFilter === 'all' && <h3 className="text-base font-bold mb-3 text-[#e1e1e1]">Users</h3>}
                <div className={`${activeFilter === 'user' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1' : 'space-y-1'}`}>
                  {users.map(u => <FullUserCard key={u.id} user={u} onClick={handleUserClick} />)}
                </div>
                {activeFilter === 'all' && filteredVideos.length > 0 && <div className="border-b border-[#272727] my-5" />}
              </div>
            )}

            {/* Videos Section */}
            {showVideos && (
              <div className="space-y-2">
                {filteredVideos.map(v => <FullVideoCard key={v.id} video={v} onClick={handleVideoClick} />)}
              </div>
            )}

            {/* Loading more indicator */}
            {loading && !initialLoad && (
              <div className="flex justify-center py-6">
                <Loader2 className="w-6 h-6 text-[#3ea6ff] animate-spin" />
              </div>
            )}
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #404040; border-radius: 3px; }
      `}</style>
    </div>
  );
}

// ─── 3. MINI SEARCH (for Shorts page overlay) ───
export function MiniSearch({ onNavigate }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const inputRef = useRef(null);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    addRecent(query.trim());
    onNavigate?.(`/search?q=${encodeURIComponent(query.trim())}`);
    setOpen(false);
    setQuery('');
  };

  return (
    <div className="relative">
      <button onClick={() => { setOpen(true); setTimeout(() => inputRef.current?.focus(), 100); }}
        className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors"
        style={{ background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', backdropFilter: 'blur(8px)' }}>
        <Search className="w-4 h-4 text-white" />
      </button>
      {open && (
        <div className="fixed inset-0 z-[200] flex items-start justify-center pt-4 px-4" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-black/60" />
          <form onSubmit={handleSearch} className="relative w-full max-w-lg flex items-center" onClick={e => e.stopPropagation()}>
            <div className="flex items-center bg-[#212121] border border-[#404040] rounded-full overflow-hidden focus-within:border-[#3ea6ff] transition-colors flex-1 h-11 shadow-2xl">
              <input ref={inputRef} type="text" value={query} onChange={e => setQuery(e.target.value)}
                placeholder="Search videos, users, music..."
                className="flex-1 bg-transparent outline-none text-sm text-[#e1e1e1] placeholder-[#717171] px-5" />
              {query && <button type="button" onClick={() => setQuery('')} className="p-2"><X className="w-4 h-4 text-[#717171]" /></button>}
              <button type="submit" className="px-5 py-3 border-l border-[#404040] hover:bg-[#303030] transition-colors">
                <Search className="w-4 h-4 text-[#717171]" />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ─── 4. DEFAULT EXPORT = SearchBar (most common usage) ───
export default SearchBar;
