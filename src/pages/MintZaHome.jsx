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
  MessageSquare,
  Bell,
  User,
  Menu,
  Video,
  X,
  UserPlus,
  History,
  Clock,
  Flame,
  Music,
  Upload,
  Star,
  Users,
  Heart,
  AtSign
} from 'lucide-react';

import { io } from 'socket.io-client';

import {
  useNavigate,
  useLocation
} from 'react-router-dom';

import { BACKEND } from '../utils/api';

import VideoGrid from '../components/VideoGrid';

import {
  SearchBar,
  QuickSearchDropdown
} from '../components/UnifiedSearch';


// ============================================================
// AUTH
// ============================================================

const getToken = () => {
  return localStorage.getItem('mintza_token');
};


// ============================================================
// TIME HELPERS
// ============================================================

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
      return { data: [] };
    }

    try {
      const params = new URLSearchParams();

      if (query) {
        params.append('q', query);
      } else {
        params.append('filter', category);
      }

      params.append('page', page);
      params.append('limit', 10);

      const headers = {};

      const token = getToken();

      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch(
        `${BACKEND}/api/videos?${params.toString()}`,
        {
          signal,
          headers
        }
      );

      if (!res.ok) {
        throw new Error('API Error');
      }

      return res.json();

    } catch (error) {

      if (
        error.name === 'AbortError' ||
        signal?.aborted
      ) {
        return { data: [] };
      }

      console.error(
        "API Error fetching videos:",
        error
      );

      return { data: [] };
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
      return { users: [] };
    }

    try {

      const res = await fetch(
        `${BACKEND}/api/search?q=${encodeURIComponent(query)}`,
        { signal }
      );

      if (!res.ok) {
        throw new Error('Search failed');
      }

      return res.json();

    } catch (e) {

      if (e.name === 'AbortError') {
        return { users: [] };
      }

      console.error(
        "Search users error:",
        e
      );

      return { users: [] };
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
            Authorization: `Bearer ${token}`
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


  // ==========================================================
  // VIDEO MENU ENDPOINTS
  // ==========================================================

  // POST /api/videos/:id/hide
  hideVideo: async (videoId) => {

    const token = getToken();

    if (!token || !videoId) {
      return false;
    }

    try {

      const res = await fetch(
        `${BACKEND}/api/videos/${videoId}/hide`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!res.ok) {
        throw new Error(
          `Hide video failed: ${res.status}`
        );
      }

      return true;

    } catch (error) {

      console.error(
        "Hide video error:",
        error
      );

      return false;
    }
  },


  // POST /api/users/:id/not-recommended
  notRecommendUser: async (userId) => {

    const token = getToken();

    if (!token || !userId) {
      return false;
    }

    try {

      const res = await fetch(
        `${BACKEND}/api/users/${userId}/not-recommended`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!res.ok) {
        throw new Error(
          `Not recommend failed: ${res.status}`
        );
      }

      return true;

    } catch (error) {

      console.error(
        "Not recommend user error:",
        error
      );

      return false;
    }
  },


  // POST /api/users/:id/block
  blockUser: async (userId) => {

    const token = getToken();

    if (!token || !userId) {
      return false;
    }

    try {

      const res = await fetch(
        `${BACKEND}/api/users/${userId}/block`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!res.ok) {
        throw new Error(
          `Block user failed: ${res.status}`
        );
      }

      return true;

    } catch (error) {

      console.error(
        "Block user error:",
        error
      );

      return false;
    }
  },


  // POST /api/videos/:id/watch-later
  addWatchLater: async (videoId) => {

    const token = getToken();

    if (!token || !videoId) {
      return false;
    }

    try {

      const res = await fetch(
        `${BACKEND}/api/videos/${videoId}/watch-later`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!res.ok) {
        throw new Error(
          `Watch later failed: ${res.status}`
        );
      }

      return true;

    } catch (error) {

      console.error(
        "Watch later error:",
        error
      );

      return false;
    }
  },


  // DELETE /api/videos/:id/watch-later
  removeWatchLater: async (videoId) => {

    const token = getToken();

    if (!token || !videoId) {
      return false;
    }

    try {

      const res = await fetch(
        `${BACKEND}/api/videos/${videoId}/watch-later`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!res.ok) {
        throw new Error(
          `Remove watch later failed: ${res.status}`
        );
      }

      return true;

    } catch (error) {

      console.error(
        "Remove watch later error:",
        error
      );

      return false;
    }
  },


  // POST /api/videos/:id/save
  saveVideo: async (videoId) => {

    const token = getToken();

    if (!token || !videoId) {
      return false;
    }

    try {

      const res = await fetch(
        `${BACKEND}/api/videos/${videoId}/save`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!res.ok) {
        throw new Error(
          `Save video failed: ${res.status}`
        );
      }

      return true;

    } catch (error) {

      console.error(
        "Save video error:",
        error
      );

      return false;
    }
  },


  // DELETE /api/videos/:id/save
  unsaveVideo: async (videoId) => {

    const token = getToken();

    if (!token || !videoId) {
      return false;
    }

    try {

      const res = await fetch(
        `${BACKEND}/api/videos/${videoId}/save`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!res.ok) {
        throw new Error(
          `Unsave video failed: ${res.status}`
        );
      }

      return true;

    } catch (error) {

      console.error(
        "Unsave video error:",
        error
      );

      return false;
    }
  },


  // POST /api/videos/:id/report
  reportVideo: async (
    videoId,
    reason,
    details = ''
  ) => {

    const token = getToken();

    if (!token || !videoId) {
      return false;
    }

    try {

      const res = await fetch(
        `${BACKEND}/api/videos/${videoId}/report`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            reason,
            details
          })
        }
      );

      if (!res.ok) {
        throw new Error(
          `Report video failed: ${res.status}`
        );
      }

      return true;

    } catch (error) {

      console.error(
        "Report video error:",
        error
      );

      return false;
    }
  },


  // GET /api/videos/:id/share
  getShareInfo: async (videoId) => {

    if (!videoId) {
      return null;
    }

    try {

      const token = getToken();

      const headers = {};

      if (token) {
        headers.Authorization =
          `Bearer ${token}`;
      }

      const res = await fetch(
        `${BACKEND}/api/videos/${videoId}/share`,
        {
          method: 'GET',
          headers
        }
      );

      if (!res.ok) {
        throw new Error(
          `Share info failed: ${res.status}`
        );
      }

      return res.json();

    } catch (error) {

      console.error(
        "Share video error:",
        error
      );

      return null;
    }
  },


  // GET /api/videos/:id/download
  getDownloadInfo: async (videoId) => {

    const token = getToken();

    if (!token || !videoId) {
      return null;
    }

    try {

      const res = await fetch(
        `${BACKEND}/api/videos/${videoId}/download`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!res.ok) {
        throw new Error(
          `Download info failed: ${res.status}`
        );
      }

      return res.json();

    } catch (error) {

      console.error(
        "Download video error:",
        error
      );

      return null;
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
            Authorization: `Bearer ${token}`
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
          Array.isArray(data?.notifications)
            ? data.notifications
            : [],

        unreadCount:
          Number(data?.unreadCount || 0)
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


  markNotificationRead: async (id) => {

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
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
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
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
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
        "Mark all notifications error:",
        e
      );

      throw e;
    }
  },


  deleteNotification: async (id) => {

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
            Authorization: `Bearer ${token}`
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
            Authorization: `Bearer ${token}`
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


  // ==========================================================
  // MESSAGES
  // ==========================================================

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
            Authorization: `Bearer ${token}`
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
        (sum, chat) => {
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
        Math.random() * (95 - 70 + 1) + 70
      )}%`,
    []
  );

  const widthMeta = useMemo(
    () =>
      `${Math.floor(
        Math.random() * (60 - 30 + 1) + 30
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

        <div className="skeleton-block skeleton-img" />

      </div>

      <div className="video-meta">

        <div className="channel-avatar skeleton-avatar">

          <div className="skeleton-block skeleton-circle" />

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
// USER CARD
// ============================================================

const UserCardItem = ({
  user,
  onClick
}) => (

  <button
    className="user-card-item"
    onClick={() => onClick(user.id)}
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
    notifications.slice(0, 5);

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

                  if (notif.link) {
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
            {notification.ip || 'N/A'}
          </div>

          <div>
            <b>Time:</b>{' '}
            {
              notification.time ||
              notification.created_at
                ? new Date(
                    notification.time ||
                    notification.created_at
                  ).toLocaleString()
                : 'N/A'
            }
          </div>

          <div>
            <b>Device:</b>{' '}
            {notification.device || 'N/A'}
          </div>

          <div>
            <b>Browser:</b>{' '}
            {
              notification.browser ||
              notification.user_agent ||
              'N/A'
            }
          </div>

          <div>
            <b>Location:</b>{' '}
            {notification.location || 'Unknown'}
          </div>

        </div>

        <p className="text-xs text-[var(--text-muted)] mt-4">
          If you don't recognize this login,
          secure your account immediately.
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
            {
              notification.reason ||
              notification.message ||
              'N/A'
            }
          </div>

          <div>
            <b>Issued:</b>{' '}
            {
              notification.time ||
              notification.created_at
                ? new Date(
                    notification.time ||
                    notification.created_at
                  ).toLocaleString()
                : 'N/A'
            }
          </div>

          <div>
            <b>Category:</b>{' '}
            {
              notification.actionType ||
              notification.category ||
              'N/A'
            }
          </div>

          <div>
            <b>Moderator:</b>{' '}
            {
              notification.issuedBy ||
              'System'
            }
          </div>

        </div>

      </>

    );

  } else {

    content = (

      <>

        <h3 className="text-lg font-bold mb-3 text-[var(--text-primary)]">
          📢 Update
          {
            notification.version
              ? ` — v${notification.version}`
              : ''
          }
        </h3>

        <div className="text-sm whitespace-pre-wrap text-[var(--text-muted)] bg-[var(--bg-primary)] p-3 rounded-lg max-h-60 overflow-y-auto">

          {
            notification.changelog ||
            notification.summary ||
            'No changelog available'
          }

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
// NOTIFICATIONS SLIDE UP PANEL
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

  }, [open, fetchAll]);


  const markAsRead = async (id) => {

    try {

      await apiService
        .markNotificationRead(id);

      setNotifications(
        (prev) =>
          prev.map((item) =>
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


  const deleteNotification = async (id) => {

    try {

      await apiService
        .deleteNotification(id);

      setNotifications(
        (prev) =>
          prev.filter(
            (item) =>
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


  const handleNotificationClick =
    (notification) => {

      const type =
        notification.type;

      if (
        !(
          notification.read ||
          notification.is_read
        )
      ) {
        markAsRead(
          notification.id
        );
      }

      if (
        isLoginNotification(type)
      ) {
        setSelectedLogin(
          notification
        );
        return;
      }

      if (
        isWarningNotification(type)
      ) {
        setSelectedWarning(
          notification
        );
        return;
      }

      if (
        isUpdateNotification(type)
      ) {
        setSelectedUpdate(
          notification
        );
        return;
      }

      if (notification.link) {

        onNavigate(
          notification.link
        );

        onClose();
      }
    };


  const formatShortTime = (value) => {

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

        await apiService
          .markNotificationsRead();

        setNotifications(
          (prev) =>
            prev.map(
              (item) => ({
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

        console.error(e);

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
              (n) =>
                !(
                  n.read ||
                  n.is_read
                )
            ) && (

              <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--accent-color)] text-white">

                {
                  notifications.filter(
                    (n) =>
                      !(
                        n.read ||
                        n.is_read
                      )
                  ).length
                }

              </span>

            )}

          </div>


          <div className="flex items-center gap-2 mt-3">

            {notifications.some(
              (n) =>
                !(
                  n.read ||
                  n.is_read
                )
            ) && (

              <button
                onClick={
                  handleMarkAllRead
                }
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

            notifications.map((n) => {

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
                    handleNotificationClick(n)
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
                            {
                              n.text ||
                              n.message ||
                              n.title
                            }
                          </span>

                        </>

                      ) : (

                        getNotificationTitle(n)

                      )}

                    </div>


                    <div className="text-xs text-[var(--text-muted)] mt-1">

                      {
                        getNotificationSubtitle(
                          n
                        )
                      }

                    </div>

                  </div>


                  <div className="text-xs text-[var(--text-dim)] shrink-0">

                    {
                      formatShortTime(
                        n.time ||
                        n.created_at
                      )
                    }

                  </div>

                </div>

              );

            })

          )}

        </div>

      </div>


      <NotificationDetailModal
        notification={selectedLogin}
        type="login"
        onClose={() =>
          setSelectedLogin(null)
        }
      />

      <NotificationDetailModal
        notification={selectedWarning}
        type="warning"
        onClose={() =>
          setSelectedWarning(null)
        }
      />

      <NotificationDetailModal
        notification={selectedUpdate}
        type="update"
        onClose={() =>
          setSelectedUpdate(null)
        }
      />

    </div>
  );
};


// ============================================================
// MAIN HOME COMPONENT
// ============================================================

const MintZaHome = () => {

  const navigate =
    useNavigate();

  const location =
    useLocation();


  // ==========================================================
  // STATE
  // ==========================================================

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


  // Notifications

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


  // Messages

  const [
    unreadMessages,
    setUnreadMessages
  ] = useState(0);


  // Search / filters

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


  // Sidebar

  const [
    isSidebarCollapsed,
    setIsSidebarCollapsed
  ] = useState(false);

  const [
    isMobileSidebarOpen,
    setIsMobileSidebarOpen
  ] = useState(false);


  // Refs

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
          await apiService
            .getCurrentUser();

        if (!isMounted.current) {
          return;
        }

        if (userData?.user) {

          setCurrentUser(
            userData.user
          );

        } else if (userData?.data) {

          setCurrentUser(
            userData.data
          );

        } else {

          setCurrentUser(null);

        }
      };

    initAuth();


    return () => {
      isMounted.current = false;
    };

  }, []);


  // ==========================================================
  // NOTIFICATIONS
  // ==========================================================

  const fetchNotifications =
    useCallback(
      async () => {

        const data =
          await apiService
            .getNotifications();

        if (!isMounted.current) {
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
            data?.unreadCount || 0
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

  }, [fetchNotifications]);


  // ==========================================================
  // SOCKET NOTIFICATIONS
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

        if (!isMounted.current) {
          return;
        }

        setNotifications(
          (prev) => {

            const exists =
              prev.some(
                (item) =>
                  item.id ===
                  notification.id
              );

            if (exists) {
              return prev;
            }

            return [
              notification,
              ...prev
            ].slice(0, 100);

          }
        );

        setUnreadCount(
          (prev) =>
            prev + 1
        );

      }
    );


    return () => {
      socket.disconnect();
    };

  }, [currentUser?.id]);


  // ==========================================================
  // UNREAD MESSAGES
  // ==========================================================

  useEffect(() => {

    const fetchUnreadMsgs =
      async () => {

        const count =
          await apiService
            .getUnreadMessagesCount();

        if (isMounted.current) {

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
  // NOTIFICATION OUTSIDE CLICK
  // ==========================================================

  useEffect(() => {

    const handleClickOutside =
      (event) => {

        if (
          notifRef.current &&
          !notifRef.current
            .contains(event.target)
        ) {

          setShowNotifMenu(false);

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

  }, [showNotifMenu]);


  // ==========================================================
  // SEARCH DEBOUNCE
  // ==========================================================

  useEffect(() => {

    const handler =
      setTimeout(() => {

        if (isMounted.current) {

          setDebouncedSearchTerm(
            searchTerm
          );

        }

      }, 500);


    return () =>
      clearTimeout(handler);

  }, [searchTerm]);


  // ==========================================================
  // LOAD VIDEOS
  // ==========================================================

  const loadVideos =
    useCallback(
      async (reset = false) => {

        if (
          isLoadingRef.current
        ) {
          return;
        }


        if (reset) {

          pageRef.current = 1;

          setVideos([]);

          setUsers([]);

          setHasMore(true);

        }


        isLoadingRef.current = true;

        setLoading(true);


        if (
          abortControllerRef.current
        ) {

          abortControllerRef.current
            .abort();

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
            ] =
              await Promise.all([

                apiService.getVideos(
                  1,
                  'Recommended',
                  debouncedSearchTerm,
                  abortControllerRef
                    .current
                    .signal
                ),

                apiService.searchUsers(
                  debouncedSearchTerm,
                  abortControllerRef
                    .current
                    .signal
                )

              ]);


            if (isMounted.current) {

              if (videosRes?.data) {

                setVideos(
                  videosRes.data
                );

              }

              if (usersRes?.users) {

                setUsers(
                  usersRes.users
                );

              }

              setHasMore(false);

            }

          } else {

            const data =
              await apiService.getVideos(
                currentPage,
                activeFilter,
                '',
                abortControllerRef
                  .current
                  .signal
              );


            if (isMounted.current) {

              if (
                data?.data?.length > 0
              ) {

                setVideos(
                  (prev) =>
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

                  setHasMore(false);

                }

              } else {

                setHasMore(false);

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

            setLoading(false);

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
      (node) => {

        if (
          loading ||
          !hasMore ||
          debouncedSearchTerm
        ) {
          return;
        }


        if (observer.current) {

          observer.current
            .disconnect();

        }


        observer.current =
          new IntersectionObserver(
            (entries) => {

              if (
                entries[0]
                  .isIntersecting
              ) {

                loadVideos(false);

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

          setSearchTerm('');

          setDebouncedSearchTerm('');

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


        if (showNotifMenu) {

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
  // REMOVE VIDEO FROM FEED
  // ==========================================================

  const handleRemoveVideo =
    useCallback(
      (videoId) => {

        setVideos(
          (prev) =>
            prev.filter(
              (video) =>
                String(
                  video.id ||
                  video._id
                ) !==
                String(videoId)
            )
        );

      },
      []
    );


  // ==========================================================
  // VIDEO CLICK
  // ==========================================================

  const handleVideoClick =
    useCallback(
      (video) => {

        const videoId =
          video.id ||
          video._id;

        if (!videoId) {
          return;
        }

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
  // GET VIDEO USER ID
  // ==========================================================

  const getVideoUserId =
    useCallback(
      (video) => {

        return (
          video?.user?.id ||
          video?.user?._id ||
          video?.channel?.id ||
          video?.channel?._id ||
          video?.user_id ||
          video?.channel_id ||
          video?.owner_id ||
          null
        );

      },
      []
    );


  // ==========================================================
  // 3-DOT: HIDE VIDEO
  // ==========================================================

  const handleHideVideo =
    useCallback(
      async (video) => {

        const videoId =
          video?.id ||
          video?._id;

        if (!videoId) {
          return;
        }


        const success =
          await apiService.hideVideo(
            videoId
          );


        if (success) {

          handleRemoveVideo(
            videoId
          );

        } else {

          alert(
            'Unable to hide this video.'
          );

        }

      },
      [handleRemoveVideo]
    );


  // ==========================================================
  // 3-DOT: NOT RECOMMEND USER
  // ==========================================================

  const handleNotRecommendUser =
    useCallback(
      async (video) => {

        const userId =
          getVideoUserId(video);

        if (!userId) {

          alert(
            'Unable to identify this channel.'
          );

          return;
        }


        const success =
          await apiService
            .notRecommendUser(
              userId
            );


        if (success) {

          setVideos(
            (prev) =>
              prev.filter(
                (item) => {

                  const itemUserId =
                    getVideoUserId(
                      item
                    );

                  return (
                    String(
                      itemUserId
                    ) !==
                    String(userId)
                  );

                }
              )
          );

        } else {

          alert(
            'Unable to update your recommendations.'
          );

        }

      },
      [getVideoUserId]
    );


  // ==========================================================
  // 3-DOT: BLOCK USER
  // ==========================================================

  const handleBlockUser =
    useCallback(
      async (video) => {

        const userId =
          getVideoUserId(video);

        if (!userId) {

          alert(
            'Unable to identify this user.'
          );

          return;
        }


        const confirmed =
          window.confirm(
            'Block this user? Their videos will be removed from your feed.'
          );

        if (!confirmed) {
          return;
        }


        const success =
          await apiService.blockUser(
            userId
          );


        if (success) {

          setVideos(
            (prev) =>
              prev.filter(
                (item) => {

                  const itemUserId =
                    getVideoUserId(
                      item
                    );

                  return (
                    String(
                      itemUserId
                    ) !==
                    String(userId)
                  );

                }
              )
          );

        } else {

          alert(
            'Unable to block this user.'
          );

        }

      },
      [getVideoUserId]
    );


  // ==========================================================
  // 3-DOT: WATCH LATER
  // ==========================================================

  const handleWatchLater =
    useCallback(
      async (video) => {

        const videoId =
          video?.id ||
          video?._id;

        if (!videoId) {
          return;
        }


        const success =
          await apiService
            .addWatchLater(
              videoId
            );


        if (success) {

          alert(
            'Added to Watch Later.'
          );

        } else {

          alert(
            'Unable to add this video to Watch Later.'
          );

        }

      },
      []
    );


  // ==========================================================
  // 3-DOT: SAVE VIDEO
  // ==========================================================

  const handleSaveVideo =
    useCallback(
      async (video) => {

        const videoId =
          video?.id ||
          video?._id;

        if (!videoId) {
          return;
        }


        const success =
          await apiService.saveVideo(
            videoId
          );


        if (success) {

          alert(
            'Video saved.'
          );

        } else {

          alert(
            'Unable to save this video.'
          );

        }

      },
      []
    );


  // ==========================================================
  // 3-DOT: REPORT VIDEO
  // ==========================================================

  const handleReportVideo =
    useCallback(
      async (
        video,
        reason,
        details = ''
      ) => {

        const videoId =
          video?.id ||
          video?._id;

        if (!videoId) {
          return;
        }


        if (!reason) {

          alert(
            'Please select a report reason.'
          );

          return;
        }


        const success =
          await apiService.reportVideo(
            videoId,
            reason,
            details
          );


        if (success) {

          alert(
            'Report submitted. Thank you.'
          );

        } else {

          alert(
            'Unable to submit report.'
          );

        }

      },
      []
    );


  // ==========================================================
  // 3-DOT: SHARE VIDEO
  // ==========================================================

  const handleShareVideo =
    useCallback(
      async (video) => {

        const videoId =
          video?.id ||
          video?._id;

        if (!videoId) {
          return;
        }


        const data =
          await apiService
            .getShareInfo(
              videoId
            );


        const shareUrl =
          data?.url ||
          data?.share_url ||
          data?.shareUrl;


        if (!shareUrl) {

          alert(
            'Unable to create a share link.'
          );

          return;
        }


        try {

          if (
            navigator.share
          ) {

            await navigator.share({
              title:
                video?.title ||
                'MintZa video',

              text:
                video?.title ||
                'Check out this video on MintZa',

              url:
                shareUrl
            });

          } else if (
            navigator.clipboard
          ) {

            await navigator.clipboard
              .writeText(
                shareUrl
              );

            alert(
              'Video link copied.'
            );

          } else {

            window.prompt(
              'Copy this video link:',
              shareUrl
            );

          }

        } catch (error) {

          if (
            error?.name !==
            'AbortError'
          ) {

            console.error(
              'Share error:',
              error
            );

          }

        }

      },
      []
    );


  // ==========================================================
  // 3-DOT: DOWNLOAD VIDEO
  // ==========================================================

  const handleDownloadVideo =
    useCallback(
      async (video) => {

        const videoId =
          video?.id ||
          video?._id;

        if (!videoId) {
          return;
        }


        const data =
          await apiService
            .getDownloadInfo(
              videoId
            );


        const downloadUrl =
          data?.download_url ||
          data?.downloadUrl ||
          data?.url;


        if (!downloadUrl) {

          alert(
            'Download is not available for this video.'
          );

          return;
        }


        try {

          const link =
            document.createElement(
              'a'
            );

          link.href =
            downloadUrl;

          link.download =
            data?.filename ||
            '';

          link.target =
            '_blank';

          link.rel =
            'noopener noreferrer';


          document.body.appendChild(
            link
          );

          link.click();

          link.remove();

        } catch (error) {

          console.error(
            'Download error:',
            error
          );

          window.open(
            downloadUrl,
            '_blank',
            'noopener,noreferrer'
          );

        }

      },
      []
    );


  // ==========================================================
  // NAVIGATION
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
  // NOTIFICATION STATE
  // ==========================================================

  const handleNotificationRead =
    useCallback(
      () => {

        setUnreadCount(
          (prev) =>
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
      () => {},
      []
    );


  const handleMarkAllNotificationsRead =
    useCallback(
      () => {

        setUnreadCount(0);

        setNotifications(
          (prev) =>
            prev.map(
              (n) => ({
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


      {/* ======================================================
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


      {/* ======================================================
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

          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={`transition-transform ${
              isSidebarCollapsed
                ? 'rotate-180'
                : ''
            }`}
          >
            <path d="m15 18-6-6 6-6" />
          </svg>

        </button>


        <div className="nav-section">

          <div className="nav-list">

            {mainNav.map(
              (item, idx) => {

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


      {/* ======================================================
          MAIN
      ====================================================== */}

      <main className="main-wrapper">


        {/* ====================================================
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


            {/* NOTIFICATIONS */}

            <div
              className="relative"
              ref={notifRef}
            >

              <button
                className="icon-btn relative"
                onClick={() =>
                  setShowNotifMenu(
                    !showNotifMenu
                  )
                }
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
                  onMarkAllRead={
                    async () => {

                      try {

                        await apiService
                          .markNotificationsRead();

                        handleMarkAllNotificationsRead();

                      } catch (e) {

                        console.error(e);

                      }

                    }
                  }
                />

              )}

            </div>


            {/* USER */}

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


        {/* ====================================================
            CATEGORY BAR
        ==================================================== */}

        <div className="categories-bar">

          {categoryTabs.map(
            (cat) => (

              <button
                key={cat}
                onClick={() => {

                  setActiveFilter(
                    cat === 'All'
                      ? 'Recommended'
                      : cat
                  );

                  setSearchTerm('');

                  setDebouncedSearchTerm('');

                  window.scrollTo({
                    top: 0,
                    behavior: "smooth"
                  });

                }}
                className={`category-chip ${
                  activeFilter === cat ||
                  (
                    cat === 'All' &&
                    activeFilter ===
                      'Recommended'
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


        {/* ====================================================
            CONTENT
        ==================================================== */}

        <div className="content-area">


          {/* USER RESULTS */}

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
                  (user) => (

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


          {/* PROMOTED BANNER */}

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
                  cursor: 'pointer'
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
                    Exclusive badges,
                    4K streaming,
                    and no ads.
                  </p>

                </div>

              </div>

            )}


          {/* ==================================================
              VIDEO GRID
          ================================================== */}

          {loading &&
          videos.length === 0 ? (

            <div className="video-grid">

              {Array.from({
                length: 8
              }).map(
                (_, i) => (

                  <SkeletonCard
                    key={`skel-${i}`}
                  />

                )
              )}

            </div>

          ) : videos.length === 0 ? (

            <div className="flex flex-col items-center justify-center py-20 text-[var(--text-muted)]">

              <Video
                size={48}
                className="mb-4 opacity-30"
              />

              <p>

                {debouncedSearchTerm

                  ? `No results found for "${debouncedSearchTerm}".`

                  : 'No videos available.'
                }

              </p>

            </div>

          ) : (

            <VideoGrid

              videos={videos}

              isOwner={false}


              {/* NORMAL VIDEO ACTIONS */}

              onClick={
                handleVideoClick
              }

              onUserClick={
                handleUserClick
              }

              onRemoveVideo={
                handleRemoveVideo
              }


              {/* =================================================
                  3-DOT VIDEO MENU ACTIONS
              ================================================= */}

              onHideVideo={
                handleHideVideo
              }

              onNotRecommendUser={
                handleNotRecommendUser
              }

              onBlockUser={
                handleBlockUser
              }

              onWatchLater={
                handleWatchLater
              }

              onSaveVideo={
                handleSaveVideo
              }

              onReportVideo={
                handleReportVideo
              }

              onShareVideo={
                handleShareVideo
              }

              onDownloadVideo={
                handleDownloadVideo
              }


              {/* INFINITE SCROLL */}

              lastVideoRef={
                lastVideoRef
              }

            />

          )}


          {/* LOADING MORE */}

          {loading &&
            videos.length > 0 && (

              <div className="flex justify-center py-4">

                <div className="spinner" />

              </div>

            )}


          <div className="h-20 sm:h-0" />

        </div>


        {/* ====================================================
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

                <Upload
                  size={24}
                />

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


      {/* ======================================================
          NOTIFICATION PANEL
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
