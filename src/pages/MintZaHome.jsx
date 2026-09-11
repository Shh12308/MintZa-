import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo
} from 'react';

import {
  Home,
  PlayCircle,
  Radio,
  ShoppingBag,
  MessageSquare,
  Bell,
  User,
  Search,
  Menu,
  Mic,
  Video,
  MoreHorizontal,
  ShieldCheck,
  History,
  Heart,
  Clock,
  Flame,
  Music,
  Gamepad2,
  Flag,
  HelpCircle,
  ChevronLeft,
  Sparkles,
  ChevronDown,
  Grid3x3,
  Trophy,
  Settings,
  Upload,
  Star,
  Users,
  X,
  UserPlus,
  Download,
  EyeOff,
  Ban,
  LogOut,
  AtSign,
  Share2,
  FolderPlus,
  ListVideo
} from 'lucide-react';

import { io } from 'socket.io-client';

import {
  useNavigate,
  useLocation
} from 'react-router-dom';

import { BACKEND } from '../utils/api';

import {
  SearchBar,
  QuickSearchDropdown
} from '../components/UnifiedSearch';


// ============================================================
// UTILS
// ============================================================

const getToken = () => {
  return localStorage.getItem('mintza_token');
};


const formatTimeAgo = (dateString) => {
  if (!dateString) return "Unknown time";

  const date = new Date(dateString);

  if (Number.isNaN(date.getTime())) {
    return "Unknown time";
  }

  const now = new Date();

  const seconds = Math.max(
    0,
    Math.floor((now - date) / 1000)
  );

  let interval = seconds / 31536000;

  if (interval >= 1) {
    const value = Math.floor(interval);

    return `${value} year${value > 1 ? "s" : ""} ago`;
  }

  interval = seconds / 2592000;

  if (interval >= 1) {
    const value = Math.floor(interval);

    return `${value} month${value > 1 ? "s" : ""} ago`;
  }

  interval = seconds / 86400;

  if (interval >= 1) {
    const value = Math.floor(interval);

    return `${value} day${value > 1 ? "s" : ""} ago`;
  }

  interval = seconds / 3600;

  if (interval >= 1) {
    const value = Math.floor(interval);

    return `${value} hour${value > 1 ? "s" : ""} ago`;
  }

  interval = seconds / 60;

  if (interval >= 1) {
    const value = Math.floor(interval);

    return `${value} minute${value > 1 ? "s" : ""} ago`;
  }

  return "Just now";
};


// ============================================================
// NOTIFICATION HELPERS
// ============================================================

const isLoginNotification = (type) => {
  return (
    type === 'Login' ||
    type === 'login'
  );
};


const isWarningNotification = (type) => {
  return (
    type === 'Warning' ||
    type === 'warning'
  );
};


const isUpdateNotification = (type) => {
  return (
    type === 'App Update' ||
    type === 'app_update'
  );
};


const getNotifIcon = (type) => {
  switch (type) {

    case 'like':
      return (
        <Heart
          size={16}
          className="text-[var(--danger-color)]"
          fill="currentColor"
        />
      );

    case 'comment':
      return (
        <MessageSquare
          size={16}
          className="text-[var(--accent-color)]"
        />
      );

    case 'follow':
      return (
        <UserPlus
          size={16}
          className="text-[var(--accent-color)]"
        />
      );

    case 'mention':
      return (
        <AtSign
          size={16}
          className="text-[var(--warning-color)]"
        />
      );

    case 'Login':
    case 'login':
      return <span>🔐</span>;

    case 'Warning':
    case 'warning':
      return <span>⚠️</span>;

    case 'App Update':
    case 'app_update':
      return <span>📢</span>;

    case 'subscription':
      return <span>⭐</span>;

    case 'tip_received':
      return <span>💰</span>;

    default:
      return (
        <Bell
          size={16}
          className="text-[var(--text-muted)]"
        />
      );
  }
};


// ============================================================
// NOTIFICATION TEXT
// ============================================================

const getNotificationTitle = (notification) => {
  const type = notification?.type;

  if (isLoginNotification(type)) {
    return "New login detected";
  }

  if (isWarningNotification(type)) {
    return `⚠️ Warning: ${
      notification.reason ||
      notification.message ||
      notification.text ||
      "Account warning"
    }`;
  }

  if (isUpdateNotification(type)) {
    return `Update available${
      notification.version
        ? ` — v${notification.version}`
        : ""
    }`;
  }

  return (
    notification.message ||
    notification.text ||
    notification.title ||
    "New notification"
  );
};


const getNotificationSubtitle = (notification) => {
  const type = notification?.type;

  if (isLoginNotification(type)) {
    return [
      notification.device,
      notification.browser,
      notification.location ||
        notification.ip
    ]
      .filter(Boolean)
      .join(" • ");
  }

  if (isWarningNotification(type)) {
    return [
      notification.actionType ||
        notification.category,
      notification.issuedBy ||
        "System"
    ]
      .filter(Boolean)
      .join(" — ");
  }

  if (isUpdateNotification(type)) {
    return (
      notification.summary ||
      "A new version of MintZa is available"
    );
  }

  return formatTimeAgo(
    notification.time ||
    notification.created_at
  );
};


// ============================================================
// API SERVICE
// ============================================================

