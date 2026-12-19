import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  ChevronLeft,
  Loader2,
  Search,
  X,
  Users,
} from 'lucide-react';
import BulkFollowManager from '../components/BulkFollowManager';
import axios from 'axios';

import { BACKEND } from '../utils/api';
import FollowButton from '../components/FollowButton';
import MessageButton from '../components/MessageButton';

export default function ConnectionsList() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  /*
   * Supports:
   *
   * /followers/:userId
   * /following/:userId
   *
   * The userId can be the database user ID.
   */

  const isFollowingPage = location.pathname.includes('/following');

  const connectionType = isFollowingPage
    ? 'following'
    : 'followers';

  const [users, setUsers] = useState([]);
  const [selectionMode, setSelectionMode] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  /*
   * ============================================================
   * AUTH
   * ============================================================
   */

  const getAuthHeaders = useCallback(() => {
    const token = localStorage.getItem('mintza_token');

    return token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : {};
  }, []);

  /*
   * ============================================================
   * NORMALIZE USER
   *
   * Your database uses snake_case:
   *
   * profile_url
   * display_name
   * is_verified
   * is_musician
   * followers_count
   * following_count
   *
   * This keeps the frontend compatible if the backend later
   * returns camelCase instead.
   * ============================================================
   */

  const normalizeUser = useCallback((user) => {
    if (!user) {
      return null;
    }

    return {
      ...user,

      /*
       * Display name
       */
      display_name:
        user.display_name ??
        user.displayName ??
        user.username ??
        'User',

      /*
       * Profile picture
       */
      profile_url:
        user.profile_url ??
        user.profilePicture ??
        user.avatar ??
        null,

      /*
       * Cover picture
       */
      cover_url:
        user.cover_url ??
        user.coverPhoto ??
        null,

      /*
       * Verification
       */
      is_verified:
        user.is_verified ??
        user.isVerified ??
        user.verified ??
        false,

      /*
       * Musician
       */
      is_musician:
        user.is_musician ??
        user.isMusician ??
        false,

      /*
       * Creator
       */
      is_creator:
        user.is_creator ??
        user.isCreator ??
        user.isContentCreator ??
        false,

      /*
       * Followers
       */
      followers_count: Number(
        user.followers_count ??
        user.followersCount ??
        0
      ),

      /*
       * Following
       */
      following_count: Number(
        user.following_count ??
        user.followingCount ??
        0
      ),

      /*
       * Follow relationship
       */
      is_following:
        user.is_following ??
        user.isFollowing ??
        false,

      /*
       * Public profile ID
       */
      public_id:
        user.public_id ??
        user.publicId ??
        null,
    };
  }, []);

  /*
   * ============================================================
   * FETCH FOLLOWERS / FOLLOWING
   * ============================================================
   */

  const fetchUsers = useCallback(
    async (offset = 0) => {
      if (!userId) {
        console.error('ConnectionsList: missing userId');
        return;
      }

      if (offset === 0) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      try {
        const endpoint =
          connectionType === 'following'
            ? 'following'
            : 'followers';

        const url =
          `${BACKEND}/api/users/${encodeURIComponent(userId)}/${endpoint}` +
          `?limit=25&offset=${offset}`;

        console.log(
          `Fetching ${connectionType}:`,
          url
        );

        const res = await axios.get(url, {
          headers: getAuthHeaders(),
        });

        const responseData = res.data || {};

        /*
         * Backend response:
         *
         * {
         *   followers: [],
         *   following: [],
         *   total: 10,
         *   hasMore: true
         * }
         */

        const rawUsers =
          connectionType === 'following'
            ? responseData.following || []
            : responseData.followers || [];

        const normalizedUsers = rawUsers
          .map(normalizeUser)
          .filter(Boolean);

        if (offset === 0) {
          setUsers(normalizedUsers);
        } else {
          setUsers((previousUsers) => {
            /*
             * Prevent duplicate users if the backend happens
             * to return overlapping pages.
             */

            const existingIds = new Set(
              previousUsers.map((user) => user.id)
            );

            const newUsers = normalizedUsers.filter(
              (user) => !existingIds.has(user.id)
            );

            return [
              ...previousUsers,
              ...newUsers,
            ];
          });
        }

        setTotal(
          Number(responseData.total ?? 0)
        );

        setHasMore(
          Boolean(responseData.hasMore)
        );
      } catch (error) {
        console.error(
          `Fetch ${connectionType} error:`,
          error
        );

        if (offset === 0) {
          setUsers([]);
          setTotal(0);
          setHasMore(false);
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [
      userId,
      connectionType,
      getAuthHeaders,
      normalizeUser,
    ]
  );

  /*
   * ============================================================
   * INITIAL LOAD
   * ============================================================
   */

  useEffect(() => {
    setUsers([]);
    setTotal(0);
    setHasMore(false);
    setSearchQuery('');

    fetchUsers(0);
  }, [fetchUsers]);

  /*
   * ============================================================
   * FOLLOW / UNFOLLOW
   * ============================================================
   *
   * Immediately updates the row without needing to reload
   * the entire page.
   */

  const handleFollowChange = (
    targetUserId,
    isFollowing
  ) => {
    setUsers((previousUsers) =>
      previousUsers.map((user) => {
        if (
          String(user.id) !==
          String(targetUserId)
        ) {
          return user;
        }

        const currentFollowers =
          Number(user.followers_count || 0);

        return {
          ...user,

          is_following: isFollowing,

          followers_count: Math.max(
            0,
            currentFollowers +
              (isFollowing ? 1 : -1)
          ),
        };
      })
    );
  };

  /*
   * ============================================================
   * OPEN PROFILE
   * ============================================================
   *
   * IMPORTANT:
   *
   * ViewProfilePage uses:
   *
   * const { username } = useParams();
   *
   * and:
   *
   * /api/users/:username
   *
   * Therefore we MUST navigate using username,
   * NOT user.id.
   */

  const openProfile = (user) => {
    if (!user?.username) {
      console.error(
        'Cannot open profile: username missing',
        user
      );

      return;
    }

    navigate(
      `/viewprofile/${encodeURIComponent(
        user.username
      )}`
    );
  };

  /*
   * ============================================================
   * SEARCH
   * ============================================================
   *
   * Searches the currently loaded users.
   */

  const filteredUsers = searchQuery.trim()
    ? users.filter((user) => {
        const query =
          searchQuery.toLowerCase();

        const username =
          user.username?.toLowerCase() || '';

        const displayName =
          user.display_name?.toLowerCase() || '';

        return (
          username.includes(query) ||
          displayName.includes(query)
        );
      })
    : users;

  /*
   * ============================================================
   * PAGE TEXT
   * ============================================================
   */

  const title =
    connectionType === 'following'
      ? 'Following'
      : 'Followers';

  const subtitle =
    connectionType === 'following'
      ? `${total} ${
          total === 1 ? 'user' : 'users'
        }`
      : `${total} ${
          total === 1
            ? 'follower'
            : 'followers'
        }`;

  /*
   * ============================================================
   * RENDER
   * ============================================================
   */

  return (
    <div className="min-h-[100dvh] bg-[#09090b] text-white flex flex-col font-sans">

      {/* ======================================================
          HEADER
      ====================================================== */}

      <div className="sticky top-0 z-20 bg-[#09090b]/95 backdrop-blur-lg border-b border-white/5">

        <div className="flex items-center gap-3 px-4 pt-12 pb-3">

          {/* BACK */}

          <button
            onClick={() => navigate(-1)}
            className="p-1 -ml-1 hover:bg-white/5 rounded-full transition-colors"
            aria-label="Go back"
          >
            <ChevronLeft size={26} />
          </button>

          {/* TITLE */}

          <div className="flex-1 min-w-0">

            <h1 className="text-lg font-bold tracking-tight">
              {title}
            </h1>

            <p className="text-xs text-gray-500">
              {subtitle}
            </p>

          </div>

          {/* SEARCH BUTTON */}

          <button
            onClick={() => {
              setShowSearch(
                (previous) => !previous
              );

              if (showSearch) {
                setSearchQuery('');
              }
            }}
            className={`p-2 rounded-full transition-colors ${
              showSearch
                ? 'bg-white/10 text-white'
                : 'hover:bg-white/5 text-gray-400'
            }`}
            aria-label={
              showSearch
                ? 'Close search'
                : 'Search users'
            }
          >
            {showSearch ? (
              <X size={20} />
            ) : (
              <Search size={20} />
            )}
          </button>

        </div>

        {/* ====================================================
            SEARCH
        ==================================================== */}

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
                onChange={(event) =>
                  setSearchQuery(
                    event.target.value
                  )
                }
                autoFocus
                className="w-full bg-[#1e1e1e] text-gray-200 pl-9 pr-9 py-2.5 rounded-xl border border-transparent focus:border-blue-500/50 focus:outline-none transition-colors placeholder-gray-600 text-sm"
              />

              {searchQuery && (
                <button
                  onClick={() =>
                    setSearchQuery('')
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}

            </div>

          </div>
        )}

      </div>

      {/* ======================================================
          CONTENT
      ====================================================== */}

      <div className="flex-1 overflow-y-auto custom-scroll">

        {/* ====================================================
            LOADING
        ==================================================== */}

        {loading ? (

          <div className="px-4 py-4 space-y-1">

            {Array.from({
              length: 8,
            }).map((_, index) => (

              <div
                key={index}
                className="flex items-center gap-3 p-3 animate-pulse"
              >

                {/* Avatar */}

                <div className="w-12 h-12 rounded-full bg-white/5 flex-shrink-0" />

                {/* User info */}

                <div className="flex-1 space-y-2">

                  <div className="h-4 bg-white/5 rounded w-1/3" />

                  <div className="h-3 bg-white/5 rounded w-1/4" />

                </div>

                {/* Buttons */}

                <div className="w-24 h-9 bg-white/5 rounded-full" />

              </div>

            ))}

          </div>

        ) : filteredUsers.length === 0 ? (

          /* ==================================================
             EMPTY STATE
          ================================================== */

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
                  : "When people follow you, they'll show up here"}

            </p>

            {!searchQuery &&
              connectionType ===
                'following' && (

                <button
                  onClick={() =>
                    navigate('/explore')
                  }
                  className="mt-6 px-5 py-2.5 bg-blue-500 text-white text-sm font-semibold rounded-full hover:bg-blue-600 transition-colors"
                >
                  Discover People
                </button>

              )}

          </div>

        ) : (

          /* ==================================================
             USER LIST
          ================================================== */

          <div className="px-2 py-2">

            {filteredUsers.map(
              (user, index) => (

                <UserRow
                  key={
                    user.id ??
                    user.public_id ??
                    user.username
                  }
                  user={user}
                  index={index}
                  connectionType={
                    connectionType
                  }
                  onViewProfile={() =>
                    openProfile(user)
                  }
                  onFollowChange={
                    handleFollowChange
                  }
                />

              )
            )}

          </div>

        )}

        {/* ====================================================
            LOAD MORE
        ==================================================== */}

        {hasMore &&
          !searchQuery &&
          !loading && (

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
                    fetchUsers(
                      users.length
                    )
                  }
                  className="w-full py-3 text-blue-500 text-sm font-medium hover:text-blue-400 hover:bg-white/5 rounded-xl transition-colors"
                >
                  Load more
                </button>

              )}

            </div>

          )}

      </div>

      {/* ======================================================
          ANIMATION
      ====================================================== */}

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

        .custom-scroll {
          scrollbar-width: thin;
          scrollbar-color: #27272a transparent;
        }

        .custom-scroll::-webkit-scrollbar {
          width: 6px;
        }

        .custom-scroll::-webkit-scrollbar-track {
          background: transparent;
        }

        .custom-scroll::-webkit-scrollbar-thumb {
          background: #27272a;
          border-radius: 999px;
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

  /*
   * ============================================================
   * FOLLOW CHANGE
   * ============================================================
   */

  const handleFollowChange = async (
    isFollowing
  ) => {
    setFollowChanging(true);

    try {
      onFollowChange(
        user.id,
        isFollowing
      );
    } finally {
      setFollowChanging(false);
    }
  };

  /*
   * ============================================================
   * AVATAR
   * ============================================================
   *
   * Primary DB field:
   *
   * profile_url
   *
   * Fallbacks are included for compatibility.
   */

  const avatar =
    user.profile_url ||
    user.profilePicture ||
    user.avatar ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(
      user.username || 'User'
    )}&background=1e1e1e&color=999&size=96`;

  /*
   * Display name
   */

  const displayName =
    user.display_name ||
    user.displayName ||
    user.username ||
    'User';

  /*
   * Username
   */

  const username =
    user.username || '';

  /*
   * Followers
   */

  const followersCount =
    Number(
      user.followers_count ??
      user.followersCount ??
      0
    );

  /*
   * ============================================================
   * RENDER
   * ============================================================
   */

  return (
    <div
      onClick={onViewProfile}
      className="flex items-center gap-3 p-3 rounded-2xl hover:bg-white/5 active:bg-white/[0.07] transition-colors cursor-pointer select-none"
      style={{
        animationDelay: `${index * 30}ms`,
      }}
    >

      {/* ======================================================
          AVATAR
      ====================================================== */}

      <div className="relative flex-shrink-0">

        <img
          src={avatar}
          className="w-12 h-12 rounded-full object-cover bg-gray-800"
          alt={displayName}
          loading="lazy"
          onError={(event) => {
            event.currentTarget.src =
              `https://ui-avatars.com/api/?name=${encodeURIComponent(
                username || 'User'
              )}&background=1e1e1e&color=999&size=96`;
          }}
        />

        {/* VERIFIED */}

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

      {/* ======================================================
          USER INFO
      ====================================================== */}

      <div className="flex-1 min-w-0 py-0.5">

        {/* NAME */}

        <div className="flex items-center gap-2 mb-0.5">

          <span className="font-semibold text-sm text-white truncate">
            {displayName}
          </span>

          {/* VERIFIED */}

          {user.is_verified && (
            <span className="text-blue-400 text-xs flex-shrink-0">
              ✓
            </span>
          )}

          {/* MUSICIAN */}

          {user.is_musician && (
            <span className="text-[10px] bg-purple-500/15 text-purple-400 px-1.5 py-0.5 rounded-full font-medium flex-shrink-0">
              🎵
            </span>
          )}

          {/* CREATOR */}

          {user.is_creator && (
            <span className="text-[10px] bg-blue-500/15 text-blue-400 px-1.5 py-0.5 rounded-full font-medium flex-shrink-0">
              Creator
            </span>
          )}

        </div>

        {/* USERNAME */}

        <div className="flex items-center gap-2">

          <span className="text-xs text-gray-500 truncate">
            @{username}
          </span>

          <span className="text-gray-700">
            ·
          </span>

          <span className="text-xs text-gray-500 whitespace-nowrap">
            {followersCount}{' '}
            {followersCount === 1
              ? 'follower'
              : 'followers'}
          </span>

          {/* FOLLOWED TIME */}

          {user.followed_at && (
            <>
              <span className="text-gray-700">
                ·
              </span>

              <span className="text-xs text-gray-600 whitespace-nowrap">
                {formatTimeAgo(
                  user.followed_at
                )}
              </span>
            </>
          )}

        </div>

      </div>

      <button
  type="button"
  onClick={() => setSelectionMode(current => !current)}
>
  {selectionMode ? 'Cancel selection' : 'Select people'}
</button>

{selectionMode ? (
  <BulkFollowManager
    users={filteredUsers}
    mode={connectionType}
    onComplete={({ successfulIds }) => {
      if (successfulIds.length) {
        setUsers(current =>
          current.filter(user =>
            !successfulIds.includes(Number(user.id))
          )
        );

        setTotal(current => Math.max(0, current - successfulIds.length));
      }

      if (successfulIds.length) {
        setSelectionMode(false);
      }
    }}
  />
) : (
  // Keep your existing user list / UserRow rendering here.
)}

      {/* ======================================================
          ACTIONS
      ====================================================== */}

      <div
        className="flex items-center gap-2 flex-shrink-0"
        onClick={(event) =>
          event.stopPropagation()
        }
      >

        {/* FOLLOW */}

        <div className="relative">

          <FollowButton
            userId={user.id}
            size="sm"
            variant="compact"
            disabled={followChanging}
            onFollowChange={
              handleFollowChange
            }
          />

        </div>

        {/* MESSAGE */}

        <MessageButton
          userId={user.id}
          username={username}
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
  if (!dateStr) {
    return '';
  }

  const timestamp =
    new Date(dateStr).getTime();

  if (Number.isNaN(timestamp)) {
    return '';
  }

  const diff =
    Date.now() - timestamp;

  const mins = Math.floor(
    diff / 60000
  );

  if (mins < 1) {
    return 'Just now';
  }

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
