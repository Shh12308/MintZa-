import React, { useEffect, useState, useRef } from "react";
import io from "socket.io-client";
import axios from "axios";

/*
  AdminDashboard.jsx
  - full-page layout with sidebar tabs
  - Integrated: AdminWarningPanel, CallRecordings, CallRecordingCard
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
      // Using axios with API_BASE for consistency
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
        {loading ? "Sending Warning..." : "Send Warning"}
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
                 {/* Play icon placeholder */}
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
  const [recordings, setRecordings] = useState([]); // New State for Recordings
  
  const [loading, setLoading] = useState(false);
  const monitorSourceRef = useRef(null);

  // Warning state (if needed externally, though Panel manages its own)
  const [warningPanelOpen, setWarningPanelOpen] = useState(false);
  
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
        if (tab === "recordings") await loadRecordings(); // Added Recordings Load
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
      // Using standardized API path
      const data = await apiGet("/api/admin/call-recordings");
      setRecordings(data.calls || []);
    } catch (e) { 
      console.error(e); 
      setRecordings([]); 
    }
    setLoading(false);
  }
  // ... (Keep other loaders as provided in original code) ...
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
  async function removeCreatorLabel(userId, type) {
    if (!window.confirm(`Remove ${type} label from this user?`)) return;
    try {
      await apiPost(`/api/admin/content-creators/${userId}/remove-label`, { type });
      setContentCreators(prev => prev.map(c => c.id === userId ? { ...c, type: c.type === type ? "user" : c.type } : c));
      alert(`${type} label removed`);
    } catch (e) { alert("Failed to remove label"); console.error(e); }
  }
  async function banCreator(userId, reason) {
    if (!window.confirm("Ban this content creator?")) return;
    try {
      await apiPost(`/api/admin/users/${userId}/ban`, { reason });
      setContentCreators(prev => prev.filter(c => c.id !== userId));
      alert("Content creator banned");
    } catch (e) { alert("Ban failed"); console.error(e); }
  }
  async function inviteAdmin(email, role = "moderator") {
    try {
      await apiPost("/api/admin/admins/invite", { email, role });
      alert("Invite sent");
      loadAdmins();
    } catch (e) { alert("Invite failed"); console.error(e); }
  }
  async function revokeAdmin(adminId) {
    if (!window.confirm("Revoke admin?")) return;
    try {
      await apiDelete(`/api/admin/admins/${adminId}`);
      loadAdmins();
    } catch (e) { alert("Revoke failed"); console.error(e); }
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
        <div className="p-8 bg-gray-800 rounded-lg text-center max-w-lg">
          <h2 className="text-2xl font-bold mb-2">Access denied</h2>
          <p className="text-gray-300 mb-4">You must be signed in with a MintZa staff account to view this page.</p>
          <a href="/login" className="px-4 py-2 rounded bg-yellow-400 text-black font-semibold">Go to Login</a>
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
            ["messages", "Messages"],
            ["reports", "Reports & Moderation"],
            ["analytics", "Analytics"],
            ["bans", "Bans & Analytics"],
            ["recordings", "Call Recordings"], // NEW TAB
            ["creators", "Content Creators"],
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
            {tab === "messages" && "Messages"}
            {tab === "reports" && "Reports & Moderation"}
            {tab === "analytics" && "Analytics"}
            {tab === "bans" && "Bans & Analytics"}
            {tab === "recordings" && "Call Recordings"}
            {tab === "creators" && "Content Creators"}
            {tab === "admins" && "Admin & Roles"}
            {tab === "settings" && "System Settings"}
            {tab === "security" && "Security"}
            {tab === "files" && "Files & Media"}
            {tab === "monitor" && "Real-Time Monitor"}
          </h1>

          <div className="flex items-center gap-3">
            <Pill color="bg-green-500">Admin</Pill>
            <div className="text-sm text-gray-500">Live</div>
          </div>
        </header>

        <section className="bg-white rounded p-4 shadow min-h-[400px]">
          {loading && <div className="mb-4 text-sm text-gray-500 flex items-center gap-2"><div className="animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full"></div> Loading...</div>}

          {/* USERS TAB */}
          {tab === "users" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">User management</h2>
                  <p className="text-sm text-gray-500">Search, ban, edit or remove users.</p>
                </div>
                <button onClick={loadUsers} className="px-3 py-2 rounded bg-blue-600 text-white hover:bg-blue-700">Refresh</button>
              </div>
              <div className="mb-2">
                <input className="w-full p-2 border rounded" placeholder="Search by username or email..." onChange={(e)=>{
                  const q = e.target.value.toLowerCase();
                  if(!q) loadUsers();
                  else setUsers(prev => prev.filter(u => (u.username||"").toLowerCase().includes(q) || (u.email||"").toLowerCase().includes(q)));
                }} />
              </div>
              <div className="overflow-auto max-h-[60vh]">
                <table className="w-full text-sm">
                  <thead className="text-left text-gray-600 bg-gray-50">
                    <tr><th className="p-2">User</th><th className="p-2">Status</th><th className="p-2">Joined</th><th className="p-2">Actions</th></tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.id} className="border-t hover:bg-gray-50">
                        <td className="p-2">
                          <div className="font-medium">{u.username}</div>
                          <div className="text-xs text-gray-500">{u.email}</div>
                        </td>
                        <td className="p-2">
                          {u.banned ? <Pill color="bg-red-500">Banned</Pill> : <Pill color="bg-green-500">Active</Pill>}
                        </td>
                        <td className="p-2">{new Date(u.createdAt || u.joinedAt || Date.now()).toLocaleDateString()}</td>
                        <td className="p-2">
                          <div className="flex flex-col gap-1">
                            {!u.banned && (
                              <>
                                <button onClick={() => suspendUser(u.id)} className="px-2 py-1 bg-orange-500 text-white rounded text-xs">Suspend 6mo</button>
                                <button onClick={() => deviceBan(u.id)} className="px-2 py-1 bg-red-600 text-white rounded text-xs">Device Ban</button>
                              </>
                            )}
                            {u.banned && u.banType === "suspended" && (
                              <button onClick={() => unsuspendUser(u.id)} className="px-2 py-1 bg-green-500 rounded text-xs">Unsuspend</button>
                            )}
                            {u.banned && u.banType !== "device" && (
                              <button onClick={() => deviceBan(u.id)} className="px-2 py-1 bg-red-600 text-white rounded text-xs">Device Ban</button>
                            )}
                            <button onClick={() => deleteUser(u.id)} className="px-2 py-1 bg-gray-200 rounded text-xs">Delete</button>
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

          {/* MESSAGES TAB */}
          {tab === "messages" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">Messages</h2>
                  <p className="text-sm text-gray-500">Search and moderate messages.</p>
                </div>
                <button onClick={loadMessages} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
              </div>
              <div className="overflow-auto max-h-[60vh]">
                {messages.map(m => (
                  <div key={m.id} className="border p-3 rounded mb-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-semibold">{m.sender_name} <span className="text-xs text-gray-500">({m.sender_id})</span></div>
                        <div className="text-gray-700" dangerouslySetInnerHTML={{__html: m.content}} />
                        <div className="text-xs text-gray-400">{new Date(m.timestamp || m.createdAt).toLocaleString()}</div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <button onClick={() => deleteMessage(m.id)} className="px-2 py-1 bg-red-500 text-white rounded">Delete</button>
                        <button onClick={() => { navigator.clipboard?.writeText((m.content||"").replace(/<[^>]+>/g, "")); alert('Copied'); }} className="px-2 py-1 bg-gray-200 rounded">Copy</button>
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
                  <h2 className="text-lg font-semibold">Reports & Moderation</h2>
                  <p className="text-sm text-gray-500">Review flagged items and take action.</p>
                </div>
                <button onClick={loadReports} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
              </div>
              <div className="overflow-auto max-h-[60vh]">
                {reports.map(r => (
                  <div key={r.id} className="border p-3 rounded mb-2">
                    <div className="flex justify-between">
                      <div>
                        <div className="text-sm font-semibold">Report by {r.reporter_name} on {r.target_type}</div>
                        <div className="text-xs text-gray-600">{r.reason}</div>
                        <div className="mt-2 text-gray-700" dangerouslySetInnerHTML={{__html: r.target_content}} />
                      </div>
                      <div className="flex flex-col gap-2">
                        <button onClick={() => resolveReport(r.id, "remove")} className="px-2 py-1 bg-red-500 text-white rounded">Remove</button>
                        <button onClick={() => resolveReport(r.id, "dismiss")} className="px-2 py-1 bg-gray-200 rounded">Dismiss</button>
                        <button onClick={() => { alert(JSON.stringify(r, null, 2)); }} className="px-2 py-1 bg-yellow-400 rounded">Details</button>
                      </div>
                    </div>
                  </div>
                ))}
                {reports.length === 0 && <div className="p-4 text-center text-gray-500">No reports</div>}
              </div>
            </>
          )}

          {/* ANALYTICS TAB */}
          {tab === "analytics" && (
            <>
              <div className="mb-4">
                <h2 className="text-lg font-semibold">Platform Analytics</h2>
                <p className="text-sm text-gray-500">Quick overview of platform metrics.</p>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 border rounded">
                  <div className="text-sm text-gray-500">Total users</div>
                  <div className="text-2xl font-bold">{analytics?.totalUsers ?? "—"}</div>
                </div>
                <div className="p-4 border rounded">
                  <div className="text-sm text-gray-500">Active today</div>
                  <div className="text-2xl font-bold">{analytics?.activeToday ?? "—"}</div>
                </div>
                <div className="p-4 border rounded">
                  <div className="text-sm text-gray-500">Messages / day</div>
                  <div className="text-2xl font-bold">{analytics?.messagesPerDay ?? "—"}</div>
                </div>
              </div>
              <div className="mt-6">
                <h3 className="text-md font-semibold mb-2">Detailed metrics</h3>
                <pre className="p-3 bg-gray-50 rounded text-sm text-gray-700">{JSON.stringify(analytics, null, 2)}</pre>
              </div>
            </>
          )}

          {/* BANS TAB */}
          {tab === "bans" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">Bans & Analytics</h2>
                  <p className="text-sm text-gray-500">View ban statistics and issue warnings.</p>
                </div>
                <button onClick={loadBanAnalytics} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Statistics Section */}
                <div className="border rounded p-4">
                  <h3 className="text-md font-semibold mb-2">Total Bans: {banAnalytics.total}</h3>
                  <div className="mt-4 space-y-3">
                    {Object.entries(banAnalytics.reasons || {}).map(([reason, count]) => {
                      const percentage = banAnalytics.total > 0 ? (count / banAnalytics.total) * 100 : 0;
                      return (
                        <div key={reason} className="flex items-center">
                          <div className="w-32 text-sm truncate" title={reason}>{reason}</div>
                          <div className="flex-1 bg-gray-200 rounded-full h-4 relative overflow-hidden">
                            <div className="bg-red-500 h-4 rounded-full" style={{ width: `${percentage}%` }}></div>
                          </div>
                          <div className="ml-2 text-sm text-gray-600 w-12 text-right">{count}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Warning Panel Section */}
                <div>
                   <AdminWarningPanel onWarningSent={() => {/* Optional: Refresh analytics logic here */}} />
                </div>
              </div>
            </>
          )}

          {/* CALL RECORDINGS TAB */}
          {tab === "recordings" && (
             <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">Call Recordings</h2>
                  <p className="text-sm text-gray-500">View and manage stored call recordings.</p>
                </div>
                <button onClick={loadRecordings} className="px-3 py-2 rounded bg-blue-600 text-white hover:bg-blue-700">Refresh</button>
              </div>

              {recordings.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {recordings.map((call) => (
                    <CallRecordingCard key={call.id} call={call} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                  <p>No recordings found.</p>
                </div>
              )}
             </>
          )}

          {/* CREATORS TAB */}
          {tab === "creators" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">Content Creators & Musicians</h2>
                  <p className="text-sm text-gray-500">Manage content creators and view earnings.</p>
                </div>
                <button onClick={loadContentCreators} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
              </div>
              <div className="overflow-auto max-h-[60vh]">
                <table className="w-full text-sm">
                  <thead className="text-left text-gray-600">
                    <tr><th className="p-2">Creator</th><th className="p-2">Type</th><th className="p-2">Earnings (Month)</th><th className="p-2">Total Earnings</th><th className="p-2">Actions</th></tr>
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
                        <td className="p-2">${c.monthlyEarnings?.toFixed(2) || "0.00"}</td>
                        <td className="p-2">${c.totalEarnings?.toFixed(2) || "0.00"}</td>
                        <td className="p-2">
                          <div className="flex flex-col gap-1">
                            <button onClick={() => removeCreatorLabel(c.id, c.type)} className="px-2 py-1 bg-orange-500 text-white rounded">Remove {c.type} Label</button>
                            <button onClick={() => banCreator(c.id, "Violation of content creator policy")} className="px-2 py-1 bg-red-500 text-white rounded">Ban Account</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {contentCreators.length === 0 && <tr><td colSpan="5" className="p-4 text-center text-gray-500">No content creators found</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ADMINS TAB */}
          {tab === "admins" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">Admin & Roles</h2>
                  <p className="text-sm text-gray-500">Invite or revoke admin access.</p>
                </div>
                <button onClick={loadAdmins} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
              </div>
              <div className="mb-4 p-3 border rounded bg-gray-50">
                <div className="flex gap-2">
                  <input id="adminInviteEmail" placeholder="admin@mintza.xyz" className="flex-1 p-2 border rounded" />
                  <select id="adminInviteRole" className="p-2 border rounded">
                    <option value="moderator">Moderator</option>
                    <option value="admin">Admin</option>
                    <option value="owner">Owner</option>
                  </select>
                  <button onClick={() => {
                    const email = document.getElementById('adminInviteEmail').value;
                    const role = document.getElementById('adminInviteRole').value;
                    if(!email) return alert("Enter email");
                    inviteAdmin(email, role);
                    document.getElementById('adminInviteEmail').value = "";
                  }} className="px-3 py-2 bg-blue-600 text-white rounded">Invite</button>
                </div>
              </div>
              <div className="overflow-auto max-h-[50vh]">
                <table className="w-full text-sm">
                  <thead className="text-left text-gray-600">
                    <tr><th className="p-2">Email</th><th className="p-2">Role</th><th className="p-2">Actions</th></tr>
                  </thead>
                  <tbody>
                    {admins.map(a => (
                      <tr key={a.id} className="border-t">
                        <td className="p-2">{a.email}</td>
                        <td className="p-2">{a.role}</td>
                        <td className="p-2">
                          <button onClick={()=>revokeAdmin(a.id)} className="px-2 py-1 bg-red-500 text-white rounded">Revoke</button>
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
                <p className="text-sm text-gray-500">Toggle features and platform-level settings.</p>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div><strong>Global chat</strong><div className="text-sm text-gray-500">Turn on/off chat for entire platform</div></div>
                  <div>
                    <button onClick={()=>toggleGlobalChat(!settings.globalChatEnabled)} className="px-3 py-2 rounded bg-yellow-400">Toggle</button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div><strong>Allow signups</strong><div className="text-sm text-gray-500">Disable new signups temporarily</div></div>
                  <div><button onClick={async ()=>{ await apiPost("/api/admin/settings/signups/toggle",{}); loadSettings(); }} className="px-3 py-2 rounded bg-blue-600 text-white">Toggle</button></div>
                </div>
                <div>
                  <h3 className="font-semibold">Announcements</h3>
                  <div className="flex gap-2 mt-2">
                    <input id="announceText" placeholder="Announcement text" className="flex-1 p-2 border rounded" />
                    <button onClick={async ()=>{
                      const t = document.getElementById('announceText').value;
                      if (!t.trim()) return alert("Enter announcement");
                      await apiPost("/api/admin/announce", { text: t });
                      alert("Announcement sent");
                      document.getElementById('announceText').value = "";
                    }} className="px-3 py-2 bg-yellow-400 rounded">Send</button>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* SECURITY TAB */}
          {tab === "security" && (
            <>
              <div className="mb-4">
                <h2 className="text-lg font-semibold">Security</h2>
                <p className="text-sm text-gray-500">IP/Country blocks, rate limits and logs.</p>
              </div>
              <div className="border p-3 rounded">
                <div className="mb-2">Blocked IPs: <span className="text-sm text-gray-600">{(security.blockedIPs||[]).join(", ") || "none"}</span></div>
                <div className="flex gap-2">
                  <input id="blockIpInput" placeholder="1.2.3.4" className="p-2 border rounded" />
                  <button onClick={async ()=>{
                    const ip = document.getElementById('blockIpInput').value;
                    if(!ip) return alert("Enter IP");
                    await apiPost("/api/admin/security/block-ip", { ip });
                    alert("Blocked");
                    document.getElementById('blockIpInput').value = "";
                    loadSecurity();
                  }} className="px-3 py-2 bg-red-500 text-white rounded">Block IP</button>
                </div>
              </div>
            </>
          )}

          {/* FILES TAB */}
          {tab === "files" && (
            <>
              <div className="mb-4 flex justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Files & Media</h2>
                  <p className="text-sm text-gray-500">Browse uploaded media and remove if needed.</p>
                </div>
                <button onClick={loadFiles} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
              </div>
              <div className="grid grid-cols-4 gap-4">
                {files.map(f => (
                  <div key={f.id} className="border rounded overflow-hidden">
                    <div className="p-2">
                      {f.type && f.type.startsWith("image") ? <img src={f.url} alt="" className="w-full h-40 object-cover" /> : <video src={f.url} controls className="w-full h-40 object-cover"/>}
                    </div>
                    <div className="p-2 flex justify-between bg-gray-50">
                      <div className="text-xs text-gray-600 truncate max-w-[120px]">{f.uploader_name}</div>
                      <div><button onClick={()=>removeFile(f.id)} className="text-red-500 text-sm hover:text-red-700">Delete</button></div>
                    </div>
                  </div>
                ))}
                {files.length === 0 && <div className="p-4 text-gray-500 col-span-4">No files</div>}
              </div>
            </>
          )}

          {/* MONITOR TAB */}
          {tab === "monitor" && (
            <>
              <div className="mb-4">
                <h2 className="text-lg font-semibold">Real-Time Monitor</h2>
                <p className="text-sm text-gray-500">Watch live online users and typing events.</p>
                <div className="mt-2">
                  <button onClick={startMonitor} className="px-3 py-2 mr-2 bg-green-500 text-white rounded">Start</button>
                  <button onClick={stopMonitor} className="px-3 py-2 bg-red-500 text-white rounded">Stop</button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="border p-3 rounded">
                  <h3 className="font-semibold mb-2">Online users</h3>
                  <ul className="text-sm max-h-48 overflow-y-auto">
                    {monitor.online.map(u => <li key={u.id} className="py-1">{u.username} <span className="text-xs text-gray-400">({u.ip})</span></li>)}
                    {monitor.online.length === 0 && <li className="text-gray-500">No users online</li>}
                  </ul>
                </div>
                <div className="border p-3 rounded">
                  <h3 className="font-semibold mb-2">Typing events</h3>
                  <ul className="text-sm max-h-48 overflow-y-auto">
                    {monitor.typing.map(t => <li key={t.id} className="py-1">{t.username} typing in {t.chatId}</li>)}
                    {monitor.typing.length === 0 && <li className="text-gray-500">No typing activity</li>}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                 <div className="border p-3 rounded max-h-96 overflow-y-auto">
                  <h3 className="font-semibold mb-2">Live Message Feed</h3>
                  {liveMessages.map((m, i) => (
                    <div key={i} className="p-2 bg-gray-100 my-1 rounded text-sm">
                      <div><strong>Chat:</strong> {m.chatId}</div>
                      <div><strong>From:</strong> {m.sender}</div>
                      <div>{m.content}</div>
                      <div className="text-xs text-gray-400">{new Date(m.timestamp).toLocaleString()}</div>
                    </div>
                  ))}
                  {liveMessages.length === 0 && <div className="text-gray-500 text-sm">No recent messages</div>}
                </div>

                <div className="border p-3 rounded max-h-96 overflow-y-auto">
                  <h3 className="font-semibold mb-2">Live Media Feed</h3>
                  {liveMedia.map((m, i) => (
                    <div key={i} className="p-2 bg-gray-100 my-1 rounded text-sm">
                      <div><strong>Chat:</strong> {m.chatId}</div>
                      <div><strong>Uploader:</strong> {m.uploader}</div>
                      <a href={`${BACKEND_URL}${m.mediaUrl}`} target="_blank" rel="noreferrer" className="text-blue-500">Open</a>
                      <div className="text-xs text-gray-400">{new Date(m.timestamp).toLocaleString()}</div>
                    </div>
                  ))}
                  {liveMedia.length === 0 && <div className="text-gray-500 text-sm">No recent media</div>}
                </div>

                <div className="border p-3 rounded max-h-96 overflow-y-auto">
                  <h3 className="font-semibold mb-2">Live Recordings Feed</h3>
                  {liveRecordings.map((r, i) => (
                    <div key={i} className="p-2 bg-gray-100 my-1 rounded text-sm">
                      <div><strong>Chat:</strong> {r.chatId}</div>
                      <div><strong>Uploader:</strong> {r.uploader}</div>
                      <a href={`${BACKEND_URL}${r.url}`} target="_blank" rel="noreferrer" className="text-blue-500">Download Recording</a>
                      <div className="text-xs text-gray-400">{new Date(r.timestamp).toLocaleString()}</div>
                    </div>
                  ))}
                  {liveRecordings.length === 0 && <div className="text-gray-500 text-sm">No recent recordings</div>}
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
