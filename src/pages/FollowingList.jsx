import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  Loader2,
  UserPlus,
  UserCheck,
  MessageSquare,
  Users,
  Search,
  X,
} from 'lucide-react';
import axios from 'axios';
import { BACKEND } from '../utils/api';

export default function FollowingList() {
  const { userId } = useParams();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  /* ── auth helper ── */
  const getAuthHeaders = () => {
    const token = localStorage.getItem('mintza_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  /* ── fetch following ── */
  const fetchUsers = useCallback(
    async (offset = 0) => {
      if (offset === 0) setLoading(true);
      else setLoadingMore(true);

      try {
        const res = await axios.get(
          `${BACKEND}/api/users/${userId}/following?limit=25&offset=${offset}`,
          { headers: getAuthHeaders() }
        );

        if (offset === 0) {
          setUsers(res.data.following || []);
          setTotal(res.data.total || 0);
        } else {
          setUsers((prev) => [...prev, ...(res.data.following || [])]);
        }
        setHasMore(res.data.hasMore || false);
      } catch (err) {
        console.error('Fetch following error:', err);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  /* ── local follow / unfollow ── */
  const toggleFollow = async (e, targetId, currentlyFollowing) => {
    e.stopPropagation();
    try {
      if (currentlyFollowing) {
        await axios.delete(`${BACKEND}/api/users/${targetId}/follow`, {
          headers: getAuthHeaders(),
        });
      } else {
        await axios.post(
          `${BACKEND}/api/users/${targetId}/follow`,
          {},
          { headers: getAuthHeaders() }
        );
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.id === targetId
            ? {
                ...u,
                is_following: !currentlyFollowing,
                followers_count: u.followers_count + (currentlyFollowing ? -1 : 1),
              }
            : u
        )
      );
    } catch (err) {
      console.error('Toggle follow error:', err);
    }
  };

  /* ── start direct message ── */
  const startChat = async (e, user) => {
    e.stopPropagation();
    try {
      const res = await axios.post(
        `${BACKEND}/api/chats/direct`,
        { userId: user.id },
        { headers: getAuthHeaders() }
      );

      navigate('/messages', {
        state: {
          openChat: {
            id: res.data.id,
            name: user.username,
            avatar: user.profile_url,
            type: res.data.type,
            otherUserId: user.id,
          },
        },
      });
    } catch (err) {
      console.error('Start chat error:', err);
    }
  };

  /* ── filtered list ── */
  const filteredUsers = searchQuery.trim()
    ? users.filter((u) =>
        u.username.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : users;

  /* ── relative time ── */
  const timeAgo = (dateStr) => {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    const days = Math.floor(hrs / 24);
    if (days < 30) return `${days}d`;
    const months = Math.floor(days / 30);
    return `${months}mo`;
  };

  return (
    <div className="min-h-[100dvh] bg-[#09090b] text-white flex flex-col font-sans">
      {/* ═══════ HEADER ═══════ */}
      <div className="sticky top-0 z-20 bg-[#09090b]/95 backdrop-blur-lg border-b border-white/5">
        <div className="flex items-center gap-3 px-4 pt-12 pb-3">
          <button
            onClick={() => navigate(-1)}
            className="p-1 -ml-1 hover:bg-white/5 rounded-full transition-colors"
          >
            <ChevronLeft size={26} />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold tracking-tight">Following</h1>
            <p className="text-xs text-gray-500">
              {total} {total === 1 ? 'user' : 'users'}
            </p>
          </div>
          <button
            onClick={() => setShowSearch(!showSearch)}
            className={`p-2 rounded-full transition-colors ${
              showSearch ? 'bg-white/10 text-white' : 'hover:bg-white/5 text-gray-400'
            }`}
          >
            {showSearch ? <X size={20} /> : <Search size={20} />}
          </button>
        </div>

        {/* ═══════ SEARCH BAR ═══════ */}
        {showSearch && (
          <div className="px-4 pb-3 animate-fade-in">
            <div className="relative">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                size={16}
              />
              <input
                type="text"
                placeholder="Search following..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
                className="w-full bg-[#1e1e1e] text-gray-200 pl-9 pr-9 py-2.5 rounded-xl border border-transparent focus:border-blue-500/50 focus:outline-none transition-colors placeholder-gray-600 text-sm"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ═══════ CONTENT ═══════ */}
      <div className="flex-1 overflow-y-auto custom-scroll">
        {loading ? (
          /* ── skeleton loader ── */
          <div className="px-4 py-4 space-y-1">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-3 animate-pulse"
              >
                <div className="w-12 h-12 rounded-full bg-white/5" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-white/5 rounded w-1/3" />
                  <div className="h-3 bg-white/5 rounded w-1/4" />
                </div>
                <div className="w-20 h-8 bg-white/5 rounded-full" />
              </div>
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          /* ── empty state ── */
          <div className="flex flex-col items-center justify-center py-24 px-6 text-center">
            <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-5">
              <Users size={32} className="text-gray-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-300 mb-2">
              {searchQuery ? 'No results found' : 'Not following anyone'}
            </h3>
            <p className="text-sm text-gray-500 max-w-[260px]">
              {searchQuery
                ? `No users matching "${searchQuery}"`
                : 'When you follow people, they\'ll show up here'}
            </p>
            {!searchQuery && (
              <button
                onClick={() => navigate('/explore')}
                className="mt-6 px-5 py-2.5 bg-blue-500 text-white text-sm font-semibold rounded-full hover:bg-blue-600 transition-colors"
              >
                Discover People
              </button>
            )}
          </div>
        ) : (
          /* ── user list ── */
          <div className="px-2 py-2">
            {filteredUsers.map((user, index) => (
              <UserRow
                key={user.id}
                user={user}
                index={index}
                timeAgo={timeAgo}
                onToggleFollow={toggleFollow}
                onStartChat={startChat}
                onViewProfile={() => navigate(`/viewprofile/${user.id}`)}
              />
            ))}
          </div>
        )}

        {/* ── load more ── */}
        {hasMore && !searchQuery && (
          <div className="px-4 py-4">
            {loadingMore ? (
              <div className="flex justify-center py-2">
                <Loader2 className="animate-spin text-gray-500" size={24} />
              </div>
            ) : (
              <button
                onClick={() => fetchUsers(users.length)}
                className="w-full py-3 text-blue-500 text-sm font-medium hover:text-blue-400 hover:bg-white/5 rounded-xl transition-colors"
              >
                Load more
              </button>
            )}
          </div>
        )}
      </div>

      {/* ═══════ INLINE STYLES ═══════ */}
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.15s ease-out;
        }
      `}</style>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   USER ROW COMPONENT
   ═══════════════════════════════════════════════ */
function UserRow({ user, index, timeAgo, onToggleFollow, onStartChat, onViewProfile }) {
  const [followLoading, setFollowLoading] = useState(false);

  const handleFollow = async (e) => {
    setFollowLoading(true);
    await onToggleFollow(e, user.id, user.is_following);
    setFollowLoading(false);
  };

  return (
    <div
      onClick={onViewProfile}
      className="flex items-center gap-3 p-3 rounded-2xl hover:bg-white/5 active:bg-white/[0.07] transition-colors cursor-pointer select-none"
      style={{ animationDelay: `${index * 30}ms` }}
    >
      {/* ── Avatar ── */}
      <div className="relative flex-shrink-0">
        <img
          src={
            user.profile_url ||
            `https://ui-avatars.com/api/?name=${encodeURIComponent(
              user.username
            )}&background=1e1e1e&color=999&size=96`
          }
          className="w-12 h-12 rounded-full object-cover bg-gray-800"
          alt={user.username}
          onError={(e) => {
            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
              user.username
            )}&background=1e1e1e&color=999&size=96`;
          }}
        />
        {user.is_verified && (
          <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center border-2 border-[#09090b]">
            <svg
              width="10"
              height="10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
        )}
      </div>

      {/* ── Info ── */}
      <div className="flex-1 min-w-0 py-0.5">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="font-semibold text-sm text-white truncate">
            {user.username}
          </span>
          {user.is_musician && (
            <span className="text-[10px] bg-purple-500/15 text-purple-400 px-1.5 py-0.5 rounded-full font-medium flex-shrink-0">
              🎵
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">
            {user.followers_count || 0} followers
          </span>
          <span className="text-gray-700">·</span>
          <span className="text-xs text-gray-600">
            {timeAgo(user.followed_at)}
          </span>
        </div>
      </div>

      {/* ── Actions ── */}
      <div
        className="flex items-center gap-2 flex-shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Follow / Following button */}
        <button
          onClick={handleFollow}
          disabled={followLoading}
          className={`
            flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold transition-all duration-200 active:scale-95
            ${
              user.is_following
                ? 'bg-white/5 border border-white/10 text-gray-300 hover:bg-white/10 hover:text-white hover:border-white/20'
                : 'bg-blue-500 text-white hover:bg-blue-600 shadow-lg shadow-blue-500/20'
            }
            ${followLoading ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          {followLoading ? (
            <Loader2 size={12} className="animate-spin" />
          ) : user.is_following ? (
            <UserCheck size={12} />
          ) : (
            <UserPlus size={12} />
          )}
          {user.is_following ? 'Following' : 'Follow'}
        </button>

        {/* Message button */}
        <button
          onClick={(e) => onStartChat(e, user)}
          className="p-2 rounded-full bg-white/5 border border-white/10 text-gray-400 hover:bg-white/10 hover:text-white transition-all duration-200 active:scale-90"
          title={`Message ${user.username}`}
        >
          <MessageSquare size={14} />
        </button>
      </div>
    </div>
  );
}
