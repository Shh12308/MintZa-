import React, { useEffect, useState, useRef } from "react";
import io from "socket.io-client";
import axios from "axios";

/*
  AdminDashboard.jsx
  - Full-page layout with sidebar tabs
  - Integrated: AdminWarningPanel, CallRecordings, CallRecordingCard
  - NEW: Content Management, Livestreams, Payouts, Notifications
  - Uses Tailwind classes for layout & styling
*/

const API_BASE = "https://your-backend.example.com"; // <- change to your backend
const BACKEND_URL = "https://your-backend.example.com"; // <- change to your backend
const socket = io(BACKEND_URL);

function useAdminAuth() {
  const [admin, setAdmin] = useState(null);
  useEffect(() => {
    async function fetchUser() {
      try {
        const active = JSON.parse(localStorage.getItem("activeAccount") || "null");
        if (active && active.email && active.email.endsWith("@mintza.xyz")) {
          setAdmin(active);
          return;
        }
        const res = await fetch(`${API_BASE}/user/me`, { credentials: "include" });
        if (!res.ok) { setAdmin(null); return; }
        const u = await res.json();
        if (u.email && u.email.endsWith("@mintza.xyz")) setAdmin(u);
        else setAdmin(null);
      } catch (e) {
        console.error("Auth check failed", e);
        setAdmin(null);
      }
    }
    fetchUser();
  }, []);
  return admin;
}

/* ----------------------------
   API placeholder helpers
   ---------------------------- */
