// src/pages/AdminDashboard.jsx
import React, { useEffect, useState, useRef } from "react";
import io from "socket.io-client";
import axios from "axios";

/*
  AdminDashboard.jsx
  - full-page layout with sidebar tabs (Users, Messages, Reports, Analytics, Bans & Analytics,
    Content Creators, Admin & Roles, System Settings, Security, Files & Media, Real-Time Monitor)
  - admin-only gate: checks logged-in user email endsWith('@mintza.xyz')
  - placeholder API functions (replace API_BASE endpoints with your backend)
  - uses Tailwind classes for layout & quick styling
*/

const API_BASE = "https://your-backend.example.com"; // <- change to your backend
const BACKEND_URL = "https://your-backend.example.com"; // <- change to your backend
const socket = io(BACKEND_URL);

function useAdminAuth() {
  // Basic admin guard: expects localStorage.activeAccount or /user/me endpoint
  const [admin, setAdmin] = useState(null);
  useEffect(() => {
    async function fetchUser() {
      try {
        // Try to read local activeAccount first
        const active = JSON.parse(localStorage.getItem("activeAccount") || "null");
        if (active && active.email && active.email.endsWith("@mintza.xyz")) {
          setAdmin(active);
          return;
        }
        // Fallback: call API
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
   Replace with real endpoints & error handling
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
   Helper small UI bits
   ---------------------------- */
function Pill({ children, color = "bg-blue-500" }) {
  return <span className={`text-xs px-2 py-1 rounded ${color} text-white`}>{children}</span>;
}

/* ----------------------------
   Main AdminDashboard
   ---------------------------- */
export default function AdminDashboard() {
  const admin = useAdminAuth();
  const [tab, setTab] = useState("users"); // default tab
  // Data states for tabs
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
  const [loading, setLoading] = useState(false);
  const monitorSourceRef = useRef(null);
  
  // Warning panel state
  const [warningUserId, setWarningUserId] = useState("");
  const [warningReason, setWarningReason] = useState("");
  const [warningType, setWarningType] = useState("message");
  const [warningLoading, setWarningLoading] = useState(false);
  
  // Real-time messages state
  const [liveMessages, setLiveMessages] = useState([]);
  const [liveMedia, setLiveMedia] = useState([]);
  const [liveRecordings, setLiveRecordings] = useState([]);

  useEffect(() => {
    // Initialize socket for real-time monitoring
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
    // When tab changes, fetch needed data lazily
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
        if (tab === "monitor") startMonitor();
      } catch (e) {
        console.error("Load tab data error", e);
      }
    })();

    return () => { if (tab === "monitor") stopMonitor(); };
  }, [tab, admin]);

  // -------------------------
  // Loaders
  // -------------------------
  async function loadUsers() {
    setLoading(true);
    try {
      const data = await apiGet("/api/admin/users");
      setUsers(data || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  }
  async function loadMessages() {
    setLoading(true);
    try {
      const data = await apiGet("/api/admin/messages?limit=100");
      setMessages(data || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  }
  async function loadReports() {
    setLoading(true);
    try {
      const data = await apiGet("/api/admin/reports");
      setReports(data || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  }
  async function loadAnalytics() {
    setLoading(true);
    try {
      const data = await apiGet("/api/admin/analytics");
      setAnalytics(data || {});
    } catch (e) { console.error(e); }
    setLoading(false);
  }
  async function loadBanAnalytics() {
    setLoading(true);
    try {
      const data = await apiGet("/api/admin/bans/analytics");
      setBanAnalytics(data || { reasons: {}, total: 0 });
    } catch (e) { console.error(e); }
    setLoading(false);
  }
  async function loadContentCreators() {
    setLoading(true);
    try {
      const data = await apiGet("/api/admin/content-creators");
      setContentCreators(data || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  }
  async function loadAdmins() {
    setLoading(true);
    try {
      const data = await apiGet("/api/admin/admins");
      setAdmins(data || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  }
  async function loadSettings() {
    setLoading(true);
    try {
      const data = await apiGet("/api/admin/settings");
      setSettings(data || {});
    } catch (e) { console.error(e); }
    setLoading(false);
  }
  async function loadSecurity() {
    setLoading(true);
    try {
      const data = await apiGet("/api/admin/security");
      setSecurity(data || {});
    } catch (e) { console.error(e); }
    setLoading(false);
  }
  async function loadFiles() {
    setLoading(true);
    try {
      const data = await apiGet("/api/admin/files");
      setFiles(data || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  }

  // -------------------------
  // Admin actions (examples)
  // -------------------------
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

  // ---- Moderation: Warnings, Suspension & Device Ban ----
  async function suspendUser(userId, reason = "violation") {
    if (!window.confirm("Suspend for 6 months?")) return;
    try {
      const data = await apiPost(`/api/admin/users/${userId}/suspend`, { reason });
      setUsers(prev =>
        prev.map(u => u.id === userId ? { ...u, banned: true, suspendUntil: data.suspendUntil, banType:"suspended" } : u)
      );
      alert(`Suspended until ${new Date(data.suspendUntil).toLocaleDateString()}`);
    } catch (e) {
      alert("Suspend failed");
      console.error(e);
    }
  }

  async function deviceBan(userId, reason = "severe violation") {
    if (!window.confirm("⚠️ Permanently ban device, email & phone?")) return;
    try {
      await apiPost(`/api/admin/users/${userId}/device-ban`, { reason });
      setUsers(prev =>
        prev.map(u => u.id === userId ? { ...u, banned: true, banType:"device" } : u)
      );
      alert("Device permanently banned");
    } catch (e) {
      alert("Device ban failed");
      console.error(e);
    }
  }

  async function unsuspendUser(userId) {
    if (!window.confirm("Remove suspension?")) return;
    try {
      await apiPost(`/api/admin/users/${userId}/unsuspend`, {});
      setUsers(prev =>
        prev.map(u => u.id === userId ? { ...u, banned:false, banType:"none", suspendUntil:null } : u)
      );
      alert("User unsuspended");
    } catch (e) {
      alert("Failed to unsuspend");
      console.error(e);
    }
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

  // -------------------------
  // Content Creator actions
  // -------------------------
  async function removeCreatorLabel(userId, type) {
    if (!window.confirm(`Remove ${type} label from this user?`)) return;
    try {
      await apiPost(`/api/admin/content-creators/${userId}/remove-label`, { type });
      setContentCreators(prev => 
        prev.map(c => c.id === userId ? { ...c, type: c.type === type ? "user" : c.type } : c)
      );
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

  // -------------------------
  // Warning panel actions
  // -------------------------
  const sendWarning = async () => {
    if (!warningUserId || !warningReason) return alert("Fill user and reason");
    setWarningLoading(true);
    try {
      await apiPost("/api/admin/warn", { 
        userId: warningUserId, 
        reason: warningReason, 
        warningType 
      });
      alert("Warning issued");
      setWarningUserId(""); 
      setWarningReason("");
    } catch (e) {
      console.error(e);
      alert("Failed to issue warning");
    } finally {
      setWarningLoading(false);
    }
  };

  // -------------------------
  // Admins & Roles actions
  // -------------------------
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

  // -------------------------
  // Real-time monitor (example SSE)
  // -------------------------
  function startMonitor() {
    stopMonitor();
    // Use SSE from your backend: /api/admin/monitor/stream
    try {
      const src = new EventSource(`${API_BASE}/api/admin/monitor/stream?token=${localStorage.getItem("token")}`);
      src.onmessage = (ev) => {
        try {
          const payload = JSON.parse(ev.data);
          // payload: { online: [], typing: [], events: [...] }
          setMonitor(prev => ({ ...prev, ...payload }));
        } catch (e) { console.warn("monitor parse", e); }
      };
      src.onerror = (e) => { console.warn("monitor SSE error", e); src.close(); };
      monitorSourceRef.current = src;
    } catch (e) {
      console.error("SSE monitor start failed", e);
    }
  }
  function stopMonitor() {
    if (monitorSourceRef.current) {
      monitorSourceRef.current.close();
      monitorSourceRef.current = null;
    }
  }

  // -------------------------
  // If not admin, show access denied
  // -------------------------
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

  /* -------------------------
     Main layout
     ------------------------- */
  return (
    <div className="min-h-screen flex bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 p-4 sticky top-0 h-screen overflow-auto">
        <div className="mb-6">
          <div className="text-xl font-bold text-gray-800">MintZa Admin</div>
          <div className="text-sm text-gray-500">Signed in as <strong>{admin.email}</strong></div>
        </div>

        <nav className="space-y-1">
          {[
            ["users", "Users"],
            ["messages", "Messages"],
            ["reports", "Reports & Moderation"],
            ["analytics", "Analytics"],
            ["bans", "Bans & Analytics"],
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
              className={`w-full text-left px-3 py-2 rounded ${tab === id ? "bg-yellow-400 text-black" : "text-gray-700 hover:bg-gray-50"}`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="mt-6">
          <button onClick={() => { localStorage.removeItem("token"); window.location.href = "/login"; }} className="w-full py-2 rounded bg-red-500 text-white">Sign out</button>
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

        <section className="bg-white rounded p-4 shadow">
          {loading && <div className="mb-4 text-sm text-gray-500">Loading...</div>}

          {/* USERS */}
          {tab === "users" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">User management</h2>
                  <p className="text-sm text-gray-500">Search, ban, edit or remove users.</p>
                </div>
                <div>
                  <button onClick={loadUsers} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
                </div>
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
                  <thead className="text-left text-gray-600">
                    <tr><th className="p-2">User</th><th className="p-2">Status</th><th className="p-2">Joined</th><th className="p-2">Actions</th></tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.id} className="border-t">
                        <td className="p-2">
                          <div className="font-medium">{u.username}</div>
                          <div className="text-xs text-gray-500">{u.email}</div>
                        </td>
                        <td className="p-2">
                          {u.banned ? <Pill color="bg-red-500">Banned</Pill> : <Pill color="bg-green-500">Active</Pill>}
                        </td>
                        <td className="p-2">{new Date(u.createdAt || u.joinedAt || Date.now()).toLocaleDateString()}</td>
                        <td className="p-2">
                          <div className="flex gap-2">
  <div className="flex flex-col gap-1">
    {!u.banned && (
      <>
        <button onClick={() => suspendUser(u.id)} className="px-2 py-1 bg-orange-500 text-white rounded">Suspend 6mo</button>
        <button onClick={() => deviceBan(u.id)} className="px-2 py-1 bg-red-600 text-white rounded">Device Ban</button>
      </>
    )}

    {u.banned && u.banType === "suspended" && (
      <button onClick={() => unsuspendUser(u.id)} className="px-2 py-1 bg-green-500 rounded">Unsuspend</button>
    )}

    {u.banned && u.banType !== "device" && (
      <button onClick={() => deviceBan(u.id)} className="px-2 py-1 bg-red-600 text-white rounded">Device Ban</button>
    )}

    <button onClick={() => deleteUser(u.id)} className="px-2 py-1 bg-gray-200 rounded">Delete</button>
  </div>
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

          {/* MESSAGES */}
          {tab === "messages" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">Messages</h2>
                  <p className="text-sm text-gray-500">Search and moderate messages.</p>
                </div>
                <div>
                  <button onClick={loadMessages} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
                </div>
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

          {/* REPORTS */}
          {tab === "reports" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">Reports & Moderation</h2>
                  <p className="text-sm text-gray-500">Review flagged items and take action.</p>
                </div>
                <div>
                  <button onClick={loadReports} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
                </div>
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

          {/* ANALYTICS */}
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

          {/* BANS & ANALYTICS */}
          {tab === "bans" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">Bans & Analytics</h2>
                  <p className="text-sm text-gray-500">View ban statistics and reasons.</p>
                </div>
                <div>
                  <button onClick={loadBanAnalytics} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
                </div>
              </div>

              <div className="mb-6">
                <div className="p-4 border rounded">
                  <h3 className="text-md font-semibold mb-2">Total Bans: {banAnalytics.total}</h3>
                  <div className="mt-4">
                    <h4 className="text-sm font-medium mb-2">Ban Reasons</h4>
                    <div className="space-y-2">
                      {Object.entries(banAnalytics.reasons || {}).map(([reason, count]) => {
                        const percentage = banAnalytics.total > 0 ? (count / banAnalytics.total) * 100 : 0;
                        return (
                          <div key={reason} className="flex items-center">
                            <div className="w-32 text-sm">{reason}</div>
                            <div className="flex-1 bg-gray-200 rounded-full h-6 relative">
                              <div 
                                className="bg-red-500 h-6 rounded-full flex items-center justify-end pr-2" 
                                style={{ width: `${percentage}%` }}
                              >
                                <span className="text-xs text-white font-medium">{count}</span>
                              </div>
                            </div>
                            <div className="ml-2 text-sm text-gray-600">{percentage.toFixed(1)}%</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6">
                <h3 className="text-md font-semibold mb-2">Warning Panel</h3>
                <div className="p-4 border rounded">
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">User ID</label>
                      <input 
                        className="w-full p-2 border rounded" 
                        value={warningUserId} 
                        onChange={e=>setWarningUserId(e.target.value)} 
                        placeholder="User ID" 
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Warning Type</label>
                      <select 
                        className="w-full p-2 border rounded" 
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
                  <div className="mb-4">
                    <label className="block text-sm font-medium mb-1">Reason</label>
                    <textarea 
                      className="w-full p-2 border rounded" 
                      value={warningReason} 
                      onChange={e=>setWarningReason(e.target.value)} 
                      placeholder="Warning reason" 
                      rows={3}
                    />
                  </div>
                  <button 
                    className="px-4 py-2 bg-red-500 text-white rounded" 
                    onClick={sendWarning} 
                    disabled={warningLoading}
                  >
                    {warningLoading ? "Sending..." : "Send Warning"}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* CONTENT CREATORS */}
          {tab === "creators" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">Content Creators & Musicians</h2>
                  <p className="text-sm text-gray-500">Manage content creators and view earnings.</p>
                </div>
                <div>
                  <button onClick={loadContentCreators} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
                </div>
              </div>

              <div className="overflow-auto max-h-[60vh]">
                <table className="w-full text-sm">
                  <thead className="text-left text-gray-600">
                    <tr>
                      <th className="p-2">Creator</th>
                      <th className="p-2">Type</th>
                      <th className="p-2">Earnings (Month)</th>
                      <th className="p-2">Total Earnings</th>
                      <th className="p-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contentCreators.map(c => (
                      <tr key={c.id} className="border-t">
                        <td className="p-2">
                          <div className="font-medium">{c.username}</div>
                          <div className="text-xs text-gray-500">{c.email}</div>
                        </td>
                        <td className="p-2">
                          <Pill color={c.type === "musician" ? "bg-purple-500" : "bg-blue-500"}>
                            {c.type}
                          </Pill>
                        </td>
                        <td className="p-2">${c.monthlyEarnings?.toFixed(2) || "0.00"}</td>
                        <td className="p-2">${c.totalEarnings?.toFixed(2) || "0.00"}</td>
                        <td className="p-2">
                          <div className="flex flex-col gap-1">
                            <button 
                              onClick={() => removeCreatorLabel(c.id, c.type)} 
                              className="px-2 py-1 bg-orange-500 text-white rounded"
                            >
                              Remove {c.type} Label
                            </button>
                            <button 
                              onClick={() => banCreator(c.id, "Violation of content creator policy")} 
                              className="px-2 py-1 bg-red-500 text-white rounded"
                            >
                              Ban Account
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {contentCreators.length === 0 && (
                      <tr>
                        <td colSpan="5" className="p-4 text-center text-gray-500">No content creators found</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* ADMINS & ROLES */}
          {tab === "admins" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">Admin & Roles</h2>
                  <p className="text-sm text-gray-500">Invite or revoke admin access.</p>
                </div>
                <div>
                  <button onClick={loadAdmins} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
                </div>
              </div>

              <div className="mb-4">
                <AdminInvite onInvite={inviteAdmin} />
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

          {/* SETTINGS */}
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
                  <AnnouncementForm />
                </div>
              </div>
            </>
          )}

          {/* SECURITY */}
          {tab === "security" && (
            <>
              <div className="mb-4">
                <h2 className="text-lg font-semibold">Security</h2>
                <p className="text-sm text-gray-500">IP/Country blocks, rate limits and logs.</p>
              </div>

              <div>
                <SecurityControls security={security} reload={loadSecurity} />
              </div>
            </>
          )}

          {/* FILES */}
          {tab === "files" && (
            <>
              <div className="mb-4 flex justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Files & Media</h2>
                  <p className="text-sm text-gray-500">Browse uploaded media and remove if needed.</p>
                </div>
                <div>
                  <button onClick={loadFiles} className="px-3 py-2 rounded bg-blue-600 text-white">Refresh</button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-4">
                {files.map(f => (
                  <div key={f.id} className="border rounded overflow-hidden">
                    <div className="p-2">
                      {f.type && f.type.startsWith("image") ? <img src={f.url} alt="" className="w-full h-40 object-cover" /> : <video src={f.url} controls className="w-full h-40 object-cover"/>}
                    </div>
                    <div className="p-2 flex justify-between">
                      <div className="text-xs text-gray-600">{f.uploader_name}</div>
                      <div><button onClick={()=>removeFile(f.id)} className="text-red-500 text-sm">Delete</button></div>
                    </div>
                  </div>
                ))}
                {files.length === 0 && <div className="p-4 text-gray-500 col-span-4">No files</div>}
              </div>
            </>
          )}

          {/* REAL-TIME MONITOR */}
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

              <div className="grid grid-cols-2 gap-4">
                <div className="border p-3 rounded">
                  <h3 className="font-semibold mb-2">Online users</h3>
                  <ul className="text-sm">
                    {monitor.online.map(u => <li key={u.id} className="py-1">{u.username} <span className="text-xs text-gray-400">({u.ip})</span></li>)}
                    {monitor.online.length === 0 && <li className="text-gray-500">No users online</li>}
                  </ul>
                </div>

                <div className="border p-3 rounded">
                  <h3 className="font-semibold mb-2">Typing events</h3>
                  <ul className="text-sm">
                    {monitor.typing.map(t => <li key={t.id} className="py-1">{t.username} typing in {t.chatId}</li>)}
                    {monitor.typing.length === 0 && <li className="text-gray-500">No typing activity</li>}
                  </ul>
                </div>
              </div>

              <div className="mt-6">
                <h3 className="font-semibold mb-2">Live Message Feed</h3>
                <div className="border p-3 rounded max-h-96 overflow-y-auto">
                  <h4 className="font-medium mb-2">Messages</h4>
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
              </div>

              <div className="mt-6">
                <h3 className="font-semibold mb-2">Live Media Feed</h3>
                <div className="border p-3 rounded max-h-96 overflow-y-auto">
                  <h4 className="font-medium mb-2">Media</h4>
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
              </div>

              <div className="mt-6">
                <h3 className="font-semibold mb-2">Live Recordings Feed</h3>
                <div className="border p-3 rounded max-h-96 overflow-y-auto">
                  <h4 className="font-medium mb-2">Recordings</h4>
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

// Admin invite form
function AdminInvite({ onInvite }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("moderator");
  return (
    <div className="p-3 border rounded">
      <div className="flex gap-2">
        <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@mintza.xyz" className="flex-1 p-2 border rounded" />
        <select value={role} onChange={e=>setRole(e.target.value)} className="p-2 border rounded">
          <option value="moderator">Moderator</option>
          <option value="admin">Admin</option>
          <option value="owner">Owner</option>
        </select>
        <button onClick={() => { if(!email) return alert("Enter email"); onInvite(email, role); setEmail(""); }} className="px-3 py-2 bg-blue-600 text-white rounded">Invite</button>
      </div>
    </div>
  );
}

// Announcement form
function AnnouncementForm() {
  const [text, setText] = useState("");
  const send = async () => {
    if (!text.trim()) return alert("Enter announcement");
    try {
      await fetch(`${API_BASE}/api/admin/announce`, { method: "POST", headers: { "Content-Type":"application/json", Authorization: `Bearer ${localStorage.getItem("token")}` }, body: JSON.stringify({ text }) });
      alert("Announcement sent");
      setText("");
    } catch (e) { alert("Failed to send"); console.error(e); }
  };
  return (
    <div className="flex gap-2">
      <input value={text} onChange={e=>setText(e.target.value)} placeholder="Announcement text" className="flex-1 p-2 border rounded" />
      <button onClick={send} className="px-3 py-2 bg-yellow-400 rounded">Send</button>
    </div>
  );
}

// Security controls
function SecurityControls({ security, reload }) {
  const [ip, setIp] = useState("");
  const blockIp = async () => {
    if (!ip) return alert("Enter IP");
    try {
      await fetch(`${API_BASE}/api/admin/security/block-ip`, { method:"POST", headers: { "Content-Type":"application/json", Authorization: `Bearer ${localStorage.getItem("token")}` }, body: JSON.stringify({ ip }) });
      alert("Blocked");
      setIp("");
      reload();
    } catch (e) { alert("Failed"); console.error(e); }
  };
  return (
    <div className="border p-3 rounded">
      <div className="mb-2">Blocked IPs: <span className="text-sm text-gray-600">{(security.blockedIPs||[]).join(", ") || "none"}</span></div>
      <div className="flex gap-2">
        <input value={ip} onChange={e=>setIp(e.target.value)} placeholder="1.2.3.4" className="p-2 border rounded" />
        <button onClick={blockIp} className="px-3 py-2 bg-red-500 text-white rounded">Block IP</button>
      </div>
    </div>
  );
}
