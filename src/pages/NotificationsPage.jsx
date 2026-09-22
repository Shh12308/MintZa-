import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";

const API = "https://quick-production-b60d.up.railway.app/api";

const getToken = () => {
  return localStorage.getItem("mintza_token");
};

const getAuthConfig = () => {
  const token = getToken();

  return {
    headers: token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : {},
  };
};

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [user, setUser] = useState(null);

  const [selectedLogin, setSelectedLogin] = useState(null);
  const [selectedUpdate, setSelectedUpdate] = useState(null);
  const [selectedWarning, setSelectedWarning] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAll = useCallback(async () => {
    const token = getToken();

    if (!token) {
      setError("Please login to view notifications.");
      setNotifications([]);
      setLoading(false);
      return;
    }

    try {
      const config = getAuthConfig();

      const [{ data: me }, { data: notificationData }] =
        await Promise.all([
          axios.get(`${API}/users/me`, config),
          axios.get(`${API}/notifications`, config),
        ]);

      setUser(me?.user || null);

      const list = Array.isArray(
        notificationData?.notifications
      )
        ? notificationData.notifications
        : [];

      setNotifications(list);
      setError(null);
    } catch (err) {
      console.error(
        "[NOTIFICATIONS] Fetch error:",
        err.response?.data || err
      );

      if (
        err.response?.status === 401 ||
        err.response?.status === 403
      ) {
        setError(
          "Your session has expired. Please login again."
        );
      } else {
        setError(
          err.response?.data?.error ||
            "Failed to load notifications."
        );
      }

      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();

    const interval = setInterval(fetchAll, 10000);

    return () => clearInterval(interval);
  }, [fetchAll]);

  const markAsRead = async (id) => {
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
                is_read: true,
              }
            : notification
        )
      );
    } catch (err) {
      console.error(
        "[NOTIFICATIONS] Mark read error:",
        err.response?.data || err
      );
    }
  };

  const deleteNotification = async (id) => {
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
      console.error(
        "[NOTIFICATIONS] Delete error:",
        err.response?.data || err
      );
    }
  };

  const unreadCount = notifications.filter(
    (notification) =>
      !notification.read && !notification.is_read
  ).length;

  const formatTime = (time) => {
    if (!time) return "";

    const timestamp = new Date(time).getTime();

    if (Number.isNaN(timestamp)) return "";

    const diff = Math.max(
      0,
      Date.now() - timestamp
    );

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "now";
    if (minutes < 60) return `${minutes}m`;
    if (hours < 24) return `${hours}h`;

    return `${days}d`;
  };

  const getType = (notification) => {
    return String(
      notification.type || ""
    ).toLowerCase();
  };

  const getIcon = (notification) => {
    const type = getType(notification);

    if (
      type.includes("login") ||
      type.includes("security")
    ) {
      return "🔐";
    }

    if (
      type.includes("warning") ||
      type.includes("moderation")
    ) {
      return "⚠️";
    }

    if (
      type.includes("update") ||
      type.includes("system")
    ) {
      return "📢";
    }

    if (type.includes("like")) return "❤️";
    if (type.includes("comment")) return "💬";
    if (type.includes("follow")) return "👤";
    if (type.includes("message")) return "💌";

    return "🔔";
  };

  const getTitle = (notification) => {
    if (notification.title) {
      return notification.title;
    }

    const type = getType(notification);

    if (type.includes("login")) {
      return "New login detected";
    }

    if (type.includes("warning")) {
      return `Warning${
        notification.reason
          ? `: ${notification.reason}`
          : ""
      }`;
    }

    if (type.includes("update")) {
      return notification.version
        ? `Update available — v${notification.version}`
        : "Update available";
    }

    return (
      notification.message ||
      notification.text ||
      "Notification"
    );
  };

  const getDescription = (notification) => {
    const type = getType(notification);

    if (type.includes("login")) {
      return [
        notification.device,
        notification.browser,
        notification.location ||
          notification.ip,
      ]
        .filter(Boolean)
        .join(" • ");
    }

    if (type.includes("warning")) {
      return [
        notification.actionType,
        notification.issuedBy || "System",
      ]
        .filter(Boolean)
        .join(" — ");
    }

    if (type.includes("update")) {
      return (
        notification.summary ||
        notification.message ||
        notification.text ||
        ""
      );
    }

    return (
      notification.message ||
      notification.text ||
      ""
    );
  };

  const openNotification = (notification) => {
    if (
      !notification.read &&
      !notification.is_read
    ) {
      markAsRead(notification.id);
    }

    const type = getType(notification);

    if (type.includes("login")) {
      setSelectedLogin(notification);
      return;
    }

    if (
      type.includes("warning") ||
      type.includes("moderation")
    ) {
      setSelectedWarning(notification);
      return;
    }

    if (
      type.includes("update") ||
      type.includes("system")
    ) {
      setSelectedUpdate(notification);
    }
  };

  return (
    <div className="bg-black text-white min-h-screen">
      {/* HEADER */}

      <header className="px-6 py-4 border-b border-gray-800 flex items-center justify-between fixed top-0 w-full bg-black/95 backdrop-blur z-20">
        <h1 className="text-xl font-bold">
          Notifications
        </h1>

        <div className="relative">
          <svg
            className="h-7 w-7"
            fill="none"
            stroke="white"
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
            <span className="absolute -top-1 -right-2 bg-red-500 text-xs min-w-5 h-5 px-1 flex items-center justify-center rounded-full">
              {unreadCount}
            </span>
          )}
        </div>
      </header>

      {/* FEED */}

      <main className="pt-20 pb-32 px-4 max-w-3xl mx-auto space-y-3">
        {loading && (
          <div className="text-gray-400 text-center mt-20 text-sm">
            Loading notifications...
          </div>
        )}

        {!loading && error && (
          <div className="mt-8 bg-red-950/40 border border-red-900 rounded-xl p-4 text-red-300 text-sm">
            {error}

            <button
              type="button"
              onClick={fetchAll}
              className="block mt-3 bg-red-600 hover:bg-red-700 px-4 py-2 rounded-lg text-white"
            >
              Retry
            </button>
          </div>
        )}

        {!loading &&
          !error &&
          notifications.length === 0 && (
            <div className="text-gray-400 text-center mt-20 text-sm">
              No notifications
            </div>
          )}

        {notifications.map((notification) => {
          const isRead =
            notification.read ||
            notification.is_read;

          return (
            <div
              key={notification.id}
              className={`p-4 rounded-xl flex items-start gap-3 cursor-pointer transition ${
                isRead
                  ? "bg-gray-900 hover:bg-gray-800"
                  : "bg-gray-800 hover:bg-gray-750"
              }`}
              onClick={() =>
                openNotification(notification)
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

                <div className="text-xs text-gray-400 mt-1">
                  {getDescription(notification)}
                </div>
              </div>

              {/* TIME */}

              <div className="text-xs text-gray-500 shrink-0">
                {formatTime(
                  notification.time ||
                    notification.created_at
                )}
              </div>

              {/* UNREAD DOT */}

              {!isRead && (
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 shrink-0" />
              )}
            </div>
          );
        })}
      </main>

      {/* LOGIN MODAL */}

      {selectedLogin && (
        <Modal
          close={() => setSelectedLogin(null)}
        >
          <h3 className="text-lg font-bold mb-3">
            Login Details
          </h3>

          <div className="space-y-2 text-sm">
            <div>
              <b>IP:</b>{" "}
              {selectedLogin.ip || "Unknown"}
            </div>

            <div>
              <b>Time:</b>{" "}
              {selectedLogin.time
                ? new Date(
                    selectedLogin.time
                  ).toLocaleString()
                : "Unknown"}
            </div>

            <div>
              <b>Device:</b>{" "}
              {selectedLogin.device ||
                "Unknown"}
            </div>

            <div>
              <b>Browser:</b>{" "}
              {selectedLogin.browser ||
                "Unknown"}
            </div>

            <div>
              <b>Location:</b>{" "}
              {selectedLogin.location ||
                "Unknown"}
            </div>
          </div>

          <button
            onClick={() =>
              setSelectedLogin(null)
            }
            className="bg-red-600 hover:bg-red-700 w-full mt-4 py-2 rounded"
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
          <h3 className="text-lg font-bold mb-3">
            ⚠️ Warning Details
          </h3>

          <div className="space-y-2 text-sm">
            <div>
              <b>Reason:</b>{" "}
              {selectedWarning.reason ||
                selectedWarning.message ||
                "Unknown"}
            </div>

            <div>
              <b>Issued:</b>{" "}
              {selectedWarning.time
                ? new Date(
                    selectedWarning.time
                  ).toLocaleString()
                : "Unknown"}
            </div>

            <div>
              <b>Category:</b>{" "}
              {selectedWarning.actionType ||
                "Unknown"}
            </div>

            <div>
              <b>Moderator:</b>{" "}
              {selectedWarning.issuedBy ||
                "System"}
            </div>
          </div>

          <button
            onClick={() =>
              setSelectedWarning(null)
            }
            className="bg-yellow-600 hover:bg-yellow-700 w-full mt-4 py-2 rounded"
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
          <h3 className="text-lg font-bold mb-3">
            {selectedUpdate.version
              ? `Update — v${selectedUpdate.version}`
              : "App Update"}
          </h3>

          <pre className="text-sm whitespace-pre-wrap text-gray-300">
            {selectedUpdate.changelog ||
              selectedUpdate.summary ||
              selectedUpdate.message ||
              selectedUpdate.text ||
              "No additional details."}
          </pre>

          <button
            onClick={() =>
              setSelectedUpdate(null)
            }
            className="bg-gray-700 hover:bg-gray-600 w-full mt-4 py-2 rounded"
          >
            Close
          </button>
        </Modal>
      )}
    </div>
  );
}

function Modal({ children, close }) {
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-40 p-4">
      <div className="bg-gray-900 p-6 w-full max-w-md rounded-xl relative border border-gray-800">
        <button
          type="button"
          className="absolute right-3 top-2 text-gray-500 hover:text-white"
          onClick={close}
        >
          ✕
        </button>

        {children}
      </div>
    </div>
  );
}
