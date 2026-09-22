import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";

const API = "https://quick-production-b60d.up.railway.app/api";

/*
|--------------------------------------------------------------------------
| AUTH
|--------------------------------------------------------------------------
*/

const getToken = () => {
  return localStorage.getItem("mintza_token");
};

const getAuthConfig = () => {
  const token = getToken();

  return {
    headers: token
      ? {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        }
      : {
          Accept: "application/json",
        },
  };
};

/*
|--------------------------------------------------------------------------
| NOTIFICATIONS
|--------------------------------------------------------------------------
*/

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedLogin, setSelectedLogin] = useState(null);
  const [selectedUpdate, setSelectedUpdate] = useState(null);
  const [selectedWarning, setSelectedWarning] = useState(null);

  /*
  |--------------------------------------------------------------------------
  | FETCH CURRENT USER + NOTIFICATIONS
  |--------------------------------------------------------------------------
  */

  const fetchAll = useCallback(async () => {
    const token = getToken();

    if (!token) {
      setError("You must be logged in.");
      setNotifications([]);
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      setError("");

      const config = getAuthConfig();

      /*
       * IMPORTANT:
       *
       * Correct endpoint:
       * /api/users/me
       *
       * NOT:
       * /api/me
       */

      const [meResponse, notificationsResponse] =
        await Promise.all([
          axios.get(`${API}/users/me`, config),
          axios.get(`${API}/notifications`, config),
        ]);

      const currentUser =
        meResponse.data?.user ||
        meResponse.data ||
        null;

      const notificationData =
        notificationsResponse.data?.notifications ||
        notificationsResponse.data?.data ||
        notificationsResponse.data ||
        [];

      setUser(currentUser);

      setNotifications(
        Array.isArray(notificationData)
          ? notificationData
          : []
      );
    } catch (err) {
      console.error("Notifications fetch error:", {
        status: err?.response?.status,
        data: err?.response?.data,
        message: err?.message,
      });

      if (
        err?.response?.status === 401 ||
        err?.response?.status === 403
      ) {
        setError(
          "Your session has expired. Please log in again."
        );

        /*
         * Do not automatically remove the token here unless
         * your application wants forced logout behaviour.
         */
      } else {
        setError(
          err?.response?.data?.error ||
            err?.response?.data?.message ||
            "Failed to load notifications."
        );
      }

      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  /*
  |--------------------------------------------------------------------------
  | INITIAL LOAD + POLLING
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    fetchAll();

    const interval = setInterval(() => {
      fetchAll();
    }, 5000);

    return () => {
      clearInterval(interval);
    };
  }, [fetchAll]);

  /*
  |--------------------------------------------------------------------------
  | MARK AS READ
  |--------------------------------------------------------------------------
  */

  const markAsRead = async (id) => {
    if (!id) return;

    try {
      await axios.put(
        `${API}/notifications/${id}/read`,
        {},
        getAuthConfig()
      );

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === id
            ? {
                ...notification,
                read: true,
              }
            : notification
        )
      );
    } catch (err) {
      console.error("MARK READ ERROR:", {
        status: err?.response?.status,
        data: err?.response?.data,
      });
    }
  };

  /*
  |--------------------------------------------------------------------------
  | DELETE
  |--------------------------------------------------------------------------
  */

  const deleteNotification = async (id) => {
    if (!id) return;

    try {
      await axios.delete(
        `${API}/notifications/${id}`,
        getAuthConfig()
      );

      setNotifications((previous) =>
        previous.filter(
          (notification) => notification.id !== id
        )
      );
    } catch (err) {
      console.error("DELETE NOTIFICATION ERROR:", {
        status: err?.response?.status,
        data: err?.response?.data,
      });
    }
  };

  /*
  |--------------------------------------------------------------------------
  | CLICK NOTIFICATION
  |--------------------------------------------------------------------------
  */

  const handleNotificationClick = (notification) => {
    if (!notification) return;

    if (!notification.read) {
      markAsRead(notification.id);
    }

    const type = String(
      notification.type || ""
    ).toLowerCase();

    if (type === "login") {
      setSelectedLogin(notification);
      return;
    }

    if (type === "warning") {
      setSelectedWarning(notification);
      return;
    }

    if (
      type === "app update" ||
      type === "app_update" ||
      type === "update"
    ) {
      setSelectedUpdate(notification);
    }
  };

  /*
  |--------------------------------------------------------------------------
  | TIME
  |--------------------------------------------------------------------------
  */

  const formatTime = (time) => {
    if (!time) return "";

    const timestamp = new Date(time).getTime();

    if (Number.isNaN(timestamp)) {
      return "";
    }

    const diff = Math.max(
      0,
      Date.now() - timestamp
    );

    const minutes = Math.floor(
      diff / 60000
    );

    const hours = Math.floor(
      diff / 3600000
    );

    const days = Math.floor(
      diff / 86400000
    );

    if (minutes < 1) {
      return "now";
    }

    if (minutes < 60) {
      return `${minutes}m`;
    }

    if (hours < 24) {
      return `${hours}h`;
    }

    if (days < 30) {
      return `${days}d`;
    }

    return new Date(time).toLocaleDateString();
  };

  /*
  |--------------------------------------------------------------------------
  | TYPE HELPERS
  |--------------------------------------------------------------------------
  */

  const getType = (notification) => {
    return String(
      notification?.type || ""
    ).toLowerCase();
  };

  const getIcon = (notification) => {
    const type = getType(notification);

    if (type === "login") {
      return "🔐";
    }

    if (type === "warning") {
      return "⚠️";
    }

    if (
      type === "app update" ||
      type === "app_update" ||
      type === "update"
    ) {
      return "📢";
    }

    return "🔔";
  };

  const getTitle = (notification) => {
    const type = getType(notification);

    if (type === "login") {
      return "New login detected";
    }

    if (type === "warning") {
      return notification.reason
        ? `⚠️ Warning: ${notification.reason}`
        : "⚠️ Warning";
    }

    if (
      type === "app update" ||
      type === "app_update" ||
      type === "update"
    ) {
      return notification.version
        ? `Update available — v${notification.version}`
        : "Update available";
    }

    return (
      notification.title ||
      notification.message ||
      "Notification"
    );
  };

  const getDescription = (notification) => {
    const type = getType(notification);

    if (type === "login") {
      const device =
        notification.device || "Unknown device";

      const browser =
        notification.browser || "Unknown browser";

      const location =
        notification.location ||
        notification.ip ||
        "Unknown location";

      return `${device} • ${browser} • ${location}`;
    }

    if (type === "warning") {
      const action =
        notification.actionType || "Warning";

      const issuedBy =
        notification.issuedBy || "System";

      return `${action} — ${issuedBy}`;
    }

    if (
      type === "app update" ||
      type === "app_update" ||
      type === "update"
    ) {
      return (
        notification.summary ||
        notification.message ||
        "A new update is available."
      );
    }

    return (
      notification.message ||
      notification.summary ||
      ""
    );
  };

  /*
  |--------------------------------------------------------------------------
  | COUNTS
  |--------------------------------------------------------------------------
  */

  const unreadCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  /*
  |--------------------------------------------------------------------------
  | LOADING
  |--------------------------------------------------------------------------
  */

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-gray-400 text-sm">
          Loading notifications...
        </div>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | PAGE
  |--------------------------------------------------------------------------
  */

  return (
    <div className="bg-black text-white min-h-screen">
      {/* HEADER */}

      <header className="px-6 py-4 border-b border-gray-800 flex items-center justify-between fixed top-0 left-0 right-0 bg-black/95 backdrop-blur z-20">
        <div>
          <h1 className="text-xl font-bold">
            Notifications
          </h1>

          {user?.username && (
            <div className="text-xs text-gray-500 mt-1">
              @{user.username}
            </div>
          )}
        </div>

        <div className="relative">
          <svg
            className="h-7 w-7"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118.6 14.6V11a6 6 0 10-12 0v3.6c0 .538-.214 1.055-.595 1.445L4 17h11z"
            />
          </svg>

          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center bg-red-500 text-white text-[10px] font-bold px-1 rounded-full">
              {unreadCount > 99
                ? "99+"
                : unreadCount}
            </span>
          )}
        </div>
      </header>

      {/* FEED */}

      <main className="pt-24 pb-32 px-4 max-w-3xl mx-auto">
        {error && (
          <div className="mb-4 bg-red-950/50 border border-red-800 text-red-400 p-3 rounded-xl text-sm">
            {error}
          </div>
        )}

        {notifications.length === 0 && !error && (
          <div className="text-gray-400 text-center mt-20 text-sm">
            No notifications
          </div>
        )}

        <div className="space-y-3">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={`p-4 rounded-xl flex items-start gap-3 cursor-pointer transition-colors ${
                notification.read
                  ? "bg-gray-900 hover:bg-gray-800"
                  : "bg-gray-800 hover:bg-gray-750 border border-gray-700"
              }`}
              onClick={() =>
                handleNotificationClick(
                  notification
                )
              }
              onContextMenu={(event) => {
                event.preventDefault();

                if (
                  window.confirm(
                    "Delete notification?"
                  )
                ) {
                  deleteNotification(
                    notification.id
                  );
                }
              }}
            >
              {/* ICON */}

              <div className="text-xl shrink-0">
                {getIcon(notification)}
              </div>

              {/* CONTENT */}

              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold">
                  {getTitle(notification)}
                </div>

                <div className="text-xs text-gray-400 mt-1 break-words">
                  {getDescription(
                    notification
                  )}
                </div>
              </div>

              {/* TIME */}

              <div className="text-xs text-gray-500 shrink-0">
                {formatTime(
                  notification.time ||
                    notification.created_at ||
                    notification.createdAt
                )}
              </div>

              {/* UNREAD */}

              {!notification.read && (
                <div className="w-2 h-2 bg-blue-500 rounded-full shrink-0 mt-2" />
              )}
            </div>
          ))}
        </div>
      </main>

      {/* LOGIN MODAL */}

      {selectedLogin && (
        <Modal
          close={() =>
            setSelectedLogin(null)
          }
        >
          <h3 className="text-lg font-bold mb-4">
            Login Details
          </h3>

          <div className="space-y-2 text-sm text-gray-300">
            <div>
              <b className="text-white">IP:</b>{" "}
              {selectedLogin.ip ||
                "Unknown"}
            </div>

            <div>
              <b className="text-white">
                Time:
              </b>{" "}
              {selectedLogin.time
                ? new Date(
                    selectedLogin.time
                  ).toLocaleString()
                : "Unknown"}
            </div>

            <div>
              <b className="text-white">
                Device:
              </b>{" "}
              {selectedLogin.device ||
                "Unknown"}
            </div>

            <div>
              <b className="text-white">
                Browser:
              </b>{" "}
              {selectedLogin.browser ||
                "Unknown"}
            </div>

            <div>
              <b className="text-white">
                Location:
              </b>{" "}
              {selectedLogin.location ||
                "Unknown"}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setSelectedLogin(null)
            }
            className="bg-red-600 hover:bg-red-700 w-full mt-5 py-2 rounded-lg font-semibold"
          >
            Close
          </button>
        </Modal>
      )}

      {/* WARNING MODAL */}

      {selectedWarning && (
        <Modal
          close={() =>
            setSelectedWarning(null)
          }
        >
          <h3 className="text-lg font-bold mb-4">
            ⚠️ Warning Details
          </h3>

          <div className="space-y-2 text-sm text-gray-300">
            <div>
              <b className="text-white">
                Reason:
              </b>{" "}
              {selectedWarning.reason ||
                "Not specified"}
            </div>

            <div>
              <b className="text-white">
                Issued:
              </b>{" "}
              {selectedWarning.time
                ? new Date(
                    selectedWarning.time
                  ).toLocaleString()
                : "Unknown"}
            </div>

            <div>
              <b className="text-white">
                Category:
              </b>{" "}
              {selectedWarning.actionType ||
                "Warning"}
            </div>

            <div>
              <b className="text-white">
                Moderator:
              </b>{" "}
              {selectedWarning.issuedBy ||
                "System"}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setSelectedWarning(null)
            }
            className="bg-yellow-600 hover:bg-yellow-700 w-full mt-5 py-2 rounded-lg font-semibold"
          >
            Acknowledge
          </button>
        </Modal>
      )}

      {/* UPDATE MODAL */}

      {selectedUpdate && (
        <Modal
          close={() =>
            setSelectedUpdate(null)
          }
        >
          <h3 className="text-lg font-bold mb-4">
            Update
            {selectedUpdate.version
              ? ` — v${selectedUpdate.version}`
              : ""}
          </h3>

          <pre className="text-sm whitespace-pre-wrap text-gray-300 font-sans">
            {selectedUpdate.changelog ||
              selectedUpdate.summary ||
              selectedUpdate.message ||
              "No update details available."}
          </pre>

          <button
            type="button"
            onClick={() =>
              setSelectedUpdate(null)
            }
            className="bg-gray-700 hover:bg-gray-600 w-full mt-5 py-2 rounded-lg font-semibold"
          >
            Close
          </button>
        </Modal>
      )}
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| MODAL
|--------------------------------------------------------------------------
*/

function Modal({ children, close }) {
  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-40 p-4"
      onClick={close}
    >
      <div
        className="bg-gray-900 border border-gray-800 p-6 w-full max-w-md rounded-xl relative shadow-2xl"
        onClick={(event) =>
          event.stopPropagation()
        }
      >
        <button
          type="button"
          className="absolute right-3 top-2 text-gray-500 hover:text-white text-xl"
          onClick={close}
          aria-label="Close"
        >
          ✕
        </button>

        {children}
      </div>
    </div>
  );
}
