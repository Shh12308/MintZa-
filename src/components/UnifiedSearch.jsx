
import React, { useState, useEffect, useCallback, useRef, useMemo, createContext, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Search, X, Mic, Loader2, Video, User, Radio, Music,
  Flame, Clock, TrendingUp, ArrowRight, PlayCircle,
  Users, XCircle, SlidersHorizontal
} from 'lucide-react';
import { BACKEND } from '../utils/api';

/* ================================================================
   CONTEXT — Global search state shared across all pages
   ================================================================ */
const UnifiedSearchContext = createContext(null);

export const useUnifiedSearch = () => {
  const ctx = useContext(UnifiedSearchContext);
  if (!ctx) throw new Error('useUnifiedSearch must be used within <UnifiedSearchProvider>');
  return ctx;
};

export const UnifiedSearchProvider = ({ children }) => {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [results, setResults] = useState({
    videos: [], shorts: [], users: [], livestreams: [], music: []
  });
  const [loading, setLoading] = useState(false);
  const [recentSearches, setRecentSearches] = useState(() => {
    try { return JSON.parse(localStorage.getItem('mintza_recent_searches') || '[]'); }
    catch { return []; }
  });

  // Debounce
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 400);
    return () => clearTimeout(t);
  }, [query]);

  // Persist recent searches
  useEffect(() => {
    try { localStorage.setItem('mintza_recent_searches', JSON.stringify(recentSearches.slice(0, 12))); }
    catch { /* noop */ }
  }, [recentSearches]);

  const addRecent = useCallback((term) => {
    if (!term.trim()) return;
    setRecentSearches(prev => {
      const filtered = prev.filter(s => s.toLowerCase() !== term.toLowerCase());
      return [term, ...filtered].slice(0, 12);
    });
  }, []);

  const removeRecent = useCallback((term) => {
    setRecentSearches(prev => prev.filter(s => s !== term));
  }, []);

  const clearRecents = useCallback(() => setRecentSearches([]), []);

  const openSearch = useCallback((prefill = '') => {
    if (prefill) setQuery(prefill);
    setIsOpen(true);
    setActiveTab('all');
  }, []);

  const closeSearch = useCallback(() => {
    setIsOpen(false);
  }, []);

  const value = useMemo(() => ({
    query, setQuery, debouncedQuery, isOpen, setIsOpen,
    activeTab, setActiveTab, results, setResults, loading, setLoading,
    recentSearches, addRecent, removeRecent, clearRecents,
    openSearch, closeSearch,
  }), [query, debouncedQuery, isOpen, activeTab, results, loading,
    recentSearches, addRecent, removeRecent, clearRecents, openSearch, closeSearch]);

  return (
    <UnifiedSearchContext.Provider value={value}>
      {children}
    </UnifiedSearchContext.Provider>
  );
};

/* ================================================================
   API LAYER — Handles all search endpoints
   ================================================================ */
const getAuthHeaders = () => {
  const token = localStorage.getItem('mintza_token');
  return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
};

// --- Search Functions ---
const categorizeResults = (items, query) => {
  const q = query.toLowerCase();
  return {
    videos: items.filter(i => !i.is_short && !i.is_live && (i.title || '').toLowerCase().includes(q)).map(v => ({ ...v, type: 'video' })),
    shorts: items.filter(i => i.is_short && (i.title || '').toLowerCase().includes(q)).map(v => ({ ...v, type: 'short' })),
    users: items.filter(i => i.username && (i.username || '').toLowerCase().includes(q)).map(u => ({ ...u, type: 'user' })),
    livestreams: items.filter(i => i.is_live && (i.title || '').toLowerCase().includes(q)).map(l => ({ ...l, type: 'livestream' })),
    music: [],
  };
};

