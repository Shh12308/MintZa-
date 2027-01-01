import React, { useEffect, useState, useRef, useCallback } from "react";
import io from "socket.io-client";
import { BACKEND } from "../utils/api";

// ------------------------------------------------------------
// CONFIG
// ------------------------------------------------------------

const API_BASE = String(BACKEND).replace(/\/$/, "");

const apiUrl = (path) => {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE}${cleanPath}`;
};

 // ------------------------------------------------------------
// API HELPERS
// ------------------------------------------------------------

async function apiRequest(path, options = {}) {
  const token = localStorage.getItem("mintza_token");

  const response = await fetch(apiUrl(path), {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  let data = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data?.message ||
      data?.error ||
      `Request failed with status ${response.status}`;

    throw new Error(message);
  }

  return data;
}

async function apiGet(path) {
  return apiRequest(path, {
    method: "GET",
  });
}

async function apiPost(path, body = {}) {
  return apiRequest(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

async function apiDelete(path) {
  return apiRequest(path, {
    method: "DELETE",
  });
}

// ------------------------------------------------------------
// AUTH
// ------------------------------------------------------------

function useAdminAuth() {
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    const checkAdmin = async () => {
      try {
        /*
          Expected backend endpoint:

          GET /api/admin/me

          Example response:
          {
            "admin": {
              "email": "admin@mintza.xyz",
              "role": "super_admin"
            }
          }

          If your backend returns the admin object directly,
          this also works.
        */

        const data = await apiGet("/api/admin/me");

        if (!mounted) return;

        setAdmin(data?.admin || data?.user || data || null);
      } catch (err) {
        console.error("Admin authentication failed:", err);

        if (!mounted) return;

        setAdmin(null);
        setError(err.message || "Unable to verify admin privileges.");
      } finally {
        if (mounted) {
          setChecking(false);
        }
      }
    };

    checkAdmin();

    return () => {
      mounted = false;
    };
  }, []);

  return {
    admin,
    checking,
    error,
  };
}

// ------------------------------------------------------------
// UI HELPERS
// ------------------------------------------------------------

function Pill({ children, color = "bg-blue-500" }) {
  return (
    <span
      className={`text-xs px-2 py-1 rounded ${color} text-white inline-block`}
    >
      {children}
    </span>
  );
}

function EmptyState({ children = "No data found." }) {
  return (
    <div className="flex items-center justify-center py-12 text-gray-400">
      {children}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="text-blue-500">Loading...</div>
    </div>
  );
}

// ------------------------------------------------------------
// WARNING PANEL
// ------------------------------------------------------------

function AdminWarningPanel({ onWarningSent }) {
  const [userId, setUserId] = useState("");
  const [reason, setReason] = useState("");
  const [warningType, setWarningType] = useState("message");
  const [loading, setLoading] = useState(false);

  const sendWarning = async () => {
    if (!userId || !reason) {
      alert("Fill user and reason");
      return;
    }

    setLoading(true);

    try {
      await apiPost("/api/admin/warn", {
        userId,
        reason,
        warningType,
      });

      alert("Warning issued successfully.");

      setUserId("");
      setReason("");

      if (onWarningSent) {
        onWarningSent();
      }
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to issue warning.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 bg-gray-50 rounded border border-gray-200">
      <h3 className="font-semibold mb-3 text-gray-800">
        Issue Manual Warning
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
        <input
          className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500 outline-none"
          placeholder="User ID"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
        />

        <select
          className="w-full p-2 border rounded"
          value={warningType}
          onChange={(e) => setWarningType(e.target.value)}
        >
          <option value="message">Message</option>
          <option value="livestream">Livestream</option>
          <option value="video">Video</option>
        </select>
      </div>

      <textarea
        className="w-full p-2 border rounded mb-3"
        placeholder="Reason..."
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        rows={2}
      />

      <button
        className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded disabled:opacity-50"
        onClick={sendWarning}
        disabled={loading}
      >
        {loading ? "Sending..." : "Send Warning"}
      </button>
    </div>
  );
}

// ------------------------------------------------------------
// CALL RECORDING CARD
// ------------------------------------------------------------

function CallRecordingCard({ call }) {
  return (
    <div className="bg-gray-800 border border-gray-700 p-4 rounded-lg shadow-sm">
      <div className="flex justify-between items-start mb-3">
        <p className="text-gray-400 text-xs font-mono">
          {call.chat_code || call.chatCode || "Unknown Call"}
        </p>

        <span
          className={`text-xs px-2 py-0.5 rounded uppercase font-bold ${
            call.call_type === "video"
              ? "bg-purple-500/20 text-purple-400"
              : "bg-blue-500/20 text-blue-400"
          }`}
        >
          {call.call_type || call.callType || "audio"}
        </span>
      </div>

      {call.recording_url ? (
        <video controls className="w-full rounded bg-black mb-2">
          <source src={call.recording_url} />
          Your browser does not support video playback.
        </video>
      ) : (
        <div className="h-48 rounded bg-black flex items-center justify-center text-gray-500">
          No recording available
        </div>
      )}

      <div className="flex justify-between items-center">
        <p className="text-xs text-gray-500">
          {call.started_at
            ? new Date(call.started_at).toLocaleString()
            : "Unknown date"}
        </p>

        {call.recording_url && (
          <a
            href={call.recording_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-blue-400 hover:underline"
          >
            Download
          </a>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// MAIN DASHBOARD
// ------------------------------------------------------------


function AdminVideoAdForm() {
  const [title, setTitle] = useState("");
  const [advertiser, setAdvertiser] = useState("");
  const [description, setDescription] = useState("");
  const [placement, setPlacement] = useState("video_player");
  const [skipAfterSeconds, setSkipAfterSeconds] = useState("5");
  const [durationSeconds, setDurationSeconds] = useState("");
  const [priority, setPriority] = useState("0");
  const [video, setVideo] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [muxTesting, setMuxTesting] = useState(false);
const [muxTestMessage, setMuxTestMessage] = useState("");
const [muxTestError, setMuxTestError] = useState("");

const testMuxConnection = async () => {
  setMuxTesting(true);
  setMuxTestMessage("");
  setMuxTestError("");

  try {
    const token = localStorage.getItem("mintza_token");

    const response = await fetch(
      apiUrl("/api/admin/mux/direct-upload"),
      {
        method: "POST",
        credentials: "include",
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : {},
      }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.error || `Request failed (${response.status})`
      );
    }

    if (!data?.uploadUrl || !data?.uploadId) {
      throw new Error("Mux did not return an upload URL.");
    }

    setMuxTestMessage("Mux connection successful. Upload URL received.");
  } catch (err) {
    setMuxTestError(err.message || "Mux connection test failed.");
  } finally {
    setMuxTesting(false);
  }
};

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!video) {
      setError("Please select an MP4 or WebM video.");
      return;
    }

    const testMuxConnection = async () => {
  setMuxTesting(true);
  setMuxTestMessage("");
  setMuxTestError("");

  try {
    const token = localStorage.getItem("mintza_token");

    const response = await fetch(
      apiUrl("/api/admin/mux/direct-upload"),
      {
        method: "POST",
        credentials: "include",
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : {},
      }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.error || `Request failed (${response.status})`
      );
    }

    if (!data?.uploadUrl || !data?.uploadId) {
      throw new Error("Mux did not return an upload URL.");
    }

    setMuxTestMessage("Mux connection successful. Upload URL received.");
  } catch (err) {
    setMuxTestError(err.message || "Mux connection test failed.");
  } finally {
    setMuxTesting(false);
  }
};

    const formData = new FormData();
    formData.append("video", video);
    formData.append("title", title);
    formData.append("advertiser", advertiser);
    formData.append("description", description);
    formData.append("placement", placement);
    formData.append("skipAfterSeconds", skipAfterSeconds);
    formData.append("durationSeconds", durationSeconds);
    formData.append("priority", priority);

    const token = localStorage.getItem("mintza_token");

    setUploading(true);

    try {
      const response = await fetch(
        apiUrl("/api/admin/ads/video"),
        {
          method: "POST",
          credentials: "include",
          headers: token
            ? { Authorization: `Bearer ${token}` }
            : {},
          body: formData,
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.error || `Upload failed (${response.status})`
        );
      }

      setMessage("Video advert uploaded successfully.");
      setTitle("");
      setAdvertiser("");
      setDescription("");
      setPlacement("video_player");
      setSkipAfterSeconds("5");
      setDurationSeconds("");
      setPriority("0");
      setVideo(null);

      e.target.reset();
    } catch (err) {
      setError(err.message || "Video advert upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div className="mb-5 space-y-2">
  <button
    type="button"
    onClick={testMuxConnection}
    disabled={muxTesting}
    className="px-4 py-2 rounded bg-blue-600 text-white font-semibold disabled:opacity-50"
  >
    {muxTesting ? "Testing Mux..." : "Test Mux Connection"}
  </button>

  {muxTestMessage && (
    <p className="text-sm text-green-700">{muxTestMessage}</p>
  )}

  {muxTestError && (
    <p className="text-sm text-red-700">{muxTestError}</p>
  )}
</div>
      <div>
        <h2 className="text-xl font-bold">Upload Video Advert</h2>
        <p className="text-sm text-gray-500 mt-1">
          Upload an MP4 or WebM advert. Maximum file size: 100 MB.
        </p>
      </div>

      {message && (
        <div className="p-3 rounded bg-green-50 text-green-700">
          {message}
        </div>
      )}

      {error && (
        <div className="p-3 rounded bg-red-50 text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">
            Advert title *
          </label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full border rounded p-2"
            placeholder="Advert title"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Advertiser
          </label>
          <input
            value={advertiser}
            onChange={(e) => setAdvertiser(e.target.value)}
            className="w-full border rounded p-2"
            placeholder="Company or advertiser name"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border rounded p-2"
            rows={3}
            placeholder="Optional description"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Advert placement *
          </label>
          <select
            value={placement}
            onChange={(e) => setPlacement(e.target.value)}
            className="w-full border rounded p-2"
          >
            <option value="video_player">Regular videos</option>
            <option value="shorts">Shorts</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">
              Skip after (seconds)
            </label>
            <input
              type="number"
              min="0"
              value={skipAfterSeconds}
              onChange={(e) => setSkipAfterSeconds(e.target.value)}
              className="w-full border rounded p-2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Duration (seconds)
            </label>
            <input
              type="number"
              min="1"
              value={durationSeconds}
              onChange={(e) => setDurationSeconds(e.target.value)}
              className="w-full border rounded p-2"
              placeholder="Optional"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Priority
            </label>
            <input
              type="number"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full border rounded p-2"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Video file *
          </label>
          <input
            required
            type="file"
            accept="video/mp4,video/webm"
            onChange={(e) => setVideo(e.target.files?.[0] || null)}
            className="w-full border rounded p-2"
          />
        </div>

        <button
          type="submit"
          disabled={uploading}
          className="px-5 py-3 rounded bg-yellow-400 text-black font-semibold disabled:opacity-50"
        >
          {uploading ? "Uploading video..." : "Upload Advert"}
        </button>
      </form>
    </div>
  );
}


export default function AdminDashboard() {
  const { admin, checking, error: authError } = useAdminAuth();

  const [tab, setTab] = useState("users");

  // Data
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [reports, setReports] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [banAnalytics, setBanAnalytics] = useState({
    reasons: {},
    total: 0,
  });
  const [contentCreators, setContentCreators] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [settings, setSettings] = useState({});
  const [security, setSecurity] = useState({});
  const [files, setFiles] = useState([]);
  const [recordings, setRecordings] = useState([]);
  const [content, setContent] = useState([]);
  const [livestreams, setLivestreams] = useState([]);
  const [payouts, setPayouts] = useState([]);

  const [banModal, setBanModal] = useState({
  open: false,
  userId: null,
  reason: "",
  duration: "7"
});
  
  // Loading/error
  const [loading, setLoading] = useState(false);
  const [dataError, setDataError] = useState("");

  // Monitor
  const [liveMessages, setLiveMessages] = useState([]);
  const [monitor, setMonitor] = useState({
    online: [],
    typing: [],
  });

  const socketRef = useRef(null);

  // ----------------------------------------------------------
  // SOCKET.IO
  // ----------------------------------------------------------

  useEffect(() => {
    if (!admin) return;

    /*
      Connect to the same backend.

      If your backend Socket.IO server uses a different URL,
      change this to the appropriate socket endpoint.
    */

    const socket = io(API_BASE, {
      withCredentials: true,
      transports: ["websocket", "polling"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("Admin Socket connected:", socket.id);

      socket.emit("admin:join");
    });

    socket.on("connect_error", (err) => {
      console.error("Socket connection error:", err);
    });

    // Live chat/message events
    socket.on("message", (message) => {
      setLiveMessages((prev) => [
        message,
        ...prev.filter((item) => item.id !== message.id).slice(0, 50),
      ]);
    });

    socket.on("new_message", (message) => {
      setLiveMessages((prev) => [
        message,
        ...prev.filter((item) => item.id !== message.id).slice(0, 50),
      ]);
    });

    // Online users
    socket.on("admin:online", (data) => {
      setMonitor((prev) => ({
        ...prev,
        online: data?.online || data || [],
      }));
    });

    socket.on("online_users", (data) => {
      setMonitor((prev) => ({
        ...prev,
        online: data?.online || data || [],
      }));
    });

    // Typing
    socket.on("typing", (data) => {
      setMonitor((prev) => ({
        ...prev,
        typing: data?.typing || data || [],
      }));
    });

    return () => {
      socket.emit("admin:leave");
      socket.disconnect();
      socketRef.current = null;
    };
  }, [admin]);

  // ----------------------------------------------------------
  // LOAD TAB DATA
  // ----------------------------------------------------------

  const loadTabData = useCallback(async () => {
    if (!admin) return;

    setLoading(true);
    setDataError("");

    try {
      switch (tab) {
        case "users": {
          const data = await apiGet("/api/admin/users");
          setUsers(data?.users || data || []);
          break;
        }

        case "messages": {
          const data = await apiGet("/api/admin/messages");
          setMessages(data?.messages || data || []);
          break;
        }

        case "reports": {
          const data = await apiGet("/api/admin/reports");
          setReports(data?.reports || data || []);
          break;
        }

        case "analytics": {
          const data = await apiGet("/api/admin/analytics");
          setAnalytics(data?.analytics || data);
          break;
        }

        case "bans": {
          const data = await apiGet("/api/admin/bans/analytics");
          setBanAnalytics(
            data?.analytics ||
              data || {
                reasons: {},
                total: 0,
              }
          );
          break;
        }

        case "creators": {
          const data = await apiGet("/api/admin/content-creators");
          setContentCreators(data?.creators || data || []);
          break;
        }

        case "admins": {
          const data = await apiGet("/api/admin/admins");
          setAdmins(data?.admins || data || []);
          break;
        }

        case "settings": {
          const data = await apiGet("/api/admin/settings");
          setSettings(data?.settings || data || {});
          break;
        }

        case "security": {
          const data = await apiGet("/api/admin/security");
          setSecurity(data?.security || data || {});
          break;
        }

        case "files": {
          const data = await apiGet("/api/admin/files");
          setFiles(data?.files || data || []);
          break;
        }

        case "recordings": {
          const data = await apiGet("/api/admin/call-recordings");
          setRecordings(data?.calls || data?.recordings || []);
          break;
        }

        case "content": {
          const data = await apiGet("/api/admin/content");
          setContent(data?.content || data || []);
          break;
        }

        case "livestreams": {
          const data = await apiGet("/api/admin/livestreams");
          setLivestreams(data?.livestreams || data || []);
          break;
        }

        case "payouts": {
          const data = await apiGet("/api/admin/payouts");
          setPayouts(data?.payouts || data || []);
          break;
        }

        case "monitor": {
          try {
            const data = await apiGet("/api/admin/monitor");

            setMonitor({
              online: data?.online || data?.onlineUsers || [],
              typing: data?.typing || [],
            });

            if (data?.messages) {
              setLiveMessages(data.messages);
            }
          } catch {
            // Monitor endpoint can be optional because Socket.IO
            // can provide real-time information.
          }

          break;
        }

        default:
          break;
      }
    } catch (err) {
      console.error(`Failed to load ${tab}:`, err);
      setDataError(err.message || `Failed to load ${tab}.`);
    } finally {
      setLoading(false);
    }
  }, [tab, admin]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  // ----------------------------------------------------------
  // ACTIONS
  // ----------------------------------------------------------

  const unbanUser = async (userId) => {
    try {
      await apiPost(`/api/admin/users/${userId}/unban`);

      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId ? { ...u, banned: false } : u
        )
      );
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to unban user.");
    }
  };

  const verifyUser = async (userId) => {
    try {
      await apiPost(`/api/admin/users/${userId}/verify`);

      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId ? { ...u, verified: true } : u
        )
      );
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to verify user.");
    }
  };

  const shadowBanUser = async (userId) => {
    try {
      await apiPost(`/api/admin/users/${userId}/shadowban`);

      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId ? { ...u, shadowbanned: true } : u
        )
      );

      alert("User shadowbanned.");
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to shadowban user.");
    }
  };

  const deleteUser = async (userId) => {
    if (!window.confirm("Delete user? This cannot be undone.")) {
      return;
    }

    try {
      await apiDelete(`/api/admin/users/${userId}`);

      setUsers((prev) =>
        prev.filter((u) => u.id !== userId)
      );
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to delete user.");
    }
  };

  const killStream = async (streamId) => {
    if (!window.confirm("Kill this livestream?")) {
      return;
    }

    try {
      await apiPost(`/api/admin/livestreams/${streamId}/kill`);

      setLivestreams((prev) =>
        prev.filter((s) => s.id !== streamId)
      );

      alert("Stream killed.");
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to kill stream.");
    }
  };

  const approvePayout = async (payoutId) => {
    try {
      await apiPost(`/api/admin/payouts/${payoutId}/approve`);

      setPayouts((prev) =>
        prev.map((p) =>
          p.id === payoutId
            ? { ...p, status: "completed" }
            : p
        )
      );
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to approve payout.");
    }
  };

  const deleteContent = async (contentId) => {
    if (!window.confirm("Delete this content?")) {
      return;
    }

    try {
      await apiDelete(`/api/admin/content/${contentId}`);

      setContent((prev) =>
        prev.filter((c) => c.id !== contentId)
      );
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to delete content.");
    }
  };

  const featureContent = async (contentId) => {
    try {
      await apiPost(`/api/admin/content/${contentId}/feature`);

      setContent((prev) =>
        prev.map((c) =>
          c.id === contentId
            ? { ...c, featured: true }
            : c
        )
      );
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to feature content.");
    }
  };

  const deleteMessage = async (messageId) => {
    if (!window.confirm("Delete this message?")) {
      return;
    }

    try {
      await apiDelete(`/api/admin/messages/${messageId}`);

      setMessages((prev) =>
        prev.filter((m) => m.id !== messageId)
      );
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to delete message.");
    }
  };

  const removeReportContent = async (report) => {
  try {
    await apiPost(
      `/api/admin/reports/${report.report_type}/${report.report_id}/remove`
    );

    setReports((prev) =>
      prev.filter(
        (r) =>
          !(r.report_type === report.report_type &&
            r.report_id === report.report_id)
      )
    );
  } catch (err) {
    console.error(err);
    alert(err.message || "Failed to remove reported content.");
  }
};

const dismissReport = async (report) => {
  try {
    await apiPost(
      `/api/admin/reports/${report.report_type}/${report.report_id}/dismiss`
    );

    setReports((prev) =>
      prev.filter(
        (r) =>
          !(r.report_type === report.report_type &&
            r.report_id === report.report_id)
      )
    );
  } catch (err) {
    console.error(err);
    alert(err.message || "Failed to dismiss report.");
  }
};

  const toggleMaintenance = async () => {
    try {
      const nextValue = !Boolean(settings.maintenance);

      await apiPost("/api/admin/settings/maintenance", {
        enabled: nextValue,
      });

      setSettings((prev) => ({
        ...prev,
        maintenance: nextValue,
      }));
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to update maintenance mode.");
    }
  };

  const toggleGlobalChat = async () => {
    try {
      const nextValue = !Boolean(settings.globalChatEnabled);

      await apiPost("/api/admin/settings/global-chat", {
        enabled: nextValue,
      });

      setSettings((prev) => ({
        ...prev,
        globalChatEnabled: nextValue,
      }));
    } catch (err) {
      console.error(err);
      alert(err.message || "Failed to update global chat.");
    }
  };

  // ----------------------------------------------------------
  // LOADING / AUTH
  // ----------------------------------------------------------

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
        Checking Admin Privileges...
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white p-6">
        <div className="bg-gray-800 rounded-lg p-8 max-w-md w-full text-center">
          <h1 className="text-2xl font-bold mb-3">
            Access Denied
          </h1>

          <p className="text-gray-400">
            {authError ||
              "You do not have permission to access the admin dashboard."}
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------------
  // SIDEBAR
  // ----------------------------------------------------------

  const navigation = [
    ["users", "Users"],
    ["content", "Content Media"],
    ["ads", "Adverts"],
    ["livestreams", "Livestreams"],
    ["messages", "Messages"],
    ["reports", "Reports"],
    ["analytics", "Analytics"],
    ["bans", "Bans & Analytics"],
    ["recordings", "Call Recordings"],
    ["creators", "Creators"],
    ["payouts", "Payouts & Finance"],
    ["admins", "Admin & Roles"],
    ["settings", "Settings"],
    ["security", "Security"],
    ["monitor", "Real-Time Monitor"],
  ];

  // ----------------------------------------------------------
  // RENDER
  // ----------------------------------------------------------

  return (
    <div className="min-h-screen flex bg-gray-100">

      {/* SIDEBAR */}
      <aside className="w-64 bg-white border-r border-gray-200 p-4 sticky top-0 h-screen overflow-auto flex flex-col">

        <div className="mb-6">
          <div className="text-xl font-bold text-gray-800">
            MintZa Admin
          </div>

          <div className="text-sm text-gray-500 truncate mt-1">
            {admin.email || "Admin"}
          </div>

          {admin.role && (
            <div className="mt-2">
              <Pill color="bg-black">
                {admin.role}
              </Pill>
            </div>
          )}
        </div>

        <nav className="space-y-1 flex-1">
          {navigation.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`w-full text-left px-3 py-2 rounded transition-colors ${
                tab === id
                  ? "bg-yellow-400 text-black font-medium"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="pt-4 border-t text-xs text-gray-400">
          Backend:
          <div className="truncate mt-1">
            {API_BASE}
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 p-6 overflow-auto">

        <header className="mb-6 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-semibold text-gray-800 capitalize">
              {tab}
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              MintZa administration panel
            </p>
          </div>

          <button
            onClick={loadTabData}
            disabled={loading}
            className="px-4 py-2 bg-gray-800 text-white rounded hover:bg-gray-700 disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </header>

        {dataError && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded">
            <strong>Error:</strong> {dataError}
          </div>
        )}

        <section className="bg-white rounded p-4 shadow min-h-[400px]">

          {loading && <LoadingState />}
{!loading && tab === "ads" && <AdminVideoAdForm />}

          {/* ------------------------------------------------
              USERS
          ------------------------------------------------ */}

          {!loading && tab === "users" && (
            <div className="overflow-auto">
              {users.length === 0 ? (
                <EmptyState>No users found.</EmptyState>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="p-2 text-left">User</th>
                      <th className="p-2 text-left">Status</th>
                      <th className="p-2 text-left">Role</th>
                      <th className="p-2 text-left">Created</th>
                      <th className="p-2 text-left">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {users.map((u) => (
                      <tr
                        key={u.id}
                        className="border-t hover:bg-gray-50"
                      >
                        <td className="p-2">
                          <div className="font-medium flex items-center gap-1">
                            {u.username || u.name || u.email}

                            {u.verified && (
                              <span className="text-blue-500 text-xs">
                                ✔
                              </span>
                            )}
                          </div>

                          <div className="text-xs text-gray-500">
                            {u.email}
                          </div>

                          <div className="text-xs text-gray-400 font-mono">
                            {u.id}
                          </div>
                        </td>

                        <td className="p-2">
                          {u.banned ? (
                            <Pill color="bg-red-500">
                              Banned
                            </Pill>
                          ) : u.shadowbanned ? (
                            <Pill color="bg-gray-800">
                              Shadowbanned
                            </Pill>
                          ) : (
                            <Pill color="bg-green-500">
                              Active
                            </Pill>
                          )}
                        </td>

                        <td className="p-2">
                          <Pill color="bg-blue-500">
                            {u.role || "user"}
                          </Pill>
                        </td>

                        <td className="p-2 text-gray-500">
                          {u.createdAt || u.created_at
                            ? new Date(
                                u.createdAt || u.created_at
                              ).toLocaleDateString()
                            : "-"}
                        </td>

                        <td className="p-2">
                          <div className="flex gap-1 flex-wrap">
                            {!u.verified && (
                              <button
                                onClick={() =>
                                  verifyUser(u.id)
                                }
                                className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs"
                              >
                                Verify
                              </button>
                            )}

                            {!u.banned ? (
                              <button
                                onClick={() => setBanModal({
  open: true,
  userId: u.id,
  reason: "",
  duration: "7"
})}
                                className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs"
                              >
                                Ban
                              </button>
                            ) : (
                              <button
                                onClick={() =>
                                  unbanUser(u.id)
                                }
                                className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs"
                              >
                                Unban
                              </button>
                            )}

                            {!u.shadowbanned && (
                              <button
                                onClick={() =>
                                  shadowBanUser(u.id)
                                }
                                className="px-2 py-1 bg-gray-800 text-white rounded text-xs"
                              >
                                Shadow
                              </button>
                            )}

                            <button
                              onClick={() =>
                                deleteUser(u.id)
                              }
                              className="px-2 py-1 bg-red-500 text-white rounded text-xs"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* ------------------------------------------------
              CONTENT
          ------------------------------------------------ */}

          {banModal.open && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
    <div className="w-full max-w-md rounded-2xl bg-gray-900 p-6 text-white">

      <h2 className="mb-4 text-xl font-bold">Ban User</h2>

      <label className="mb-2 block">Reason for ban</label>
      <textarea
        value={banModal.reason}
        onChange={(e) =>
          setBanModal({ ...banModal, reason: e.target.value })
        }
        placeholder="Explain why this user is being banned..."
        className="w-full rounded-lg bg-gray-800 p-3"
        rows={4}
      />

      <label className="mb-2 mt-4 block">Ban duration</label>
      <select
        value={banModal.duration}
        onChange={(e) =>
          setBanModal({ ...banModal, duration: e.target.value })
        }
        className="w-full rounded-lg bg-gray-800 p-3"
      >
        <option value="1">1 day</option>
        <option value="7">7 days</option>
        <option value="30">30 days</option>
        <option value="90">90 days</option>
        <option value="0">Permanent</option>
      </select>

      <div className="mt-6 flex justify-end gap-3">
        <button
          onClick={() => setBanModal({
  open: true,
  userId: banModal.userId,
  reason: "",
  duration: "7"
})}
          className="rounded-lg bg-gray-700 px-4 py-2"
        >
          Cancel
        </button>

        <button
          disabled={!banModal.reason.trim()}
          onClick={async () => {
  try {
    await apiPost(
      `/api/admin/users/${banModal.userId}/ban`,
      {
        reason: banModal.reason.trim(),
        duration: Number(banModal.duration)
      }
    );

    setBanModal({
      open: false,
      userId: null,
      reason: "",
      duration: "7"
    });

    await loadTabData();

    alert("User banned successfully.");
  } catch (error) {
    console.error("[BAN ERROR]", error);
    alert(error.message);
  }
}}
          className="rounded-lg bg-red-600 px-4 py-2 disabled:opacity-50"
        >
          Confirm Ban
        </button>
      </div>
    </div>
  </div>
)}
          
          {!loading && tab === "content" && (
            <>
              {content.length === 0 ? (
                <EmptyState>No content found.</EmptyState>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {content.map((item) => (
                    <div
                      key={item.id}
                      className="border rounded-lg overflow-hidden bg-gray-50 p-3"
                    >
                      <div
                        className={`h-32 rounded flex items-center justify-center text-white font-bold ${
                          item.type === "video"
                            ? "bg-red-400"
                            : item.type === "music"
                            ? "bg-green-400"
                            : "bg-blue-400"
                        }`}
                      >
                        {(item.type || "content").toUpperCase()}
                      </div>

                      <div className="flex items-center gap-2 mt-2">
                        <h3 className="font-bold">
                          {item.title || "Untitled"}
                        </h3>

                        {item.featured && (
                          <Pill color="bg-yellow-500">
                            Featured
                          </Pill>
                        )}
                      </div>

                      <p className="text-xs text-gray-500 mt-1">
                        by{" "}
                        {item.author_name ||
                          item.authorName ||
                          item.username ||
                          "Unknown"}{" "}
                        •{" "}
                        {Number(item.views || 0).toLocaleString()}{" "}
                        views
                      </p>

                      <div className="mt-3 flex gap-2">
                        {!item.featured && (
                          <button
                            onClick={() =>
                              featureContent(item.id)
                            }
                            className="flex-1 py-1 bg-yellow-500 text-white rounded text-xs"
                          >
                            Feature
                          </button>
                        )}

                        <button
                          onClick={() =>
                            deleteContent(item.id)
                          }
                          className="flex-1 py-1 bg-red-500 text-white rounded text-xs"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ------------------------------------------------
              LIVESTREAMS
          ------------------------------------------------ */}

          {!loading && tab === "livestreams" && (
            <>
              {livestreams.length === 0 ? (
                <EmptyState>
                  No active livestreams.
                </EmptyState>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {livestreams.map((s) => (
                    <div
                      key={s.id}
                      className="border rounded overflow-hidden relative bg-black text-white"
                    >
                      <div className="absolute top-2 left-2 bg-red-600 px-2 py-1 text-xs rounded z-10">
                        LIVE •{" "}
                        {Number(
                          s.viewers || 0
                        ).toLocaleString()}
                      </div>

                      <div className="h-48 bg-gray-900 flex items-center justify-center">
                        <div className="text-center px-4">
                          <div className="text-lg font-bold">
                            {s.title || "Live Stream"}
                          </div>

                          <div className="text-sm text-gray-400 mt-1">
                            {s.author_name ||
                              s.authorName ||
                              "Unknown Creator"}
                          </div>
                        </div>
                      </div>

                      <div className="p-2 bg-white text-black flex justify-end">
                        <button
                          onClick={() =>
                            killStream(s.id)
                          }
                          className="px-3 py-1 bg-red-600 text-white rounded text-xs"
                        >
                          Kill Stream
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ------------------------------------------------
              MESSAGES
          ------------------------------------------------ */}

          {!loading && tab === "messages" && (
            <>
              {messages.length === 0 ? (
                <EmptyState>No messages found.</EmptyState>
              ) : (
                <div className="space-y-2">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className="border rounded p-3 flex justify-between gap-4"
                    >
                      <div>
                        <div className="font-semibold">
                          {m.sender_name ||
                            m.senderName ||
                            "Unknown User"}
                        </div>

                        <div className="text-sm text-gray-700 mt-1">
                          {m.content}
                        </div>

                        <div className="text-xs text-gray-400 mt-1">
                          {m.timestamp
                            ? new Date(
                                m.timestamp
                              ).toLocaleString()
                            : ""}
                        </div>
                      </div>

                      <button
                        onClick={() =>
                          deleteMessage(m.id)
                        }
                        className="self-center px-3 py-1 bg-red-500 text-white rounded text-xs"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ------------------------------------------------
              REPORTS
          ------------------------------------------------ */}

          {!loading && tab === "reports" && (
            <>
              {reports.length === 0 ? (
                <EmptyState>
                  No open reports.
                </EmptyState>
              ) : (
                <div className="space-y-2">
                  {reports.map((r) => (
                    <div
                      key={r.id}
                      className="p-3 border rounded bg-red-50 flex justify-between items-center gap-4"
                    >
                      <div>
                        <div className="font-bold text-red-800">
                          {r.target_type || "Content"} Report
                        </div>

                        <div className="text-sm text-gray-600">
                          Reason: {r.reason}
                        </div>

                        {r.reporter_name && (
                          <div className="text-xs text-gray-400 mt-1">
                            Reported by:{" "}
                            {r.reporter_name}
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={() =>
                            removeReportContent(r)
                          }
                          className="px-3 py-1 bg-red-500 text-white rounded text-xs"
                        >
                          Remove
                        </button>

                        <button
                         onClick={() => dismissReport(r)}
                          className="px-3 py-1 bg-gray-200 rounded text-xs"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ------------------------------------------------
              ANALYTICS
          ------------------------------------------------ */}

          {!loading &&
            tab === "analytics" &&
            analytics && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="p-4 border rounded bg-blue-50">
                  <div className="text-sm text-gray-500">
                    Total Users
                  </div>

                  <div className="text-2xl font-bold">
                    {Number(
                      analytics.totalUsers || 0
                    ).toLocaleString()}
                  </div>
                </div>

                <div className="p-4 border rounded bg-green-50">
                  <div className="text-sm text-gray-500">
                    Active Now
                  </div>

                  <div className="text-2xl font-bold">
                    {Number(
                      analytics.activeNow || 0
                    ).toLocaleString()}
                  </div>
                </div>

                <div className="p-4 border rounded bg-purple-50">
                  <div className="text-sm text-gray-500">
                    Watch Time
                  </div>

                  <div className="text-2xl font-bold">
                    {Number(
                      analytics.watchTime || 0
                    ).toLocaleString()}
                    h
                  </div>
                </div>

                <div className="p-4 border rounded bg-yellow-50">
                  <div className="text-sm text-gray-500">
                    Revenue
                  </div>

                  <div className="text-2xl font-bold">
                    $
                    {Number(
                      analytics.revenue || 0
                    ).toLocaleString()}
                  </div>
                </div>

                <div className="p-4 border rounded bg-gray-50">
                  <div className="text-sm text-gray-500">
                    Messages / Day
                  </div>

                  <div className="text-2xl font-bold">
                    {Number(
                      analytics.messagesPerDay || 0
                    ).toLocaleString()}
                  </div>
                </div>
              </div>
            )}

          {/* ------------------------------------------------
              BANS
          ------------------------------------------------ */}

          {!loading && tab === "bans" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="border rounded p-4">
                <h3 className="font-bold mb-4">
                  Total Bans:{" "}
                  {Number(
                    banAnalytics.total || 0
                  ).toLocaleString()}
                </h3>

                {Object.entries(
                  banAnalytics.reasons || {}
                ).map(([reason, count]) => (
                  <div
                    key={reason}
                    className="flex justify-between text-sm py-2 border-b"
                  >
                    <span>{reason}</span>
                    <span>{count}</span>
                  </div>
                ))}
              </div>

              <AdminWarningPanel />
            </div>
          )}

          {/* ------------------------------------------------
              RECORDINGS
          ------------------------------------------------ */}

          {!loading && tab === "recordings" && (
            <>
              {recordings.length === 0 ? (
                <EmptyState>
                  No call recordings found.
                </EmptyState>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {recordings.map((recording) => (
                    <CallRecordingCard
                      key={recording.id}
                      call={recording}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {/* ------------------------------------------------
              CREATORS
          ------------------------------------------------ */}

          {!loading && tab === "creators" && (
            <>
              {contentCreators.length === 0 ? (
                <EmptyState>
                  No content creators found.
                </EmptyState>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="p-2 text-left">
                        Name
                      </th>
                      <th className="p-2 text-left">
                        Status
                      </th>
                      <th className="p-2 text-left">
                        Earnings
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {contentCreators.map((c) => (
                      <tr
                        key={c.id}
                        className="border-t"
                      >
                        <td className="p-2">
                          {c.username ||
                            c.name ||
                            c.email}

                          {c.verified && (
                            <span className="text-blue-500 ml-1">
                              ✔
                            </span>
                          )}
                        </td>

                        <td className="p-2">
                          {c.banned ? (
                            <Pill color="bg-red-500">
                              Banned
                            </Pill>
                          ) : (
                            <Pill color="bg-green-500">
                              Active
                            </Pill>
                          )}
                        </td>

                        <td className="p-2">
                          $
                          {Number(
                            c.earnings || 0
                          ).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}

          {/* ------------------------------------------------
              PAYOUTS
          ------------------------------------------------ */}

          {!loading && tab === "payouts" && (
            <>
              {payouts.length === 0 ? (
                <EmptyState>
                  No payouts found.
                </EmptyState>
              ) : (
                <div className="overflow-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="p-2 text-left">
                          Creator
                        </th>
                        <th className="p-2 text-left">
                          Amount
                        </th>
                        <th className="p-2 text-left">
                          Method
                        </th>
                        <th className="p-2 text-left">
                          Status
                        </th>
                        <th className="p-2 text-left">
                          Action
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {payouts.map((p) => (
                        <tr
                          key={p.id}
                          className="border-t"
                        >
                          <td className="p-2 font-medium">
                            {p.creator_name ||
                              p.creatorName ||
                              "Unknown"}
                          </td>

                          <td className="p-2 text-green-600">
                            $
                            {Number(
                              p.amount || 0
                            ).toFixed(2)}
                          </td>

                          <td className="p-2">
                            {p.method || "-"}
                          </td>

                          <td className="p-2">
                            <Pill
                              color={
                                p.status ===
                                "completed"
                                  ? "bg-green-500"
                                  : "bg-yellow-500"
                              }
                            >
                              {p.status || "pending"}
                            </Pill>
                          </td>

                          <td className="p-2">
                            {p.status ===
                              "pending" && (
                              <button
                                onClick={() =>
                                  approvePayout(
                                    p.id
                                  )
                                }
                                className="px-3 py-1 bg-green-600 text-white rounded text-xs"
                              >
                                Approve
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* ------------------------------------------------
              ADMINS
          ------------------------------------------------ */}

          {!loading && tab === "admins" && (
            <>
              {admins.length === 0 ? (
                <EmptyState>
                  No administrators found.
                </EmptyState>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="p-2 text-left">
                        Email
                      </th>
                      <th className="p-2 text-left">
                        Role
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {admins.map((a) => (
                      <tr
                        key={a.id}
                        className="border-t"
                      >
                        <td className="p-2">
                          {a.email}
                        </td>

                        <td className="p-2">
                          <Pill color="bg-black">
                            {a.role}
                          </Pill>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}

          {/* ------------------------------------------------
              SETTINGS
          ------------------------------------------------ */}

          {!loading && tab === "settings" && (
            <div className="space-y-4">

              <div className="flex justify-between items-center p-4 border rounded">
                <div>
                  <strong>
                    Maintenance Mode
                  </strong>

                  <div className="text-xs text-gray-500">
                    Disable platform for all users
                  </div>
                </div>

                <button
                  onClick={toggleMaintenance}
                  className={`px-4 py-2 rounded text-white ${
                    settings.maintenance
                      ? "bg-red-600"
                      : "bg-gray-500"
                  }`}
                >
                  {settings.maintenance
                    ? "Enabled"
                    : "Disabled"}
                </button>
              </div>

              <div className="flex justify-between items-center p-4 border rounded">
                <div>
                  <strong>
                    Global Chat
                  </strong>

                  <div className="text-xs text-gray-500">
                    Enable or disable chat globally
                  </div>
                </div>

                <button
                  onClick={toggleGlobalChat}
                  className={`px-4 py-2 rounded text-white ${
                    settings.globalChatEnabled
                      ? "bg-blue-600"
                      : "bg-gray-500"
                  }`}
                >
                  {settings.globalChatEnabled
                    ? "Enabled"
                    : "Disabled"}
                </button>
              </div>
            </div>
          )}

          {/* ------------------------------------------------
              SECURITY
          ------------------------------------------------ */}

          {!loading && tab === "security" && (
            <div className="border p-4 rounded">
              <h3 className="font-bold mb-2">
                Blocked IPs
              </h3>

              <div className="flex gap-2 mb-4">
                <input
                  className="flex-1 p-2 border rounded"
                  placeholder="Enter IP to block"
                />

                <button
                  className="px-4 py-2 bg-red-600 text-white rounded"
                  onClick={() => {
                    alert(
                      "Connect this button to your backend IP-block endpoint."
                    );
                  }}
                >
                  Block
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {(security.blockedIPs ||
                  security.blocked_ips ||
                  []).map((ip) => (
                  <span
                    key={ip}
                    className="px-2 py-1 bg-gray-200 rounded text-xs font-mono"
                  >
                    {ip}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* ------------------------------------------------
              FILES
          ------------------------------------------------ */}

          {!loading && tab === "files" && (
            <>
              {files.length === 0 ? (
                <EmptyState>
                  No files found.
                </EmptyState>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {files.map((file) => (
                    <div
                      key={file.id}
                      className="border rounded p-4"
                    >
                      <div className="font-semibold">
                        {file.name ||
                          file.filename ||
                          "Unnamed file"}
                      </div>

                      <div className="text-xs text-gray-500 mt-1">
                        {file.type ||
                          file.mime_type ||
                          "Unknown type"}
                      </div>

                      {file.url && (
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-500 text-xs hover:underline mt-2 inline-block"
                        >
                          Open file
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ------------------------------------------------
              MONITOR
          ------------------------------------------------ */}

          {!loading && tab === "monitor" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

              <div className="border rounded p-4 h-80 overflow-auto bg-white">
                <div className="flex justify-between items-center sticky top-0 bg-white pb-2">
                  <h3 className="font-bold">
                    Live Message Feed
                  </h3>

                  <Pill color="bg-green-500">
                    LIVE
                  </Pill>
                </div>

                {liveMessages.length === 0 ? (
                  <div className="text-sm text-gray-400 py-6 text-center">
                    Waiting for live messages...
                  </div>
                ) : (
                  liveMessages.map((m, index) => (
                    <div
                      key={m.id || index}
                      className="border-b py-2 text-sm"
                    >
                      <strong>
                        {m.sender ||
                          m.sender_name ||
                          m.username ||
                          "User"}
                        :
                      </strong>{" "}
                      {m.content || m.message}

                      {m.timestamp && (
                        <div className="text-xs text-gray-400 mt-1">
                          {new Date(
                            m.timestamp
                          ).toLocaleTimeString()}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="border rounded p-4 bg-gray-50">

                <h3 className="font-bold mb-4">
                  System Monitor
                </h3>

                <div className="grid grid-cols-2 gap-3">

                  <div className="bg-white border rounded p-4">
                    <div className="text-xs text-gray-500">
                      Online Users
                    </div>

                    <div className="text-2xl font-bold text-green-600">
                      {Array.isArray(
                        monitor.online
                      )
                        ? monitor.online.length
                        : Number(
                            monitor.online || 0
                          )}
                    </div>
                  </div>

                  <div className="bg-white border rounded p-4">
                    <div className="text-xs text-gray-500">
                      Typing
                    </div>

                    <div className="text-2xl font-bold">
                      {Array.isArray(
                        monitor.typing
                      )
                        ? monitor.typing.length
                        : Number(
                            monitor.typing || 0
                          )}
                    </div>
                  </div>

                </div>

                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded">
                  <div className="font-semibold text-green-700">
                    System Health: OK
                  </div>

                  <div className="text-xs text-green-600 mt-1">
                    Connected to backend
                  </div>
                </div>
              </div>
            </div>
          )}

        </section>
      </main>
    </div>
  );
}
