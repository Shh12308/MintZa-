import React, { useEffect, useState } from "react";
import axios from "axios";

const API = "https://quick-production-b60d.up.railway.app/api";

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [user, setUser] = useState(null);

  const [selectedLogin, setSelectedLogin] = useState(null);
  const [selectedUpdate, setSelectedUpdate] = useState(null);
  const [selectedWarning, setSelectedWarning] = useState(null);

  const fetchAll = async () => {
    try {
      const [{ data: me }, { data: notifs }] = await Promise.all([
        axios.get(`${API}/me`, { withCredentials: true }),
        axios.get(`${API}/notifications`, { withCredentials: true })
      ]);

      setUser(me?.user || null);

      // 🔥 FIX: always ensure array
      setNotifications(
        Array.isArray(notifs?.notifications) ? notifs.notifications : []
      );

    } catch (e) {
      console.error("FETCH ERROR:", e);
      setNotifications([]); // fallback
    }
  };

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 5000);
    return () => clearInterval(interval);
  }, []);

  const markAsRead = async (id) => {
    try {
      await axios.put(
        `${API}/notifications/${id}/read`,
        {},
        { withCredentials: true }
      );

      setNotifications((prev = []) =>
        prev.map((p) => (p.id === id ? { ...p, read: true } : p))
      );
    } catch (e) {
      console.error("MARK READ ERROR:", e);
    }
  };

  const deleteNotification = async (id) => {
    try {
      await axios.delete(`${API}/notifications/${id}`, {
        withCredentials: true
      });

      setNotifications((prev = []) =>
        prev.filter((p) => p.id !== id)
      );
    } catch (e) {
      console.error("DELETE ERROR:", e);
    }
  };

  // 🔥 SAFE FILTER
  const unreadCount = (notifications || []).filter((n) => !n.read).length;

  const formatTime = (t) => {
    if (!t) return "";
    const diff = Date.now() - new Date(t).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (minutes < 60) return `${minutes}m`;
    if (hours < 24) return `${hours}h`;
    return `${days}d`;
  };

  return (
    <div className="bg-black text-white min-h-screen">
      {/* HEADER */}
      <header className="px-6 py-4 border-b border-gray-800 flex items-center justify-between fixed top-0 w-full bg-black z-20">
        <h1 className="text-xl font-bold">Notifications</h1>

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
            <span className="absolute -top-1 -right-1 bg-red-500 text-xs px-1 rounded-full">
              {unreadCount}
            </span>
          )}
        </div>
      </header>

      {/* FEED */}
      <main className="pt-20 pb-32 px-4 space-y-3">
        {(notifications || []).length === 0 && (
          <div className="text-gray-400 text-center mt-20 text-sm">
            No notifications
          </div>
        )}

        {(notifications || []).map((n) => (
          <div
            key={n.id}
            className={`p-4 rounded-xl flex items-start gap-3 ${
              n.read ? "bg-gray-900" : "bg-gray-800"
            }`}
            onClick={() => {
              if (!n.read) markAsRead(n.id);
              if (n.type === "Login") setSelectedLogin(n);
              if (n.type === "App Update") setSelectedUpdate(n);
              if (n.type === "Warning") setSelectedWarning(n);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              if (window.confirm("Delete notification?"))
                deleteNotification(n.id);
            }}
          >
            <div className="text-xl">
              {n.type === "Login" && "🔐"}
              {n.type === "Warning" && "⚠️"}
              {n.type === "App Update" && "📢"}
            </div>

            <div className="flex-1">
              <div className="text-sm font-semibold">
                {n.type === "Login" && "New login detected"}
                {n.type === "Warning" && `⚠️ Warning: ${n.reason}`}
                {n.type === "App Update" &&
                  `Update available — v${n.version}`}
              </div>

              <div className="text-xs text-gray-400 mt-1">
                {n.type === "Login" &&
                  `${n.device} • ${n.browser} • ${
                    n.location || n.ip
                  }`}
                {n.type === "Warning" &&
                  `${n.actionType} — ${n.issuedBy || "System"}`}
                {n.type === "App Update" && n.summary}
              </div>
            </div>

            <div className="text-xs text-gray-500">
              {formatTime(n.time)}
            </div>
          </div>
        ))}
      </main>

      {/* LOGIN MODAL */}
      {selectedLogin && (
        <Modal close={() => setSelectedLogin(null)}>
          <h3 className="text-lg font-bold mb-3">Login Details</h3>
          <div className="space-y-1 text-sm">
            <div><b>IP:</b> {selectedLogin.ip}</div>
            <div><b>Time:</b> {new Date(selectedLogin.time).toLocaleString()}</div>
            <div><b>Device:</b> {selectedLogin.device}</div>
            <div><b>Browser:</b> {selectedLogin.browser}</div>
            <div><b>Location:</b> {selectedLogin.location || "Unknown"}</div>
          </div>
          <button onClick={() => setSelectedLogin(null)} className="bg-red-600 w-full mt-4 py-2 rounded">
            Close
          </button>
        </Modal>
      )}

      {/* WARNING MODAL */}
      {selectedWarning && (
        <Modal close={() => setSelectedWarning(null)}>
          <h3 className="text-lg font-bold mb-3">⚠️ Warning Details</h3>
          <div className="space-y-2 text-sm">
            <div><b>Reason:</b> {selectedWarning.reason}</div>
            <div><b>Issued:</b> {new Date(selectedWarning.time).toLocaleString()}</div>
            <div><b>Category:</b> {selectedWarning.actionType}</div>
            <div><b>Moderator:</b> {selectedWarning.issuedBy || "System"}</div>
          </div>
          <button onClick={() => setSelectedWarning(null)} className="bg-yellow-600 w-full mt-4 py-2 rounded">
            Acknowledge
          </button>
        </Modal>
      )}

      {/* UPDATE MODAL */}
      {selectedUpdate && (
        <Modal close={() => setSelectedUpdate(null)}>
          <h3 className="text-lg font-bold mb-3">
            Update — v{selectedUpdate.version}
          </h3>
          <pre className="text-sm whitespace-pre-wrap text-gray-300">
            {selectedUpdate.changelog}
          </pre>
          <button
            onClick={() => setSelectedUpdate(null)}
            className="bg-gray-700 w-full mt-2 py-2 rounded"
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
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-40">
      <div className="bg-gray-900 p-6 w-96 rounded-xl relative">
        <button
          className="absolute right-3 top-2 text-gray-500"
          onClick={close}
        >
          ✕
        </button>
        {children}
      </div>
    </div>
  );
}