const searchAll = async (query, signal) => {
  if (!query || query.length < 1) return { videos: [], shorts: [], users: [], livestreams: [], music: [] };
  
  const emptyResult = { videos: [], shorts: [], users: [], livestreams: [], music: [] };

  // Try real API first
  try {
    const res = await fetch(`${BACKEND}/api/search?q=${encodeURIComponent(query)}&limit=20`, {
      headers: getAuthHeaders(),
      signal,
      credentials: 'include'
    });
    if (res.ok) {
      const data = await res.json();
      if (data.videos || data.shorts || data.users || data.livestreams || data.music) {
        return {
          videos: (data.videos || []).map(v => ({ ...v, type: 'video' })),
          shorts: (data.shorts || []).map(v => ({ ...v, type: 'short' })),
          users: (data.users || []).map(u => ({ ...u, type: 'user' })),
          livestreams: (data.livestreams || []).map(l => ({ ...l, type: 'livestream' })),
          music: (data.music || []).map(m => ({ ...m, type: 'music' })),
        };
      }
      // If API returns a flat array, categorize them
      if (Array.isArray(data.data)) {
        return categorizeResults(data.data, query);
      }
      return emptyResult;
    }
  } catch (e) {
    if (e.name === 'AbortError') return emptyResult;
  }

  // Fallback: try individual endpoints
  try {
    const [vidRes, userRes] = await Promise.allSettled([
      fetch(`${BACKEND}/api/videos?q=${encodeURIComponent(query)}&limit=10`, { headers: getAuthHeaders(), signal, credentials: 'include' }),
      fetch(`${BACKEND}/api/users/search?q=${encodeURIComponent(query)}&limit=10`, { headers: getAuthHeaders(), signal, credentials: 'include' }),
    ]);
    
    const vids = vidRes.status === 'fulfilled' && vidRes.value.ok ? await vidRes.value.json() : null;
    const usrs = userRes.status === 'fulfilled' && userRes.value.ok ? await userRes.value.json() : null;
    
    return {
      videos: (vids?.data || []).filter(v => !v.is_short && !v.is_live).map(v => ({ ...v, type: 'video' })),
      shorts: (vids?.data || []).filter(v => v.is_short).map(v => ({ ...v, type: 'short' })),
      users: (usrs?.users || []).map(u => ({ ...u, type: 'user' })),
      livestreams: (vids?.data || []).filter(v => v.is_live).map(v => ({ ...v, type: 'livestream' })),
      music: [],
    };
  } catch (e) {
    if (e.name === 'AbortError') return emptyResult;
    return emptyResult;
  }
};

/* ================================================================
   SEARCH HOOK — Auto-fetches when debouncedQuery changes
   ================================================================ */
export const useSearchResults = () => {
  const { debouncedQuery, setResults, setLoading, loading, addRecent } = useUnifiedSearch();
  const abortRef = useRef(null);
  const mountedRef = useRef(true);
  const lastQueryRef = useRef('');

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 1) {
      setResults({ videos: [], shorts: [], users: [], livestreams: [], music: [] });
      setLoading(false);
      return;
    }
    if (debouncedQuery === lastQueryRef.current) return;
    lastQueryRef.current = debouncedQuery;

    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    searchAll(debouncedQuery, abortRef.current.signal).then(data => {
      if (mountedRef.current) {
        setResults(data);
        setLoading(false);
        addRecent(debouncedQuery);
      }
    }).catch(() => {
      if (mountedRef.current) setLoading(false);
    });
  }, [debouncedQuery, setResults, setLoading, addRecent]);

  return { loading };
};

/* ================================================================
   FORMATTERS
   ================================================================ */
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

/* ================================================================
   RESULT CARD COMPONENTS
   ================================================================ */