async function apiGet(path) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    credentials: "include",
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
async function apiPost(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
    credentials: "include",
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
async function apiPut(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
    credentials: "include",
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
async function apiDelete(path) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    credentials: "include",
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

/* ----------------------------
   Sub-Components
   ---------------------------- */

// 1. AdminWarningPanel Component
function AdminWarningPanel({ onWarningSent }) {
  const [userId, setUserId] = useState("");
  const [reason, setReason] = useState("");
  const [warningType, setWarningType] = useState("message");
  const [loading, setLoading] = useState(false);

  const sendWarning = async () => {
    if (!userId || !reason) return alert("Fill user and reason");
    setLoading(true);
    try {
      await axios.post(`${API_BASE}/admin/warn`, { userId, reason, warningType }, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });
      alert("Warning issued");
      setUserId(""); 
      setReason("");
      if (onWarningSent) onWarningSent();
    } catch (e) {
      console.error(e);
      alert("Failed to issue warning");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 bg-gray-50 rounded border border-gray-200">
      <h3 className="font-semibold mb-3 text-gray-800">Issue Manual Warning</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">User ID</label>
          <input 
            className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500 outline-none" 
            placeholder="User ID" 
            value={userId} 
            onChange={e=>setUserId(e.target.value)} 
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Type</label>
          <select 
            className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500 outline-none" 
            value={warningType} 
            onChange={e=>setWarningType(e.target.value)}
          >
            <option value="message">Message</option>
            <option value="livestream">Livestream</option>
            <option value="post">Post</option>
            <option value="comment">Comment</option>
            <option value="video">Video</option>
          </select>
        </div>
      </div>
      <div className="mb-3">
        <label className="block text-xs font-medium text-gray-600 mb-1">Reason</label>
        <textarea 
          className="w-full p-2 border rounded focus:ring-2 focus:ring-blue-500 outline-none" 
          placeholder="Warning reason..." 
          value={reason} 
          onChange={e=>setReason(e.target.value)} 
          rows={2}
        />
      </div>
      <button 
        className="w-full px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded transition-colors" 
        onClick={sendWarning} 
        disabled={loading}
      >
        {loading ? "Sending..." : "Send Warning"}
      </button>
    </div>
  );
}

// 2. CallRecordingCard Component
function CallRecordingCard({ call }) {
  return (
    <div className="bg-gray-800 border border-gray-700 p-4 rounded-lg shadow-sm hover:border-gray-600 transition-colors">
      <div className="flex justify-between items-start mb-3">
        <p className="text-gray-400 text-xs font-mono">
          {call.chat_code}
        </p>
        <span className={`text-xs px-2 py-0.5 rounded uppercase font-bold ${call.call_type === 'video' ? 'bg-purple-500/20 text-purple-400' : 'bg-blue-500/20 text-blue-400'}`}>
          {call.call_type}
        </span>
      </div>

      {call.recording_thumbnail_url ? (
        <div className="relative w-full aspect-video bg-black rounded-md overflow-hidden mb-3">
           <img src={call.recording_thumbnail_url} alt="Thumbnail" className="w-full h-full object-cover opacity-80" />
           <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-full flex items-center justify-center">
                 <svg className="w-4 h-4 text-white fill-current ml-0.5" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
              </div>
           </div>
        </div>
      ) : (
        <div className="w-full aspect-video bg-gray-900 rounded-md mb-3 flex items-center justify-center text-gray-600 text-sm">
          No Thumbnail
        </div>
      )}

      <video controls className="w-full rounded bg-black">
        <source src={call.recording_url} />
        Your browser does not support the video tag.
      </video>

      <div className="mt-3 flex justify-between items-center">
        <p className="text-xs text-gray-500">
          {new Date(call.started_at).toLocaleString()}
        </p>
        <a 
          href={call.recording_url} 
          target="_blank" 
          rel="noreferrer" 
          className="text-xs text-blue-400 hover:text-blue-300 hover:underline"
        >
          Download
        </a>
      </div>
    </div>
  );
}

// 3. Helper UI Pills
function Pill({ children, color = "bg-blue-500" }) {
  return <span className={`text-xs px-2 py-1 rounded ${color} text-white`}>{children}</span>;
}

/* ----------------------------
   Main AdminDashboard
   ---------------------------- */
export default function AdminDashboard() {
  const admin = useAdminAuth();
  const [tab, setTab] = useState("users"); 
  
  // Data states
  const [users, setUsers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [reports, setReports] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [banAnalytics, setBanAnalytics] = useState({ reasons: {}, total: 0 });
  const [contentCreators, setContentCreators] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [settings, setSettings] = useState({});
  const [security, setSecurity] = useState({});
  const [files, setFiles] = useState([]);
  const [monitor, setMonitor] = useState({ online: [], typing: [] });
  const [recordings, setRecordings] = useState([]);
  
  // NEW: Additional Data States
  const [content, setContent] = useState([]); // For Videos, Music, Posts
  const [livestreams, setLivestreams] = useState([]); // Active streams
  const [payouts, setPayouts] = useState([]); // Financials

  const [loading, setLoading] = useState(false);
  const monitorSourceRef = useRef(null);
  
  // Live feeds
  const [liveMessages, setLiveMessages] = useState([]);
  const [liveMedia, setLiveMedia] = useState([]);
  const [liveRecordings, setLiveRecordings] = useState([]);

  useEffect(() => {
    socket.emit("identify", { token: localStorage.getItem("token") });
    socket.on("message_admin_feed", (m) => setLiveMessages(prev => [m, ...prev]));
    socket.on("media_admin_feed", (m) => setLiveMedia(prev => [m, ...prev]));
    socket.on("recording_admin_feed", (r) => setLiveRecordings(prev => [r, ...prev]));
    
    return () => {
      socket.off("message_admin_feed");
      socket.off("media_admin_feed");
      socket.off("recording_admin_feed");
    };
  }, []);

  useEffect(() => {
    (async () => {
      try {
        if (!admin) return;
        if (tab === "users") await loadUsers();
        if (tab === "messages") await loadMessages();
        if (tab === "reports") await loadReports();
        if (tab === "analytics") await loadAnalytics();
        if (tab === "bans") await loadBanAnalytics();
        if (tab === "creators") await loadContentCreators();
        if (tab === "admins") await loadAdmins();
        if (tab === "settings") await loadSettings();
        if (tab === "security") await loadSecurity();
        if (tab === "files") await loadFiles();
        if (tab === "recordings") await loadRecordings();
        if (tab === "content") await loadContent(); // NEW
        if (tab === "livestreams") await loadLivestreams(); // NEW
        if (tab === "payouts") await loadPayouts(); // NEW
        if (tab === "monitor") startMonitor();
      } catch (e) {
        console.error("Load tab data error", e);
      }
    })();

    return () => { if (tab === "monitor") stopMonitor(); };
  }, [tab, admin]);

  // --- Loaders ---
  async function loadUsers() {
    setLoading(true);
    try {
      const data = await apiGet("/api/admin/users");
      setUsers(data || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  }
  async function loadRecordings() {
    setLoading(true);
    try {
      const data = await apiGet("/api/admin/call-recordings");
      setRecordings(data.calls || []);
    } catch (e) { 
      console.error(e); 
      setRecordings([]); 
    }
    setLoading(false);
  }
  async function loadMessages() {
    setLoading(true);
    try { setMessages(await apiGet("/api/admin/messages?limit=100")); } 
    catch (e) { console.error(e); } finally { setLoading(false); }
  }
  async function loadReports() {
    setLoading(true);
    try { setReports(await apiGet("/api/admin/reports")); } 
    catch (e) { console.error(e); } finally { setLoading(false); }
  }
  async function loadAnalytics() {
    setLoading(true);
    try { setAnalytics(await apiGet("/api/admin/analytics")); } 
    catch (e) { console.error(e); } finally { setLoading(false); }
  }
  async function loadBanAnalytics() {
    setLoading(true);
    try { setBanAnalytics(await apiGet("/api/admin/bans/analytics")); } 
    catch (e) { console.error(e); } finally { setLoading(false); }
  }
  async function loadContentCreators() {
    setLoading(true);
    try { setContentCreators(await apiGet("/api/admin/content-creators")); } 
    catch (e) { console.error(e); } finally { setLoading(false); }
  }
  async function loadAdmins() {
    setLoading(true);
    try { setAdmins(await apiGet("/api/admin/admins")); } 
    catch (e) { console.error(e); } finally { setLoading(false); }
  }
  async function loadSettings() {
    setLoading(true);
    try { setSettings(await apiGet("/api/admin/settings")); } 
    catch (e) { console.error(e); } finally { setLoading(false); }
  }
  async function loadSecurity() {
    setLoading(true);
    try { setSecurity(await apiGet("/api/admin/security")); } 
    catch (e) { console.error(e); } finally { setLoading(false); }
  }
  async function loadFiles() {
    setLoading(true);
    try { setFiles(await apiGet("/api/admin/files")); } 
    catch (e) { console.error(e); } finally { setLoading(false); }
  }
  // NEW Loaders
  async function loadContent() {
    setLoading(true);
    try { setContent(await apiGet("/api/admin/content")); } 
    catch (e) { console.error(e); } finally { setLoading(false); }
  }
  async function loadLivestreams() {
    setLoading(true);
    try { setLivestreams(await apiGet("/api/admin/livestreams")); } 
    catch (e) { console.error(e); } finally { setLoading(false); }
  }
  async function loadPayouts() {
    setLoading(true);
    try { setPayouts(await apiGet("/api/admin/payouts")); } 
    catch (e) { console.error(e); } finally { setLoading(false); }
  }

  // --- Admin Actions ---
  async function banUser(userId, reason) {
    if (!window.confirm("Ban user?")) return;
    try {
      await apiPost(`/api/admin/users/${userId}/ban`, { reason });
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, banned: true } : u));
      alert("User banned");
    } catch (e) { alert("Ban failed"); console.error(e); }
  }
  async function unbanUser(userId) {
    try {
      await apiPost(`/api/admin/users/${userId}/unban`, {});
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, banned: false } : u));
      alert("User unbanned");
    } catch (e) { alert("Unban failed"); console.error(e); }
  }
  async function deleteUser(userId) {
    if (!window.confirm("Delete user permanently?")) return;
    try {
      await apiDelete(`/api/admin/users/${userId}`);
      setUsers(prev => prev.filter(u => u.id !== userId));
      alert("User deleted");
    } catch (e) { alert("Delete failed"); console.error(e); }
  }
  async function suspendUser(userId, reason = "violation") {
    if (!window.confirm("Suspend for 6 months?")) return;
    try {
      const data = await apiPost(`/api/admin/users/${userId}/suspend`, { reason });
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, banned: true, suspendUntil: data.suspendUntil, banType:"suspended" } : u));
      alert(`Suspended until ${new Date(data.suspendUntil).toLocaleDateString()}`);
    } catch (e) { alert("Suspend failed"); console.error(e); }
  }
  async function deviceBan(userId, reason = "severe violation") {
    if (!window.confirm("⚠️ Permanently ban device, email & phone?")) return;
    try {
      await apiPost(`/api/admin/users/${userId}/device-ban`, { reason });
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, banned: true, banType:"device" } : u));
      alert("Device permanently banned");
    } catch (e) { alert("Device ban failed"); console.error(e); }
  }
  async function unsuspendUser(userId) {
    if (!window.confirm("Remove suspension?")) return;
    try {
      await apiPost(`/api/admin/users/${userId}/unsuspend`, {});
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, banned:false, banType:"none", suspendUntil:null } : u));
      alert("User unsuspended");
    } catch (e) { alert("Failed to unsuspend"); console.error(e); }
  }
  async function deleteMessage(messageId) {
    if (!window.confirm("Delete this message?")) return;
    try {
      await apiDelete(`/api/admin/messages/${messageId}`);
      setMessages(prev => prev.filter(m => m.id !== messageId));
      alert("Message deleted");
    } catch (e) { alert("Delete failed"); console.error(e); }
  }
  async function resolveReport(reportId, action = "dismiss") {
    try {
      await apiPost(`/api/admin/reports/${reportId}/resolve`, { action });
      setReports(prev => prev.filter(r => r.id !== reportId));
      alert("Report resolved");
    } catch (e) { alert("Resolve failed"); console.error(e); }
  }
  async function toggleGlobalChat(enabled) {
    try {
      await apiPost("/api/admin/settings/global-chat", { enabled });
      setSettings(prev => ({ ...prev, globalChatEnabled: enabled }));
      alert("Updated");
    } catch (e) { alert("Failed"); console.error(e); }
  }
  async function removeFile(fileId) {
    if (!window.confirm("Delete file?")) return;
    try {
      await apiDelete(`/api/admin/files/${fileId}`);
      setFiles(prev => prev.filter(f => f.id !== fileId));
      alert("Deleted");
    } catch (e) { alert("Delete failed"); console.error(e); }
  }
  
  // NEW ACTIONS
  async function verifyUser(userId) {
    try {
      await apiPost(`/api/admin/users/${userId}/verify`, {});
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, verified: true } : u));
      alert("User Verified");
    } catch (e) { alert("Failed"); console.error(e); }
  }
  async function shadowBanUser(userId) {
    if (!window.confirm("Shadowban this user? Their content will be hidden from others.")) return;
    try {
      await apiPost(`/api/admin/users/${userId}/shadowban`, {});
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, shadowbanned: true } : u));
      alert("User Shadowbanned");
    } catch (e) { alert("Failed"); console.error(e); }
  }
  async function deleteContent(contentId) {
    if (!window.confirm("Delete this content?")) return;
    try {
      await apiDelete(`/api/admin/content/${contentId}`);
      setContent(prev => prev.filter(c => c.id !== contentId));
      alert("Content deleted");
    } catch (e) { alert("Failed"); console.error(e); }
  }
  async function featureContent(contentId) {
    try {
      await apiPost(`/api/admin/content/${contentId}/feature`, {});
      setContent(prev => prev.map(c => c.id === contentId ? { ...c, featured: true } : c));
      alert("Content Featured");
    } catch (e) { alert("Failed"); console.error(e); }
  }
  async function killStream(streamId) {
    if (!window.confirm("Force stop this livestream?")) return;
    try {
      await apiPost(`/api/admin/livestreams/${streamId}/kill`, {});
      setLivestreams(prev => prev.filter(s => s.id !== streamId));
      alert("Stream Terminated");
    } catch (e) { alert("Failed"); console.error(e); }
  }
  async function approvePayout(payoutId) {
    try {
      await apiPost(`/api/admin/payouts/${payoutId}/approve`, {});
      setPayouts(prev => prev.map(p => p.id === payoutId ? { ...p, status: "completed" } : p));
      alert("Payout Approved");
    } catch (e) { alert("Failed"); console.error(e); }
  }

  // --- Monitor ---
  function startMonitor() {
    stopMonitor();
    try {
      const src = new EventSource(`${API_BASE}/api/admin/monitor/stream?token=${localStorage.getItem("token")}`);
      src.onmessage = (ev) => {
        try {
          const payload = JSON.parse(ev.data);
          setMonitor(prev => ({ ...prev, ...payload }));
        } catch (e) { console.warn("monitor parse", e); }
      };
      src.onerror = (e) => { console.warn("monitor SSE error", e); src.close(); };
      monitorSourceRef.current = src;
    } catch (e) { console.error("SSE monitor start failed", e); }
  }
  function stopMonitor() {
    if (monitorSourceRef.current) {
      monitorSourceRef.current.close();
      monitorSourceRef.current = null;
    }
  }

  if (admin === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 text-white">
        <div className="text-center">
          <div className="text-xl mb-4">Checking Admin Privileges...</div>
          <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 p-4 sticky top-0 h-screen overflow-auto flex flex-col">
        <div className="mb-6">
          <div className="text-xl font-bold text-gray-800">MintZa Admin</div>
          <div className="text-sm text-gray-500 truncate">Signed in as <strong>{admin.email}</strong></div>
        </div>

        <nav className="space-y-1 flex-1">
          {[
            ["users", "Users"],
            ["content", "Content Media"], // NEW
            ["livestreams", "Livestreams"], // NEW
            ["messages", "Messages"],
            ["reports", "Reports & Moderation"],
            ["analytics", "Analytics"],
            ["bans", "Bans & Analytics"],
            ["recordings", "Call Recordings"],
            ["creators", "Content Creators"],
            ["payouts", "Payouts & Finance"], // NEW
            ["admins", "Admin & Roles"],
            ["settings", "System Settings"],
            ["security", "Security"],
            ["files", "Files & Media"],
            ["monitor", "Real-Time Monitor"]
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`w-full text-left px-3 py-2 rounded transition-colors ${tab === id ? "bg-yellow-400 text-black font-medium" : "text-gray-700 hover:bg-gray-50"}`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="pt-4 border-t border-gray-100 mt-auto">
          <button onClick={() => { localStorage.removeItem("token"); window.location.href = "/login"; }} className="w-full py-2 rounded bg-red-500 text-white hover:bg-red-600 transition">Sign out</button>
        </div>
      </aside>

      {/* Content area */}
      <main className="flex-1 p-6 overflow-auto">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-semibold text-gray-800">
            {tab === "users" && "Users"}
            {tab === "content" && "Content Media Management"}
            {tab === "livestreams" && "Livestreams"}
            {tab === "messages" && "Messages"}
            {tab === "reports" && "Reports & Moderation"}
            {tab === "analytics" && "Analytics"}
            {tab === "bans" && "Bans & Analytics"}
            {tab === "recordings" && "Call Recordings"}
            {tab === "creators" && "Content Creators"}
            {tab === "payouts" && "Payouts & Finance"}
            {tab === "admins" && "Admin & Roles"}
            {tab === "settings" && "System Settings"}
            {tab === "security" && "Security"}
            {tab === "files" && "Files & Media"}
            {tab === "monitor" && "Real-Time Monitor"}
          </h1>
        </header>

        <section className="bg-white rounded p-4 shadow min-h-[400px]">
          {loading && <div className="mb-4 text-sm text-gray-500 flex items-center gap-2"><div className="animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full"></div> Loading...</div>}

          {/* USERS TAB */}
          {tab === "users" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">User management</h2>
                  <p className="text-sm text-gray-500">Search, verify, ban, or manage user status.</p>
                </div>
                <button onClick={loadUsers} className="px-3 py-2 rounded bg-blue-600 text-white hover:bg-blue-700">Refresh</button>
              </div>
              <div className="overflow-auto max-h-[60vh]">
                <table className="w-full text-sm">
                  <thead className="text-left text-gray-600 bg-gray-50 sticky top-0">
                    <tr>
                      <th className="p-2">User</th>
                      <th className="p-2">Status</th>
                      <th className="p-2">Role</th>
                      <th className="p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.id} className="border-t hover:bg-gray-50">
                        <td className="p-2">
                          <div className="font-medium flex items-center gap-1">
                            {u.username}
                            {u.verified && <span className="text-blue-500">✔</span>}
                          </div>
                          <div className="text-xs text-gray-500">{u.email}</div>
                        </td>
                        <td className="p-2">
                          {u.banned ? <Pill color="bg-red-500">Banned</Pill> : 
                           u.shadowbanned ? <Pill color="bg-gray-800">Shadowban</Pill> : 
                           <Pill color="bg-green-500">Active</Pill>}
                        </td>
                        <td className="p-2">{u.role || "User"}</td>
                        <td className="p-2">
                          <div className="flex flex-wrap gap-1">
                            {!u.verified && <button onClick={() => verifyUser(u.id)} className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">Verify</button>}
                            {u.banned ? (
                              <button onClick={() => unbanUser(u.id)} className="px-2 py-1 bg-green-500 text-white rounded text-xs">Unban</button>
                            ) : (
                              <>
                                <button onClick={() => banUser(u.id, "Violation")} className="px-2 py-1 bg-red-500 text-white rounded text-xs">Ban</button>
                                <button onClick={() => shadowBanUser(u.id)} className="px-2 py-1 bg-gray-800 text-white rounded text-xs">Shadow</button>
                              </>
                            )}
                            <button onClick={() => deleteUser(u.id)} className="px-2 py-1 bg-red-200 text-red-800 rounded text-xs">Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {users.length === 0 && <tr><td colSpan="4" className="p-4 text-center text-gray-500">No users found</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* NEW: CONTENT TAB */}
          {tab === "content" && (
            <>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold">Manage Media Content (Videos, Music, Posts)</h2>
                <button onClick={loadContent} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {content.map(item => (
                  <div key={item.id} className="border rounded-lg overflow-hidden bg-gray-50">
                    {item.type === 'video' && <div className="w-full h-32 bg-gray-300 flex items-center justify-center text-gray-600">Video Thumbnail</div>}
                    {item.type === 'music' && <div className="w-full h-32 bg-gradient-to-br from-purple-400 to-blue-500 flex items-center justify-center text-white font-bold">♪ Audio Track</div>}
                    {item.type === 'post' && <div className="w-full h-32 bg-white p-2 text-xs text-gray-500 truncate">{item.caption}</div>}
                    
                    <div className="p-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className={`text-xs px-2 py-0.5 rounded ${item.type === 'video' ? 'bg-red-100 text-red-800' : item.type === 'music' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}`}>{item.type}</span>
                          <h3 className="font-bold mt-1">{item.title || 'Untitled'}</h3>
                          <p className="text-xs text-gray-500">by {item.author_name}</p>
                        </div>
                        <span className="text-xs text-gray-400">{item.views} views</span>
                      </div>
                      
                      <div className="mt-3 flex gap-2">
                        <button onClick={() => featureContent(item.id)} className="flex-1 py-1 bg-yellow-400 rounded text-xs font-medium">Feature</button>
                        <button onClick={() => deleteContent(item.id)} className="flex-1 py-1 bg-red-500 text-white rounded text-xs">Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
                {content.length === 0 && <div className="col-span-3 text-center p-8 text-gray-500">No content found</div>}
              </div>
            </>
          )}

          {/* NEW: LIVESTREAMS TAB */}
          {tab === "livestreams" && (
            <>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold">Active Livestreams</h2>
                <button onClick={loadLivestreams} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {livestreams.map(stream => (
                  <div key={stream.id} className="border rounded-lg overflow-hidden relative bg-black">
                    <div className="absolute top-2 left-2 flex items-center gap-2">
                      <span className="bg-red-600 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1">
                        <span className="w-2 h-2 bg-white rounded-full animate-pulse"></span> LIVE
                      </span>
                      <span className="bg-black/50 text-white text-xs px-2 py-1 rounded-full">{stream.viewers} watching</span>
                    </div>
                    <div className="w-full h-48 bg-gray-900 flex items-center justify-center">
                      {/* Placeholder for video stream snapshot */}
                      <span className="text-gray-500 text-xs">Stream Preview</span>
                    </div>
                    <div className="p-3 bg-white flex justify-between items-center">
                      <div>
                        <h3 className="font-bold">{stream.title}</h3>
                        <p className="text-xs text-gray-500">{stream.author_name}</p>
                      </div>
                      <button onClick={() => killStream(stream.id)} className="px-3 py-1 bg-red-600 text-white text-xs rounded">Kill Stream</button>
                    </div>
                  </div>
                ))}
                {livestreams.length === 0 && <div className="col-span-3 text-center p-8 text-gray-500">No active livestreams</div>}
              </div>
            </>
          )}

          {/* MESSAGES TAB */}
          {tab === "messages" && (
             <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">Messages</h2>
                  <p className="text-sm text-gray-500">Intercept and moderate direct messages.</p>
                </div>
                <button onClick={loadMessages} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
              </div>
              <div className="overflow-auto max-h-[60vh]">
                {messages.map(m => (
                  <div key={m.id} className="border p-3 rounded mb-2 hover:bg-gray-50">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-semibold">{m.sender_name} <span className="text-xs text-gray-500">→ {m.recipient_name}</span></div>
                        <div className="text-gray-700 mt-1" dangerouslySetInnerHTML={{__html: m.content}} />
                        <div className="text-xs text-gray-400 mt-1">{new Date(m.timestamp || m.createdAt).toLocaleString()}</div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => deleteMessage(m.id)} className="px-2 py-1 bg-red-500 text-white rounded text-xs">Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
                {messages.length === 0 && <div className="p-4 text-center text-gray-500">No messages</div>}
              </div>
            </>
          )}

          {/* REPORTS TAB */}
          {tab === "reports" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">Reports & Moderation Queue</h2>
                </div>
                <button onClick={loadReports} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
              </div>
              <div className="overflow-auto max-h-[60vh]">
                {reports.map(r => (
                  <div key={r.id} className="border p-3 rounded mb-2 bg-red-50 border-red-100">
                    <div className="flex justify-between">
                      <div>
                        <div className="text-sm font-semibold">Report by {r.reporter_name}</div>
                        <div className="text-xs text-red-600 font-medium">{r.reason}</div>
                        <div className="mt-2 text-gray-700 bg-white p-2 rounded border text-sm" dangerouslySetInnerHTML={{__html: r.target_content}} />
                      </div>
                      <div className="flex flex-col gap-2">
                        <button onClick={() => resolveReport(r.id, "remove")} className="px-2 py-1 bg-red-600 text-white rounded text-xs">Remove Content</button>
                        <button onClick={() => resolveReport(r.id, "dismiss")} className="px-2 py-1 bg-gray-200 rounded text-xs">Dismiss</button>
                      </div>
                    </div>
                  </div>
                ))}
                {reports.length === 0 && <div className="p-4 text-center text-gray-500">No pending reports</div>}
              </div>
            </>
          )}

          {/* ANALYTICS TAB */}
          {tab === "analytics" && (
            <>
              <div className="mb-4">
                <h2 className="text-lg font-semibold">Platform Analytics</h2>
              </div>
              <div className="grid grid-cols-4 gap-4 mb-6">
                <div className="p-4 border rounded-lg bg-blue-50">
                  <div className="text-sm text-blue-600">Total Users</div>
                  <div className="text-2xl font-bold">{analytics?.totalUsers ?? "—"}</div>
                </div>
                <div className="p-4 border rounded-lg bg-green-50">
                  <div className="text-sm text-green-600">Active Now</div>
                  <div className="text-2xl font-bold">{analytics?.activeNow ?? "—"}</div>
                </div>
                <div className="p-4 border rounded-lg bg-purple-50">
                  <div className="text-sm text-purple-600">Watch Time (hrs)</div>
                  <div className="text-2xl font-bold">{analytics?.watchTime ?? "—"}</div>
                </div>
                <div className="p-4 border rounded-lg bg-yellow-50">
                  <div className="text-sm text-yellow-600">Revenue</div>
                  <div className="text-2xl font-bold">${analytics?.revenue ?? "0.00"}</div>
                </div>
              </div>
              {/* Placeholder for charts */}
              <div className="grid grid-cols-2 gap-4">
                <div className="border p-4 rounded-lg min-h-[200px] bg-gray-50 flex items-center justify-center text-gray-400">
                  User Retention Graph (Placeholder)
                </div>
                <div className="border p-4 rounded-lg min-h-[200px] bg-gray-50 flex items-center justify-center text-gray-400">
                  Demographics Pie Chart (Placeholder)
                </div>
              </div>
            </>
          )}

          {/* BANS TAB */}
          {tab === "bans" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="border rounded p-4">
                <h3 className="text-md font-semibold mb-2">Total Bans: {banAnalytics.total}</h3>
                <div className="space-y-2">
                  {Object.entries(banAnalytics.reasons || {}).map(([reason, count]) => (
                    <div key={reason} className="flex justify-between text-sm">
                      <span>{reason}</span>
                      <span className="font-bold">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
              <AdminWarningPanel onWarningSent={loadBanAnalytics} />
            </div>
          )}

          {/* RECORDINGS TAB */}
          {tab === "recordings" && (
             <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">Call Recordings</h2>
                </div>
                <button onClick={loadRecordings} className="px-3 py-2 rounded bg-blue-600 text-white hover:bg-blue-700">Refresh</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {recordings.map((call) => (
                    <CallRecordingCard key={call.id} call={call} />
                  ))}
              </div>
              {recordings.length === 0 && <div className="p-4 text-center text-gray-500">No recordings found.</div>}
             </>
          )}

          {/* CREATORS TAB */}
          {tab === "creators" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">Content Creators & Musicians</h2>
                  <p className="text-sm text-gray-500">Manage partner status and earnings.</p>
                </div>
                <button onClick={loadContentCreators} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
              </div>
              <div className="overflow-auto max-h-[60vh]">
                <table className="w-full text-sm">
                  <thead className="text-left text-gray-600 bg-gray-50">
                    <tr><th className="p-2">Creator</th><th className="p-2">Type</th><th className="p-2">Earnings</th><th className="p-2">Actions</th></tr>
                  </thead>
                  <tbody>
                    {contentCreators.map(c => (
                      <tr key={c.id} className="border-t">
                        <td className="p-2">
                          <div className="font-medium">{c.username}</div>
                          <div className="text-xs text-gray-500">{c.email}</div>
                        </td>
                        <td className="p-2">
                          <Pill color={c.type === "musician" ? "bg-purple-500" : "bg-blue-500"}>{c.type}</Pill>
                        </td>
                        <td className="p-2">${c.totalEarnings?.toFixed(2)}</td>
                        <td className="p-2">
                          <div className="flex gap-1">
                             <button className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs">Partner</button>
                             <button onClick={() => banUser(c.id, "Fraud")} className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs">Ban</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* NEW: PAYOUTS TAB */}
          {tab === "payouts" && (
            <>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold">Pending Payouts</h2>
                <button onClick={loadPayouts} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
              </div>
              <div className="overflow-auto max-h-[60vh]">
                <table className="w-full text-sm bg-white">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="p-2 text-left">Creator</th>
                      <th className="p-2 text-left">Amount</th>
                      <th className="p-2 text-left">Method</th>
                      <th className="p-2 text-left">Status</th>
                      <th className="p-2 text-left">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payouts.map(p => (
                      <tr key={p.id} className="border-t hover:bg-gray-50">
                        <td className="p-2 font-medium">{p.creator_name}</td>
                        <td className="p-2 text-green-600 font-bold">${p.amount.toFixed(2)}</td>
                        <td className="p-2 text-xs">{p.method} ({p.account_details})</td>
                        <td className="p-2">
                          <span className={`px-2 py-1 text-xs rounded-full ${p.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                            {p.status}
                          </span>
                        </td>
                        <td className="p-2">
                          {p.status === 'pending' && (
                            <button onClick={() => approvePayout(p.id)} className="px-3 py-1 bg-green-600 text-white rounded text-xs">Approve</button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {payouts.length === 0 && <tr><td colSpan="5" className="text-center p-4 text-gray-500">No payouts pending</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ADMINS TAB */}
          {tab === "admins" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Admin & Roles</h2>
              </div>
              <div className="mb-4 p-3 border rounded bg-gray-50">
                <div className="flex gap-2">
                  <input id="adminInviteEmail" placeholder="admin@mintza.xyz" className="flex-1 p-2 border rounded" />
                  <select id="adminInviteRole" className="p-2 border rounded">
                    <option value="moderator">Moderator</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button onClick={() => {
                    const email = document.getElementById('adminInviteEmail').value;
                    const role = document.getElementById('adminInviteRole').value;
                    if(!email) return alert("Enter email");
                    inviteAdmin(email, role);
                  }} className="px-3 py-2 bg-blue-600 text-white rounded">Invite</button>
                </div>
              </div>
              <div className="overflow-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-gray-600 bg-gray-50">
                    <tr><th className="p-2">Email</th><th className="p-2">Role</th><th className="p-2">Actions</th></tr>
                  </thead>
                  <tbody>
                    {admins.map(a => (
                      <tr key={a.id} className="border-t">
                        <td className="p-2">{a.email}</td>
                        <td className="p-2">{a.role}</td>
                        <td className="p-2">
                          <button onClick={()=>revokeAdmin(a.id)} className="px-2 py-1 bg-red-500 text-white rounded text-xs">Revoke</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* SETTINGS TAB */}
          {tab === "settings" && (
            <>
              <div className="mb-4">
                <h2 className="text-lg font-semibold">System Settings</h2>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded">
                  <div><strong>Global Maintenance Mode</strong><div className="text-sm text-gray-500">Disable access for all non-admins</div></div>
                  <button onClick={()=>toggleGlobalChat(!settings.maintenance)} className={`px-4 py-2 rounded font-medium ${settings.maintenance ? 'bg-red-500 text-white' : 'bg-gray-200'}`}>
                    {settings.maintenance ? "Maintenance ON" : "System Active"}
                  </button>
                </div>
                
                <div className="border rounded p-4">
                  <h3 className="font-semibold mb-2">Platform Notification</h3>
                  <div className="flex gap-2">
                    <input id="announceText" placeholder="Enter global notification..." className="flex-1 p-2 border rounded" />
                    <button onClick={async ()=>{
                      const t = document.getElementById('announceText').value;
                      if (!t.trim()) return;
                      await apiPost("/api/admin/announce", { text: t });
                      alert("Notification sent!");
                      document.getElementById('announceText').value = "";
                    }} className="px-4 py-2 bg-yellow-500 rounded font-medium">Send</button>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* SECURITY TAB */}
          {tab === "security" && (
            <>
              <div className="mb-4">
                <h2 className="text-lg font-semibold">Security Controls</h2>
              </div>
              <div className="border p-4 rounded">
                <h3 className="font-semibold mb-2">IP Blocking</h3>
                <div className="flex gap-2 mb-2">
                  <input id="blockIpInput" placeholder="Enter IP address" className="flex-1 p-2 border rounded" />
                  <button onClick={async ()=>{
                    const ip = document.getElementById('blockIpInput').value;
                    if(!ip) return;
                    await apiPost("/api/admin/security/block-ip", { ip });
                    alert("IP Blocked");
                    loadSecurity();
                  }} className="px-3 py-2 bg-red-600 text-white rounded">Block IP</button>
                </div>
                <div className="text-sm text-gray-600">Current Blocks: {security.blockedIPs?.join(", ") || "None"}</div>
              </div>
            </>
          )}

          {/* FILES TAB */}
          {tab === "files" && (
            <>
              <div className="mb-4 flex justify-between">
                <h2 className="text-lg font-semibold">Files & Media Library</h2>
                <button onClick={loadFiles} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {files.map(f => (
                  <div key={f.id} className="border rounded overflow-hidden bg-gray-50">
                    <div className="w-full h-32 bg-gray-200 flex items-center justify-center">
                       {f.type?.startsWith("image") ? <img src={f.url} className="w-full h-full object-cover" alt="preview"/> : <span className="text-4xl text-gray-400">📄</span>}
                    </div>
                    <div className="p-2 flex justify-between items-center">
                       <span className="text-xs truncate w-24">{f.filename}</span>
                       <button onClick={()=>removeFile(f.id)} className="text-red-500 text-xs font-bold">DEL</button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* MONITOR TAB */}
          {tab === "monitor" && (
            <>
              <div className="mb-4">
                <h2 className="text-lg font-semibold">Real-Time Monitor</h2>
                <div className="mt-2">
                  <button onClick={startMonitor} className="px-3 py-2 mr-2 bg-green-500 text-white rounded">Start</button>
                  <button onClick={stopMonitor} className="px-3 py-2 bg-red-500 text-white rounded">Stop</button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                 <div className="border p-3 rounded max-h-96 overflow-y-auto">
                  <h3 className="font-semibold mb-2 sticky top-0 bg-white">Live Message Feed</h3>
                  {liveMessages.map((m, i) => (
                    <div key={i} className="p-2 bg-gray-100 my-1 rounded text-sm">
                      <div className="font-bold">{m.sender}</div>
                      <div>{m.content}</div>
                    </div>
                  ))}
                </div>

                <div className="border p-3 rounded max-h-96 overflow-y-auto">
                  <h3 className="font-semibold mb-2 sticky top-0 bg-white">Live Media Feed</h3>
                   {liveMedia.map((m, i) => (
                    <div key={i} className="p-2 bg-gray-100 my-1 rounded text-sm">
                      <div className="font-bold">{m.uploader}</div>
                      <a href={m.mediaUrl} className="text-blue-500 text-xs" target="_blank" rel="noreferrer">View Media</a>
                    </div>
                  ))}
                </div>
                
                <div className="border p-3 rounded max-h-96 overflow-y-auto">
                  <h3 className="font-semibold mb-2 sticky top-0 bg-white">Online Users ({monitor.online.length})</h3>
                  <ul className="text-sm">
                    {monitor.online.map(u => <li key={u.id} className="py-1 border-b border-dashed">{u.username}</li>)}
                  </ul>
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
