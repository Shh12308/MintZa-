import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { BACKEND } from "../utils/api";

const API = `${BACKEND}/api`;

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

  // ============================================================
  // FETCH NOTIFICATIONS
  // ============================================================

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

      const list = Array.isArray(notificationData?.notifications)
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

  // ============================================================
  // MARK AS READ
  // ============================================================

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

  // ============================================================
  // DELETE NOTIFICATION
  // ============================================================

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

  // ============================================================
  // NORMALIZE NOTIFICATION DATA
  // ============================================================

  const getNotificationData = (notification) => {
    if (!notification?.data) {
      return {};
    }

    if (typeof notification.data === "string") {
      try {
        return JSON.parse(notification.data);
      } catch (err) {
        console.error(
          "[NOTIFICATIONS] Failed to parse notification data:",
          err
        );

        return {};
      }
    }

    if (
      typeof notification.data === "object" &&
      !Array.isArray(notification.data)
    ) {
      return notification.data;
    }

    return {};
  };

  // ============================================================
  // NORMALIZE TYPE
  // ============================================================

  const getType = (notification) => {
    return String(notification?.type || "")
      .toLowerCase()
      .replace(/[\s-]+/g, "_");
  };

  // ============================================================
  // ICON
  // ============================================================

  const getIcon = (notification) => {
    const type = getType(notification);

    if (
      type === "login" ||
      type === "security"
    ) {
      return "🔐";
    }

    if (
      type === "warning" ||
      type === "moderation"
    ) {
      return "⚠️";
    }

    if (
      type === "app_update" ||
      type === "update" ||
      type === "system"
    ) {
      return "📢";
    }

    if (type === "like") {
      return "❤️";
    }

    if (type === "comment") {
      return "💬";
    }

    if (type === "follow") {
      return "👤";
    }

    if (type === "mention") {
      return "🏷️";
    }

    if (type === "message") {
      return "💌";
    }

    if (type === "tip_received") {
      return "💰";
    }

    if (type === "subscription") {
      return "⭐";
    }

    return "🔔";
  };

  // ============================================================
  // TITLE
  // ============================================================

  const getTitle = (notification) => {
    if (notification?.title) {
      return notification.title;
    }

    const type = getType(notification);
    const data = getNotificationData(notification);

    if (type === "login") {
      return "New Login Detected";
    }

    if (
      type === "warning" ||
      type === "moderation"
    ) {
      return data.reason
        ? `Warning: ${data.reason}`
        : "Account Warning";
    }

    if (
      type === "app_update" ||
      type === "update"
    ) {
      return data.version
        ? `Update Available — v${data.version}`
        : "Update Available";
    }

    if (type === "tip_received") {
      return "Tip Received";
    }

    if (type === "subscription") {
      return "New Subscriber";
    }

    if (type === "mention") {
      return "You were mentioned";
    }

    return (
      notification?.message ||
      notification?.text ||
      "Notification"
    );
  };

  // ============================================================
  // DESCRIPTION
  // ============================================================

  const getDescription = (notification) => {
    const type = getType(notification);
    const data = getNotificationData(notification);

    if (type === "login") {
      return (
        [
          data.device,
          data.browser,
          data.location || data.ip,
        ]
          .filter(Boolean)
          .join(" • ") ||
        notification?.message ||
        "A new login was detected on your account."
      );
    }

    if (
      type === "warning" ||
      type === "moderation"
    ) {
      return (
        [
          data.actionType,
          data.issuedBy || "System",
        ]
          .filter(Boolean)
          .join(" — ") ||
        notification?.message ||
        "Your account has received a warning."
      );
    }

    if (
      type === "app_update" ||
      type === "update"
    ) {
      return (
        data.summary ||
        notification?.message ||
        notification?.text ||
        ""
      );
    }

    if (type === "tip_received") {
      return (
        notification?.message ||
        "You received a tip."
      );
    }

    if (type === "subscription") {
      return (
        notification?.message ||
        "You have a new subscriber."
      );
    }

    if (type === "mention") {
      return (
        notification?.message ||
        "Someone mentioned you."
      );
    }

    return (
      notification?.message ||
      notification?.text ||
      ""
    );
  };

  // ============================================================
  // FORMAT TIME
  // ============================================================

  const formatTime = (time) => {
    if (!time) {
      return "";
    }

    const timestamp = new Date(time).getTime();

    if (Number.isNaN(timestamp)) {
      return "";
    }

    const diff = Math.max(
      0,
      Date.now() - timestamp
    );

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) {
      return "now";
    }

    if (minutes < 60) {
      return `${minutes}m`;
    }

    if (hours < 24) {
      return `${hours}h`;
    }

    return `${days}d`;
  };

  // ============================================================
  // OPEN NOTIFICATION
  // ============================================================

  const openNotification = (notification) => {
    if (
      !notification.read &&
      !notification.is_read
    ) {
      markAsRead(notification.id);
    }

    const type = getType(notification);

    if (type === "login") {
      setSelectedLogin(notification);
      return;
    }

    if (
      type === "warning" ||
      type === "moderation"
    ) {
      setSelectedWarning(notification);
      return;
    }

    if (
      type === "app_update" ||
      type === "update" ||
      type === "system"
    ) {
      setSelectedUpdate(notification);
      return;
    }
  };

  // ============================================================
  // UNREAD COUNT
  // ============================================================

  const unreadCount = notifications.filter(
    (notification) =>
      !notification.read &&
      !notification.is_read
  ).length;

  // ============================================================
  // RENDER
  // ============================================================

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

        {/* LOADING */}

        {loading && (
          <div className="text-gray-400 text-center mt-20 text-sm">
            Loading notifications...
          </div>
        )}

        {/* ERROR */}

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

        {/* EMPTY */}

        {!loading &&
          !error &&
          notifications.length === 0 && (
            <div className="text-gray-400 text-center mt-20 text-sm">
              No notifications
            </div>
          )}

        {/* NOTIFICATIONS */}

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

      {/* ======================================================
          LOGIN MODAL
          ====================================================== */}

      {selectedLogin && (
        <Modal
          close={() =>
            setSelectedLogin(null)
          }
        >

          {(() => {
            const data =
              getNotificationData(
                selectedLogin
              );

            return (
              <>
                <h3 className="text-lg font-bold mb-3">
                  Login Details
                </h3>

                <div className="space-y-2 text-sm">

                  <div>
                    <b>IP:</b>{" "}
                    {data.ip || "Unknown"}
                  </div>

                  <div>
                    <b>Time:</b>{" "}
                    {selectedLogin.created_at ||
                    selectedLogin.time
                      ? new Date(
                          selectedLogin.created_at ||
                            selectedLogin.time
                        ).toLocaleString()
                      : "Unknown"}
                  </div>

                  <div>
                    <b>Device:</b>{" "}
                    {data.device || "Unknown"}
                  </div>

                  <div>
                    <b>Browser:</b>{" "}
                    {data.browser || "Unknown"}
                  </div>

                  <div>
                    <b>Location:</b>{" "}
                    {data.location || "Unknown"}
                  </div>

                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedLogin(null)
                  }
                  className="bg-red-600 hover:bg-red-700 w-full mt-4 py-2 rounded"
                >
                  Close
                </button>
              </>
            );
          })()}

        </Modal>
      )}

      {/* ======================================================
          WARNING MODAL
          ====================================================== */}

      {selectedWarning && (
        <Modal
          close={() =>
            setSelectedWarning(null)
          }
        >

          {(() => {
            const data =
              getNotificationData(
                selectedWarning
              );

            return (
              <>
                <h3 className="text-lg font-bold mb-3">
                  ⚠️ Warning Details
                </h3>

                <div className="space-y-2 text-sm">

                  <div>
                    <b>Reason:</b>{" "}
                    {data.reason ||
                      selectedWarning.message ||
                      "Unknown"}
                  </div>

                  <div>
                    <b>Issued:</b>{" "}
                    {selectedWarning.created_at ||
                    selectedWarning.time
                      ? new Date(
                          selectedWarning.created_at ||
                            selectedWarning.time
                        ).toLocaleString()
                      : "Unknown"}
                  </div>

                  <div>
                    <b>Category:</b>{" "}
                    {data.category ||
                      data.actionType ||
                      "Unknown"}
                  </div>

                  <div>
                    <b>Action:</b>{" "}
                    {data.actionType ||
                      "Unknown"}
                  </div>

                  <div>
                    <b>Moderator:</b>{" "}
                    {data.issuedBy ||
                      "System"}
                  </div>

                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedWarning(null)
                  }
                  className="bg-yellow-600 hover:bg-yellow-700 w-full mt-4 py-2 rounded"
                >
                  Acknowledge
                </button>
              </>
            );
          })()}

        </Modal>
      )}

      {/* ======================================================
          UPDATE MODAL
          ====================================================== */}

      {selectedUpdate && (
        <Modal
          close={() =>
            setSelectedUpdate(null)
          }
        >

          {(() => {
            const data =
              getNotificationData(
                selectedUpdate
              );

            return (
              <>
                <h3 className="text-lg font-bold mb-3">

                  {data.version
                    ? `Update — v${data.version}`
                    : "App Update"}

                </h3>

                <pre className="text-sm whitespace-pre-wrap text-gray-300">

                  {data.changelog ||
                    data.summary ||
                    selectedUpdate.message ||
                    selectedUpdate.text ||
                    "No additional details."}

                </pre>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedUpdate(null)
                  }
                  className="bg-gray-700 hover:bg-gray-600 w-full mt-4 py-2 rounded"
                >
                  Close
                </button>
              </>
            );
          })()}

        </Modal>
      )}

    </div>
  );
}

// ============================================================
// MODAL COMPONENT
// ============================================================

function Modal({ children, close }) {
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-40 p-4">

      <div className="bg-gray-900 p-6 w-full max-w-md rounded-xl relative border border-gray-800">

        <button
          type="button"
          className="absolute right-3 top-2 text-gray-500 hover:text-white"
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