// --- Video Result Card ---
const VideoResultCard = ({ video, onClose }) => {
  const navigate = useNavigate();
  const goTo = () => { onClose(); navigate(`/watch/${video.id}`); };
  const goToUser = (e) => { e.stopPropagation(); onClose(); navigate(`/viewprofile/${video.userId || video.user_id || video.username}`); };

  return (
    <button onClick={goTo} className="w-full flex gap-3 p-2 rounded-xl hover:bg-white/5 transition-colors text-left group" type="button">
      <div className="relative w-[160px] sm:w-[180px] aspect-video rounded-lg overflow-hidden bg-white/5 flex-shrink-0">
        <img src={video.thumbnail_url || video.thumbnail} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" loading="lazy" />
        <span className="absolute bottom-1 right-1 bg-black/80 text-[11px] px-1.5 py-0.5 rounded font-medium">{video.duration || ''}</span>
      </div>
      <div className="flex-1 min-w-0 py-0.5">
        <h4 className="text-sm font-medium text-white line-clamp-2 leading-snug group-hover:text-[#3ea6ff] transition-colors">{video.title}</h4>
        <div className="flex items-center gap-1.5 mt-2">
          <img src={video.avatar || video.profile_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(video.username)}&background=3a3a3a&color=f1f1f1&size=32`} className="w-5 h-5 rounded-full" alt="" onClick={goToUser} />
          <span className="text-xs text-[#aaa] hover:text-white cursor-pointer transition-colors" onClick={goToUser}>{video.username}</span>
        </div>
        <p className="text-xs text-[#717171] mt-1">{formatCount(video.views)} views · {timeAgo(video.created_at)}</p>
      </div>
    </button>
  );
};

// --- Short Result Card ---
const ShortResultCard = ({ short, onClose }) => {
  const navigate = useNavigate();
  const goTo = () => { onClose(); navigate(`/shorts?video=${short.id}`); };
  const goToUser = (e) => { e.stopPropagation(); onClose(); navigate(`/viewprofile/${short.userId || short.user_id || short.username}`); };

  return (
    <button onClick={goTo} className="flex flex-col w-[110px] sm:w-[120px] flex-shrink-0 group" type="button">
      <div className="relative aspect-[9/16] rounded-xl overflow-hidden bg-white/5">
        <img src={short.thumbnail_url || short.video_url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" loading="lazy" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <div className="absolute bottom-2 left-2 right-2">
          <p className="text-[11px] text-white font-medium line-clamp-2 leading-tight drop-shadow">{short.title}</p>
        </div>
        <div className="absolute top-2 left-2">
          <span className="bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">Short</span>
        </div>
      </div>
      <div className="flex items-center gap-1.5 mt-2 px-0.5">
        <img src={short.avatar || short.profile_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(short.username)}&background=3a3a3a&color=f1f1f1&size=24`} className="w-4 h-4 rounded-full" alt="" onClick={goToUser} />
        <span className="text-[11px] text-[#aaa] truncate" onClick={goToUser}>{short.username}</span>
      </div>
      <p className="text-[10px] text-[#717171] px-0.5 mt-0.5">{formatCount(short.views || short.likes)} views</p>
    </button>
  );
};

// --- User Result Card ---
const UserResultCard = ({ user, onClose }) => {
  const navigate = useNavigate();
  const goTo = () => { onClose(); navigate(`/viewprofile/${user.id || user.userId}`); };

  return (
    <button onClick={goTo} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors text-left group" type="button">
      <div className="relative">
        <img src={user.avatar || user.profile_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.username)}&background=3a3a3a&color=f1f1f1&size=80`} className="w-12 h-12 rounded-full object-cover" alt="" />
        <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-[#3ea6ff] rounded-full flex items-center justify-center">
          <User size={8} className="text-white" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-medium text-white group-hover:text-[#3ea6ff] transition-colors">{user.username}</h4>
        <p className="text-xs text-[#717171]">{user.handle || `@${user.username}`}</p>
        {user.bio && <p className="text-xs text-[#aaa] mt-0.5 line-clamp-1">{user.bio}</p>}
        {user.followers !== undefined && (
          <p className="text-[11px] text-[#717171] mt-0.5">{formatCount(user.followers)} followers</p>
        )}
      </div>
      <ArrowRight size={16} className="text-[#404040] group-hover:text-[#3ea6ff] transition-colors flex-shrink-0" />
    </button>
  );
};

// --- Livestream Result Card ---
const LivestreamResultCard = ({ stream, onClose }) => {
  const navigate = useNavigate();
  const goTo = () => { onClose(); navigate(`/live/${stream.id}`); };
  const goToUser = (e) => { e.stopPropagation(); onClose(); navigate(`/viewprofile/${stream.userId || stream.user_id || stream.username}`); };

  return (
    <button onClick={goTo} className="w-full flex gap-3 p-2 rounded-xl hover:bg-white/5 transition-colors text-left group" type="button">
      <div className="relative w-[160px] sm:w-[180px] aspect-video rounded-lg overflow-hidden bg-white/5 flex-shrink-0">
        <img src={stream.thumbnail || stream.thumbnail_url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" loading="lazy" />
        <div className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" /> LIVE
        </div>
        <div className="absolute bottom-2 left-2 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1">
          <Users size={10} /> {formatCount(stream.viewers)}
        </div>
      </div>
      <div className="flex-1 min-w-0 py-0.5">
        <h4 className="text-sm font-medium text-white line-clamp-2 leading-snug group-hover:text-[#ff4444] transition-colors">{stream.title}</h4>
        <div className="flex items-center gap-1.5 mt-2">
          <img src={stream.avatar || stream.profile_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(stream.username)}&background=3a3a3a&color=f1f1f1&size=32`} className="w-5 h-5 rounded-full" alt="" onClick={goToUser} />
          <span className="text-xs text-[#aaa] hover:text-white cursor-pointer transition-colors" onClick={goToUser}>{stream.username}</span>
        </div>
        {stream.category && <span className="inline-block mt-1.5 text-[10px] font-medium text-[#aaa] bg-[#272727] px-2 py-0.5 rounded">{stream.category}</span>}
      </div>
    </button>
  );
};

