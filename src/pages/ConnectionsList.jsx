import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  ChevronLeft,
  Loader2,
  Search,
  X,
  Users,
} from 'lucide-react';
import axios from 'axios';
import { BACKEND } from '../utils/api';
import FollowButton from '../components/FollowButton';
import MessageButton from '../components/MessageButton';

export default function ConnectionsList() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  /*
   * Supports both:
   * /followers/:userId
   * /following/:userId
   *
   * If your routes use different paths, only change these checks.
   */
  const isFollowingPage = location.pathname.includes('/following');
  const connectionType = isFollowingPage ? 'following' : 'followers';

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('mintza_token');

    return token
      ? { Authorization: `Bearer ${token}` }
      : {};
  };

  /*
   * Fetch followers/following
   */
  const fetchUsers = useCallback(
    async (offset = 0) => {
      if (offset === 0) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const endpoint = connectionType === 'following'
          ? 'following'
          : 'followers';

        const res = await axios.get(
          `${BACKEND}/api/users/${userId}/${endpoint}?limit=25&offset=${offset}`,
          {
            headers: getAuthHeaders(),
          }
        );

        const data =
          connectionType === 'following'
            ? res.data.following || []
            : res.data.followers || [];

        if (offset === 0) {
          setUsers(data);
          setTotal(res.data.total || 0);
        } else {
          setUsers((prev) => [...prev, ...data]);
        }

        setHasMore(res.data.hasMore || false);
      } catch (err) {
        console.error(
          `Fetch ${connectionType} error:`,
          err
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [userId, connectionType]
  );

  useEffect(() => {
    setUsers([]);
    setTotal(0);
    setHasMore(false);
    setSearchQuery('');

    fetchUsers(0);
  }, [fetchUsers]);

  /*
   * When a user follows/unfollows somebody,
   * immediately update the row without refetching.
   */
  const handleFollowChange = (targetUserId, isFollowing) => {
    setUsers((prev) =>
      prev.map((user) => {
        if (user.id !== targetUserId) {
          return user;
        }

        const currentFollowers = Number(
          user.followers_count || 0
        );

        return {
          ...user,
          is_following: isFollowing,
          followers_count: Math.max(
            0,
            currentFollowers + (isFollowing ? 1 : -1)
          ),
        };
      })
    );
  };

  /*
   * Search currently loaded users.
   */
  const filteredUsers = searchQuery.trim()
    ? users.filter((user) =>
        user.username
          ?.toLowerCase()
          .includes(searchQuery.toLowerCase())
      )
    : users;

  const title =
    connectionType === 'following'
      ? 'Following'
      : 'Followers';

  const subtitle =
    connectionType === 'following'
      ? `${total} ${total === 1 ? 'user' : 'users'}`
      : `${total} ${total === 1 ? 'follower' : 'followers'}`;

  return (
    <div className="min-h-[100dvh] bg-[#09090b] text-white flex flex-col font-sans">

      {/* =====================================================
          HEADER
      ===================================================== */}
      <div className="sticky top-0 z-20 bg-[#09090b]/95 backdrop-blur-lg border-b border-white/5">

        <div className="flex items-center gap-3 px-4 pt-12 pb-3">

          <button
            onClick={() => navigate(-1)}
            className="p-1 -ml-1 hover:bg-white/5 rounded-full transition-colors"
          >
            <ChevronLeft size={26} />
          </button>

          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold tracking-tight">
              {title}
            </h1>

            <p className="text-xs text-gray-500">
              {subtitle}
            </p>
          </div>

          <button
            onClick={() => {
              setShowSearch((prev) => !prev);

              if (showSearch) {
                setSearchQuery('');
              }
            }}
            className={`p-2 rounded-full transition-colors ${
              showSearch
                ? 'bg-white/10 text-white'
                : 'hover:bg-white/5 text-gray-400'
            }`}
          >
            {showSearch ? (
              <X size={20} />
            ) : (
              <Search size={20} />
            )}
          </button>
        </div>

        {/* =====================================================
            SEARCH
        ===================================================== */}
        {showSearch && (
          <div className="px-4 pb-3 animate-fade-in">

            <div className="relative">

              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                size={16}
              />

              <input
                type="text"
                placeholder={`Search ${connectionType}...`}
                value={searchQuery}
                onChange={(e) =>
                  setSearchQuery(e.target.value)
                }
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

      {/* =====================================================
          CONTENT
      ===================================================== */}
      <div className="flex-1 overflow-y-auto custom-scroll">

        {/* LOADING */}
        {loading ? (
          <div className="px-4 py-4 space-y-1">

            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center gap-3 p-3 animate-pulse"
              >
                <div className="w-12 h-12 rounded-full bg-white/5" />

                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-white/5 rounded w-1/3" />
                  <div className="h-3 bg-white/5 rounded w-1/4" />
                </div>

                <div className="w-24 h-9 bg-white/5 rounded-full" />
              </div>
            ))}

          </div>

        ) : filteredUsers.length === 0 ? (

          /* EMPTY STATE */
          <div className="flex flex-col items-center justify-center py-24 px-6 text-center">

            <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center mb-5">
              <Users
                size={32}
                className="text-gray-600"
              />
            </div>

            <h3 className="text-lg font-bold text-gray-300 mb-2">
              {searchQuery
                ? 'No results found'
                : connectionType === 'following'
                  ? 'Not following anyone'
                  : 'No followers yet'}
            </h3>

            <p className="text-sm text-gray-500 max-w-[260px]">
              {searchQuery
                ? `No users matching "${searchQuery}"`
                : connectionType === 'following'
                  ? "When you follow people, they'll show up here"
                  : 'When people follow you, they’ll show up here'}
            </p>

            {!searchQuery &&
              connectionType === 'following' && (
                <button
                  onClick={() => navigate('/explore')}
                  className="mt-6 px-5 py-2.5 bg-blue-500 text-white text-sm font-semibold rounded-full hover:bg-blue-600 transition-colors"
                >
                  Discover People
                </button>
              )}

          </div>

        ) : (

          /* USER LIST */
          <div className="px-2 py-2">

            {filteredUsers.map((user, index) => (
              <UserRow
                key={user.id}
                user={user}
                index={index}
                connectionType={connectionType}
                onViewProfile={() =>
                  navigate(`/viewprofile/${user.id}`)
                }
                onFollowChange={handleFollowChange}
              />
            ))}

          </div>
        )}

        {/* =====================================================
            LOAD MORE
        ===================================================== */}
        {hasMore && !searchQuery && (
          <div className="px-4 py-4">

            {loadingMore ? (
              <div className="flex justify-center py-2">
                <Loader2
                  className="animate-spin text-gray-500"
                  size={24}
                />
              </div>
            ) : (
              <button
                onClick={() =>
                  fetchUsers(users.length)
                }
                className="w-full py-3 text-blue-500 text-sm font-medium hover:text-blue-400 hover:bg-white/5 rounded-xl transition-colors"
              >
                Load more
              </button>
            )}

          </div>
        )}

      </div>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fade-in {
          animation: fadeIn 0.15s ease-out;
        }
      `}</style>
    </div>
  );
}


/* =============================================================
   USER ROW
   ============================================================= */

function UserRow({
  user,
  index,
  connectionType,
  onViewProfile,
  onFollowChange,
}) {
  const [followChanging, setFollowChanging] =
    useState(false);

  const handleFollowChange = async (isFollowing) => {
    setFollowChanging(true);

    try {
      onFollowChange(user.id, isFollowing);
    } finally {
      setFollowChanging(false);
    }
  };

  const avatar =
    user.profile_url ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(
      user.username || 'User'
    )}&background=1e1e1e&color=999&size=96`;

  return (
    <div
      onClick={onViewProfile}
      className="flex items-center gap-3 p-3 rounded-2xl hover:bg-white/5 active:bg-white/[0.07] transition-colors cursor-pointer select-none"
      style={{
        animationDelay: `${index * 30}ms`,
      }}
    >

      {/* =====================================================
          AVATAR
      ===================================================== */}
      <div className="relative flex-shrink-0">

        <img
          src={avatar}
          className="w-12 h-12 rounded-full object-cover bg-gray-800"
          alt={user.username}
          onError={(e) => {
            e.currentTarget.src =
              `https://ui-avatars.com/api/?name=${encodeURIComponent(
                user.username || 'User'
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


      {/* =====================================================
          USER INFO
      ===================================================== */}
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

          {user.followed_at && (
            <>
              <span className="text-gray-700">
                ·
              </span>

              <span className="text-xs text-gray-600">
                {formatTimeAgo(user.followed_at)}
              </span>
            </>
          )}

        </div>

      </div>


      {/* =====================================================
          ACTIONS
          
          IMPORTANT:
          Follow is FIRST.
          Message is SECOND.
          
          This gives the TikTok-style:
          
          [ Follow ] [ Message ]
          
          or:
          
          [ Following ] [ Message ]
      ===================================================== */}
      <div
        className="flex items-center gap-2 flex-shrink-0"
        onClick={(e) => e.stopPropagation()}
      >

        {/* FOLLOW */}
        <div className="relative">

          <FollowButton
            userId={user.id}
            size="sm"
            variant="compact"
            disabled={followChanging}
            onFollowChange={handleFollowChange}
          />

        </div>


        {/* MESSAGE — ALWAYS AFTER FOLLOW */}
        <MessageButton
          userId={user.id}
          username={user.username}
          variant="icon"
          size="sm"
        />

      </div>

    </div>
  );
}


/* =============================================================
   TIME AGO
   ============================================================= */

function formatTimeAgo(dateStr) {
  if (!dateStr) return '';

  const diff =
    Date.now() -
    new Date(dateStr).getTime();

  const mins = Math.floor(
    diff / 60000
  );

  if (mins < 1) return 'Just now';

  if (mins < 60) {
    return `${mins}m`;
  }

  const hours = Math.floor(
    mins / 60
  );

  if (hours < 24) {
    return `${hours}h`;
  }

  const days = Math.floor(
    hours / 24
  );

  if (days < 30) {
    return `${days}d`;
  }

  const months = Math.floor(
    days / 30
  );

  return `${months}mo`;
}