const apiService = {

  // ----------------------------------------------------------
  // VIDEOS
  // ----------------------------------------------------------

  getVideos: async (
    page = 1,
    category = 'Recommended',
    query = '',
    signal
  ) => {

    if (signal?.aborted) {
      return {
        data: []
      };
    }

    try {

      const params = new URLSearchParams();

      if (query) {
        params.append(
          'q',
          query
        );
      } else {
        params.append(
          'filter',
          category
        );
      }

      params.append(
        'page',
        page
      );

      params.append(
        'limit',
        10
      );

      const headers = {};

      const token = getToken();

      if (token) {
        headers.Authorization =
          `Bearer ${token}`;
      }

      const res = await fetch(
        `${BACKEND}/api/videos?${params.toString()}`,
        {
          signal,
          headers
        }
      );

      if (!res.ok) {
        throw new Error(
          'API Error'
        );
      }

      return res.json();

    } catch (error) {

      if (
        error.name === 'AbortError' ||
        signal?.aborted
      ) {
        return {
          data: []
        };
      }

      console.error(
        "API Error fetching videos:",
        error
      );

      return {
        data: []
      };
    }
  },


  // ----------------------------------------------------------
  // SEARCH USERS
  // ----------------------------------------------------------

  searchUsers: async (
    query,
    signal
  ) => {

    if (signal?.aborted) {
      return {
        users: []
      };
    }

    try {

      const res = await fetch(
        `${BACKEND}/api/search?q=${encodeURIComponent(query)}`,
        {
          signal
        }
      );

      if (!res.ok) {
        throw new Error(
          'Search failed'
        );
      }

      return res.json();

    } catch (e) {

      if (
        e.name === 'AbortError'
      ) {
        return {
          users: []
        };
      }

      console.error(
        "Search users error:",
        e
      );

      return {
        users: []
      };
    }
  },


  // ----------------------------------------------------------
  // CURRENT USER
  // ----------------------------------------------------------

  getCurrentUser: async () => {

    try {

      const token = getToken();

      if (!token) {
        return null;
      }

      const res = await fetch(
        `${BACKEND}/api/users/me`,
        {
          headers: {
            Authorization:
              `Bearer ${token}`
          }
        }
      );

      if (!res.ok) {
        return null;
      }

      return res.json();

    } catch (e) {

      console.error(
        "Get current user error:",
        e
      );

      return null;
    }
  },


  // ----------------------------------------------------------
  // HIDE VIDEO
  // ----------------------------------------------------------

  hideVideo: async (
    videoId
  ) => {

    try {

      const token = getToken();

      if (!token) return;

      await fetch(
        `${BACKEND}/api/videos/${videoId}/hide`,
        {
          method: 'POST',
          headers: {
            Authorization:
              `Bearer ${token}`
          }
        }
      );

    } catch (e) {

      console.error(
        "Hide error:",
        e
      );
    }
  },


  // ----------------------------------------------------------
  // BLOCK USER
  // ----------------------------------------------------------

  blockUser: async (
    userId
  ) => {

    try {

      const token = getToken();

      if (!token) return;

      await fetch(
        `${BACKEND}/users/${userId}/block`,
        {
          method: 'POST',
          headers: {
            Authorization:
              `Bearer ${token}`
          }
        }
      );

    } catch (e) {

      console.error(
        "Block error:",
        e
      );
    }
  },


  // ==========================================================
  // NOTIFICATIONS
  // ==========================================================

  getNotifications: async () => {

    try {

      const token = getToken();

      if (!token) {
        return {
          notifications: [],
          unreadCount: 0
        };
      }

      const res = await fetch(
        `${BACKEND}/api/notifications`,
        {
          headers: {
            Authorization:
              `Bearer ${token}`
          }
        }
      );

      if (!res.ok) {
        return {
          notifications: [],
          unreadCount: 0
        };
      }

      const data = await res.json();

      return {
        notifications:
          Array.isArray(
            data?.notifications
          )
            ? data.notifications
            : [],

        unreadCount:
          Number(
            data?.unreadCount || 0
          )
      };

    } catch (e) {

      console.error(
        "Get notifications error:",
        e
      );

      return {
        notifications: [],
        unreadCount: 0
      };
    }
  },


  // ----------------------------------------------------------
  // MARK ONE NOTIFICATION READ
  // ----------------------------------------------------------

  markNotificationRead: async (
    id
  ) => {

    try {

      const token = getToken();

      if (!token || !id) {
        return;
      }

      const res = await fetch(
        `${BACKEND}/api/notifications/${id}/read`,
        {
          method: 'POST',
          headers: {
            Authorization:
              `Bearer ${token}`,
            'Content-Type':
              'application/json'
          }
        }
      );

      if (!res.ok) {
        throw new Error(
          "Failed to mark notification read"
        );
      }

      return res.json();

    } catch (e) {

      console.error(
        "Mark notification read error:",
        e
      );

      throw e;
    }
  },


  // ----------------------------------------------------------
  // MARK ALL READ
  // ----------------------------------------------------------

  markNotificationsRead: async () => {

    try {

      const token = getToken();

      if (!token) {
        return;
      }

      const res = await fetch(
        `${BACKEND}/api/notifications/read-all`,
        {
          method: 'POST',
          headers: {
            Authorization:
              `Bearer ${token}`,
            'Content-Type':
              'application/json'
          }
        }
      );

      if (!res.ok) {
        throw new Error(
          "Failed to mark notifications read"
        );
      }

      return res.json();

    } catch (e) {

      console.error(
        "Mark all notifications read error:",
        e
      );

      throw e;
    }
  },


  // ----------------------------------------------------------
  // DELETE ONE
  // ----------------------------------------------------------

  deleteNotification: async (
    id
  ) => {

    try {

      const token = getToken();

      if (!token || !id) {
        return;
      }

      const res = await fetch(
        `${BACKEND}/api/notifications/${id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization:
              `Bearer ${token}`
          }
        }
      );

      if (!res.ok) {
        throw new Error(
          "Failed to delete notification"
        );
      }

      return res.json();

    } catch (e) {

      console.error(
        "Delete notification error:",
        e
      );

      throw e;
    }
  },


  // ----------------------------------------------------------
  // DELETE ALL READ
  // ----------------------------------------------------------

  deleteReadNotifications: async () => {

    try {

      const token = getToken();

      if (!token) {
        return;
      }

      const res = await fetch(
        `${BACKEND}/api/notifications/read`,
        {
          method: 'DELETE',
          headers: {
            Authorization:
              `Bearer ${token}`
          }
        }
      );

      if (!res.ok) {
        throw new Error(
          "Failed to delete read notifications"
        );
      }

      return res.json();

    } catch (e) {

      console.error(
        "Delete read notifications error:",
        e
      );

      throw e;
    }
  },


  // ----------------------------------------------------------
  // UNREAD MESSAGES
  // ----------------------------------------------------------

  getUnreadMessagesCount: async () => {

    try {

      const token = getToken();

      if (!token) {
        return 0;
      }

      const res = await fetch(
        `${BACKEND}/api/chats`,
        {
          headers: {
            Authorization:
              `Bearer ${token}`
          }
        }
      );

      if (!res.ok) {
        return 0;
      }

      const data = await res.json();

      const chats =
        data?.chats ||
        data ||
        [];

      if (!Array.isArray(chats)) {
        return 0;
      }

      return chats.reduce(
        (
          sum,
          chat
        ) => {
          return (
            sum +
            Number(
              chat?.unread_count ||
              chat?.unreadCount ||
              0
            )
          );
        },
        0
      );

    } catch (e) {

      console.error(
        "Get unread messages error:",
        e
      );

      return 0;
    }
  }
};


// ============================================================
// SKELETON CARD
// ============================================================

const SkeletonCard = React.memo(() => {

  const widthTitle = useMemo(
    () =>
      `${Math.floor(
        Math.random() *
        (95 - 70 + 1) +
        70
      )}%`,
    []
  );

  const widthMeta = useMemo(
    () =>
      `${Math.floor(
        Math.random() *
        (60 - 30 + 1) +
        30
      )}%`,
    []
  );

  return (
    <div
      className="video-card"
      style={{
        pointerEvents: 'none'
      }}
    >

      <div className="thumbnail-wrapper skeleton-loading">
        <div className="skeleton-block skeleton-img"></div>
      </div>

      <div className="video-meta">

        <div className="channel-avatar skeleton-avatar">
          <div className="skeleton-block skeleton-circle"></div>
        </div>

        <div className="video-info">

          <div
            className="skeleton-block skeleton-title"
            style={{
              width: widthTitle
            }}
          />

          <div
            className="skeleton-block skeleton-text"
            style={{
              width: widthMeta
            }}
          />

          <div
            className="skeleton-block skeleton-text"
            style={{
              width: '40%'
            }}
          />

        </div>

      </div>

    </div>
  );
});


// ============================================================
// VIDEO CARD
// ============================================================

const VideoCardItem = React.memo(
  ({
    video,
    onClick,
    onUserClick,
    onRemoveVideo
  }) => {

    const [
      showMenu,
      setShowMenu
    ] = useState(false);

    const menuRef = useRef(null);

    const timeAgo =
      formatTimeAgo(
        video.created_at
      );


    useEffect(() => {

      const handleClickOutside = (
        event
      ) => {

        if (
          menuRef.current &&
          !menuRef.current.contains(
            event.target
          )
        ) {
          setShowMenu(false);
        }
      };

      if (showMenu) {

        document.addEventListener(
          "mousedown",
          handleClickOutside
        );

        document.addEventListener(
          "touchstart",
          handleClickOutside
        );
      }

      return () => {

        document.removeEventListener(
          "mousedown",
          handleClickOutside
        );

        document.removeEventListener(
          "touchstart",
          handleClickOutside
        );
      };

    }, [showMenu]);


    const handleMenuAction = async (
      action,
      e
    ) => {

      if (e) {
        e.stopPropagation();
        e.preventDefault();
      }

      setShowMenu(false);

      // Handle existing API-related actions
      if (
        action === 'dont_see' ||
        action === 'block'
      ) {

        onRemoveVideo(
          video.id
        );

        try {

          if (
            action === 'dont_see'
          ) {

            await apiService.hideVideo(
              video.id
            );

          } else {

            await apiService.blockUser(
              video.userId ||
              video.user_id
            );
          }

        } catch (error) {

          console.error(
            "Action failed:",
            error
          );
        }
      } else {
        // Placeholder for additional YouTube-like menu actions
        console.log(`Action selected: ${action} for video ${video.id}`);
      }
    };


    const thumbnailUrl =
      video.thumbnail_url ||
      video.thumbnail;

    const avatarUrl =
      video.avatar ||
      video.profile_url;

    const username =
      video.username ||
      video.channelName;

    const userId =
      video.userId ||
      video.user_id;

    const videoId =
      video.id ||
      video._id;

    const views =
      video.views;

    const isLive =
      video.is_live;

    const duration =
      video.duration;


    return (

      <div
        className="video-card stagger-item"
        onClick={() =>
          onClick(video)
        }
      >

        <div className="thumbnail-wrapper">

          <img
            src={thumbnailUrl}
            alt={video.title}
            loading="lazy"
            className="thumbnail-img"

            onError={(e) => {
              e.currentTarget.src =
                'https://picsum.photos/seed/error/640/360.jpg';
            }}
          />

          <div className="thumbnail-overlay">

            <div className="play-overlay-btn">
              <PlayCircle size={28} />
            </div>

          </div>

          {isLive ? (

            <div className="live-badge">
              <span className="live-dot"></span>
              LIVE
            </div>

          ) : (

            <span className="duration-badge">
              {duration}
            </span>

          )}

        </div>


        <div className="video-meta">

          <button
            className="channel-avatar"

            onClick={(e) => {
              e.stopPropagation();

              onUserClick(
                userId
              );
            }}

            type="button"
          >

            <img
              src={avatarUrl}
              alt={username}
            />

          </button>


          <div className="video-info">

            <h3 className="video-title">
              {video.title}
            </h3>

            <div
              className="channel-name"

              onClick={(e) => {
                e.stopPropagation();

                onUserClick(
                  userId
                );
              }}
            >
              <span>
                {username}
              </span>
            </div>

            <div className="video-stats">
              {views} views • {timeAgo}
            </div>

          </div>


          <div
            className="video-menu-container"
            ref={menuRef}
          >

            <button
              className="icon-btn"

              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(
                  !showMenu
                );
              }}

              type="button"
            >
              <MoreHorizontal size={18} />
            </button>


            {showMenu && (

              <div className="video-dropdown-menu">

                <button
                  className="video-menu-item"
                  onClick={(e) =>
                    handleMenuAction(
                      'queue',
                      e
                    )
                  }
                  type="button"
                >
                  <ListVideo size={16} />
                  Add to queue
                </button>

                <button
                  className="video-menu-item"
                  onClick={(e) =>
                    handleMenuAction(
                      'watch_later',
                      e
                    )
                  }
                  type="button"
                >
                  <Clock size={16} />
                  Save to Watch later
                </button>

                <button
                  className="video-menu-item"
                  onClick={(e) =>
                    handleMenuAction(
                      'playlist',
                      e
                    )
                  }
                  type="button"
                >
                  <FolderPlus size={16} />
                  Save to playlist
                </button>

                <button
                  className="video-menu-item"
                  onClick={(e) =>
                    handleMenuAction(
                      'download',
                      e
                    )
                  }
                  type="button"
                >
                  <Download size={16} />
                  Download video
                </button>

                <button
                  className="video-menu-item"
                  onClick={(e) =>
                    handleMenuAction(
                      'share',
                      e
                    )
                  }
                  type="button"
                >
                  <Share2 size={16} />
                  Share
                </button>

                <div style={{ height: '1px', backgroundColor: 'var(--border-color)', margin: '8px 0' }} />

                <button
                  className="video-menu-item"
                  onClick={(e) =>
                    handleMenuAction(
                      'dont_see',
                      e
                    )
                  }
                  type="button"
                >
                  <EyeOff size={16} />
                  Not interested
                </button>

                <button
                  className="video-menu-item"
                  onClick={(e) =>
                    handleMenuAction(
                      'block',
                      e
                    )
                  }
                  type="button"
                >
                  <Ban size={16} />
                  Don't recommend channel
                </button>

                <button
                  className="video-menu-item danger"
                  onClick={(e) =>
                    handleMenuAction(
                      'report',
                      e
                    )
                  }
                  type="button"
                >
                  <Flag size={16} />
                  Report
                </button>

              </div>

            )}

          </div>

        </div>

      </div>
    );
  }
);


// ============================================================
// USER CARD
// ============================================================

const UserCardItem = ({
  user,
  onClick
}) => (

  <button
    className="user-card-item"
    onClick={() =>
      onClick(user.id)
    }
    type="button"
  >

    <div className="channel-avatar user-card-avatar">

      <img
        src={
          user.avatar ||
          user.profile_url
        }
        alt={user.username}
      />

    </div>

    <div className="video-info">

      <h4 className="video-title user-card-title">
        {user.username}
      </h4>

      <p className="video-stats user-card-handle">
        {user.handle}
      </p>

    </div>

  </button>
);


// ============================================================
// NOTIFICATION DROPDOWN
// ============================================================

const NotificationDropdown = ({
  notifications,
  unreadCount,
  onNavigate,
  onViewAll,
  onMarkAllRead
}) => {

  const recent =
    notifications.slice(
      0,
      5
    );


  return (

    <div className="glass-card p-0 absolute right-0 top-12 w-80 max-h-[500px] overflow-hidden z-50 flex flex-col shadow-2xl border-[var(--border-color)]">

      <div className="px-4 py-3 border-b border-[var(--border-color)] flex justify-between items-center bg-[var(--bg-tertiary)]">

        <div className="flex items-center gap-2">

          <span className="font-semibold text-sm">
            Notifications
          </span>

          {unreadCount > 0 && (

            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--accent-color)] text-white">
              {unreadCount > 99
                ? '99+'
                : unreadCount}
            </span>

          )}

        </div>


        {unreadCount > 0 && (

          <button
            onClick={onMarkAllRead}
            className="text-xs text-[var(--accent-color)] hover:text-[var(--accent-light)]"
            type="button"
          >
            Mark all read
          </button>

        )}

      </div>


      <div className="overflow-y-auto flex-1">

        {recent.length === 0 ? (

          <div className="p-8 text-center">

            <Bell
              size={32}
              className="text-[var(--text-dim)] mx-auto mb-2"
            />

            <p className="text-[var(--text-muted)]">
              No notifications
            </p>

          </div>

        ) : (

          recent.map((notif) => {

            const isRead =
              notif.read ||
              notif.is_read;

            return (

              <button
                key={notif.id}
                type="button"

                className={`w-full text-left settings-row border-0 border-b border-[var(--border-color)] hover:bg-[var(--bg-hover)] px-4 py-3 ${
                  !isRead
                    ? 'bg-[var(--bg-hover)]'
                    : ''
                }`}

                onClick={() => {

                  if (
                    notif.link
                  ) {
                    onNavigate(
                      notif.link
                    );
                  } else {
                    onViewAll();
                  }

                }}
              >

                <div className="settings-row-left gap-3">

                  <div className="w-10 h-10 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center shrink-0 overflow-hidden">

                    {notif.avatar ? (

                      <img
                        src={notif.avatar}
                        alt=""
                        className="w-full h-full object-cover"
                      />

                    ) : (

                      getNotifIcon(
                        notif.type
                      )

                    )}

                  </div>


                  <div className="settings-row-text">

                    <span className="text-xs text-[var(--text-secondary)] font-medium mb-0.5">

                      {notif.user && (
                        <span className="font-bold text-[var(--text-primary)]">
                          {notif.user}{' '}
                        </span>
                      )}

                      {notif.text ||
                        notif.message ||
                        notif.title}

                    </span>


                    <span className="settings-row-sublabel text-[10px]">
                      {formatTimeAgo(
                        notif.time ||
                        notif.created_at
                      )}
                    </span>

                  </div>

                </div>

              </button>
            );
          })

        )}

      </div>


      <div className="p-2 border-t border-[var(--border-color)] bg-[var(--bg-secondary)]">

        <button
          onClick={onViewAll}
          className="w-full py-2 text-xs font-medium text-[var(--accent-color)] hover:bg-[var(--bg-hover)] rounded-lg transition-colors"
          type="button"
        >
          View All Notifications
        </button>

      </div>

    </div>
  );
};


// ============================================================
// NOTIFICATION DETAIL MODAL
// ============================================================

const NotificationDetailModal = ({
  notification,
  onClose,
  type
}) => {

  if (!notification) {
    return null;
  }


  let content = null;


  if (type === 'login') {

    content = (

      <>

        <h3 className="text-lg font-bold mb-3 text-[var(--text-primary)]">
          🔐 Login Details
        </h3>

        <div className="space-y-2 text-sm text-[var(--text-secondary)]">

          <div>
            <b>IP:</b>{' '}
            {notification.ip ||
              'N/A'}
          </div>

          <div>
            <b>Time:</b>{' '}
            {notification.time ||
            notification.created_at
              ? new Date(
                  notification.time ||
                  notification.created_at
                ).toLocaleString()
              : 'N/A'}
          </div>

          <div>
            <b>Device:</b>{' '}
            {notification.device ||
              'N/A'}
          </div>

          <div>
            <b>Browser:</b>{' '}
            {notification.browser ||
              notification.user_agent ||
              'N/A'}
          </div>

          <div>
            <b>Location:</b>{' '}
            {notification.location ||
              'Unknown'}
          </div>

        </div>

        <p className="text-xs text-[var(--text-muted)] mt-4">
          If you don't recognize this login, secure your account immediately.
        </p>

      </>

    );

  } else if (type === 'warning') {

    content = (

      <>

        <h3 className="text-lg font-bold mb-3 text-[var(--text-primary)]">
          ⚠️ Warning Details
        </h3>

        <div className="space-y-2 text-sm text-[var(--text-secondary)]">

          <div>
            <b>Reason:</b>{' '}
            {notification.reason ||
              notification.message ||
              'N/A'}
          </div>

          <div>
            <b>Issued:</b>{' '}
            {notification.time ||
            notification.created_at
              ? new Date(
                  notification.time ||
                  notification.created_at
                ).toLocaleString()
              : 'N/A'}
          </div>

          <div>
            <b>Category:</b>{' '}
            {notification.actionType ||
              notification.category ||
              'N/A'}
          </div>

          <div>
            <b>Moderator:</b>{' '}
            {notification.issuedBy ||
              'System'}
          </div>

        </div>

      </>

    );

  } else {

    content = (

      <>

        <h3 className="text-lg font-bold mb-3 text-[var(--text-primary)]">
          📢 Update
          {notification.version
            ? ` — v${notification.version}`
            : ''}
        </h3>

        <div className="text-sm whitespace-pre-wrap text-[var(--text-muted)] bg-[var(--bg-primary)] p-3 rounded-lg max-h-60 overflow-y-auto">

          {notification.changelog ||
            notification.summary ||
            'No changelog available'}

        </div>

      </>

    );
  }


  return (

    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-[3000] p-4"
      onClick={onClose}
    >

      <div
        className="bg-[var(--bg-secondary)] p-6 w-full max-w-sm rounded-xl relative border border-[var(--border-color)]"
        onClick={(e) =>
          e.stopPropagation()
        }
      >

        <button
          className="absolute right-3 top-2 text-[var(--text-muted)] hover:text-white"
          onClick={onClose}
          type="button"
        >
          <X size={18} />
        </button>

        {content}

        <button
          onClick={onClose}
          className="bg-[var(--accent-color)] hover:opacity-90 text-white w-full mt-4 py-2 rounded-lg transition-colors"
          type="button"
        >
          Close
        </button>

      </div>

    </div>
  );
};


// ============================================================
// NOTIFICATIONS SLIDE-UP PANEL
// ============================================================

const NotificationsSlideUpPanel = ({
  open,
  onClose,
  onNavigate,
  onNotificationRead,
  onNotificationDeleted,
  onMarkAllRead
}) => {

  const [
    notifications,
    setNotifications
  ] = useState([]);

  const [
    loading,
    setLoading
  ] = useState(true);


  const [
    selectedLogin,
    setSelectedLogin
  ] = useState(null);


  const [
    selectedUpdate,
    setSelectedUpdate
  ] = useState(null);


  const [
    selectedWarning,
    setSelectedWarning
  ] = useState(null);


  const fetchAll = useCallback(
    async () => {

      setLoading(true);

      try {

        const data =
          await apiService.getNotifications();

        setNotifications(
          Array.isArray(
            data?.notifications
          )
            ? data.notifications
            : []
        );

      } catch (e) {

        setNotifications([]);

      } finally {

        setLoading(false);

      }

    },
    []
  );


  useEffect(() => {

    if (!open) {
      return;
    }

    fetchAll();

    const interval =
      setInterval(
        fetchAll,
        10000
      );

    return () =>
      clearInterval(interval);

  }, [
    open,
    fetchAll
  ]);


  const markAsRead = async (
    id
  ) => {

    try {

      await apiService.markNotificationRead(
        id
      );

      setNotifications(
        prev =>
          prev.map(
            item =>
              item.id === id
                ? {
                    ...item,
                    read: true,
                    is_read: true
                  }
                : item
          )
      );

      if (onNotificationRead) {
        onNotificationRead(id);
      }

    } catch (e) {

      console.error(e);

    }
  };


  const deleteNotification = async (
    id
  ) => {

    try {

      await apiService.deleteNotification(
        id
      );

      setNotifications(
        prev =>
          prev.filter(
            item =>
              item.id !== id
          )
      );

      if (onNotificationDeleted) {
        onNotificationDeleted(id);
      }

    } catch (e) {

      console.error(e);

    }
  };


  const handleNotificationClick = (
    notification
  ) => {

    const type =
      notification.type;


    if (
      !(notification.read ||
        notification.is_read)
    ) {
      markAsRead(
        notification.id
      );
    }


    if (
      isLoginNotification(
        type
      )
    ) {

      setSelectedLogin(
        notification
      );

      return;
    }


    if (
      isWarningNotification(
        type
      )
    ) {

      setSelectedWarning(
        notification
      );

      return;
    }


    if (
      isUpdateNotification(
        type
      )
    ) {

      setSelectedUpdate(
        notification
      );

      return;
    }


    if (
      notification.link
    ) {

      onNavigate(
        notification.link
      );

      onClose();

    }

  };


  const formatShortTime = (
    value
  ) => {

    if (!value) {
      return "";
    }

    const date =
      new Date(value);

    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return "";
    }

    const diff =
      Math.max(
        0,
        Date.now() -
          date.getTime()
      );

    const minutes =
      Math.floor(
        diff / 60000
      );

    const hours =
      Math.floor(
        diff / 3600000
      );

    const days =
      Math.floor(
        diff / 86400000
      );


    if (minutes < 60) {
      return `${minutes}m`;
    }

    if (hours < 24) {
      return `${hours}h`;
    }

    return `${days}d`;
  };


  const handleMarkAllRead =
    async () => {

      try {

        await apiService.markNotificationsRead();

        setNotifications(
          prev =>
            prev.map(
              item => ({
                ...item,
                read: true,
                is_read: true
              })
            )
        );

        if (onMarkAllRead) {
          onMarkAllRead();
        }

      } catch (e) {

        console.error(
          e
        );

      }
    };


  return (

    <div
      className={`fixed inset-0 z-[2000] transition-opacity duration-300 ${
        open
          ? 'opacity-100 visible'
          : 'opacity-0 invisible'
      }`}
    >

      <div
        className="absolute inset-0 bg-black/70"
        onClick={onClose}
      />


      <div
        className={`absolute bottom-0 left-0 right-0 max-h-[90vh] bg-[var(--bg-primary)] rounded-t-3xl border-t border-[var(--border-color)] shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${
          open
            ? 'translate-y-0'
            : 'translate-y-full'
        }`}
      >

        <div className="flex items-center justify-between p-4 border-b border-[var(--border-color)] sticky top-0 bg-[var(--bg-primary)] z-10 rounded-t-3xl">

          <div className="flex flex-col items-center absolute top-2 left-1/2 -translate-x-1/2">

            <div className="w-10 h-1 bg-gray-600 rounded-full" />

          </div>


          <div className="flex items-center gap-2 mt-3">

            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Notifications
            </h2>

            {notifications.some(
              n =>
                !(
                  n.read ||
                  n.is_read
                )
            ) && (

              <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--accent-color)] text-white">
                {notifications.filter(
                  n =>
                    !(
                      n.read ||
                      n.is_read
                    )
                ).length}
              </span>

            )}

          </div>


          <div className="flex items-center gap-2 mt-3">

            {notifications.some(
              n =>
                !(
                  n.read ||
                  n.is_read
                )
            ) && (

              <button
                onClick={handleMarkAllRead}
                className="text-xs text-[var(--accent-color)] px-2"
                type="button"
              >
                Read all
              </button>

            )}

            <button
              onClick={onClose}
              className="icon-btn"
              type="button"
            >
              <X size={20} />
            </button>

          </div>

        </div>


        <div className="overflow-y-auto p-4 space-y-3 flex-1">

          {loading ? (

            <div className="flex justify-center items-center h-40">

              <div className="spinner" />

            </div>

          ) : notifications.length === 0 ? (

            <div className="text-[var(--text-muted)] text-center mt-20 text-sm">

              <Bell
                size={40}
                className="mx-auto mb-3 opacity-30"
              />

              <p>
                No notifications
              </p>

            </div>

          ) : (

            notifications.map(
              (n) => {

                const isRead =
                  n.read ||
                  n.is_read;

                const notifType =
                  n.type;


                return (

                  <div
                    key={n.id}

                    className={`p-4 rounded-xl flex items-start gap-3 cursor-pointer transition-colors ${
                      isRead
                        ? "bg-[var(--bg-secondary)]"
                        : "bg-[var(--bg-hover)]"
                    }`}

                    onClick={() =>
                      handleNotificationClick(
                        n
                      )
                    }

                    onContextMenu={(e) => {

                      e.preventDefault();

                      if (
                        window.confirm(
                          "Delete notification?"
                        )
                      ) {
                        deleteNotification(
                          n.id
                        );
                      }

                    }}
                  >

                    <div className="w-10 h-10 rounded-full bg-[var(--bg-tertiary)] flex items-center justify-center shrink-0 overflow-hidden">

                      {n.avatar ? (

                        <img
                          src={n.avatar}
                          alt=""
                          className="w-full h-full object-cover"
                        />

                      ) : (

                        getNotifIcon(
                          notifType
                        )

                      )}

                    </div>


                    <div className="flex-1 min-w-0">

                      <div className="text-sm font-semibold text-[var(--text-primary)]">

                        {n.user &&
                        !isLoginNotification(
                          notifType
                        ) &&
                        !isWarningNotification(
                          notifType
                        ) &&
                        !isUpdateNotification(
                          notifType
                        ) ? (

                          <>

                            <span className="font-bold">
                              {n.user}
                            </span>{' '}

                            <span>
                              {n.text ||
                                n.message ||
                                n.title}
                            </span>

                          </>

                        ) : (

                          getNotificationTitle(
                            n
                          )

                        )}

                      </div>


                      <div className="text-xs text-[var(--text-muted)] mt-1">

                        {getNotificationSubtitle(
                          n
                        )}

                      </div>

                    </div>


                    <div className="text-xs text-[var(--text-dim)] shrink-0">

                      {formatShortTime(
                        n.time ||
                        n.created_at
                      )}

                    </div>

                  </div>

                );
              }
            )

          )}

        </div>

      </div>


      <NotificationDetailModal
        notification={
          selectedLogin
        }
        type="login"
        onClose={() =>
          setSelectedLogin(null)
        }
      />


      <NotificationDetailModal
        notification={
          selectedWarning
        }
        type="warning"
        onClose={() =>
          setSelectedWarning(null)
        }
      />


      <NotificationDetailModal
        notification={
          selectedUpdate
        }
        type="update"
        onClose={() =>
          setSelectedUpdate(null)
        }
      />

    </div>
  );
};


// ============================================================
// MAIN COMPONENT
// ============================================================

const MintZaHome = () => {

  const navigate =
    useNavigate();

  const location =
    useLocation();


  // ----------------------------------------------------------
  // VIDEOS
  // ----------------------------------------------------------

  const [
    videos,
    setVideos
  ] = useState([]);

  const [
    users,
    setUsers
  ] = useState([]);

  const [
    currentUser,
    setCurrentUser
  ] = useState(null);

  const [
    loading,
    setLoading
  ] = useState(false);

  const [
    hasMore,
    setHasMore
  ] = useState(true);


  // ----------------------------------------------------------
  // NOTIFICATIONS
  // ----------------------------------------------------------

  const [
    notifications,
    setNotifications
  ] = useState([]);

  const [
    unreadCount,
    setUnreadCount
  ] = useState(0);

  const [
    showNotifMenu,
    setShowNotifMenu
  ] = useState(false);

  const [
    showNotifPanel,
    setShowNotifPanel
  ] = useState(false);

  const notifRef =
    useRef(null);


  // ----------------------------------------------------------
  // MESSAGES
  // ----------------------------------------------------------

  const [
    unreadMessages,
    setUnreadMessages
  ] = useState(0);


  // ----------------------------------------------------------
  // SEARCH / NAV
  // ----------------------------------------------------------

  const [
    activeFilter,
    setActiveFilter
  ] = useState(
    "Recommended"
  );

  const [
    searchTerm,
    setSearchTerm
  ] = useState("");

  const [
    debouncedSearchTerm,
    setDebouncedSearchTerm
  ] = useState("");

  const [
    isListening,
    setIsListening
  ] = useState(false);


  const [
    isSidebarCollapsed,
    setIsSidebarCollapsed
  ] = useState(false);

  const [
    isMobileSidebarOpen,
    setIsMobileSidebarOpen
  ] = useState(false);


  // ----------------------------------------------------------
  // REFS
  // ----------------------------------------------------------

  const searchInputRef =
    useRef(null);

  const abortControllerRef =
    useRef(null);

  const observer =
    useRef();

  const isMounted =
    useRef(true);

  const isLoadingRef =
    useRef(false);

  const pageRef =
    useRef(1);


  // ==========================================================
  // AUTH
  // ==========================================================

  useEffect(() => {

    isMounted.current = true;

    const initAuth =
      async () => {

        const userData =
          await apiService.getCurrentUser();

        if (!isMounted.current) {
          return;
        }


        if (
          userData?.user
        ) {

          setCurrentUser(
            userData.user
          );

        } else if (
          userData?.data
        ) {

          setCurrentUser(
            userData.data
          );

        } else {

          setCurrentUser(
            null
          );

        }

      };


    initAuth();


    return () => {
      isMounted.current = false;
    };

  }, []);


  // ==========================================================
  // INITIAL NOTIFICATIONS + POLLING FALLBACK
  // ==========================================================

  const fetchNotifications =
    useCallback(
      async () => {

        const data =
          await apiService.getNotifications();

        if (
          !isMounted.current
        ) {
          return;
        }

        setNotifications(
          Array.isArray(
            data?.notifications
          )
            ? data.notifications
            : []
        );

        setUnreadCount(
          Number(
            data?.unreadCount ||
            0
          )
        );

      },
      []
    );


  useEffect(() => {

    fetchNotifications();

    const interval =
      setInterval(
        fetchNotifications,
        30000
      );

    return () =>
      clearInterval(interval);

  }, [
    fetchNotifications
  ]);


  // ==========================================================
  // REAL-TIME SOCKET.IO NOTIFICATIONS
  // ==========================================================

  useEffect(() => {

    if (!currentUser?.id) {
      return;
    }

    const token =
      getToken();

    if (!token) {
      return;
    }


    const socket =
      io(BACKEND, {
        transports: [
          'websocket',
          'polling'
        ]
      });


    socket.on(
      "connect",
      () => {

        console.log(
          "MintZa notification socket connected"
        );

        socket.emit(
          "authenticate",
          currentUser.id
        );

      }
    );


    socket.on(
      "notification",
      (notification) => {

        console.log(
          "New MintZa notification:",
          notification
        );


        if (
          !isMounted.current
        ) {
          return;
        }


        // Don't add duplicate notifications
        setNotifications(
          prev => {

            const exists =
              prev.some(
                item =>
                  item.id ===
                  notification.id
              );

            if (exists) {
              return prev;
            }


            return [
              notification,
              ...prev
            ].slice(
              0,
              100
            );
          }
        );


        setUnreadCount(
          prev =>
            prev + 1
        );

      }
    );


    socket.on(
      "connect_error",
      (error) => {

        console.error(
          "Notification socket error:",
          error
        );

      }
    );


    socket.on(
      "disconnect",
      (reason) => {

        console.log(
          "Notification socket disconnected:",
          reason
        );

      }
    );


    return () => {

      socket.disconnect();

    };

  }, [
    currentUser?.id
  ]);


  // ==========================================================
  // UNREAD MESSAGES
  // ==========================================================

  useEffect(() => {

    const fetchUnreadMsgs =
      async () => {

        const count =
          await apiService.getUnreadMessagesCount();

        if (
          isMounted.current
        ) {
          setUnreadMessages(
            count
          );
        }

      };


    fetchUnreadMsgs();

    const interval =
      setInterval(
        fetchUnreadMsgs,
        30000
      );


    return () =>
      clearInterval(interval);

  }, []);


  // ==========================================================
  // NOTIFICATION MENU OUTSIDE CLICK
  // ==========================================================

  useEffect(() => {

    const handleClickOutside =
      (event) => {

        if (
          notifRef.current &&
          !notifRef.current.contains(
            event.target
          )
        ) {
          setShowNotifMenu(
            false
          );
        }

      };


    if (showNotifMenu) {

      document.addEventListener(
        "mousedown",
        handleClickOutside
      );

      document.addEventListener(
        "touchstart",
        handleClickOutside
      );

    }


    return () => {

      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );

      document.removeEventListener(
        "touchstart",
        handleClickOutside
      );

    };

  }, [
    showNotifMenu
  ]);


  // ==========================================================
  // SEARCH DEBOUNCE
  // ==========================================================

  useEffect(() => {

    const handler =
      setTimeout(() => {

        if (
          isMounted.current
        ) {
          setDebouncedSearchTerm(
            searchTerm
          );
        }

      }, 500);


    return () =>
      clearTimeout(handler);

  }, [
    searchTerm
  ]);


  // ==========================================================
  // LOAD VIDEOS
  // ==========================================================

  const loadVideos =
    useCallback(
      async (
        reset = false
      ) => {

        if (
          isLoadingRef.current
        ) {
          return;
        }


        if (reset) {

          pageRef.current =
            1;

          setVideos([]);

          setUsers([]);

          setHasMore(true);

        }


        isLoadingRef.current =
          true;

        setLoading(true);


        if (
          abortControllerRef.current
        ) {

          abortControllerRef.current.abort();

        }


        abortControllerRef.current =
          new AbortController();


        const currentPage =
          pageRef.current;


        try {

          const isSearch =
            !!debouncedSearchTerm;


          if (isSearch) {

            const [
              videosRes,
              usersRes
            ] = await Promise.all([

              apiService.getVideos(
                1,
                'Recommended',
                debouncedSearchTerm,
                abortControllerRef.current.signal
              ),

              apiService.searchUsers(
                debouncedSearchTerm,
                abortControllerRef.current.signal
              )

            ]);


            if (
              isMounted.current
            ) {

              if (
                videosRes?.data
              ) {

                setVideos(
                  videosRes.data
                );

              }


              if (
                usersRes?.users
              ) {

                setUsers(
                  usersRes.users
                );

              }


              setHasMore(
                false
              );

            }

          } else {

            const data =
              await apiService.getVideos(
                currentPage,
                activeFilter,
                '',
                abortControllerRef.current.signal
              );


            if (
              isMounted.current
            ) {

              if (
                data?.data?.length > 0
              ) {

                setVideos(
                  prev =>
                    reset
                      ? data.data
                      : [
                          ...prev,
                          ...data.data
                        ]
                );


                pageRef.current =
                  currentPage + 1;


                if (
                  data.data.length < 10
                ) {

                  setHasMore(
                    false
                  );

                }

              } else {

                setHasMore(
                  false
                );

              }

            }

          }

        } catch (error) {

          if (
            error.name !==
            'AbortError'
          ) {

            console.error(
              "Fetch error:",
              error
            );

          }

        } finally {

          if (
            isMounted.current
          ) {

            isLoadingRef.current =
              false;

            setLoading(
              false
            );

          }

        }

      },
      [
        debouncedSearchTerm,
        activeFilter
      ]
    );


  useEffect(() => {

    loadVideos(true);

  }, [
    debouncedSearchTerm,
    activeFilter,
    loadVideos
  ]);


  // ==========================================================
  // INFINITE SCROLL
  // ==========================================================

  const lastVideoRef =
    useCallback(
      node => {

        if (
          loading ||
          !hasMore ||
          debouncedSearchTerm
        ) {
          return;
        }


        if (
          observer.current
        ) {

          observer.current.disconnect();

        }


        observer.current =
          new IntersectionObserver(
            entries => {

              if (
                entries[0]
                  .isIntersecting
              ) {

                loadVideos(
                  false
                );

              }

            },
            {
              rootMargin:
                '200px'
            }
          );


        if (node) {

          observer.current.observe(
            node
          );

        }

      },
      [
        loading,
        hasMore,
        debouncedSearchTerm,
        loadVideos
      ]
    );


  useEffect(() => {

    return () => {

      if (
        observer.current
      ) {

        observer.current.disconnect();

      }

    };

  }, []);


  // ==========================================================
  // NAVIGATION
  // ==========================================================

  const handleNavigate =
    useCallback(
      (
        path,
        filter = null
      ) => {

        if (filter) {

          setActiveFilter(
            filter
          );

          setSearchTerm(
            ''
          );

          setDebouncedSearchTerm(
            ''
          );

          window.scrollTo({
            top: 0,
            behavior: 'smooth'
          });

        }


        if (path) {
          navigate(path);
        }


        if (
          isMobileSidebarOpen
        ) {

          setIsMobileSidebarOpen(
            false
          );

        }


        if (
          showNotifMenu
        ) {

          setShowNotifMenu(
            false
          );

        }

      },
      [
        navigate,
        isMobileSidebarOpen,
        showNotifMenu
      ]
    );


  // ==========================================================
  // REMOVE VIDEO
  // ==========================================================

  const handleRemoveVideo =
    useCallback(
      (videoId) => {

        setVideos(
          prev =>
            prev.filter(
              video =>
                (
                  video.id ||
                  video._id
                ) !== videoId
            )
        );

      },
      []
    );


  // ==========================================================
  // SEARCH
  // ==========================================================

  const handleSearchSubmit =
    (e) => {

      e.preventDefault();

      setDebouncedSearchTerm(
        searchTerm
      );

    };


  // ==========================================================
  // VOICE SEARCH
  // ==========================================================

  const toggleVoiceSearch =
    () => {

      const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;


      if (!SpeechRecognition) {

        alert(
          "Voice search not supported."
        );

        return;
      }


      if (isListening) {

        if (
          window.recognitionInstance
        ) {

          window.recognitionInstance.stop();

        }

        return;
      }


      const recognition =
        new SpeechRecognition();


      window.recognitionInstance =
        recognition;


      recognition.continuous =
        false;

      recognition.interimResults =
        false;

      recognition.lang =
        'en-US';


      recognition.onstart =
        () => {

          setIsListening(
            true
          );

        };


      recognition.onresult =
        (event) => {

          const transcript =
            event.results[0][0]
              .transcript;

          setSearchTerm(
            transcript
          );

          setDebouncedSearchTerm(
            transcript
          );

        };


      recognition.onend =
        () => {

          setIsListening(
            false
          );

        };


      try {

        recognition.start();

      } catch (e) {

        console.error(e);

        setIsListening(
          false
        );

      }

    };


  // ==========================================================
  // VIDEO CLICK
  // ==========================================================

  const handleVideoClick =
    useCallback(
      (video) => {

        const videoId =
          video.id ||
          video._id;

        navigate(
          `/watch/${videoId}`
        );

      },
      [navigate]
    );


  // ==========================================================
  // USER CLICK
  // ==========================================================

  const handleUserClick =
    useCallback(
      (userId) => {

        if (!userId) {
          return;
        }

        navigate(
          `/viewprofile/${userId}`
        );

      },
      [navigate]
    );


  // ==========================================================
  // NAVIGATION ITEMS
  // ==========================================================

  const mainNav =
    useMemo(
      () => [

        {
          name: 'Home',
          icon: Home,
          path: '/',
          filter: 'Recommended'
        },

        {
          name: 'Shorts',
          icon: Flame,
          path: '/shorts',
          filter: 'Shorts'
        },

        {
          name: 'Livestreams',
          icon: Radio,
          path: '/lives',
          filter: 'Live'
        },

        {
          name: 'Music',
          icon: Music,
          path: '/music',
          filter: 'Music'
        },

        {
          type: 'divider'
        },

        {
          name: 'Library',
          icon: History,
          path: '/library'
        },

        {
          name: 'History',
          icon: Clock,
          path: '/history'
        }

      ],
      []
    );


  const categoryTabs =
    useMemo(
      () => [
        'All',
        'Recommended',
        'Gaming',
        'Music',
        'Live',
        'News',
        'Sports',
        'Podcasts',
        'Education',
        'Tech',
        'Shopping'
      ],
      []
    );


  // ==========================================================
  // NOTIFICATION ACTIONS
  // ==========================================================

  const handleNotificationRead =
    useCallback(
      () => {

        setUnreadCount(
          prev =>
            Math.max(
              0,
              prev - 1
            )
        );

      },
      []
    );


  const handleNotificationDeleted =
    useCallback(
      () => {
        // Notification deletion does not
        // affect unread count here because
        // the panel only deletes after the
        // notification has been selected.
      },
      []
    );


  const handleMarkAllNotificationsRead =
    useCallback(
      () => {

        setUnreadCount(
          0
        );

        setNotifications(
          prev =>
            prev.map(
              n => ({
                ...n,
                read: true,
                is_read: true
              })
            )
        );

      },
      []
    );


  // ==========================================================
  // RENDER
  // ==========================================================

  return (

    <div className="app-container">


      {/* =====================================================
          MOBILE SIDEBAR OVERLAY
      ====================================================== */}

      <div
        className={`sidebar-overlay ${
          isMobileSidebarOpen
            ? 'visible'
            : ''
        }`}

        onClick={() =>
          setIsMobileSidebarOpen(
            false
          )
        }

        style={{
          zIndex: 1000,
          pointerEvents:
            isMobileSidebarOpen
              ? 'auto'
              : 'none'
        }}
      />


      {/* =====================================================
          SIDEBAR
      ====================================================== */}

      <aside
        className={`sidebar ${
          isSidebarCollapsed
            ? 'collapsed'
            : ''
        } ${
          isMobileSidebarOpen
            ? 'mobile-open'
            : ''
        }`}
      >

        <div
          className="sidebar-header"

          onClick={() =>
            handleNavigate(
              '/',
              'Recommended'
            )
          }

          style={{
            cursor: 'pointer'
          }}
        >

          <div className="logo">

            <div className="logo-icon">

              <PlayCircle
                className="text-current"
                size={20}
              />

            </div>

            <span className="logo-text">
              MintZa
            </span>

          </div>

        </div>


        <button
          className="collapse-btn"

          onClick={() =>
            setIsSidebarCollapsed(
              !isSidebarCollapsed
            )
          }

          type="button"
        >

          <ChevronLeft
            size={14}
            className={`transition-transform ${
              isSidebarCollapsed
                ? 'rotate-180'
                : ''
            }`}
          />

        </button>


        <div className="nav-section">

          <div className="nav-list">

            {mainNav.map(
              (
                item,
                idx
              ) => {

                if (
                  item.type ===
                  'divider'
                ) {

                  return (

                    <div
                      key={idx}
                      className="nav-section-title"
                      style={{
                        marginTop:
                          '12px'
                      }}
                    >
                      Library
                    </div>

                  );

                }


                const isActive =
                  activeFilter ===
                    item.filter ||
                  (
                    item.name ===
                      'Home' &&
                    activeFilter ===
                      'Recommended'
                  );


                return (

                  <button
                    key={item.name}

                    onClick={() =>
                      handleNavigate(
                        item.path,
                        item.filter
                      )
                    }

                    className={`nav-item ${
                      isActive
                        ? 'active'
                        : ''
                    }`}

                    type="button"
                  >

                    <div className="nav-icon">
                      <item.icon
                        size={22}
                      />
                    </div>

                    <span>
                      {item.name}
                    </span>

                  </button>

                );

              }
            )}

          </div>

        </div>

      </aside>


      {/* =====================================================
          MAIN
      ====================================================== */}

      <main className="main-wrapper">


        {/* ===================================================
            TOP BAR
        ==================================================== */}

        <header className="top-bar">

          <div className="header-left">

            <button
              className="menu-toggle"

              onClick={() =>
                setIsMobileSidebarOpen(
                  true
                )
              }

              type="button"
            >
              <Menu size={24} />
            </button>


            <QuickSearchDropdown>

              <SearchBar
                placeholder="Search"
                variant="default"
              />

            </QuickSearchDropdown>

          </div>


          <div className="header-right">


            {/* =================================================
                NOTIFICATION BUTTON
            ================================================== */}

            <div
              className="relative"
              ref={notifRef}
            >

              <button
                className="icon-btn relative"

                onClick={() => {

                  setShowNotifMenu(
                    !showNotifMenu
                  );

                }}

                type="button"
              >

                <Bell size={20} />


                {unreadCount > 0 && (

                  <span className="notification-dot">

                    {unreadCount > 99
                      ? '99+'
                      : unreadCount}

                  </span>

                )}

              </button>


              {showNotifMenu && (

                <NotificationDropdown

                  notifications={
                    notifications
                  }

                  unreadCount={
                    unreadCount
                  }

                  onNavigate={
                    handleNavigate
                  }

                  onViewAll={() => {

                    setShowNotifMenu(
                      false
                    );

                    setShowNotifPanel(
                      true
                    );

                  }}

                  onMarkAllRead={async () => {

                    try {

                      await apiService.markNotificationsRead();

                      handleMarkAllNotificationsRead();

                    } catch (e) {

                      console.error(
                        e
                      );

                    }

                  }}

                />

              )}

            </div>


            {/* =================================================
                USER
            ================================================== */}

            {currentUser ? (

              <button
                onClick={() =>
                  handleNavigate(
                    '/profile'
                  )
                }

                className="user-avatar"

                type="button"
              >

                <img
                  src={
                    currentUser.profile_url ||
                    currentUser.avatar
                  }
                  alt="Profile"
                />

              </button>

            ) : (

              <button
                onClick={() =>
                  handleNavigate(
                    '/login'
                  )
                }

                className="icon-btn"

                type="button"
              >

                <User size={20} />

              </button>

            )}

          </div>

        </header>


        {/* ===================================================
            CATEGORIES
        ==================================================== */}

        <div className="categories-bar">

          {categoryTabs.map(
            cat => (

              <button
                key={cat}

                onClick={() => {

                  setActiveFilter(
                    cat
                  );

                  setSearchTerm(
                    ""
                  );

                  setDebouncedSearchTerm(
                    ""
                  );

                  window.scrollTo({
                    top: 0,
                    behavior:
                      "smooth"
                  });

                }}

                className={`category-chip ${
                  (
                    activeFilter ===
                    cat ||
                    (
                      cat ===
                        'All' &&
                      activeFilter ===
                        'Recommended'
                    )
                  )
                    ? 'active'
                    : ''
                }`}

                type="button"
              >
                {cat}
              </button>

            )
          )}

        </div>


        {/* ===================================================
            CONTENT
        ==================================================== */}

        <div className="content-area">


          {/* =================================================
              USER SEARCH RESULTS
          ================================================== */}

          {users.length > 0 && (

            <div className="mb-6 user-results-section">

              <h3 className="user-results-title">

                <Users
                  size={16}
                  className="text-[var(--accent-color)]"
                />

                Matching Accounts

              </h3>


              <div className="user-results-list">

                {users.map(
                  user => (

                    <UserCardItem
                      key={user.id}
                      user={user}
                      onClick={
                        handleUserClick
                      }
                    />

                  )
                )}

              </div>

            </div>

          )}


          {/* =================================================
              PROMOTED BANNER
          ================================================== */}

          {!debouncedSearchTerm &&
            !loading &&
            activeFilter ===
              'Recommended' &&
            videos.length > 0 && (

              <div
                className="promoted-banner"

                onClick={() =>
                  navigate(
                    '/premium'
                  )
                }

                style={{
                  cursor:
                    'pointer'
                }}
              >

                <div className="promoted-banner-bg" />

                <div className="promoted-banner-content">

                  <div className="promoted-badge">

                    <Star
                      size={10}
                      fill="white"
                    />

                    Sponsored

                  </div>


                  <h2 className="promoted-title">
                    Upgrade to MintZa Pro
                  </h2>


                  <p className="promoted-desc">
                    Exclusive badges, 4K streaming, and no ads.
                  </p>

                </div>

              </div>

            )}


          {/* =================================================
              VIDEO GRID
          ================================================== */}

          <div className="video-grid">

            {loading &&
            videos.length === 0 ? (

              Array.from({
                length: 8
              }).map(
                (_, i) => (

                  <SkeletonCard
                    key={`skel-${i}`}
                  />

                )
              )

            ) : videos.length === 0 ? (

              <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)]">

                <Video
                  size={48}
                  className="mb-4 opacity-30"
                />

                <p>

                  {debouncedSearchTerm
                    ? `No results found for "${debouncedSearchTerm}".`
                    : 'No videos available.'}

                </p>

              </div>

            ) : (

              videos.map(
                (
                  video,
                  index
                ) => {

                  const videoKey =
                    video.id ||
                    video._id ||
                    index;


                  if (
                    videos.length ===
                    index + 1
                  ) {

                    return (

                      <div
                        ref={
                          lastVideoRef
                        }
                        key={
                          videoKey
                        }
                        style={{
                          width:
                            '100%'
                        }}
                      >

                        <VideoCardItem

                          video={
                            video
                          }

                          onClick={
                            handleVideoClick
                          }

                          onUserClick={
                            handleUserClick
                          }

                          onRemoveVideo={
                            handleRemoveVideo
                          }

                        />

                      </div>

                    );

                  }


                  return (

                    <VideoCardItem

                      key={
                        videoKey
                      }

                      video={
                        video
                      }

                      onClick={
                        handleVideoClick
                      }

                      onUserClick={
                        handleUserClick
                      }

                      onRemoveVideo={
                        handleRemoveVideo
                      }

                    />

                  );

                }
              )

            )}

          </div>


          {loading &&
            videos.length > 0 && (

              <div className="flex justify-center py-4">

                <div className="spinner" />

              </div>

            )}


          <div className="h-20 sm:h-0" />

        </div>


        {/* ===================================================
            MOBILE NAV
        ==================================================== */}

        <nav className="mobile-nav">

          <div className="mobile-nav-inner">


            {/* HOME */}

            <button
              type="button"

              className={`mobile-nav-item ${
                activeFilter ===
                'Recommended'
                  ? 'active'
                  : ''
              }`}

              onClick={() =>
                handleNavigate(
                  '/',
                  'Recommended'
                )
              }
            >

              <Home size={24} />

              <span>
                Home
              </span>

            </button>


            {/* SHORTS */}

            <button
              type="button"

              className={`mobile-nav-item ${
                activeFilter ===
                'Shorts'
                  ? 'active'
                  : ''
              }`}

              onClick={() =>
                handleNavigate(
                  '/shorts',
                  'Shorts'
                )
              }
            >

              <Flame size={24} />

              <span>
                Shorts
              </span>

            </button>


            {/* UPLOAD */}

            <button
              type="button"

              className="mobile-nav-item mobile-nav-item-upload"

              onClick={() =>
                navigate(
                  '/uploadv'
                )
              }
            >

              <div className="upload-btn-floater">

                <Upload size={24} />

              </div>

              <span className="upload-label">
                Upload
              </span>

            </button>


            {/* MESSAGES */}

            <button
              type="button"

              className={`mobile-nav-item ${
                location.pathname ===
                '/messages'
                  ? 'active'
                  : ''
              }`}

              onClick={() =>
                navigate(
                  '/messages'
                )
              }
            >

              <div className="relative">

                <MessageSquare
                  size={24}
                />


                {unreadMessages > 0 && (

                  <span
                    className="notification-dot"

                    style={{
                      position:
                        'absolute',
                      top: -6,
                      right: -10
                    }}
                  >

                    {unreadMessages >
                    99
                      ? '99+'
                      : unreadMessages}

                  </span>

                )}

              </div>


              <span>
                Messages
              </span>

            </button>

          </div>

        </nav>

      </main>


      {/* =====================================================
          FULL NOTIFICATION PANEL
      ====================================================== */}

      <NotificationsSlideUpPanel

        open={
          showNotifPanel
        }

        onClose={() =>
          setShowNotifPanel(
            false
          )
        }

        onNavigate={
          handleNavigate
        }

        onNotificationRead={
          handleNotificationRead
        }

        onNotificationDeleted={
          handleNotificationDeleted
        }

        onMarkAllRead={
          handleMarkAllNotificationsRead
        }

      />

    </div>
  );
};


export default MintZaHome;
