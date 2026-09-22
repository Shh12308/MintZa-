import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";

const API = "https://quick-production-b60d.up.railway.app/api";

/*
 * Your app authenticates with:
 *
 * localStorage.getItem("mintza_token")
 *
 * and sends:
 *
 * Authorization: Bearer <token>
 *
 * Do NOT rely on withCredentials here.
 */

const getToken = () => {
  return localStorage.getItem("mintza_token");
};

const getAuthConfig = () => {
  const token = getToken();

  return {
    headers: {
      Accept: "application/json",
      ...(token
        ? {
            Authorization: `Bearer ${token}`,
          }
        : {}),
    },
  };
};

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedLogin, setSelectedLogin] = useState(null);
  const [selectedUpdate, setSelectedUpdate] = useState(null);
  const [selectedWarning, setSelectedWarning] = useState(null);

  /*
   * ==========================================
   * FETCH CURRENT USER + NOTIFICATIONS
   * ==========================================
   */

  const fetchAll = useCallback(async () => {
    const token = getToken();

    if (!token) {
      setUser(null);
      setNotifications([]);
      setError("Please log in to view your notifications.");
      setLoading(false);
      return;
    }

    try {
      setError(null);

      const config = getAuthConfig();

      const [meResponse, notificationResponse] =
        await Promise.all([
          axios.get(`${API}/users/me`, config),
          axios.get(`${API}/notifications`, config),
        ]);

      const currentUser =
        meResponse?.data?.user ||
        meResponse?.data ||
        null;

      const notificationData =
        notificationResponse?.data;

      let notificationList = [];

      if (
        Array.isArray(
          notificationData?.notifications
        )
      ) {
        notificationList =
          notificationData.notifications;
      } else if (
        Array.isArray(notificationData?.data)
      ) {
        notificationList =
          notificationData.data;
      } else if (
        Array.isArray(notificationData)
      ) {
        notificationList = notificationData;
      }

      setUser(currentUser);
      setNotifications(notificationList);
    } catch (err) {
      console.error(
        "FETCH NOTIFICATIONS ERROR:",
        err?.response?.data || err
      );

      const status = err?.response?.status;

      if (status === 401) {
        /*
         * Token is invalid/expired.
         *
         * Clear it so the application does not keep
         * sending the same expired JWT every 5 seconds.
         */
        localStorage.removeItem("mintza_token");

        setUser(null);
        setNotifications([]);
        setError(
          "Your session has expired. Please log in again."
        );
      } else if (status === 403) {
        setError(
          "You do not have permission to view notifications."
        );
      } else {
        setError(
          err?.response?.data?.error ||
            err?.response?.data?.message ||
            "Failed to load notifications."
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  /*
   * ==========================================
   * INITIAL LOAD + POLLING
   * ==========================================
   */

  useEffect(() => {
    fetchAll();

    const interval = setInterval(() => {
      /*
       * Don't keep polling after the token has been
       * removed because of expiration.
       */
      if (getToken()) {
        fetchAll();
      }
    }, 5000);

    return () => {
      clearInterval(interval);
    };
  }, [fetchAll]);

  /*
   * ==========================================
   * MARK AS READ
   * ==========================================
   */

  const markAsRead = async (id) => {
    if (!id) return;

    const token = getToken();

    if (!token) {
      setError("Please log in again.");
      return;
    }

    /*
     * Optimistically update the UI.
     */
    setNotifications((prev) =>
      Array.isArray(prev)
        ? prev.map((notification) =>
            notification.id === id
              ? {
                  ...notification,
                  read: true,
                  is_read: true,
                }
              : notification
          )
        : []
    );

    try {
      await axios.put(
        `${API}/notifications/${id}/read`,
        {},
        getAuthConfig()
      );
    } catch (err) {
      console.error(
        "MARK READ ERROR:",
        err?.response?.data || err
      );

      if (err?.response?.status === 401) {
        localStorage.removeItem("mintza_token");

        setError(
          "Your session has expired. Please log in again."
        );
      }

      /*
       * Refresh from server if marking failed.
       */
      fetchAll();
    }
  };

  /*
   * ==========================================
   * DELETE NOTIFICATION
   * ==========================================
   */

  const deleteNotification = async (id) => {
    if (!id) return;

    const token = getToken();

    if (!token) {
      setError("Please log in again.");
      return;
    }

    try {
      await axios.delete(
        `${API}/notifications/${id}`,
        getAuthConfig()
      );

      setNotifications((prev) =>
        Array.isArray(prev)
          ? prev.filter(
              (notification) =>
                notification.id !== id
            )
          : []
      );
    } catch (err) {
      console.error(
        "DELETE NOTIFICATION ERROR:",
        err?.response?.data || err
      );

      if (err?.response?.status === 401) {
        localStorage.removeItem("mintza_token");

        setError(
          "Your session has expired. Please log in again."
        );
      }
    }
  };

  /*
   * ==========================================
   * UNREAD COUNT
   * ==========================================
   */

  const unreadCount = (
    Array.isArray(notifications)
      ? notifications
      : []
  ).filter((notification) => {
    /*
     * Support both:
     *
     * read
     * is_read
     */
    return (
      notification.read !== true &&
      notification.is_read !== true
    );
  }).length;

  /*
   * ==========================================
   * TIME FORMAT
   * ==========================================
   */

  const formatTime = (time) => {
    if (!time) return "";

    const timestamp =
      new Date(time).getTime();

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

    if (days < 7) {
      return `${days}d`;
    }

    return new Date(time).toLocaleDateString();
  };

  /*
   * ==========================================
   * NORMALIZE NOTIFICATION TYPE
   * ==========================================
   */

  const getNotificationType = (notification) => {
    return String(
      notification?.type ||
        notification?.notification_type ||
        ""
    ).toLowerCase();
  };

  /*
   * ==========================================
   * NOTIFICATION HELPERS
   * ==========================================
   */

  const getIcon = (notification) => {
    const type =
      getNotificationType(notification);

    if (
      type === "login" ||
      type.includes("login")
    ) {
      return "🔐";
    }

    if (
      type === "warning" ||
      type.includes("warning")
    ) {
      return "⚠️";
    }

    if (
      type === "app update" ||
      type === "app_update" ||
      type.includes("update")
    ) {
      return "📢";
    }

    return "🔔";
  };

  const getTitle = (notification) => {
    const type =
      getNotificationType(notification);

    if (
      type === "login" ||
      type.includes("login")
    ) {
      return "New login detected";
    }

    if (
      type === "warning" ||
      type.includes("warning")
    ) {
      return `⚠️ Warning: ${
        notification.reason || "Account warning"
      }`;
    }

    if (
      type === "app update" ||
      type === "app_update" ||
      type.includes("update")
    ) {
      return `Update available${
        notification.version
          ? ` — v${notification.version}`
          : ""
      }`;
    }

    return (
      notification.title ||
      notification.message ||
      "Notification"
    );
  };

  const getDescription = (notification) => {
    const type =
      getNotificationType(notification);

    if (
      type === "login" ||
      type.includes("login")
    ) {
      return [
        notification.device,
        notification.browser,
        notification.location ||
          notification.ip,
      ]
        .filter(Boolean)
        .join(" • ");
    }

    if (
      type === "warning" ||
      type.includes("warning")
    ) {
      return [
        notification.actionType ||
          notification.action_type,
        notification.issuedBy ||
          notification.issued_by ||
          "System",
      ]
        .filter(Boolean)
        .join(" — ");
    }

    if (
      type === "app update" ||
      type === "app_update" ||
      type.includes("update")
    ) {
      return (
        notification.summary ||
        notification.message ||
        ""
      );
    }

    return (
      notification.summary ||
      notification.message ||
      notification.description ||
      ""
    );
  };

  /*
   * ==========================================
   * OPEN NOTIFICATION
   * ==========================================
   */

  const openNotification = (notification) => {
    if (!notification) return;

    const isRead =
      notification.read === true ||
      notification.is_read === true;

    if (!isRead) {
      markAsRead(notification.id);
    }

    const type =
      getNotificationType(notification);

    if (
      type === "login" ||
      type.includes("login")
    ) {
      setSelectedLogin(notification);
      return;
    }

    if (
      type === "warning" ||
      type.includes("warning")
    ) {
      setSelectedWarning(notification);
      return;
    }

    if (
      type === "app update" ||
      type === "app_update" ||
      type.includes("update")
    ) {
      setSelectedUpdate(notification);
    }
  };

  /*
   * ==========================================
   * LOADING
   * ==========================================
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
   * ==========================================
   * PAGE
   * ==========================================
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
            <p className="text-xs text-gray-500 mt-0.5">
              @{user.username}
            </p>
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
            <span className="absolute -top-1 -right-1 bg-red-500 text-xs min-w-5 h-5 px-1 flex items-center justify-center rounded-full">
              {unreadCount > 99
                ? "99+"
                : unreadCount}
            </span>
          )}
        </div>
      </header>

      {/* FEED */}

      <main className="pt-24 pb-32 px-4 max-w-3xl mx-auto space-y-3">
        {/* ERROR */}

        {error && (
          <div className="bg-red-950/40 border border-red-900 text-red-300 rounded-xl p-4 text-sm">
            <div className="font-medium">
              {error}
            </div>

            {!getToken() && (
              <button
                type="button"
                onClick={() =>
                  window.location.href =
                    "/login"
                }
                className="mt-3 bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg text-white"
              >
                Log in
              </button>
            )}
          </div>
        )}

        {/* EMPTY */}

        {!error &&
          notifications.length === 0 && (
            <div className="text-gray-400 text-center mt-20 text-sm">
              No notifications
            </div>
          )}

        {/* NOTIFICATIONS */}

        {notifications.map((notification) => {
          const isRead =
            notification.read === true ||
            notification.is_read === true;

          return (
            <div
              key={
                notification.id ||
                `${notification.time}-${Math.random()}`
              }
              className={`p-4 rounded-xl flex items-start gap-3 cursor-pointer transition-colors ${
                isRead
                  ? "bg-gray-900 hover:bg-gray-800"
                  : "bg-gray-800 hover:bg-gray-750"
              }`}
              onClick={() =>
                openNotification(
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

              {/* UNREAD DOT */}

              {!isRead && (
                <div className="w-2 h-2 bg-blue-500 rounded-full shrink-0 mt-2" />
              )}
            </div>
          );
        })}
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
              <b className="text-white">
                IP:
              </b>{" "}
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
            className="bg-red-600 hover:bg-red-700 w-full mt-5 py-2 rounded-lg"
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
                "No reason provided"}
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
                selectedWarning.action_type ||
                "Unknown"}
            </div>

            <div>
              <b className="text-white">
                Moderator:
              </b>{" "}
              {selectedWarning.issuedBy ||
                selectedWarning.issued_by ||
                "System"}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setSelectedWarning(null)
            }
            className="bg-yellow-600 hover:bg-yellow-700 w-full mt-5 py-2 rounded-lg"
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
              "No update information available."}
          </pre>

          <button
            type="button"
            onClick={() =>
              setSelectedUpdate(null)
            }
            className="bg-gray-700 hover:bg-gray-600 w-full mt-4 py-2 rounded-lg"
          >
            Close
          </button>
        </Modal>
      )}
    </div>
  );
}

/*
 * ==========================================
 * MODAL
 * ==========================================
 */

function Modal({ children, close }) {
  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-40 p-4"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget
        ) {
          close();
        }
      }}
    >
      <div className="bg-gray-900 border border-gray-800 p-6 w-full max-w-md rounded-xl relative shadow-2xl">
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
