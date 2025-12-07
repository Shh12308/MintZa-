import React, { useEffect, useState } from "react";
import axios from "axios";

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [filterType, setFilterType] = useState("All");
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "dark");
  const [selectedLogin, setSelectedLogin] = useState(null); // Modal

  useEffect(() => {
    document.body.className = theme === "light" ? "light" : "dark";
    localStorage.setItem("theme", theme);
  }, [theme]);

  const formatTimeAgo = (date) => {
    const diff = Date.now() - new Date(date).getTime();
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (hours < 24) return `${hours} hours ago`;
    return `${days} days ago`;
  };

  const fetchNotifications = async () => {
    try {
      const { data } = await axios.get(`https://YOUR_BACKEND_URL/api/notifications`, {
        withCredentials: true
      });
      setNotifications(data.notifications || []);
    } catch (err) {
      console.error(err);
    }
  };

  const markAsRead = async (id) => {
    await axios.put(`https://YOUR_BACKEND_URL/api/notifications/${id}/read`);
    fetchNotifications();
  };

  const clearAll = async () => {
    await axios.delete(`https://YOUR_BACKEND_URL/api/notifications`);
    setNotifications([]);
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);
    return () => clearInterval(interval);
  }, []);

  const filtered =
    filterType === "All"
      ? notifications
      : notifications.filter((n) => n.type === filterType);

  return (
    <div className="bg-black min-h-screen text-white">
      {/* Header */}
      <header className="fixed w-full z-10 bg-black px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <span className="text-xl font-bold text-orange-400">MyStream</span>
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="bg-gray-700 text-white px-3 py-1 rounded text-xs"
          >
            Theme
          </button>
        </div>
      </header>

      <main className="container max-w-3xl mx-auto pt-24 px-4 pb-20">
        <h2 className="text-2xl text-center font-bold mb-6">Notifications</h2>

        {/* Filters */}
        <div className="flex justify-center gap-2 mb-6">
          {["All", "Login", "Warning", "App Update"].map((t) => (
            <button
              key={t}
              className="bg-gray-800 px-4 py-2 rounded hover:bg-gray-700"
              onClick={() => setFilterType(t)}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Notification Cards */}
        <div className="space-y-3">
          {filtered.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded cursor-pointer ${
                n.read ? "bg-gray-800" : "bg-gray-900 border-l-4 border-orange-500"
              }`}
              onClick={() => {
                if (!n.read) markAsRead(n.id);
                if (n.type === "Login") setSelectedLogin(n);
              }}
            >
              {/* LOGIN */}
              {n.type === "Login" && (
                <>
                  <p className="font-semibold">New Login Detected</p>
                  <p className="text-gray-400 text-xs">
                    {n.device} – {n.browser}
                  </p>
                  <p className="text-gray-500 text-xs mt-1">{formatTimeAgo(n.time)}</p>
                </>
              )}

              {/* WARNING */}
              {n.type === "Warning" && (
                <>
                  <p className="font-semibold text-red-400">⚠ {n.message}</p>
                  <p className="text-gray-500 text-xs mt-1">{formatTimeAgo(n.time)}</p>
                </>
              )}

              {/* APP UPDATE */}
              {n.type === "App Update" && (
                <>
                  <p className="font-semibold text-blue-400">📢 App Updated!</p>
                  <p className="text-gray-400 text-xs">Version: {n.version}</p>
                  <p className="text-gray-500 text-xs mt-1">{formatTimeAgo(n.time)}</p>
                </>
              )}
            </div>
          ))}
        </div>

        <button
          className="bg-red-600 px-4 py-2 rounded mt-5"
          onClick={clearAll}
        >
          Clear All
        </button>
      </main>

      {/* Footer */}
      <footer className="fixed bottom-0 w-full bg-black border-t border-gray-800 py-2 text-center">
        <a href="/profile" className="text-orange-400 mx-2 hover:underline">Profile</a>
        <a href="/shorts" className="text-orange-400 mx-2 hover:underline">Shorts</a>
        <a href="/notifications" className="text-orange-400 mx-2 hover:underline">Notifications</a>
        <a href="/livestream" className="text-orange-400 mx-2 hover:underline">Livestream</a>
      </footer>

      {/* LOGIN MODAL */}
      {selectedLogin && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center">
          <div className="bg-gray-900 p-6 rounded-lg w-80 text-center">
            <h3 className="text-orange-400 font-bold mb-3">
              Login Details
            </h3>
            <p><strong>IP:</strong> {selectedLogin.ip}</p>
            <p><strong>Device:</strong> {selectedLogin.device}</p>
            <p><strong>Browser:</strong> {selectedLogin.browser}</p>
            <p><strong>Location:</strong> {selectedLogin.location}</p>
            <p className="text-gray-400 mt-2">{formatTimeAgo(selectedLogin.time)}</p>

            <button
              className="mt-4 bg-red-500 px-4 py-2 rounded"
              onClick={() => setSelectedLogin(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