// --- Music Result Card ---
const MusicResultCard = ({ track, onClose }) => {
  const navigate = useNavigate();
  const goTo = () => { onClose(); navigate(`/music/${track.id}`); };

  return (
    <button onClick={goTo} className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/5 transition-colors text-left group" type="button">
      <div className="w-12 h-12 rounded-lg overflow-hidden bg-white/5 flex-shrink-0 relative">
        <img src={track.thumbnail_url || track.cover || track.cover_url} alt="" className="w-full h-full object-cover" loading="lazy" />
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/40 transition-colors">
          <PlayCircle size={20} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-medium text-white group-hover:text-[#3ea6ff] transition-colors truncate">{track.title}</h4>
        <p className="text-xs text-[#aaa] truncate">{track.artist}</p>
      </div>
      <div className="text-right flex-shrink-0">
        <p className="text-xs text-[#717171]">{track.duration}</p>
        <p className="text-[10px] text-[#717171]">{formatCount(track.plays || track.play_count)} plays</p>
      </div>
    </button>
  );
};

/* ================================================================
   RECENT SEARCHES SECTION
   ================================================================ */
const RecentSearches = () => {
  const { recentSearches, setQuery, removeRecent, clearRecents } = useUnifiedSearch();

  if (recentSearches.length === 0) return null;

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-medium text-[#aaa]">Recent</h3>
        {recentSearches.length > 3 && (
          <button onClick={clearRecents} className="text-xs text-[#3ea6ff] hover:text-[#65b8ff] transition-colors">Clear all</button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {recentSearches.map((term) => (
          <div key={term} className="flex items-center gap-1.5 bg-[#272727] hover:bg-[#3a3a3a] rounded-full pl-3 pr-1.5 py-1.5 transition-colors group">
            <button onClick={() => setQuery(term)} className="text-sm text-[#f1f1f1] hover:text-white transition-colors" type="button">{term}</button>
            <button onClick={() => removeRecent(term)} className="p-0.5 rounded-full hover:bg-[#404040] text-[#717171] hover:text-white transition-colors" type="button">
              <X size={12} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ================================================================
   TAB BAR
   ================================================================ */
const TABS = [
  { key: 'all', label: 'All', icon: SlidersHorizontal },
  { key: 'videos', label: 'Videos', icon: Video },
  { key: 'shorts', label: 'Shorts', icon: Flame },
  { key: 'users', label: 'Users', icon: User },
  { key: 'livestreams', label: 'Live', icon: Radio },
  { key: 'music', label: 'Music', icon: Music },
];

const SearchTabBar = () => {
  const { activeTab, setActiveTab, results, debouncedQuery } = useUnifiedSearch();

  const getCounts = () => {
    const r = results;
    return {
      all: r.videos.length + r.shorts.length + r.users.length + r.livestreams.length + r.music.length,
      videos: r.videos.length,
      shorts: r.shorts.length,
      users: r.users.length,
      livestreams: r.livestreams.length,
      music: r.music.length,
    };
  };

  const counts = getCounts();
  const hasResults = counts.all > 0;

  return (
    <div className="flex gap-1 overflow-x-auto pb-1 hide-scrollbar border-b border-[#272727] -mx-4 px-4">
      {TABS.map(tab => {
        const count = counts[tab.key];
        if (debouncedQuery && hasResults && count === 0 && tab.key !== 'all') return null;
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors flex-shrink-0 ${isActive
              ? 'text-white border-white'
              : 'text-[#aaa] border-transparent hover:text-white hover:border-[#717171]'
            }`}
            type="button"
          >
            <tab.icon size={15} />
            {tab.label}
            {debouncedQuery && count > 0 && (
              <span className={`text-[11px] px-1.5 py-0.5 rounded-full ${isActive ? 'bg-white/10' : 'bg-[#272727]'}`}>{count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
};

/* ================================================================
   RESULTS SECTION
   ================================================================ */
const SearchResults = ({ onClose }) => {
  const { results, activeTab, debouncedQuery, loading } = useUnifiedSearch();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <Loader2 size={28} className="animate-spin text-[#3ea6ff]" />
        <p className="text-sm text-[#aaa]">Searching for "{debouncedQuery}"...</p>
      </div>
    );
  }

  if (!debouncedQuery) return null;

  const { videos, shorts, users, livestreams, music } = results;
  const total = videos.length + shorts.length + users.length + livestreams.length + music.length;

  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
        <Search size={48} className="text-[#272727]" />
        <p className="text-lg font-medium text-white">No results found</p>
        <p className="text-sm text-[#717171] max-w-xs">Try different keywords or check your spelling for "{debouncedQuery}"</p>
      </div>
    );
  }

  const renderSection = (title, items, CardComponent, icon) => {
  if (items.length === 0) return null;
  const SectionIcon = icon;
  return (
    <div className="mb-8">
      <div className="flex items-center gap-2 mb-3">
        <SectionIcon size={16} className="text-[#3ea6ff]" />
        <h3 className="text-sm font-medium text-[#aaa]">{title}</h3>
        <span className="text-xs text-[#717171]">({items.length})</span>
      </div>
      {title === 'Shorts' ? (
        <div className="flex gap-3 overflow-x-auto pb-2 hide-scrollbar -mx-4 px-4">
          {items.map(item => <ShortResultCard key={item.id} short={item} onClose={onClose} />)}
        </div>
      ) : (
        <div className="space-y-1">
          {(() => {
            const propName =
              title === 'Users'
                ? 'user'
                : title === 'Live'
                  ? 'stream'
                  : title === 'Music'
                    ? 'track'
                    : 'video';
            return items.map((item) => (
              <CardComponent
                key={item.id}
                {...{ [propName]: item }}
                onClose={onClose}
              />
            ));
          })()}
        </div>
      )}
    </div>
  );
};

  if (activeTab === 'all') {
    return (
      <div className="py-4 -mx-4 px-4">
        {renderSection('Users', users, UserResultCard, User)}
        {renderSection('Videos', videos, VideoResultCard, Video)}
        {renderSection('Shorts', shorts, ShortResultCard, Flame)}
        {renderSection('Live', livestreams, LivestreamResultCard, Radio)}
        {renderSection('Music', music, MusicResultCard, Music)}
      </div>
    );
  }

  const tabMap = {
    videos: { items: videos, Card: VideoResultCard, title: 'Videos', icon: Video },
    shorts: { items: shorts, Card: ShortResultCard, title: 'Shorts', icon: Flame },
    users: { items: users, Card: UserResultCard, title: 'Users', icon: User },
    livestreams: { items: livestreams, Card: LivestreamResultCard, title: 'Live Now', icon: Radio },
    music: { items: music, Card: MusicResultCard, title: 'Music', icon: Music },
  };

  const current = tabMap[activeTab];
  if (!current) return null;

  return (
    <div className="py-4 -mx-4 px-4">
      {renderSection(current.title, current.items, current.Card, current.icon)}
    </div>
  );
};

/* ================================================================
   SEARCH BAR — Inline component for page headers
   ================================================================ */
export const SearchBar = ({
  variant = 'default', // 'default' | 'compact' | 'minimal'
  placeholder = 'Search',
  className = '',
  showMic = true,
}) => {
  const { query, setQuery, openSearch, isOpen } = useUnifiedSearch();
  const inputRef = useRef(null);
  const [isListening, setIsListening] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) openSearch(query);
  };

  const handleFocus = () => {
    setIsFocused(true);
    if (query.trim()) openSearch(query);
  };

  const toggleVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    if (isListening) { window._mintzaRec?.stop(); return; }
    const rec = new SR();
    window._mintzaRec = rec;
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onstart = () => setIsListening(true);
    rec.onresult = (e) => { const t = e.results[0][0].transcript; setQuery(t); openSearch(t); };
    rec.onend = () => setIsListening(false);
    rec.onerror = () => setIsListening(false);
    try { rec.start(); } catch { setIsListening(false); }
  };

  const isCompact = variant === 'compact';
  const isMinimal = variant === 'minimal';

  return (
    <form onSubmit={handleSubmit} className={`relative flex items-center ${className}`}>
      <div className={`relative flex items-center w-full transition-all duration-200 ${
        isMinimal
          ? 'group'
          : isCompact
            ? 'bg-[#18181b] border border-[#303030] focus-within:border-[#3ea6ff] rounded-full'
            : 'bg-[#18181b] border border-transparent focus-within:border-[#3ea6ff] rounded-full'
      }`}>
        {!isMinimal && (
          <div className="pl-4 pointer-events-none">
            <Search size={isCompact ? 15 : 18} className="text-[#717171]" />
          </div>
        )}

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={handleFocus}
          placeholder={placeholder}
          className={`bg-transparent outline-none text-[#f1f1f1] placeholder-[#717171] transition-all ${
            isMinimal
              ? 'w-0 group-hover:w-48 focus:w-48 px-0 group-hover:px-3 focus:px-3 text-sm'
              : isCompact
                ? 'w-full px-3 py-1.5 text-sm'
                : 'w-full px-4 py-2 text-sm'
          }`}
        />

        {query && !isMinimal && (
          <button type="button" onClick={() => setQuery('')}
            className="p-1.5 mr-1 rounded-full hover:bg-[#303030] text-[#717171] hover:text-white transition-colors">
            <X size={16} />
          </button>
        )}

        {!isMinimal && (
          <button type="submit"
            className={`flex items-center justify-center border-l border-[#303030] hover:bg-[#272727] transition-colors ${
              isCompact ? 'px-3 py-1.5' : 'px-4 py-2 rounded-r-full'
            }`}>
            <Search size={isCompact ? 15 : 18} className="text-[#717171]" />
          </button>
        )}
      </div>

      {showMic && !isMinimal && (
        <button type="button" onClick={toggleVoice}
          className={`ml-2 p-2 rounded-full transition-all ${
            isListening
              ? 'bg-red-600 text-white animate-pulse'
              : 'bg-[#18181b] hover:bg-[#272727] text-[#717171] hover:text-white'
          }`}>
          <Mic size={18} />
        </button>
      )}
    </form>
  );
};

/* ================================================================
   SEARCH OVERLAY — Full-screen search results view
   ================================================================ */
export const SearchOverlay = () => {
  const { isOpen, closeSearch, query, setQuery, debouncedQuery } = useUnifiedSearch();
  const inputRef = useRef(null);
  const [isListening, setIsListening] = useState(false);

  useSearchResults();

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    const fn = (e) => { if (e.key === 'Escape' && isOpen) closeSearch(); };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [isOpen, closeSearch]);

  // Voice search
  const toggleVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    if (isListening) { window._mintzaRec2?.stop(); return; }
    const rec = new SR();
    window._mintzaRec2 = rec;
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';
    rec.onstart = () => setIsListening(true);
    rec.onresult = (e) => { const t = e.results[0][0].transcript; setQuery(t); };
    rec.onend = () => setIsListening(false);
    rec.onerror = () => setIsListening(false);
    try { rec.start(); } catch { setIsListening(false); }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] bg-[#0f0f0f] flex flex-col animate-[fadeIn_0.15s_ease]">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-[#272727] flex-shrink-0">
        <button onClick={closeSearch} className="p-2 hover:bg-[#272727] rounded-full transition-colors flex-shrink-0" type="button">
          <ArrowRight size={20} className="text-white rotate-180" />
        </button>

        <div className="flex-1 flex items-center bg-[#18181b] rounded-full border border-[#303030] focus-within:border-[#3ea6ff] transition-colors">
          <div className="pl-4 pointer-events-none">
            <Search size={18} className="text-[#717171]" />
          </div>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search videos, shorts, users, live streams, music..."
            className="flex-1 bg-transparent outline-none text-[#f1f1f1] placeholder-[#717171] px-4 py-2.5 text-sm"
          />
          {query && (
            <button onClick={() => setQuery('')} className="p-1.5 mr-1 rounded-full hover:bg-[#303030] text-[#717171] hover:text-white transition-colors" type="button">
              <X size={16} />
            </button>
          )}
        </div>

        <button onClick={toggleVoice} type="button"
          className={`p-2.5 rounded-full transition-all flex-shrink-0 ${
            isListening ? 'bg-red-600 text-white animate-pulse' : 'bg-[#18181b] hover:bg-[#272727] text-[#717171] hover:text-white'
          }`}>
          <Mic size={18} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex-shrink-0">
        <SearchTabBar />
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto">
        {!debouncedQuery ? (
          <div className="px-4 pt-4">
            <RecentSearches />

            {/* Trending suggestions when no query */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp size={16} className="text-[#3ea6ff]" />
                <h3 className="text-sm font-medium text-[#aaa]">Trending</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {[
                  { text: 'React 19 new features', icon: '🔥' },
                  { text: 'GTA 6 trailer', icon: '🎮' },
                  { text: 'Lofi beats to study', icon: '🎵' },
                  { text: 'AI tools 2025', icon: '🤖' },
                  { text: 'Minecraft hardcore', icon: '⛏️' },
                  { text: 'Cooking tutorials', icon: '🍳' },
                ].map(item => (
                  <button
                    key={item.text}
                    onClick={() => setQuery(item.text)}
                    className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors text-left"
                    type="button"
                  >
                    <span className="text-lg">{item.icon}</span>
                    <span className="text-sm text-[#f1f1f1]">{item.text}</span>
                    <TrendingUp size={12} className="text-[#717171] ml-auto flex-shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <SearchResults onClose={closeSearch} />
        )}
      </div>

      {/* Global styles */}
      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
};

/* ================================================================
   QUICK SEARCH — Dropdown for inline header use
   ================================================================ */
export const QuickSearchDropdown = ({ children }) => {
  const { isOpen, query, results, loading, debouncedQuery, openSearch, closeSearch } = useUnifiedSearch();
  const [showDropdown, setShowDropdown] = useState(false);
  const containerRef = useRef(null);

  useSearchResults();

  useEffect(() => {
    const fn = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setShowDropdown(false);
    };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, []);

  // Show dropdown when focused with query, hide when overlay opens
  useEffect(() => {
    if (isOpen) setShowDropdown(false);
  }, [isOpen]);

  const shouldShowDropdown = showDropdown && query.length >= 1 && !isOpen;
  const { videos, shorts, users, livestreams } = results;
  const quickResults = [...users.slice(0, 2), ...videos.slice(0, 3), ...shorts.slice(0, 3), ...livestreams.slice(0, 2)];
  const hasResults = quickResults.length > 0;

  return (
    <div ref={containerRef} className="relative">
      <div onFocus={() => { if (query.trim()) setShowDropdown(true); }}>
        {children}
      </div>

      {shouldShowDropdown && (
        <div className="absolute top-full mt-2 left-0 right-0 bg-[#222222] rounded-2xl shadow-2xl border border-[#333333] overflow-hidden z-[100] animate-[fadeIn_0.12s_ease] max-h-[70vh] flex flex-col">
          {loading ? (
            <div className="flex items-center justify-center py-8 gap-2">
              <Loader2 size={18} className="animate-spin text-[#3ea6ff]" />
              <span className="text-sm text-[#aaa]">Searching...</span>
            </div>
          ) : hasResults ? (
            <>
              <div className="overflow-y-auto flex-1 p-2">
                {/* Users first */}
                {users.slice(0, 2).map(u => (
                  <button key={`qu-${u.id}`} onClick={() => { setShowDropdown(false); }}
                    className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-colors text-left" type="button">
                    <img src={u.avatar || u.profile_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.username)}&background=3a3a3a&color=f1f1f1&size=64`} className="w-9 h-9 rounded-full" alt="" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white truncate">{u.username}</p>
                      <p className="text-xs text-[#717171]">{u.handle || '@' + u.username} · {formatCount(u.followers)} followers</p>
                    </div>
                    <User size={14} className="text-[#404040]" />
                  </button>
                ))}

                {/* Videos */}
                {videos.slice(0, 3).map(v => (
                  <button key={`qv-${v.id}`} onClick={() => { setShowDropdown(false); }}
                    className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-colors text-left" type="button">
                    <div className="relative w-[100px] aspect-video rounded-lg overflow-hidden bg-white/5 flex-shrink-0">
                      <img src={v.thumbnail_url || v.thumbnail} alt="" className="w-full h-full object-cover" loading="lazy" />
                      <span className="absolute bottom-0.5 right-0.5 bg-black/80 text-[9px] px-1 py-0.5 rounded">{v.duration}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white line-clamp-2 leading-snug">{v.title}</p>
                      <p className="text-xs text-[#717171] mt-1">{v.username} · {formatCount(v.views)} views</p>
                    </div>
                    <Video size={14} className="text-[#404040] flex-shrink-0" />
                  </button>
                ))}

                {/* Shorts */}
                {shorts.slice(0, 3).map(s => (
                  <button key={`qs-${s.id}`} onClick={() => { setShowDropdown(false); }}
                    className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-colors text-left" type="button">
                    <div className="relative w-[50px] aspect-[9/16] rounded-lg overflow-hidden bg-white/5 flex-shrink-0">
                      <img src={s.thumbnail_url || s.video_url} alt="" className="w-full h-full object-cover" loading="lazy" />
                      <span className="absolute top-0.5 left-0.5 bg-red-600 text-[7px] font-bold px-1 py-px rounded text-white">S</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white line-clamp-1">{s.title}</p>
                      <p className="text-xs text-[#717171] mt-0.5">{s.username} · {formatCount(s.views)} views</p>
                    </div>
                    <Flame size={14} className="text-[#404040] flex-shrink-0" />
                  </button>
                ))}

                {/* Livestreams */}
                {livestreams.slice(0, 2).map(l => (
                  <button key={`ql-${l.id}`} onClick={() => { setShowDropdown(false); }}
                    className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-colors text-left" type="button">
                    <div className="relative w-[100px] aspect-video rounded-lg overflow-hidden bg-white/5 flex-shrink-0">
                      <img src={l.thumbnail || l.thumbnail_url} alt="" className="w-full h-full object-cover" loading="lazy" />
                      <span className="absolute top-1 left-1 bg-red-600 text-[8px] font-bold px-1 py-px rounded text-white flex items-center gap-0.5"><span className="w-1 h-1 bg-white rounded-full animate-pulse" />LIVE</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white line-clamp-2 leading-snug">{l.title}</p>
                      <p className="text-xs text-[#717171] mt-1">{l.username} · {formatCount(l.viewers)} watching</p>
                    </div>
                    <Radio size={14} className="text-[#404040] flex-shrink-0" />
                  </button>
                ))}
              </div>

              {/* See all button */}
              <button
                onClick={() => { setShowDropdown(false); openSearch(query); }}
                className="w-full flex items-center justify-center gap-2 py-3 border-t border-[#333333] text-sm text-[#3ea6ff] hover:bg-white/5 transition-colors"
                type="button"
              >
                <Search size={14} />
                See all results for "{debouncedQuery}"
              </button>
            </>
          ) : (
            <div className="p-6 text-center">
              <Search size={24} className="text-[#303030] mx-auto mb-2" />
              <p className="text-sm text-[#717171]">No results for "{debouncedQuery}"</p>
              <button
                onClick={() => { setShowDropdown(false); openSearch(query); }}
                className="text-xs text-[#3ea6ff] mt-2 hover:underline"
                type="button"
              >
                Search anyway
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ================================================================
   MOBILE SEARCH BUTTON — FAB for pages without inline search
   ================================================================ */
export const MobileSearchButton = () => {
  const { openSearch } = useUnifiedSearch();
  return (
    <button
      onClick={() => openSearch()}
      className="md:hidden flex items-center gap-2 bg-[#18181b] border border-[#303030] rounded-full px-3 py-1.5 text-[#717171] text-sm flex-1 max-w-[200px]"
      type="button"
    >
      <Search size={16} />
      <span>Search</span>
    </button>
  );
};

